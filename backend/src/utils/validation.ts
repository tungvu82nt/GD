import { body, param, ValidationChain } from 'express-validator';

// Login validation
export const loginValidation: ValidationChain[] = [
  body('username')
    .optional()
    .isString()
    .isLength({ min: 3, max: 50 })
    .withMessage('Username must be between 3-50 characters'),
  body('phone')
    .optional()
    .isString()
    .isLength({ min: 10, max: 15 })
    .withMessage('Phone number must be between 10-15 characters'),
  body('email')
    .optional()
    .isEmail()
    .withMessage('Valid email is required'),
  body('password')
    .isString()
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
];

// Order validation
export const orderValidation: ValidationChain[] = [
  body('customer_name')
    .notEmpty()
    .withMessage('Customer name is required'),
  body('customer_phone')
    .notEmpty()
    .isLength({ min: 10, max: 15 })
    .withMessage('Customer phone must be between 10-15 characters'),
  body('address')
    .notEmpty()
    .withMessage('Address is required'),
  body('latitude')
    .isFloat({ min: -90, max: 90 })
    .withMessage('Valid latitude is required'),
  body('longitude')
    .isFloat({ min: -180, max: 180 })
    .withMessage('Valid longitude is required'),
  body('amount')
    .isFloat({ min: 0 })
    .withMessage('Amount must be a positive number'),
  body('fee')
    .isFloat({ min: 0 })
    .withMessage('Fee must be a positive number'),
  body('type')
    .notEmpty()
    .withMessage('Order type is required'),
];

// Order status update validation
export const orderStatusValidation: ValidationChain[] = [
  param('id')
    .notEmpty()
    .withMessage('Order ID is required'),
  body('status')
    .isIn(['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'])
    .withMessage('Invalid order status'),
];

// Location update validation
export const locationUpdateValidation: ValidationChain[] = [
  body('latitude')
    .isFloat({ min: -90, max: 90 })
    .withMessage('Valid latitude is required'),
  body('longitude')
    .isFloat({ min: -180, max: 180 })
    .withMessage('Valid longitude is required'),
];

// Order ID parameter validation
export const orderIdValidation: ValidationChain[] = [
  param('id')
    .notEmpty()
    .withMessage('Order ID is required'),
];