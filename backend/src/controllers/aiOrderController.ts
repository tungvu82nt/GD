import { Response } from 'express';
import { AuthRequest } from '@/types';
import prisma from '@/config/database';
import { OrderStatus } from '@prisma/client';
import { extractImageWithGemini } from '@/services/geminiService';
import { extractImageWithCodingPlan, analyzeOrderWithCodingPlan, CodingPlanModel } from '@/services/codingPlanService';
import { env } from '../env';

// ─────────────────────────────────────────────────────────────────────────────
// Config - Hỗ trợ đa AI Provider (Gemini + Coding Plan)
// ─────────────────────────────────────────────────────────────────────────────
// Gemini: Trích xuất text từ ảnh (free tier) + Phân tích dữ liệu
// Coding Plan: 8 models Alibaba Cloud (Qwen, Kimi, GLM, MiniMax)
// ─────────────────────────────────────────────────────────────────────────────

// Log config khi khởi động
const AI_PROVIDER = process.env.AI_PROVIDER || 'gemini'; // 'gemini' | 'codingplan'
const CODING_PLAN_MODEL = env.CODING_PLAN_MODEL as CodingPlanModel || 'qwen3.5-plus';

console.log(`[AI Config] Architecture: Multi-Provider Support`);
console.log(`[AI Config] Default Provider: ${AI_PROVIDER}`);
console.log(`[AI Config] Gemini Model: ${env.GEMINI_MODEL}`);
console.log(`[AI Config] Coding Plan Model: ${CODING_PLAN_MODEL}`);
console.log(`[AI Config] Available Coding Plan Models: qwen3.5-plus, kimi-k2.5, glm-5, MiniMax-M2.5, qwen3-max-2026-01-23, qwen3-coder-next, qwen3-coder-plus, glm-4.7`);

interface ExtractedOrderData {
    customer_name?: string;
    customer_phone?: string;
    address?: string;
    order_type?: string;
    amount?: number;
    notes?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Helper: Parse JSON từ response AI (xử lý markdown code block)
// ─────────────────────────────────────────────────────────────────────────────
function parseAIResponse(text: string): { analysis: string; extracted_data: ExtractedOrderData[] } {
    try {
        const cleaned = text
            .replace(/```json\s*/gi, '')
            .replace(/```\s*/gi, '')
            .trim();
        const parsed = JSON.parse(cleaned);
        return {
            analysis: parsed.analysis || 'Đã phân tích xong',
            extracted_data: parsed.orders || [],
        };
    } catch {
        return {
            analysis: text || 'Không thể phân tích hình ảnh',
            extracted_data: [],
        };
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// Multi-Provider: Làm TẤT CẢ - OCR + Phân tích dữ liệu
// Hỗ trợ cả Gemini và Coding Plan
// ─────────────────────────────────────────────────────────────────────────────
async function analyzeImageWithAI(
    base64Data: string,
    mimeType: string
): Promise<{ analysis: string; extracted_data: ExtractedOrderData[]; provider: string }> {
    try {
        // Kiểm tra provider được cấu hình
        const provider = process.env.AI_PROVIDER || 'gemini';
        
        if (provider === 'codingplan') {
            // Sử dụng Coding Plan
            console.log(`[AI Orders] Using Coding Plan (${CODING_PLAN_MODEL}) for OCR and analysis...`);
            
            // Coding Plan prompt - yêu cầu trích xuất VÀ phân tích trong 1 lần
            const CODING_PLAN_PROMPT = `Bạn là trợ lý AI chuyên phân tích đơn hàng logistics.

Nhiệm vụ: Xem hình ảnh, trích xuất thông tin và tổ chức thành dữ liệu có cấu trúc.

Output: JSON với cấu trúc sau:

{
  "analysis": "Mô tả ngắn gọn về dữ liệu đã phân tích",
  "orders": [
    {
      "customer_name": "Tên khách hàng",
      "customer_phone": "Số điện thoại (format: 0xxxxxxxxx)",
      "address": "Địa chỉ giao hàng đầy đủ",
      "order_type": "Loại hàng hóa (Hỏa Tốc, Tiet Kiem, Tieu Chuan, etc.)",
      "amount": 0,
      "notes": "Ghi chú thêm nếu có"
    }
  ]
}

Quy tắc:
1. Đọc và hiểu nội dung từ hình ảnh
2. Xác định và trích xuất thông tin khách hàng
3. Chuẩn hóa số điện thoại thành format 0xxxxxxxxx
4. Xác định loại hàng hóa
5. amount là số tiền thu hộ (COD) bằng VND, không có thì để 0
6. Nếu có nhiều đơn hàng, liệt kê tất cả vào mảng orders
7. Không có thông tin thì trả về orders rỗng []
8. Chỉ trả về JSON thuần túy, không markdown, không giải thích thêm`;

            const codingPlanResult = await extractImageWithCodingPlan(
                base64Data, 
                mimeType, 
                CODING_PLAN_MODEL,
                CODING_PLAN_PROMPT
            );
            
            const extractedText = codingPlanResult.raw_response || codingPlanResult.extracted_text || codingPlanResult.raw_text || '';
            console.log(`[AI Orders] Coding Plan processed image`);
            console.log(`[AI Orders] Extracted text length: ${extractedText.length}`);
            
            if (!extractedText || extractedText.trim().length === 0) {
                console.error('[AI Orders] No text extracted from image');
                return {
                    analysis: 'Không thể trích xuất thông tin từ hình ảnh',
                    extracted_data: [],
                    provider: 'codingplan',
                };
            }
            
            let parsed: { analysis: string; orders: ExtractedOrderData[] };
            try {
                const cleaned = extractedText
                    .replace(/```json\s*/gi, '')
                    .replace(/```\s*/gi, '')
                    .trim();
                
                console.log('[AI Orders] Cleaned JSON:', cleaned.substring(0, 200) + '...');
                parsed = JSON.parse(cleaned);
            } catch (parseError: any) {
                console.error('[AI Orders] JSON parse error:', parseError.message);
                console.error('[AI Orders] Raw extracted text:', extractedText.substring(0, 500));
                return {
                    analysis: 'Không thể phân tích hình ảnh - Lỗi định dạng JSON',
                    extracted_data: [],
                    provider: 'codingplan',
                };
            }
            
            return {
                analysis: parsed.analysis || 'Đã phân tích xong',
                extracted_data: parsed.orders || [],
                provider: 'codingplan',
            };
        } else {
            // Sử dụng Gemini (mặc định)
            console.log('[AI Orders] Using Gemini for OCR and analysis...');
            
            const GEMINI_ANALYSIS_PROMPT = `Bạn là trợ lý AI chuyên phân tích đơn hàng logistics.

Nhiệm vụ: Xem hình ảnh, trích xuất thông tin và tổ chức thành dữ liệu có cấu trúc.

Output: JSON với cấu trúc sau:

{
  "analysis": "Mô tả ngắn gọn về dữ liệu đã phân tích",
  "orders": [
    {
      "customer_name": "Tên khách hàng",
      "customer_phone": "Số điện thoại (format: 0xxxxxxxxx)",
      "address": "Địa chỉ giao hàng đầy đủ",
      "order_type": "Loại hàng hóa (Hỏa Tốc, Tiet Kiem, Tieu Chuan, etc.)",
      "amount": 0,
      "notes": "Ghi chú thêm nếu có"
    }
  ]
}

Quy tắc:
1. Đọc và hiểu nội dung từ hình ảnh
2. Xác định và trích xuất thông tin khách hàng
3. Chuẩn hóa số điện thoại thành format 0xxxxxxxxx
4. Xác định loại hàng hóa
5. amount là số tiền thu hộ (COD) bằng VND, không có thì để 0
6. Nếu có nhiều đơn hàng, liệt kê tất cả vào mảng orders
7. Không có thông tin thì trả về orders rỗng []
8. Chỉ trả về JSON thuần túy, không markdown, không giải thích thêm`;

            const geminiResult = await extractImageWithGemini(base64Data, mimeType, GEMINI_ANALYSIS_PROMPT);
            
            const extractedText = geminiResult.raw_response || geminiResult.extracted_text || geminiResult.raw_text || '';
            console.log(`[AI Orders] Gemini processed image`);
            console.log(`[AI Orders] Extracted text length: ${extractedText.length}`);
            
            if (!extractedText || extractedText.trim().length === 0) {
                console.error('[AI Orders] No text extracted from image');
                return {
                    analysis: 'Không thể trích xuất thông tin từ hình ảnh',
                    extracted_data: [],
                    provider: 'gemini',
                };
            }
            
            let parsed: { analysis: string; orders: ExtractedOrderData[] };
            try {
                const cleaned = extractedText
                    .replace(/```json\s*/gi, '')
                    .replace(/```\s*/gi, '')
                    .trim();
                
                console.log('[AI Orders] Cleaned JSON:', cleaned.substring(0, 200) + '...');
                parsed = JSON.parse(cleaned);
            } catch (parseError: any) {
                console.error('[AI Orders] JSON parse error:', parseError.message);
                console.error('[AI Orders] Raw extracted text:', extractedText.substring(0, 500));
                return {
                    analysis: 'Không thể phân tích hình ảnh - Lỗi định dạng JSON',
                    extracted_data: [],
                    provider: 'gemini',
                };
            }
            
            return {
                analysis: parsed.analysis || 'Đã phân tích xong',
                extracted_data: parsed.orders || [],
                provider: 'gemini',
            };
        }
    } catch (error: any) {
        console.error('[AI Orders] Analysis error:', error.message);
        throw error;
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/ai-orders/analyze
// Upload ảnh → AI phân tích → trả về dữ liệu trích xuất
// ─────────────────────────────────────────────────────────────────────────────
export const analyzeOrderImage = async (req: AuthRequest, res: Response) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                error: 'No image provided',
                message: 'Vui lòng tải lên một hình ảnh',
            });
        }

        const { buffer, mimetype, originalname } = req.file;
        const base64Data = buffer.toString('base64');

        // Phân tích ảnh với AI provider được cấu hình
        const { analysis, extracted_data, provider } = await analyzeImageWithAI(base64Data, mimetype);

        console.log(`[AI Orders] Analysis done via ${provider}, extracted ${extracted_data.length} orders`);

        return res.json({
            success: true,
            message: 'Phân tích hình ảnh thành công',
            data: {
                image: {
                    url: null,
                    original_name: originalname,
                },
                ai_analysis: {
                    provider,
                    model: process.env.GEMINI_MODEL || 'gemini-2.5-flash-lite',
                    analysis,
                    analyzed_at: new Date().toISOString(),
                },
                extracted_data,
            },
        });
    } catch (error: any) {
        console.error('[AI Orders] analyzeOrderImage error:', error);
        return res.status(500).json({
            error: 'Analysis failed',
            message: error?.message || 'Không thể phân tích hình ảnh. Vui lòng thử lại.',
        });
    }
};

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/ai-orders/create-bulk-orders
// Nhận danh sách đơn hàng → tạo hàng loạt vào DB
// ─────────────────────────────────────────────────────────────────────────────
export const createBulkOrders = async (req: AuthRequest, res: Response) => {
    try {
        const { orders, image_url, image_analysis } = req.body;

        if (!orders || !Array.isArray(orders) || orders.length === 0) {
            return res.status(400).json({
                error: 'Invalid payload',
                message: 'Danh sách đơn hàng không hợp lệ hoặc rỗng',
            });
        }

        const driverId = req.user?.id;

        // Tạo tất cả đơn hàng trong một transaction
        const createdOrders = await prisma.$transaction(
            orders.map((orderData: any) =>
                prisma.order.create({
                    data: {
                        customer_name: orderData.customer_name || 'Khách hàng',
                        customer_phone: orderData.customer_phone || '0900000000',
                        address: orderData.address || 'Chưa xác định',
                        latitude: orderData.latitude ?? 10.8231,
                        longitude: orderData.longitude ?? 106.6297,
                        type: orderData.order_type || 'Hỏa Tốc',
                        amount: orderData.amount ?? 0,
                        fee: orderData.fee ?? 30000,
                        note: orderData.notes || (image_analysis ? `AI: ${image_analysis.substring(0, 200)}` : null),
                        status: OrderStatus.PENDING,
                        driver_id: driverId || null,
                    },
                })
            )
        );

        return res.status(201).json({
            success: true,
            message: `Đã tạo thành công ${createdOrders.length} đơn hàng`,
            data: {
                orders: createdOrders,
                total_created: createdOrders.length,
                source_image: image_url || null,
            },
        });
    } catch (error: any) {
        console.error('[AI Orders] createBulkOrders error:', error);
        return res.status(500).json({
            error: 'Create failed',
            message: error?.message || 'Không thể tạo đơn hàng. Vui lòng thử lại.',
        });
    }
};
