import express from 'express';
import { uploadAndAnalyze, createOrderFromAnalysis, createBulkOrdersFromAnalysis, getAIOrders } from '@/controllers/aiOrderController';
import { authenticate } from '@/middleware/auth';
import { upload } from '@/middleware/upload';

const router = express.Router();

// All routes are protected
router.use(authenticate);

// Step 1: Upload image and analyze - returns analysis text WITHOUT creating order
router.post('/analyze', upload.single('image'), uploadAndAnalyze);

// Step 2: Create order from analyzed data (user reviews and confirms)
router.post('/create-order', createOrderFromAnalysis);

// Step 2 (Bulk): Create multiple orders from analyzed data list
router.post('/create-bulk-orders', createBulkOrdersFromAnalysis);

// Get all AI-created orders (optional)
router.get('/', getAIOrders);

export default router;
