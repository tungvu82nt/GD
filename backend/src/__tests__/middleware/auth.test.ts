import { Request, Response, NextFunction } from 'express';
import { authenticate, requireRole } from '@/middleware/auth';
import { AuthRequest } from '@/types';
import { generateToken } from '@/utils/jwt';
import prisma from '@/config/database';

// Mock prisma
jest.mock('@/config/database', () => ({
  default: {
    user: {
      findUnique: jest.fn()
    }
  }
}));

const mockPrisma = prisma as jest.Mocked<typeof prisma>;

describe('Auth Middleware Tests', () => {
  let mockReq: Partial<AuthRequest>;
  let mockRes: Partial<Response>;
  let mockNext: NextFunction;

  beforeEach(() => {
    mockReq = {
      headers: {} as Record<string, string>,
      user: undefined
    };
    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
    mockNext = jest.fn();
    jest.clearAllMocks();
  });

  describe('authenticate middleware', () => {
    it('should reject request without token', async () => {
      await authenticate(mockReq as AuthRequest, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({
        error: 'Access token is required',
        message: 'Please provide a valid authentication token'
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should reject request with invalid token', async () => {
      (mockReq.headers as Record<string, string>).authorization = 'Bearer invalid-token';

      await authenticate(mockReq as AuthRequest, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({
        error: 'Invalid token',
        message: 'Authentication token is invalid or expired'
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should reject request with non-existent user', async () => {
      const token = generateToken({
        id: 'non-existent-id',
        name: 'Test User',
        phone: '0123456789',
        role: 'DRIVER'
      });

      (mockReq.headers as Record<string, string>).authorization = `Bearer ${token}`;
      (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      await authenticate(mockReq as AuthRequest, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({
        error: 'User not found',
        message: 'The user associated with this token no longer exists'
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should authenticate valid token and user', async () => {
      const userData = {
        id: 'valid-user-id',
        name: 'Test User',
        phone: '0123456789',
        role: 'DRIVER',
        current_lat: undefined,
        current_lng: undefined
      };

      const token = generateToken({
        id: 'valid-user-id',
        name: 'Test User',
        phone: '0123456789',
        role: 'DRIVER',
        current_lat: undefined,
        current_lng: undefined
      });

      mockReq.headers = { authorization: `Bearer ${token}` };
      (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(userData);

      await authenticate(mockReq as AuthRequest, mockRes as Response, mockNext);

      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: userData.id },
        select: {
          id: true,
          name: true,
          phone: true,
          role: true,
          current_lat: true,
          current_lng: true,
        }
      });
      expect(mockReq.user).toEqual(userData);
      expect(mockNext).toHaveBeenCalled();
    });
  });

  describe('requireRole middleware', () => {
    it('should reject unauthenticated request', async () => {
      const roleMiddleware = requireRole('admin');
      await roleMiddleware(mockReq as AuthRequest, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({
        error: 'Authentication required',
        message: 'Please login to access this resource'
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should reject user with insufficient permissions', async () => {
      mockReq.user = {
        id: 'user-id',
        phone: '0123456789',
        role: 'DRIVER'
      };

      const roleMiddleware = requireRole('admin');
      await roleMiddleware(mockReq as AuthRequest, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(403);
      expect(mockRes.json).toHaveBeenCalledWith({
        error: 'Insufficient permissions',
        message: 'You do not have permission to access this resource'
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should allow user with correct role', async () => {
      mockReq.user = {
        id: 'user-id',
        phone: '0123456789',
        role: 'ADMIN'
      };

      const roleMiddleware = requireRole('admin');
      await roleMiddleware(mockReq as AuthRequest, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(mockRes.status).not.toHaveBeenCalled();
    });

    it('should allow user with one of multiple allowed roles', async () => {
      mockReq.user = {
        id: 'user-id',
        phone: '0123456789',
        role: 'DRIVER'
      };

      const roleMiddleware = requireRole('admin', 'DRIVER', 'DISPATCHER');
      await roleMiddleware(mockReq as AuthRequest, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(mockRes.status).not.toHaveBeenCalled();
    });
  });
});
