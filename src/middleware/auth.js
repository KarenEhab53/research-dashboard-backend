import { User } from '../models/User.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { verifyToken } from '../utils/token.js';

export const protect = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) throw new AppError('يجب تسجيل الدخول أولاً', 401);

  let decoded;
  try {
    decoded = verifyToken(header.slice(7));
  } catch {
    throw new AppError('الجلسة منتهية، سجّل الدخول مرة أخرى', 401);
  }
  if (decoded.purpose) throw new AppError('رمز غير صالح', 401);

  const user = await User.findById(decoded.id).populate('department', 'name nameAr code isActive');
  if (!user) throw new AppError('المستخدم غير موجود', 401);
  if (!user.isActive) throw new AppError('هذا الحساب موقوف، تواصل مع مسؤول النظام', 403);

  if (user.passwordChangedAt && decoded.iat < Math.floor(user.passwordChangedAt.getTime() / 1000)) {
    throw new AppError('تم تغيير كلمة المرور، سجّل الدخول مرة أخرى', 401);
  }

  req.user = user;
  next();
});

export const restrictTo =
  (...roles) =>
  (req, _res, next) => {
    if (!roles.includes(req.user.role)) return next(new AppError('ليس لديك صلاحية لهذا الإجراء', 403));
    next();
  };

// Blocks every route except change-password until a temporary password has been replaced.
export const requirePasswordChanged = (req, _res, next) => {
  if (req.user.mustChangePassword) {
    return next(new AppError('يجب تغيير كلمة المرور المؤقتة أولاً', 403, { code: 'PASSWORD_CHANGE_REQUIRED' }));
  }
  next();
};
