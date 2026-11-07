import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { PasswordReset } from '../models/PasswordReset.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { signAccessToken, signResetToken, verifyToken } from '../utils/token.js';
import { generateOtp, hashOtp, safeEqual } from '../utils/crypto.js';
import { sendOtpEmail } from '../services/mailer.js';
import { departmentPublic } from '../services/departments.js';

const MAX_OTP_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 55 * 1000;
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', 12);

export const userPayload = (u) => ({
  id: String(u._id),
  name: u.name,
  email: u.email,
  role: u.role,
  jobTitle: u.jobTitle || null,
  department: departmentPublic(u.department),
  mustChangePassword: !!u.mustChangePassword,
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password').populate('department', 'name nameAr code');

  const ok = user ? await user.comparePassword(password) : await bcrypt.compare(password, DUMMY_HASH).then(() => false);
  if (!ok) throw new AppError('البريد الإلكتروني أو كلمة المرور غير صحيحة', 401);
  if (!user.isActive) throw new AppError('هذا الحساب موقوف، تواصل مع مسؤول النظام', 403);

  user.lastLoginAt = new Date();
  await user.save();

  res.json({ success: true, data: { token: signAccessToken(user), user: userPayload(user) } });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: userPayload(req.user) } });
});

// Step 1: email -> OTP. Always answers 200 so the endpoint cannot be used to discover which emails exist.
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const generic = { success: true, message: 'إذا كان البريد مسجلاً سيصلك رمز التحقق خلال لحظات' };

  const user = await User.findOne({ email, isActive: true });
  if (!user) return res.json(generic);

  const existing = await PasswordReset.findOne({ email });
  if (existing && Date.now() - existing.createdAt.getTime() < RESEND_COOLDOWN_MS) return res.json(generic);

  const otp = generateOtp();
  await PasswordReset.deleteMany({ email });
  await PasswordReset.create({
    email,
    otpHash: hashOtp(otp),
    expiresAt: new Date(Date.now() + env.otpExpiresMinutes * 60 * 1000),
  });

  try {
    await sendOtpEmail({ to: email, name: user.name, otp });
  } catch (err) {
    console.error('[auth] failed to send OTP email:', err.message);
    await PasswordReset.deleteMany({ email });
    throw new AppError('تعذر إرسال البريد الإلكتروني، حاول مرة أخرى لاحقاً', 502);
  }

  res.json({ ...generic, data: { expiresInMinutes: env.otpExpiresMinutes } });
});

// Step 2: email + OTP -> short-lived reset token.
export const verifyOtp = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;
  const invalid = new AppError('الرمز غير صحيح أو منتهي الصلاحية', 400);

  const doc = await PasswordReset.findOne({ email });
  if (!doc || doc.verified || doc.expiresAt < new Date()) throw invalid;

  if (doc.attempts >= MAX_OTP_ATTEMPTS) {
    await doc.deleteOne();
    throw new AppError('تجاوزت عدد المحاولات المسموح، اطلب رمزاً جديداً', 429);
  }

  if (!safeEqual(hashOtp(otp), doc.otpHash)) {
    doc.attempts += 1;
    await doc.save();
    throw invalid;
  }

  doc.verified = true;
  doc.expiresAt = new Date(Date.now() + 15 * 60 * 1000);
  await doc.save();

  res.json({ success: true, data: { resetToken: signResetToken(doc._id) } });
});

// Step 3: reset token + new password.
export const resetPassword = asyncHandler(async (req, res) => {
  const { resetToken, newPassword } = req.body;

  let payload;
  try {
    payload = verifyToken(resetToken);
  } catch {
    throw new AppError('انتهت صلاحية الطلب، ابدأ من جديد', 400);
  }
  if (payload.purpose !== 'password-reset') throw new AppError('رمز غير صالح', 400);

  const doc = await PasswordReset.findById(payload.rid);
  if (!doc || !doc.verified || doc.expiresAt < new Date()) throw new AppError('انتهت صلاحية الطلب، ابدأ من جديد', 400);

  const user = await User.findOne({ email: doc.email, isActive: true }).select('+password');
  if (!user) throw new AppError('المستخدم غير موجود', 404);

  user.password = newPassword;
  user.mustChangePassword = false;
  await user.save();
  await PasswordReset.deleteMany({ email: doc.email });

  res.json({ success: true, message: 'تم تغيير كلمة المرور بنجاح، يمكنك تسجيل الدخول الآن' });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password').populate('department', 'name nameAr code');

  if (!(await user.comparePassword(currentPassword))) throw new AppError('كلمة المرور الحالية غير صحيحة', 400);

  user.password = newPassword;
  user.mustChangePassword = false;
  await user.save();

  // Tokens issued before the change are now invalid, so hand back a fresh one.
  res.json({
    success: true,
    message: 'تم تغيير كلمة المرور بنجاح',
    data: { token: signAccessToken(user), user: userPayload(user) },
  });
});
