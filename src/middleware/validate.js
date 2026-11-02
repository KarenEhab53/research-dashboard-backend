import { AppError } from '../utils/AppError.js';

export function formatZodError(error, labels = {}) {
  return error.issues.map((i) => {
    const field = i.path.join('.');
    const label = labels[i.path[0]] || field;
    let message = i.message;
    if (i.code === 'invalid_type' && i.received === 'undefined') message = 'هذا الحقل مطلوب';
    else if (i.code === 'invalid_type' && i.expected === 'number') message = 'يجب إدخال رقم';
    else if (i.code === 'invalid_enum_value') message = `القيمة غير مسموحة (المسموح: ${i.options.join('، ')})`;
    else if (i.code === 'invalid_date') message = 'تاريخ غير صالح';
    else if (i.code === 'invalid_type') message = 'نوع القيمة غير صحيح';
    return { field, label, message };
  });
}

export const validate =
  (schema, source = 'body') =>
  (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      return next(new AppError('بيانات غير صحيحة', 400, { errors: formatZodError(result.error) }));
    }
    req[source] = result.data;
    next();
  };
