import { Router } from 'express';
import { analyzeOrderImage, createBulkOrders } from '@/controllers/aiOrderController';
import { authenticate } from '@/middleware/auth';
import { uploadSingle } from '@/middleware/upload';
import { uploadLimiter } from '@/middleware/rateLimiter';

const router = Router();

// All routes require authentication
router.use(authenticate);

/**
 * POST /api/ai-orders/analyze
 * Upload ảnh đơn hàng → AI (Gemini) phân tích → trả về dữ liệu trích xuất
 * Body: multipart/form-data với field 'image'
 */
router.post('/analyze', uploadLimiter, uploadSingle, analyzeOrderImage);

/**
 * POST /api/ai-orders/create-bulk-orders
 * Tạo nhiều đơn hàng từ dữ liệu AI đã phân tích
 * Body: { orders: [...], image_url?: string, image_analysis?: string }
 */
router.post('/create-bulk-orders', createBulkOrders);

export default router;
