import express from 'express';
import { login, getMe, register, updateProfile, changePassword } from '@/controllers/authController';
import { authenticate } from '@/middleware/auth';
import { loginValidation } from '@/utils/validation';
import { authLimiter } from '@/middleware/rateLimiter';

const router = express.Router();

// Public routes with strict rate limiting
router.post('/login', authLimiter, loginValidation, login);
router.post('/register', authLimiter, loginValidation, register);

// Protected routes
router.get('/me', authenticate, getMe);
router.put('/profile', authenticate, updateProfile);
router.put('/change-password', authenticate, changePassword);

export default router;