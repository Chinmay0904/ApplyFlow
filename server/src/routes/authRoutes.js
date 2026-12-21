import { Router } from 'express';
import {
  authProviders,
  changePassword,
  deleteAccount,
  forgotPassword,
  getMe,
  googleCallback,
  googleStart,
  login,
  logout,
  logoutAll,
  register,
  updateProfile,
} from '../controllers/authController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from '../validators/authValidators.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.post('/register', authLimiter, validate(registerSchema), asyncHandler(register));
router.post('/login', authLimiter, validate(loginSchema), asyncHandler(login));
router.post('/logout', asyncHandler(logout));
router.post('/logout-all', authMiddleware, asyncHandler(logoutAll));
router.get('/me', authMiddleware, asyncHandler(getMe));
router.post('/forgot-password', authLimiter, validate(forgotPasswordSchema), asyncHandler(forgotPassword));
router.get('/providers', asyncHandler(authProviders));
router.get('/google', asyncHandler(googleStart));
router.get('/google/callback', asyncHandler(googleCallback));
router.patch('/profile', authMiddleware, validate(updateProfileSchema), asyncHandler(updateProfile));
router.post(
  '/change-password',
  authMiddleware,
  authLimiter,
  validate(changePasswordSchema),
  asyncHandler(changePassword)
);
router.delete('/account', authMiddleware, asyncHandler(deleteAccount));

export default router;
