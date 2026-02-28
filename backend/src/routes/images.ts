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

const router = express.Router();

// All routes are protected
router.use(authenticate);

// Upload routes
router.post('/:id/images', orderIdValidation, uploadSingle, uploadImage);
router.post('/:id/images/multiple', orderIdValidation, uploadMultiple, uploadMultipleImages);

// Image management routes
router.get('/:id/images', orderIdValidation, getOrderImages);
router.delete('/:id/images/:imageId', deleteImage);

export default router;