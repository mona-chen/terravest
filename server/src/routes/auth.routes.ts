import { Router } from 'express';
import { register, login, logout, getMe, refresh, changePassword, verifyEmail, resendVerification, forgotPassword, resetPassword, updateMe } from '../controllers/auth.controller';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../middleware/asyncHandler';
import { registerSchema, loginSchema, refreshSchema, changePasswordSchema, emailOnlySchema, resetPasswordSchema, verifyEmailSchema } from '../validations/auth.validation';
import { authLimiter, emailLimiter } from '../middleware/rateLimit';

const router = Router();

router.post('/register', authLimiter, validate(registerSchema), asyncHandler(register));
router.post('/login', authLimiter, validate(loginSchema), asyncHandler(login));
router.post('/refresh', authLimiter, validate(refreshSchema), asyncHandler(refresh));
router.post('/logout', asyncHandler(logout));
router.get('/me', requireAuth, asyncHandler(getMe));
router.patch('/me', requireAuth, asyncHandler(updateMe));
router.post('/verify-email', authLimiter, validate(verifyEmailSchema), asyncHandler(verifyEmail));
router.post('/resend-verification', emailLimiter, validate(emailOnlySchema), asyncHandler(resendVerification));
router.post('/forgot-password', emailLimiter, validate(emailOnlySchema), asyncHandler(forgotPassword));
router.post('/reset-password', authLimiter, validate(resetPasswordSchema), asyncHandler(resetPassword));
router.post('/change-password', authLimiter, requireAuth, validate(changePasswordSchema), asyncHandler(changePassword));

export default router;
