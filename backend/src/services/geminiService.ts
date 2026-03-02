import { GoogleGenerativeAI } from '@google/generative-ai';
import { env } from '../env';

const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);

export interface GeminiVisionResponse {
  extracted_text?: string;
  raw_text?: string;
  raw_response: string;
}

/**
 * Trích xuất thông tin từ hình ảnh sử dụng Gemini AI (free tier)
 * @param base64Image - Ảnh base64
 * @param mimeType - MIME type của ảnh
 * @param customPrompt - Prompt tùy chọn (nếu không có thì dùng prompt OCR mặc định)
 * @returns Thông tin trích xuất được
 */
export async function extractImageWithGemini(
  base64Image: string,
  mimeType: string,
  customPrompt?: string
): Promise<GeminiVisionResponse> {
  try {
    console.log('[Gemini] Starting image extraction...');

    // Khởi tạo model Gemini với API version cấu hình được
    const model = genAI.getGenerativeModel({
      model: env.GEMINI_MODEL,
      apiVersion: process.env.GEMINI_API_VERSION || 'v1',
    });

    // Chuyển đổi base64 sang buffer
    const imageBuffer = Buffer.from(base64Image, 'base64');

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

    // Gọi Gemini API với hình ảnh
    const result = await model.generateContent([
      {
        inlineData: {
          data: imageBuffer.toString('base64'),
          mimeType: mimeType,
        },
      },
      prompt,
    ]);

    const geminiResponse = await result.response;
    const text = geminiResponse.text();

    console.log('[Gemini] Raw response:', text);

    // Trả về raw response để controller tự parse theo nhu cầu
    const visionResult: GeminiVisionResponse = {
      raw_response: text,
    };

    // Try parse để extract_text cho backward compatibility
    try {
      const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
      const parsed = JSON.parse(cleanText);
      
      // Nếu là response OCR (có raw_text/extracted_text)
      if (parsed.raw_text || parsed.extracted_text) {
        visionResult.raw_text = parsed.raw_text || text;
        visionResult.extracted_text = parsed.extracted_text || parsed.raw_text || text;
      }
    } catch (parseError) {
      // Nếu không parse được, để raw_response
      console.log('[Gemini] Response is not JSON, using raw text');
    }

    console.log('[Gemini] Extraction complete.');

    return visionResult;
  } catch (error: any) {
    console.error('[Gemini] Extraction error:', error.message);
    throw new Error(`Gemini extraction failed: ${error.message}`);
  }
}
