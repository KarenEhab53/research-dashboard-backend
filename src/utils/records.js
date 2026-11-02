import { AppError } from './AppError.js';
import { getSection, resolveCategory } from '../config/sections.js';

export const serializeRecord = (r) => ({
  id: String(r._id),
  section: r.section,
  category: r.category,
  month: r.month,
  year: r.year,
  data: r.data,
  createdAt: r.createdAt,
  updatedAt: r.updatedAt,
});

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Case-insensitive search across every text field of the section.
export function buildSearchFilter(section, search) {
  if (!search) return null;
  const keys = new Set();
  for (const c of section.categories) for (const f of c.fields) if (f.type === 'text' || f.type === 'textarea') keys.add(f.key);
  const rx = new RegExp(escapeRegex(search), 'i');
  return { $or: [...keys].map((k) => ({ [`data.${k}`]: rx })) };
}

// Express param middleware: loads the section config or answers 404.
export const loadSection = (req, _res, next) => {
  const section = getSection(req.params.section);
  if (!section) return next(new AppError('القسم غير موجود', 404));
  req.sectionConfig = section;
  next();
};

export function requireCategory(section, key) {
  const cat = resolveCategory(section, key);
  if (!cat) {
    const allowed = section.categories.map((c) => c.key).join(', ');
    throw new AppError(`التصنيف الفرعي (category) مطلوب أو غير صحيح. المسموح: ${allowed}`, 400);
  }
  return cat;
}
