import express from 'express';
import {
  uploadImage,
  uploadMultipleImages,
  deleteImage,
  getOrderImages
} from '@/controllers/imageController';
import { authenticate } from '@/middleware/auth';
import { uploadSingle, uploadMultiple } from '@/middleware/upload';
import { orderIdValidation } from '@/utils/validation';
import { uploadLimiter } from '@/middleware/rateLimiter';

const router = express.Router();

// All routes are protected
router.use(authenticate);

// Upload routes with rate limiting - AI analysis removed, using aiOrderController instead
router.post('/:id/images', uploadLimiter, orderIdValidation, uploadSingle, uploadImage);
router.post('/:id/images/multiple', uploadLimiter, orderIdValidation, uploadMultiple, uploadMultipleImages);

// Image management routes
router.get('/:id/images', orderIdValidation, getOrderImages);
router.delete('/:id/images/:imageId', deleteImage);

export default router;