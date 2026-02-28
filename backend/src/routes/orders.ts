import express from 'express';
import {
  getOrders,
  getOrderById,
  updateOrderStatus,
  createOrder,
  updateLocation
} from '@/controllers/orderController';
import { authenticate, requireRole } from '@/middleware/auth';
import {
  orderValidation,
  orderStatusValidation,
  locationUpdateValidation
} from '@/utils/validation';

const router = express.Router();

// All routes are protected
router.use(authenticate);

// Order CRUD routes
router.get('/', getOrders);
router.get('/:id', getOrderById);
router.post('/', requireRole('ADMIN'), orderValidation, createOrder);
router.patch('/:id/status', orderStatusValidation, updateOrderStatus);

// Location update route
router.post('/location/update', locationUpdateValidation, updateLocation);

export default router;