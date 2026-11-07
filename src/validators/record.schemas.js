import { z } from 'zod';

const isEmpty = (v) => v === '' || v === null || v === undefined;

function fieldSchema(field) {
  let base;
  let pre;

  switch (field.type) {
    case 'number':
      pre = (v) => (isEmpty(v) ? undefined : typeof v === 'string' ? Number(v.trim()) : v);
      base = z.number().min(0, 'يجب ألا تقل القيمة عن صفر');
      break;
    case 'year':
      pre = (v) => (isEmpty(v) ? undefined : typeof v === 'string' ? Number(v.trim()) : v);
      base = z.number().int('يجب إدخال سنة صحيحة').min(1900, 'سنة غير صالحة').max(2100, 'سنة غير صالحة');
      break;
    case 'date':
      pre = (v) => (isEmpty(v) ? undefined : v instanceof Date ? v : new Date(v));
      base = z.date();
      break;
    case 'enum':
      pre = (v) => (isEmpty(v) ? undefined : typeof v === 'string' ? v.trim() : v);
      base = z.enum(field.options);
      break;
    default: {
      const max = field.type === 'textarea' ? 5000 : 1000;
      pre = (v) => (isEmpty(v) ? undefined : typeof v === 'number' ? String(v) : typeof v === 'string' ? v.trim() : v);
      base = z.string().min(1).max(max, `الحد الأقصى ${max} حرف`);
    }
  }

  return z.preprocess(pre, field.required ? base : base.optional());
}

const cache = new Map();

// Builds (and caches) the zod schema that validates `data` for one category of one section.
export function getDataSchema(sectionSlug, category) {
  const key = `${sectionSlug}:${category.key}`;
  if (!cache.has(key)) {
    const shape = {};
    for (const f of category.fields) shape[f.key] = fieldSchema(f);
    cache.set(key, z.object(shape)); // unknown keys are stripped
  }
  return cache.get(key);
}

export const labelMap = (category) => Object.fromEntries(category.fields.map((f) => [f.key, f.label]));

const emptyToUndef = (v) => (v === '' || v === null ? undefined : v);
const optInt = (min, max) => z.preprocess(emptyToUndef, z.coerce.number().int().min(min).max(max).optional());
const optStr = z.preprocess(emptyToUndef, z.string().trim().max(200).optional());
const objectId = z.preprocess(emptyToUndef, z.string().regex(/^[0-9a-fA-F]{24}$/, 'معرّف غير صالح').optional());

export const recordBodySchema = z.object({
  category: z.string().trim().optional(),
  month: optInt(1, 12),
  year: optInt(2000, 2100),
  data: z.record(z.any(), { required_error: 'البيانات مطلوبة', invalid_type_error: 'البيانات مطلوبة' }),
});

export const listQuerySchema = z.object({
  category: optStr,
  month: optInt(1, 12),
  year: optInt(2000, 2100),
  search: optStr,
  page: z.preprocess(emptyToUndef, z.coerce.number().int().min(1).default(1)),
  limit: z.preprocess(emptyToUndef, z.coerce.number().int().min(1).max(100).default(10)),
});

export const adminSectionQuerySchema = z.object({
  category: optStr,
  month: optInt(1, 12),
  year: optInt(2000, 2100),
  userId: objectId,
  departmentId: objectId,
  search: optStr,
});

export const overviewQuerySchema = z.object({
  month: optInt(1, 12),
  year: optInt(2000, 2100),
  departmentId: objectId,
});

export const summaryQuerySchema = overviewQuerySchema;
