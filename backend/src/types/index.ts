import { Request } from 'express';
import { JwtPayload } from 'jsonwebtoken';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    phone: string;
    role: string;
  };
}

export interface AuthenticatedUser {
  id: string;
  name: string;
  phone: string;
  role: 'DRIVER' | 'ADMIN';
  current_lat?: number;
  current_lng?: number;
}

export interface LocationUpdate {
  lat: number;
  lng: number;
  timestamp: Date;
}

export interface OrderUpdate {
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  updated_at: Date;
}

export interface ImageAnalysis {
  analysis: string;
  tags?: string[];
  confidence?: number;
  processed_at: Date;
}