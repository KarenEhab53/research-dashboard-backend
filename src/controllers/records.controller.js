import { Record } from '../models/Record.js';
import { SECTION_KEYS, SECTIONS } from '../config/sections.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { buildSearchFilter, requireCategory, serializeRecord } from '../utils/records.js';
import { getDataSchema, labelMap } from '../validators/record.schemas.js';
import { formatZodError } from '../middleware/validate.js';

function parseData(sectionConfig, category, data) {
  const result = getDataSchema(sectionConfig.slug, category).safeParse(data);
  if (!result.success) {
    throw new AppError('بيانات غير صحيحة', 400, { errors: formatZodError(result.error, labelMap(category)) });
  }
  return result.data;
}

// GET /api/records/:section
export const listRecords = asyncHandler(async (req, res) => {
  const { category, month, year, search, page, limit } = req.query;
  const filter = { user: req.user._id, section: req.params.section };
  if (category) filter.category = category;
  if (month) filter.month = month;
  if (year) filter.year = year;
  const searchFilter = buildSearchFilter(req.sectionConfig, search);
  if (searchFilter) Object.assign(filter, searchFilter);

  const [items, total] = await Promise.all([
    Record.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Record.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: items.map(serializeRecord),
    meta: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
  });
});

// GET /api/records/:section/:id
export const getRecord = asyncHandler(async (req, res) => {
  const record = await Record.findOne({ _id: req.params.id, user: req.user._id, section: req.params.section }).lean();
  if (!record) throw new AppError('السجل غير موجود', 404);
  res.json({ success: true, data: serializeRecord(record) });
});

// POST /api/records/:section   body: { category, month?, year?, data: {...} }
export const createRecord = asyncHandler(async (req, res) => {
  const category = requireCategory(req.sectionConfig, req.body.category);
  const data = parseData(req.sectionConfig, category, req.body.data);

  const now = new Date();
  const record = await Record.create({
    user: req.user._id,
    department: req.user.department._id,
    section: req.params.section,
    category: category.key,
    month: req.body.month ?? now.getMonth() + 1,
    year: req.body.year ?? now.getFullYear(),
    data,
  });

  res.status(201).json({ success: true, message: 'تم حفظ البيانات', data: serializeRecord(record) });
});

// PUT /api/records/:section/:id   (the category of an existing record cannot change)
export const updateRecord = asyncHandler(async (req, res) => {
  const record = await Record.findOne({ _id: req.params.id, user: req.user._id, section: req.params.section });
  if (!record) throw new AppError('السجل غير موجود', 404);

  const category = requireCategory(req.sectionConfig, record.category);
  record.data = parseData(req.sectionConfig, category, req.body.data);
  if (req.body.month) record.month = req.body.month;
  if (req.body.year) record.year = req.body.year;
  record.markModified('data');
  await record.save();

  res.json({ success: true, message: 'تم تعديل البيانات', data: serializeRecord(record) });
});

// DELETE /api/records/:section/:id
export const deleteRecord = asyncHandler(async (req, res) => {
  const record = await Record.findOneAndDelete({ _id: req.params.id, user: req.user._id, section: req.params.section });
  if (!record) throw new AppError('السجل غير موجود', 404);
  res.json({ success: true, message: 'تم حذف السجل' });
});

// GET /api/records/summary?month=&year=   (home page cards + recent changes)
export const getSummary = asyncHandler(async (req, res) => {
  const now = new Date();
  const month = req.query.month ?? now.getMonth() + 1;
  const year = req.query.year ?? now.getFullYear();

  const [totals, monthly, recent] = await Promise.all([
    Record.aggregate([{ $match: { user: req.user._id } }, { $group: { _id: '$section', count: { $sum: 1 } } }]),
    Record.aggregate([
      { $match: { user: req.user._id, month, year } },
      { $group: { _id: '$section', count: { $sum: 1 } } },
    ]),
    Record.find({ user: req.user._id }).sort({ updatedAt: -1 }).limit(10).lean(),
  ]);

  const totalMap = Object.fromEntries(totals.map((t) => [t._id, t.count]));
  const monthMap = Object.fromEntries(monthly.map((t) => [t._id, t.count]));

  res.json({
    success: true,
    data: {
      period: { month, year },
      sections: SECTION_KEYS.map((key) => ({
        key,
        label: SECTIONS[key].label,
        total: totalMap[key] || 0,
        thisMonth: monthMap[key] || 0,
      })),
      recent: recent.map((r) => ({
        id: String(r._id),
        section: r.section,
        sectionLabel: SECTIONS[r.section]?.label || r.section,
        category: r.category,
        month: r.month,
        year: r.year,
        updatedAt: r.updatedAt,
      })),
    },
  });
});
