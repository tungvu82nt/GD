import express from 'express';
import { login, getMe, register } from '@/controllers/authController';
import { authenticate } from '@/middleware/auth';
import { loginValidation } from '@/utils/validation';

const router = express.Router();

// Public routes
router.post('/login', loginValidation, login);
router.post('/register', loginValidation, register);

// Protected routes
router.get('/me', authenticate, getMe);

export default router;