import { Request, Response, NextFunction } from 'express';
import { MulterError } from 'multer';

export interface AppError extends Error {
  statusCode?: number;
  isOperational?: boolean;
}

// Custom error handler for multer errors
export function handleMulterError(
  error: any,
  req: Request,
  res: Response,
  next: NextFunction
) {
  if (error instanceof MulterError) {
    // Multer specific errors
    let message = 'Upload error';
    let statusCode = 400;

    switch (error.code) {
      case 'LIMIT_FILE_SIZE':
        message = 'File quá lớn (tối đa 10MB)';
        break;
      case 'LIMIT_FILE_COUNT':
        message = 'Quá nhiều file (tối đa 5 files)';
        break;
      case 'LIMIT_UNEXPECTED_FILE':
        message = 'File không hợp lệ';
        break;
      default:
        message = error.message;
    }

    return res.status(statusCode).json({
      error: message,
      code: error.code
    });
  }

  // Pass non-multer errors to next handler
  next(error);
}

export function errorHandler(
  error: AppError,
  req: Request,
  res: Response,
  next: NextFunction
) {
  const statusCode = error.statusCode || 500;
  const isOperational = error.isOperational || false;

  // Log error for debugging
  console.error('Error:', {
    message: error.message,
    stack: error.stack,
    statusCode,
    isOperational,
    url: req.url,
    method: req.method,
    timestamp: new Date().toISOString(),
  });

  // Send appropriate error response
  if (isOperational) {
    res.status(statusCode).json({
      error: error.message,
      ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
    });
  } else {
    // Don't leak internal server errors in production
    res.status(statusCode).json({
      error: statusCode === 500 ? 'Internal server error' : error.message,
    });
  }
}

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({
    error: 'Route not found',
    message: `Cannot ${req.method} ${req.url}`,
  });
}

export function createAppError(message: string, statusCode: number = 500): AppError {
  const error = new Error(message) as AppError;
  error.statusCode = statusCode;
  error.isOperational = true;
  return error;
}