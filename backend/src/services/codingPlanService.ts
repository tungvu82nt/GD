import axios from 'axios';
import { env } from '../env';

export interface CodingPlanResponse {
  extracted_text?: string;
  raw_text?: string;
  raw_response: string;
  model: string;
}

export type CodingPlanModel = 
  | 'qwen3.5-plus'
  | 'kimi-k2.5'
  | 'glm-5'
  | 'MiniMax-M2.5'
  | 'qwen3-max-2026-01-23'
  | 'qwen3-coder-next'
  | 'qwen3-coder-plus'
  | 'glm-4.7';

// Base URL cho Coding Plan API (OpenAI compatible)
const BASE_URL = 'https://coding-intl.dashscope.aliyuncs.com/v1';

interface MessageContent {
  type: string;
  text?: string;
  image_url?: { url: string };
}

interface Message {
  role: string;
  content: string | MessageContent[];
}

/**
 * Gọi API Coding Plan với model được chỉ định
 * @param model - Model AI sử dụng
 * @param messages - Mảng messages theo format OpenAI
 * @returns Response từ API
 */
async function callCodingPlanAPI(
  model: CodingPlanModel,
  messages: Message[]
): Promise<any> {
  const url = `${BASE_URL}/chat/completions`;
  
  const headers = {
    'Authorization': `Bearer ${env.CODING_PLAN_API_KEY}`,
    'Content-Type': 'application/json',
  };

  const payload = {
    model,
    messages,
    max_tokens: 2048,
    temperature: 0.5,
  };

  try {
    const response = await axios.post(url, payload, { headers, timeout: 60000 });
    return response.data;
  } catch (error: any) {
    console.error('[CodingPlan] API Error:', error.response?.data || error.message);
    throw new Error(`Coding Plan API error: ${error.response?.data?.message || error.message}`);
  }
}

/**
 * Trích xuất thông tin từ hình ảnh sử dụng Alibaba Cloud Coding Plan
 * @param base64Image - Ảnh base64
 * @param mimeType - MIME type của ảnh
 * @param model - Model AI sử dụng (default: qwen3.5-plus)
 * @param customPrompt - Prompt tùy chọn
 * @returns Thông tin trích xuất được
 */
export async function extractImageWithCodingPlan(
  base64Image: string,
  mimeType: string,
  model: CodingPlanModel = 'qwen3.5-plus',
  customPrompt?: string
): Promise<CodingPlanResponse> {
  try {
    console.log(`[CodingPlan] Using model: ${model}`);
    console.log('[CodingPlan] Starting image extraction...');

    // Chuyển đổi base64 sang data URL
    const dataUrl = `data:${mimeType};base64,${base64Image}`;

    // Sử dụng custom prompt nếu có, ngược lại dùng prompt OCR mặc định
    const prompt = customPrompt || `
Đọc và trích xuất TOÀN BỘ văn bản có trong hình ảnh này.

Yêu cầu:
1. Chỉ trích xuất văn bản thô từ ảnh (OCR)
2. KHÔNG phân tích, KHÔNG tổ chức, KHÔNG suy diễn
3. Trả về 2 trường:
   - "raw_text": Văn bản thô exactly như đọc được từ ảnh
   - "extracted_text": Văn bản đã làm sạch (xóa ký tự đặc biệt, xuống dòng thừa)

Trả về kết quả dưới dạng JSON thuần túy, không markdown, không giải thích:
{
  "raw_text": "văn bản thô từ OCR",
  "extracted_text": "văn bản đã làm sạch"
}

Lưu ý: Nhiệm vụ của bạn là OCR - KHÔNG phải phân tích đơn hàng.
`;

    // Gọi Coding Plan API với hình ảnh
    const result = await callCodingPlanAPI(model, [
      {
        role: 'user',
        content: [
          {
            type: 'image_url',
            image_url: { url: dataUrl },
          },
          {
            type: 'text',
            text: prompt,
          },
        ],
      },
    ]);

    const content = result.choices?.[0]?.message?.content || '';
    console.log('[CodingPlan] Raw response:', content);

    const visionResult: CodingPlanResponse = {
      raw_response: content,
      model,
    };

    // Try parse để extract_text cho backward compatibility
    try {
      const cleanText = content.replace(/```json/g, '').replace(/```/g, '').trim();
      const parsed = JSON.parse(cleanText);
      
      if (parsed.raw_text || parsed.extracted_text) {
        visionResult.raw_text = parsed.raw_text || content;
        visionResult.extracted_text = parsed.extracted_text || parsed.raw_text || content;
      }
    } catch (parseError) {
      console.log('[CodingPlan] Response is not JSON, using raw text');
      visionResult.raw_text = content;
    }

    console.log('[CodingPlan] Extraction complete.');

    return visionResult;
  } catch (error: any) {
    console.error('[CodingPlan] Extraction error:', error.message);
    throw new Error(`Coding Plan extraction failed: ${error.message}`);
  }
}

/**
 * Phân tích đơn hàng từ hình ảnh sử dụng Coding Plan
 * @param base64Image - Ảnh base64
 * @param mimeType - MIME type
 * @param model - Model AI sử dụng
 * @returns Dữ liệu đơn hàng đã phân tích
 */
export async function analyzeOrderWithCodingPlan(
  base64Image: string,
  mimeType: string,
  model: CodingPlanModel = 'qwen3.5-plus'
): Promise<any> {
  try {
    console.log(`[CodingPlan] Analyzing order with model: ${model}`);

    const dataUrl = `data:${mimeType};base64,${base64Image}`;

    const analysisPrompt = `
Phân tích hình ảnh này và trích xuất thông tin đơn hàng.

Trả về kết quả dưới dạng JSON với cấu trúc sau:
{
  "analysis": "Mô tả ngắn gọn về nội dung hình ảnh",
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
8. Chỉ trả về JSON thuần túy, không markdown, không giải thích thêm
`;

    const result = await callCodingPlanAPI(model, [
      {
        role: 'user',
        content: [
          {
            type: 'image_url',
            image_url: { url: dataUrl },
          },
          {
            type: 'text',
            text: analysisPrompt,
          },
        ],
      },
    ]);

    const content = result.choices?.[0]?.message?.content || '';
    console.log('[CodingPlan] Analysis response:', content);

    return {
      raw_response: content,
      model,
    };
  } catch (error: any) {
    console.error('[CodingPlan] Analysis error:', error.message);
    throw new Error(`Coding Plan analysis failed: ${error.message}`);
  }
}

/**
 * Test kết nối với Coding Plan API
 * @param model - Model để test
 * @returns Boolean cho biết API có hoạt động không
 */
export async function testCodingPlanConnection(model: CodingPlanModel = 'qwen3.5-plus'): Promise<boolean> {
  try {
    const result = await callCodingPlanAPI(model, [
      {
        role: 'user',
        content: 'Reply with just "OK" if you can read this.',
      },
    ]);

    const content = result.choices?.[0]?.message?.content || '';
    console.log(`[CodingPlan] Test successful with model ${model}:`, content);
    return true;
  } catch (error: any) {
    console.error(`[CodingPlan] Test failed with model ${model}:`, error.message);
    return false;
  }
}
