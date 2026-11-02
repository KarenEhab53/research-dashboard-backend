import { User } from '../models/User.js';
import { Record } from '../models/Record.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { generateTempPassword } from '../utils/crypto.js';
import { sendPasswordResetByAdminEmail, sendWelcomeEmail } from '../services/mailer.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function findResearcher(id) {
  const user = await User.findOne({ _id: id, role: 'researcher' });
  if (!user) throw new AppError('الباحث غير موجود', 404);
  return user;
}

// GET /api/admin/researchers?search=&status=&page=&limit=
export const listResearchers = asyncHandler(async (req, res) => {
  const { search, status, page, limit } = req.query;
  const filter = { role: 'researcher' };
  if (status) filter.isActive = status === 'active';
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }

  const [items, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  res.json({ success: true, data: items, meta: { page, limit, total, pages: Math.ceil(total / limit) || 1 } });
});

export const getResearcher = asyncHandler(async (req, res) => {
  const user = await findResearcher(req.params.id);
  const recordsCount = await Record.countDocuments({ user: user._id });
  res.json({ success: true, data: { ...user.toJSON(), recordsCount } });
});

// POST /api/admin/researchers  -> creates the account with a temporary password
export const createResearcher = asyncHandler(async (req, res) => {
  const { name, email, jobTitle } = req.body;
  const tempPassword = generateTempPassword();

  const user = await User.create({
    name,
    email,
    jobTitle,
    role: 'researcher',
    password: tempPassword,
    mustChangePassword: true,
  });

  let emailSent = true;
  try {
    const r = await sendWelcomeEmail({ to: email, name, tempPassword });
    if (r?.skipped) emailSent = false;
  } catch (err) {
    console.error('[researchers] welcome email failed:', err.message);
    emailSent = false;
  }

  // The temporary password is only ever returned here, so the admin can hand it over if the email did not go out.
  res.status(201).json({
    success: true,
    message: 'تم إنشاء حساب الباحث',
    data: { user, tempPassword, emailSent },
  });
});

export const updateResearcher = asyncHandler(async (req, res) => {
  const user = await findResearcher(req.params.id);
  for (const k of ['name', 'email', 'jobTitle']) if (req.body[k] !== undefined) user[k] = req.body[k];
  await user.save();
  res.json({ success: true, message: 'تم تعديل بيانات الباحث', data: user });
});

// PATCH /api/admin/researchers/:id/status  { isActive }
export const setResearcherStatus = asyncHandler(async (req, res) => {
  const user = await findResearcher(req.params.id);
  user.isActive = req.body.isActive;
  await user.save();
  res.json({
    success: true,
    message: user.isActive ? 'تم تفعيل الحساب' : 'تم إيقاف الحساب',
    data: user,
  });
});

// POST /api/admin/researchers/:id/reset-password
export const resetResearcherPassword = asyncHandler(async (req, res) => {
  const user = await findResearcher(req.params.id);
  const tempPassword = generateTempPassword();

  user.password = tempPassword;
  user.mustChangePassword = true;
  await user.save();

  let emailSent = true;
  try {
    const r = await sendPasswordResetByAdminEmail({ to: user.email, name: user.name, tempPassword });
    if (r?.skipped) emailSent = false;
  } catch (err) {
    console.error('[researchers] reset email failed:', err.message);
    emailSent = false;
  }

  res.json({ success: true, message: 'تمت إعادة تعيين كلمة المرور', data: { tempPassword, emailSent } });
});
