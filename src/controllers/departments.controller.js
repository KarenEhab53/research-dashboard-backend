import { Department } from '../models/Department.js';
import { User } from '../models/User.js';
import { Record } from '../models/Record.js';
import { AppError, asyncHandler } from '../utils/AppError.js';

// GET /api/departments  (any logged-in user) -> active departments for dropdowns.
// Admin can pass ?all=true to include inactive ones.
export const listDepartments = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'admin' && req.query.all === 'true' ? {} : { isActive: true };
  const items = await Department.find(filter).sort({ order: 1, name: 1 });
  res.json({ success: true, data: items });
});

// GET /api/admin/departments -> with researcher / record counts
export const departmentsWithStats = asyncHandler(async (_req, res) => {
  const [items, researchers, records] = await Promise.all([
    Department.find().sort({ order: 1, name: 1 }),
    User.aggregate([{ $match: { role: 'researcher', department: { $ne: null } } }, { $group: { _id: '$department', count: { $sum: 1 } } }]),
    Record.aggregate([{ $group: { _id: '$department', count: { $sum: 1 } } }]),
  ]);
  const rm = Object.fromEntries(researchers.map((r) => [String(r._id), r.count]));
  const cm = Object.fromEntries(records.map((r) => [String(r._id), r.count]));
  res.json({
    success: true,
    data: items.map((d) => ({ ...d.toJSON(), researchersCount: rm[String(d._id)] || 0, recordsCount: cm[String(d._id)] || 0 })),
  });
});

export const createDepartment = asyncHandler(async (req, res) => {
  const { name, nameAr, code } = req.body;
  const dup = await Department.findOne({ $or: [{ code: code.toUpperCase() }, { name }] });
  if (dup) throw new AppError('يوجد قسم بنفس الاسم أو الكود', 409);
  const last = await Department.findOne().sort({ order: -1 });
  const dept = await Department.create({ name, nameAr, code, order: (last?.order || 0) + 1 });
  res.status(201).json({ success: true, message: 'تم إضافة القسم', data: dept });
});

export const updateDepartment = asyncHandler(async (req, res) => {
  const dept = await Department.findById(req.params.id);
  if (!dept) throw new AppError('القسم غير موجود', 404);

  if (req.body.isActive === false && dept.isActive) {
    const active = await User.countDocuments({ department: dept._id, role: 'researcher', isActive: true });
    if (active > 0) {
      throw new AppError(`لا يمكن إيقاف القسم، به ${active} باحث نشط. انقليهم لقسم آخر أولاً`, 409);
    }
  }
  for (const k of ['name', 'nameAr', 'isActive']) if (req.body[k] !== undefined) dept[k] = req.body[k];
  try {
    await dept.save();
  } catch (e) {
    if (e.code === 11000) throw new AppError('يوجد قسم بنفس الاسم', 409);
    throw e;
  }
  res.json({ success: true, message: 'تم تعديل القسم', data: dept });
});
