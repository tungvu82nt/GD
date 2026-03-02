import { Response } from 'express';
import { AuthRequest } from '@/types';
import prisma from '@/config/database';
import cloudinary from '@/config/cloudinary';
import { callDoubaoVision, callDoubaoChat } from '@/utils/doubaoAI';

interface ExtractedOrderData {
  customer_name: string;
  customer_phone: string;
  address: string;
  latitude: number;
  longitude: number;
  order_type: string;
  amount: number;
  notes?: string;
}

/**
 * Extract order information from AI analysis using LLM
 */
async function extractOrderDataFromAI(analysis: string): Promise<ExtractedOrderData[]> {
  const prompt = `Từ phân tích sau, trích xuất thông tin TẤT CẢ các đơn hàng có trong văn bản thành một mảng JSON (JSON Array):

${analysis}

Trả về một MẢNG JSON (JSON Array) chứa các object với các fields sau cho MỖI đơn hàng:
- customer_name: string (tên khách hàng)
- customer_phone: string (số điện thoại)
- address: string (địa chỉ)
- order_type: string (loại hàng)
- amount: number (giá tiền, chỉ lấy phần số)
- latitude: number (vĩ độ)
- longitude: number (kinh độ)
- notes: string (ghi chú, số lượng, optional)

Dùng giá trị mặc định nếu không có thông tin trong từng đơn:
- customer_name: "Khách hàng"
- customer_phone: "0900000000"
- address: "Chưa xác định"
- order_type: "Hàng hóa chung"
- amount: 50000
- latitude: 10.8231
- longitude: 106.6297

LƯU Ý QUAN TRỌNG: 
1. Tách TỪNG người/đơn hàng thành 1 phần tử trong mảng. Nếu danh sách có 10 người, mảng phải có 10 objects.
2. Bạn LÀ MỘT API. BẠN PHẢI TRẢ VỀ CHÍNH XÁC MỘT JSON ARRAY. TUYỆT ĐỐI KHÔNG TRẢ VỀ DẠNG BẢNG (TABLE) HAY TEXT THÔNG THƯỜNG.
3. CHỈ TRẢ VỀ JSON ARRAY BẮT ĐẦU BẰNG DẤU [ VÀ KẾT THÚC BẰNG DẤU ], KHÔNG MARKDOWN, KHÔNG GIẢI THÍCH.`;

  const defaultData: ExtractedOrderData = {
    customer_name: "Khách hàng",
    customer_phone: "0900000000",
    address: "Chưa xác định",
    latitude: 10.8231,
    longitude: 106.6297,
    order_type: "Hàng hóa chung",
    amount: 50000,
  };

  try {
    const response = await callDoubaoChat([
      { role: 'system', content: 'Bạn là một API chuyên phân tích dữ liệu và chỉ trả về JSON hợp lệ. KHÔNG dùng markdown, KHÔNG dạng bảng.' },
      { role: 'user', content: prompt }
    ], { max_tokens: 4000, temperature: 0.1 });

    let rawContent = response.choices[0]?.message?.content || '{}';
    let content: string = typeof rawContent === 'string' ? rawContent : JSON.stringify(rawContent);

    console.log('Raw AI response:', content.substring(0, 500));

    // Clean up the response - remove markdown code blocks and any text outside JSON
    content = content.replace(/```json/g, '').replace(/```/g, '').trim();

    console.log('Cleaned content:', content.substring(0, 300));

    // Check if content starts with [ (array) or try to find it
    console.log('Trying to extract JSON...');
    let jsonStr = content;

    if (content.indexOf('[') !== -1 && content.lastIndexOf(']') !== -1) {
      jsonStr = content.substring(content.indexOf('['), content.lastIndexOf(']') + 1);
    } else if (content.indexOf('{') !== -1 && content.lastIndexOf('}') !== -1) {
      jsonStr = content.substring(content.indexOf('{'), content.lastIndexOf('}') + 1);
    }

    console.log('Extracted JSON candidate length:', jsonStr.length);

    const parsed = JSON.parse(jsonStr);

    // Ensure we always return an array
    const extractedArray = Array.isArray(parsed) ? parsed : [parsed];

    console.log(`Extracted ${extractedArray.length} items from AI`);

    // Merge each item with defaults to ensure all fields exist
    const mergedDataArray = extractedArray.map(item => ({
      ...defaultData,
      ...item,
      // Đảm bảo amount luôn là số
      amount: typeof item.amount === 'string' ? parseInt(item.amount.replace(/[^0-9]/g, ''), 10) || 50000 : (item.amount || 50000)
    }));

    console.log('Final merged data array:', mergedDataArray);

    return mergedDataArray;
  } catch (error) {
    console.error('Error extracting order data from AI:', error);
    console.error('Failed to parse AI response. Returning array with default data.');
    return [defaultData];
  }
}

/**
 * Upload image and analyze - return analysis as text WITHOUT creating order
 */
export const uploadAndAnalyze = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: 'No file uploaded',
        message: 'Please provide an image file'
      });
    }

    // Convert image to base64 for storage
    const imageBase64 = req.file.buffer.toString('base64');
    const imageUrl = `data:${req.file.mimetype};base64,${imageBase64}`;

    // Step 1: Analyze image with LongCat AI - Detailed text analysis
    const analysisPrompt = `Phân tích hình ảnh này CỰC KỲ CHI TIẾT bằng tiếng Việt. Trích xuất TẤT CẢ thông tin có thể nhìn thấy:

1. ĐỐI TƯỢNG: Mô tả tất cả vật thể, kiện hàng, bao bì nhìn thấy
2. VĂN BẢN: Đọc và ghi lại TẤT CẢ chữ viết, nhãn mác, địa chỉ, số điện thoại, tên người (nếu có)
3. CHI TIẾT GIAO HÀNG:
   - Tên người nhận (nếu có trên bao bì)
   - Số điện thoại
   - Địa chỉ đầy đủ
   - Mã đơn hàng (nếu có)
4. LOẠI HÀNG: Thực phẩm, điện tử, quần áo, tài liệu, v.v.
5. TÌNH TRẠNG: Mới, cũ, đóng gói cẩn thận, v.v.
6. GIÁ TRỊ DỰ KIẾN: Ước lượng giá trị hàng hóa

Viết thành một báo cáo chi tiết, dễ đọc. Nếu không thấy thông tin nào, ghi rõ "Không thấy [thông tin đó]"`;

    let analysisResult;

    try {
      // Use Doubao Vision API for image analysis
      const visionResponse = await callDoubaoVision(imageBase64, analysisPrompt, { max_tokens: 2000 });

      analysisResult = {
        analysis: visionResponse.choices[0]?.message?.content || 'No analysis available',
        tags: ['doubao-ai', 'vision-analysis'],
        confidence: 1.0,
      };
    } catch (error) {
      console.warn('Doubao AI API failed, using fallback:', error instanceof Error ? error.message : error);
      analysisResult = {
        analysis: `⚠️ AI không thể phân tích hình ảnh này.

📸 Thông tin file:
- Tên file: ${req.file.originalname}
- Loại: ${req.file.mimetype}
- Kích thước: ${(req.file.size / 1024).toFixed(2)} KB

Vui lòng nhập thông tin đơn hàng thủ công.`,
        tags: ['uploaded-image', 'manual-entry-required'],
        confidence: 0.0,
      };
    }

    // Step 2: Extract structured order data from analysis
    const extractedData = await extractOrderDataFromAI(analysisResult.analysis as string);

    res.json({
      success: true,
      message: 'Phân tích hình ảnh thành công',
      data: {
        image: {
          url: imageUrl,
          filename: req.file.originalname,
          size: req.file.size,
          mimetype: req.file.mimetype,
        },
        ai_analysis: {
          analysis: analysisResult.analysis,
          tags: analysisResult.tags,
          confidence: analysisResult.confidence,
        },
        extracted_data: extractedData,
        next_step: {
          action: 'review_and_create_order',
          description: 'Xem lại thông tin AI đã phân tích và tạo đơn hàng',
        },
      }
    });
  } catch (error) {
    console.error('Upload and analyze error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to analyze image'
    });
  }
};

/**
 * Create order from previously analyzed data
 */
export const createOrderFromAnalysis = async (req: AuthRequest, res: Response) => {
  try {
    console.log('📥 Received create-order request:', req.body);

    const { customer_name, customer_phone, address, latitude, longitude, order_type, amount, fee, note, image_url, image_analysis } = req.body;

    // Add fallbacks for all fields
    const safeCustomerName = customer_name || 'Khách hàng mới';
    const safeCustomerPhone = customer_phone || '0900000000';
    const safeAddress = address || 'Chưa xác định';

    console.log('✅ Using values:', { safeCustomerName, safeCustomerPhone, safeAddress });

    // Create new order
    const newOrder = await prisma.order.create({
      data: {
        customer_name: safeCustomerName,
        customer_phone: safeCustomerPhone,
        address: safeAddress,
        latitude: latitude || 10.8231,
        longitude: longitude || 106.6297,
        type: order_type || 'Hàng hóa chung',
        amount: amount || 50000,
        fee: fee || 30000,
        note: note || null,
        status: 'PENDING',
      },
    });

    // Save image if provided
    let imageRecord;
    if (image_url) {
      imageRecord = await prisma.orderImage.create({
        data: {
          order_id: newOrder.id,
          image_url: image_url,
          image_public_id: `order-${Date.now()}`,
          image_analysis: image_analysis || null,
        },
      });
    }

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      data: {
        order: {
          id: newOrder.id,
          customer_name: newOrder.customer_name,
          customer_phone: newOrder.customer_phone,
          address: newOrder.address,
          type: newOrder.type,
          amount: newOrder.amount,
          fee: newOrder.fee,
          status: newOrder.status,
        },
        image: imageRecord ? {
          url: imageRecord.image_url,
          public_id: imageRecord.image_public_id,
        } : null,
      }
    });
  } catch (error) {
    console.error('Create order from analysis error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to create order from analysis'
    });
  }
};

/**
 * Create multiple orders simultaneously (Bulk Upload)
 */
export const createBulkOrdersFromAnalysis = async (req: AuthRequest, res: Response) => {
  try {
    console.log('📥 Received bulk create-orders request');

    const { orders, image_url, image_analysis } = req.body;

    if (!Array.isArray(orders) || orders.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Không tìm thấy danh sách đơn hàng hợp lệ để tạo'
      });
    }

    console.log(`✅ Processing ${orders.length} orders...`);
    const createdOrders = [];

    // Tạo từng đơn hàng qua vòng lặp
    for (const orderData of orders) {
      const { customer_name, customer_phone, address, latitude, longitude, order_type, amount, fee, note } = orderData;

      const safeCustomerName = customer_name || 'Khách hàng mới';
      const safeCustomerPhone = customer_phone || '0900000000';
      const safeAddress = address || 'Chưa xác định';

      const newOrder = await prisma.order.create({
        data: {
          customer_name: safeCustomerName,
          customer_phone: safeCustomerPhone,
          address: safeAddress,
          latitude: latitude || 10.8231,
          longitude: longitude || 106.6297,
          type: order_type || 'Hàng hóa chung',
          amount: amount || 50000,
          fee: fee || 30000,
          note: note || null,
          status: 'PENDING',
        },
      });

      // Gắn kết ảnh vào từng đơn hàng (với cùng nội dung phân tích)
      // Chèn mã hash random nhỏ vào đuôi để tránh trùng lặp public_id nếu upload cùng lúc
      if (image_url) {
        await prisma.orderImage.create({
          data: {
            order_id: newOrder.id,
            image_url: image_url,
            image_public_id: `bulk-order-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            image_analysis: image_analysis || null,
          },
        });
      }

      createdOrders.push(newOrder);
    }

    res.status(201).json({
      success: true,
      message: `Đã tạo thành công ${createdOrders.length} đơn hàng`,
      data: {
        orders: createdOrders,
        count: createdOrders.length
      }
    });
  } catch (error) {
    console.error('Create bulk orders from analysis error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to create bulk orders'
    });
  }
};

/**
 * Get all AI-created orders (optional helper endpoint)
 */
export const getAIOrders = async (req: AuthRequest, res: Response) => {
  try {
    const orders = await prisma.order.findMany({
      where: {
        status: 'PENDING',
      },
      include: {
        images: {
          where: {
            image_analysis: {
              not: null,
            },
          },
        },
      },
      orderBy: {
        created_at: 'desc',
      },
    });

    res.json({
      success: true,
      data: {
        orders,
        count: orders.length,
      }
    });
  } catch (error) {
    console.error('Get AI orders error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to fetch AI orders'
    });
  }
};
