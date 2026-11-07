import { Record } from '../models/Record.js';
import { User } from '../models/User.js';
import { Department } from '../models/Department.js';
import { SECTION_KEYS, SECTIONS } from '../config/sections.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { buildSearchFilter, serializeRecord } from '../utils/records.js';
import { buildSectionWorkbook } from '../services/exportExcel.js';
import { departmentPublic } from '../services/departments.js';

async function resolveDepartment(departmentId) {
  if (!departmentId) return null;
  const dept = await Department.findById(departmentId);
  if (!dept) throw new AppError('القسم غير موجود', 404);
  return dept;
}

function buildFilter(req) {
  const { category, month, year, userId, departmentId, search } = req.query;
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
  if (departmentId) filter.department = departmentId;
  const s = buildSearchFilter(req.sectionConfig, search);
  if (s) Object.assign(filter, s);
  return filter;
}

// GET /api/admin/overview?month=&year=&departmentId=
export const getOverview = asyncHandler(async (req, res) => {
  const now = new Date();
  const month = req.query.month ?? now.getMonth() + 1;
  const year = req.query.year ?? now.getFullYear();
  const dept = await resolveDepartment(req.query.departmentId);

  const researcherFilter = { role: 'researcher', isActive: true, ...(dept ? { department: dept._id } : {}) };
  const recordScope = dept ? { department: dept._id } : {};

  const researchers = await User.find(researcherFilter).select('name department').lean();
  const ids = researchers.map((r) => r._id);

  const [submittedIds, perSection, totalAll, latest, perDeptSubmitted, perDeptRecords, departments] = await Promise.all([
    Record.distinct('user', { month, year, user: { $in: ids } }),
    Record.aggregate([{ $match: { month, year, ...recordScope } }, { $group: { _id: '$section', count: { $sum: 1 } } }]),
    Record.countDocuments(recordScope),
    Record.find(recordScope).sort({ createdAt: -1 }).limit(10).populate('user', 'name').populate('department', 'name nameAr code').lean(),
    Record.aggregate([
      { $match: { month, year, user: { $in: ids } } },
      { $group: { _id: { d: '$department', u: '$user' } } },
      { $group: { _id: '$_id.d', submitted: { $sum: 1 } } },
    ]),
    Record.aggregate([{ $match: { month, year } }, { $group: { _id: '$department', count: { $sum: 1 } } }]),
    Department.find({ isActive: true }).sort({ order: 1, name: 1 }).lean(),
  ]);

  const submitted = new Set(submittedIds.map(String));
  const perMap = Object.fromEntries(perSection.map((p) => [p._id, p.count]));

  // Per-department breakdown (always across all departments so the admin can compare them).
  const allResearchers = dept ? await User.find({ role: 'researcher', isActive: true }).select('department').lean() : researchers;
  const rByDept = {};
  for (const r of allResearchers) rByDept[String(r.department)] = (rByDept[String(r.department)] || 0) + 1;
  const sByDept = Object.fromEntries(perDeptSubmitted.map((p) => [String(p._id), p.submitted]));
  const cByDept = Object.fromEntries(perDeptRecords.map((p) => [String(p._id), p.count]));

  res.json({
    success: true,
    data: {
      period: { month, year },
      department: dept ? departmentPublic(dept) : null,
      totalResearchers: researchers.length,
      submittedCount: submitted.size,
      notSubmittedCount: researchers.length - submitted.size,
      totalRecordsThisMonth: Object.values(perMap).reduce((a, b) => a + b, 0),
      totalRecordsAllTime: totalAll,
      notSubmitted: researchers
        .filter((r) => !submitted.has(String(r._id)))
        .slice(0, 100)
        .map((r) => ({ id: String(r._id), name: r.name })),
      recordsPerSection: SECTION_KEYS.map((key) => ({ key, label: SECTIONS[key].label, count: perMap[key] || 0 })),
      departments: departments.map((d) => ({
        id: String(d._id),
        code: d.code,
        name: d.name,
        nameAr: d.nameAr || null,
        researchers: rByDept[String(d._id)] || 0,
        submitted: sByDept[String(d._id)] || 0,
        recordsThisMonth: cByDept[String(d._id)] || 0,
      })),
      latestSubmissions: latest.map((r) => ({
        id: String(r._id),
        section: r.section,
        sectionLabel: SECTIONS[r.section]?.label || r.section,
        category: r.category,
        userName: r.user?.name || '—',
        department: departmentPublic(r.department),
        month: r.month,
        year: r.year,
        createdAt: r.createdAt,
      })),
    },
  });
});

// GET /api/admin/sections/:section?month=&year=&category=&userId=&departmentId=&search=
// Records grouped by researcher, for the "accordion per user" view.
export const listSectionByUser = asyncHandler(async (req, res) => {
  const dept = await resolveDepartment(req.query.departmentId);
  const filter = buildFilter(req);
  const records = await Record.find(filter)
    .sort({ createdAt: -1 })
    .populate({ path: 'user', select: 'name email jobTitle department', populate: { path: 'department', select: 'name nameAr code' } })
    .lean();

  const groups = new Map();
  for (const r of records) {
    if (!r.user) continue;
    const id = String(r.user._id);
    if (!groups.has(id)) {
      groups.set(id, {
        user: { id, name: r.user.name, email: r.user.email, jobTitle: r.user.jobTitle || null, department: departmentPublic(r.user.department) },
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
        department: dept ? departmentPublic(dept) : null,
      },
      usersWithDataCount: list.length,
      totalRecords: records.length,
      groups: list,
    },
  });
});

// GET /api/admin/sections/:section/export?month=&year=&category=&userId=&departmentId=
// No month/year => all data. departmentId => one department only. userId => one researcher only.
export const exportSection = asyncHandler(async (req, res) => {
  const dept = await resolveDepartment(req.query.departmentId);
  const filter = buildFilter(req);
  const records = await Record.find(filter)
    .sort({ year: 1, month: 1, createdAt: 1 })
    .populate('user', 'name')
    .populate('department', 'name nameAr code')
    .lean();

  const wb = await buildSectionWorkbook(req.sectionConfig, records, req.query.category ? [req.query.category] : null);

  const parts = [];
  if (dept) parts.push(dept.code);
  if (req.query.year) parts.push(req.query.year);
  if (req.query.month) parts.push(String(req.query.month).padStart(2, '0'));
  if (!req.query.year && !req.query.month) parts.push('all');
  const asciiName = `${[req.sectionConfig.slug, ...parts].join('-')}.xlsx`;
  const arName = `${[req.sectionConfig.label, ...(dept ? [dept.nameAr || dept.name] : []), ...parts.slice(dept ? 1 : 0)].join('-')}.xlsx`;

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(arName)}`);
  res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
  res.setHeader('Cache-Control', 'no-store');

  await wb.xlsx.write(res);
  res.end();
});
