import { z } from 'zod';

export const objectIdStr = z.string().regex(/^[0-9a-fA-F]{24}$/, 'معرّف غير صالح');

export const createDepartmentSchema = z.object({
  name: z.string({ required_error: 'اسم القسم مطلوب' }).trim().min(2).max(150),
  nameAr: z.preprocess((v) => (v === '' ? undefined : v), z.string().trim().max(150).optional()),
  code: z.string({ required_error: 'كود القسم مطلوب' }).trim().min(2).max(20).regex(/^[A-Za-z0-9_-]+$/, 'الكود حروف إنجليزية وأرقام فقط'),
});

export const updateDepartmentSchema = z
  .object({
    name: z.string().trim().min(2).max(150).optional(),
    nameAr: z.string().trim().max(150).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'لا توجد بيانات للتعديل' });
