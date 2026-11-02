import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  changePassword,
  forgotPassword,
  login,
  me,
  resetPassword,
  verifyOtp,
} from '../controllers/auth.controller.js';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  verifyOtpSchema,
} from '../validators/auth.schemas.js';

const limiter = (max) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => env.nodeEnv === 'test',
    message: { success: false, message: 'محاولات كثيرة، حاول مرة أخرى بعد قليل' },
  });

const router = Router();

router.post('/login', limiter(30), validate(loginSchema), login);
router.post('/forgot-password', limiter(10), validate(forgotPasswordSchema), forgotPassword);
router.post('/verify-otp', limiter(20), validate(verifyOtpSchema), verifyOtp);
router.post('/reset-password', limiter(10), validate(resetPasswordSchema), resetPassword);

router.get('/me', protect, me);
router.post('/change-password', protect, validate(changePasswordSchema), changePassword);

export default router;
