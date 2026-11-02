import { Record } from '../models/Record.js';
import { User } from '../models/User.js';
import { SECTION_KEYS, SECTIONS } from '../config/sections.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { buildSearchFilter, serializeRecord } from '../utils/records.js';
import { buildSectionWorkbook } from '../services/exportExcel.js';

function buildFilter(req) {
  const { category, month, year, userId, search } = req.query;
  const filter = { section: req.params.section };
  if (category) {
    if (!req.sectionConfig.categories.some((c) => c.key === category)) {
      throw new AppError('التصنيف الفرعي غير صحيح', 400);
    }
    filter.category = category;
  }
  if (month) filter.month = month;
  if (year) filter.year = year;
  if (userId) filter.user = userId;
  const s = buildSearchFilter(req.sectionConfig, search);
  if (s) Object.assign(filter, s);
  return filter;
}

// GET /api/admin/overview?month=&year=
export const getOverview = asyncHandler(async (req, res) => {
  const now = new Date();
  const month = req.query.month ?? now.getMonth() + 1;
  const year = req.query.year ?? now.getFullYear();

  const researchers = await User.find({ role: 'researcher', isActive: true }).select('name').lean();
  const ids = researchers.map((r) => r._id);

  const [submittedIds, perSection, totalAll, latest] = await Promise.all([
    Record.distinct('user', { month, year, user: { $in: ids } }),
    Record.aggregate([{ $match: { month, year } }, { $group: { _id: '$section', count: { $sum: 1 } } }]),
    Record.countDocuments(),
    Record.find().sort({ createdAt: -1 }).limit(10).populate('user', 'name').lean(),
  ]);

  const submitted = new Set(submittedIds.map(String));
  const perMap = Object.fromEntries(perSection.map((p) => [p._id, p.count]));

  res.json({
    success: true,
    data: {
      period: { month, year },
      totalResearchers: researchers.length,
      submittedCount: submitted.size,
      notSubmittedCount: researchers.length - submitted.size,
      totalRecordsThisMonth: Object.values(perMap).reduce((a, b) => a + b, 0),
      totalRecordsAllTime: totalAll,
      notSubmitted: researchers
        .filter((r) => !submitted.has(String(r._id)))
        .slice(0, 100)
        .map((r) => ({ id: String(r._id), name: r.name })),
      recordsPerSection: SECTION_KEYS.map((key) => ({
        key,
        label: SECTIONS[key].label,
        count: perMap[key] || 0,
      })),
      latestSubmissions: latest.map((r) => ({
        id: String(r._id),
        section: r.section,
        sectionLabel: SECTIONS[r.section]?.label || r.section,
        category: r.category,
        userName: r.user?.name || '—',
        month: r.month,
        year: r.year,
        createdAt: r.createdAt,
      })),
    },
  });
});

// GET /api/admin/sections/:section?month=&year=&category=&userId=&search=
// Records grouped by researcher, for the "accordion per user" view.
export const listSectionByUser = asyncHandler(async (req, res) => {
  const filter = buildFilter(req);
  const records = await Record.find(filter).sort({ createdAt: -1 }).populate('user', 'name email jobTitle').lean();

  const groups = new Map();
  for (const r of records) {
    if (!r.user) continue;
    const id = String(r.user._id);
    if (!groups.has(id)) {
      groups.set(id, {
        user: { id, name: r.user.name, email: r.user.email, jobTitle: r.user.jobTitle || null },
        count: 0,
        records: [],
      });
    }
    const g = groups.get(id);
    g.count += 1;
    g.records.push(serializeRecord(r));
  }

  const list = [...groups.values()].sort((a, b) => a.user.name.localeCompare(b.user.name, 'ar'));

  res.json({
    success: true,
    data: {
      section: { key: req.sectionConfig.slug, label: req.sectionConfig.label },
      filters: {
        month: req.query.month ?? null,
        year: req.query.year ?? null,
        category: req.query.category ?? null,
        userId: req.query.userId ?? null,
      },
      usersWithDataCount: list.length,
      totalRecords: records.length,
      groups: list,
    },
  });
});

// GET /api/admin/sections/:section/export?month=&year=&category=&userId=
// No month/year => all data. userId => one researcher only.
export const exportSection = asyncHandler(async (req, res) => {
  const filter = buildFilter(req);
  const records = await Record.find(filter).sort({ year: 1, month: 1, createdAt: 1 }).populate('user', 'name').lean();

  const wb = await buildSectionWorkbook(req.sectionConfig, records, req.query.category ? [req.query.category] : null);

  const parts = [req.sectionConfig.slug];
  if (req.query.year) parts.push(req.query.year);
  if (req.query.month) parts.push(String(req.query.month).padStart(2, '0'));
  if (!req.query.year && !req.query.month) parts.push('all');
  const filename = `${parts.join('-')}.xlsx`;

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(`${req.sectionConfig.label}-${parts.slice(1).join('-')}.xlsx`)}`
  );
  res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');

  await wb.xlsx.write(res);
  res.end();
});
