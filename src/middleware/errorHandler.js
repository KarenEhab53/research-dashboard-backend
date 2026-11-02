import { isProd } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export const notFound = (req, _res, next) => {
  next(new AppError(`المسار غير موجود: ${req.method} ${req.originalUrl}`, 404));
};

export const errorHandler = (err, _req, res, _next) => {
  let status = err.statusCode || 500;
  let message = err.message || 'حدث خطأ غير متوقع';
  let extra = err.extra || {};

  if (err.name === 'ValidationError' && err.errors) {
    status = 400;
    message = 'بيانات غير صحيحة';
    extra = { errors: Object.values(err.errors).map((e) => ({ field: e.path, message: e.message })) };
  } else if (err.name === 'CastError') {
    status = 400;
    message = 'معرّف غير صالح';
  } else if (err.code === 11000) {
    status = 409;
    message = 'هذا البريد الإلكتروني مسجل بالفعل';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'صيغة JSON غير صحيحة';
  } else if (!err.isOperational) {
    status = 500;
    if (isProd) message = 'حدث خطأ في الخادم';
    console.error(err);
  }

  res.status(status).json({
    success: false,
    message,
    ...extra,
    ...(isProd ? {} : status === 500 ? { stack: err.stack } : {}),
  });
};
