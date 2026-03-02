import 'dotenv/config';
import jwt, { SignOptions } from 'jsonwebtoken';
import { AuthenticatedUser } from '@/types';

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET is not defined in environment variables');
}

export function generateToken(user: AuthenticatedUser): string {
  const payload = {
    id: user.id,
    phone: user.phone,
    role: user.role,
  };
  
  const options: SignOptions = {
    expiresIn: '7d' as const
  };
  
  return jwt.sign(payload, JWT_SECRET as string, options);
}

export function verifyToken(token: string): any {
  try {
    return jwt.verify(token, JWT_SECRET as string);
  } catch (error) {
    return null;
  }
}

export function extractTokenFromHeader(authHeader: string | undefined): string | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.substring(7);
}