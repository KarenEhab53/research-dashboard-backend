import { z } from 'zod';

const email = z
  .string({ required_error: 'البريد الإلكتروني مطلوب' })
  .trim()
  .toLowerCase()
  .email('بريد إلكتروني غير صالح');

export const newPassword = z
  .string({ required_error: 'كلمة المرور مطلوبة' })
  .min(8, 'كلمة المرور يجب ألا تقل عن 8 أحرف')
  .max(72, 'كلمة المرور طويلة جداً')
  .regex(/[A-Za-z]/, 'يجب أن تحتوي على حرف واحد على الأقل')
  .regex(/\d/, 'يجب أن تحتوي على رقم واحد على الأقل');

export const loginSchema = z.object({
  email,
  password: z.string({ required_error: 'كلمة المرور مطلوبة' }).min(1, 'كلمة المرور مطلوبة'),
});

export const forgotPasswordSchema = z.object({ email });

export const verifyOtpSchema = z.object({
  email,
  otp: z.string().trim().regex(/^\d{6}$/, 'الرمز يتكون من 6 أرقام'),
});

export const resetPasswordSchema = z
  .object({
    resetToken: z.string().min(10, 'رمز إعادة التعيين مطلوب'),
    newPassword,
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'كلمتا المرور غير متطابقتين',
    path: ['confirmPassword'],
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'كلمة المرور الحالية مطلوبة'),
    newPassword,
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'كلمتا المرور غير متطابقتين',
    path: ['confirmPassword'],
  })
  .refine((d) => d.newPassword !== d.currentPassword, {
    message: 'كلمة المرور الجديدة يجب أن تختلف عن الحالية',
    path: ['newPassword'],
  });
