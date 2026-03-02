import { Request, Response } from 'express';
import { validationResult } from 'express-validator';
import { AuthRequest } from '@/types';
import { hashPassword, comparePassword } from '@/utils/password';
import { generateToken } from '@/utils/jwt';
import { createAppError } from '@/middleware/errorHandler';
import prisma from '@/config/database';

export const login = async (req: Request, res: Response) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { username, phone, email, password } = req.body;

    // Find user by username, phone, or email
    let user;
    if (username) {
      user = await prisma.user.findUnique({
        where: { username }
      });
    } else if (phone) {
      user = await prisma.user.findUnique({
        where: { phone }
      });
    } else if (email) {
      user = await prisma.user.findUnique({
        where: { phone: email.toLowerCase() }
      });
    }

    if (!user) {
      return res.status(401).json({
        error: 'Invalid credentials',
        message: 'Username or password is incorrect'
      });
    }

    // Compare passwords
    const isPasswordValid = await comparePassword(password, user.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({
        error: 'Invalid credentials',
        message: 'Username or password is incorrect'
      });
    }

    // Generate JWT token
    const token = generateToken({
      id: user.id,
      name: user.name,
      phone: user.phone,
      role: user.role,
      current_lat: user.current_lat || undefined,
      current_lng: user.current_lng || undefined,
    });

    // Return user info and token
    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: user.id,
          name: user.name,
          phone: user.phone,
          role: user.role,
          current_lat: user.current_lat,
          current_lng: user.current_lng,
        },
        token
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'An error occurred during login'
    });
  }
};

export const getMe = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        error: 'Not authenticated',
        message: 'Please login to access this resource'
      });
    }

    // Get fresh user data from database
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        name: true,
        phone: true,
        role: true,
        current_lat: true,
        current_lng: true,
        created_at: true,
        updated_at: true,
      }
    });

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        message: 'The user no longer exists'
      });
    }

    res.json({
      success: true,
      data: { user }
    });
  } catch (error) {
    console.error('GetMe error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'An error occurred while fetching user data'
    });
  }
};

export const register = async (req: Request, res: Response) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { name, username, phone, password, role = 'DRIVER' } = req.body;

    // Check if user already exists by phone or username
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { phone },
          username ? { username } : { id: '' }
        ]
      }
    });

    if (existingUser) {
      return res.status(409).json({
        error: 'User already exists',
        message: 'A user with this phone number or username already exists'
      });
    }

    // Hash password
    const passwordHash = await hashPassword(password);

    // Create user
    const user = await prisma.user.create({
      data: {
        name,
        username: username || `user_${phone}`,
        phone,
        password_hash: passwordHash,
        role: role.toUpperCase(),
      },
      select: {
        id: true,
        name: true,
        username: true,
        phone: true,
        role: true,
        created_at: true,
      }
    });

    // Generate JWT token
    const token = generateToken({
      id: user.id,
      name: user.name,
      phone: user.phone,
      role: user.role,
    });

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: {
        user,
        token
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'An error occurred during registration'
    });
  }
};

export const updateProfile = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const { name, phone } = req.body;

    // Check if phone belongs to another user
    if (phone) {
      const existingUser = await prisma.user.findFirst({
        where: { phone, id: { not: req.user.id } }
      });
      if (existingUser) {
        return res.status(409).json({ error: 'Phone number already in use' });
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id: req.user.id },
      data: { name, phone },
      select: {
        id: true,
        name: true,
        username: true,
        phone: true,
        role: true,
      }
    });

    res.json({ success: true, message: 'Profile updated successfully', data: { user: updatedUser } });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const changePassword = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const { oldPassword, newPassword } = req.body;

    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const isPasswordValid = await comparePassword(oldPassword, user.password_hash);
    if (!isPasswordValid) {
      return res.status(400).json({ error: 'Incorrect old password' });
    }

    const passwordHash = await hashPassword(newPassword);
    await prisma.user.update({
      where: { id: req.user.id },
      data: { password_hash: passwordHash }
    });

    res.json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};