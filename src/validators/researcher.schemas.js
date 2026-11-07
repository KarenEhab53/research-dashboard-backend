import { z } from 'zod';
import { objectIdStr } from './department.schemas.js';

const email = z.string({ required_error: 'البريد الإلكتروني مطلوب' }).trim().toLowerCase().email('بريد إلكتروني غير صالح');
const emptyToUndef = (v) => (v === '' || v === null ? undefined : v);

export const createResearcherSchema = z.object({
  name: z.string({ required_error: 'الاسم مطلوب' }).trim().min(2, 'الاسم قصير جداً').max(120),
  email,
  jobTitle: z.preprocess(emptyToUndef, z.string().trim().max(120).optional()),
  departmentId: objectIdStr,
});

export const updateResearcherSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    email: email.optional(),
    departmentId: objectIdStr.optional(),
    jobTitle: z.preprocess(emptyToUndef, z.string().trim().max(120).optional()),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'لا توجد بيانات للتعديل' });

export const statusSchema = z.object({ isActive: z.boolean({ required_error: 'الحالة مطلوبة', invalid_type_error: 'الحالة مطلوبة' }) });

export const researchersQuerySchema = z.object({
  search: z.preprocess(emptyToUndef, z.string().trim().max(100).optional()),
  status: z.preprocess(emptyToUndef, z.enum(['active', 'inactive']).optional()),
  departmentId: z.preprocess(emptyToUndef, objectIdStr.optional()),
  page: z.preprocess(emptyToUndef, z.coerce.number().int().min(1).default(1)),
  limit: z.preprocess(emptyToUndef, z.coerce.number().int().min(1).max(100).default(10)),
});
