/**
 * LongCat AI Service for Backend
 * Integrates with LongCat AI API for image analysis and text generation
 */

// Define types for LongCat API request/response
export interface LongCatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface LongCatChatRequest {
  model: string;
  messages: LongCatMessage[];
  max_tokens?: number;
  temperature?: number;
  stream?: boolean;
}

export interface LongCatChatResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: LongCatMessage;
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface LongCatImageAnalysisRequest {
  model: string;
  image: string; // base64 encoded image
  prompt?: string;
  max_tokens?: number;
}

export interface LongCatImageAnalysisResponse {
  analysis: string;
  tags?: string[];
  confidence?: number;
}

/**
 * Call LongCat AI Chat API
 */
export async function callLongCatChat(
  messages: LongCatMessage[],
  options: {
    max_tokens?: number;
    temperature?: number;
    stream?: boolean;
  } = {}
): Promise<LongCatChatResponse> {
  const apiKey = process.env.LONG_CAT_API_KEY;
  const model = process.env.LONG_CAT_MODEL || 'LongCat-Flash-Lite';

  if (!apiKey) {
    throw new Error('LongCat API key is not configured. Please set LONG_CAT_API_KEY in .env file.');
  }

  const request: LongCatChatRequest = {
    model,
    messages,
    max_tokens: options.max_tokens || 500,
    temperature: options.temperature || 0.7,
    stream: options.stream || false,
  };

  // TODO: Update with actual LongCat API endpoint
  const response = await fetch('https://api.longcat.ai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`LongCat API error: ${response.status} ${errorText}`);
  }

  return await response.json();
}

/**
 * Analyze image using LongCat AI Vision
 */
export async function analyzeImageWithLongCat(
  imageBase64: string,
  prompt?: string
): Promise<LongCatImageAnalysisResponse> {
  const apiKey = process.env.LONG_CAT_API_KEY;
  const model = process.env.LONG_CAT_MODEL || 'LongCat-Flash-Lite';

  if (!apiKey) {
    throw new Error('LongCat API key is not configured. Please set LONG_CAT_API_KEY in .env file.');
  }

  const request: LongCatImageAnalysisRequest = {
    model,
    image: imageBase64,
    prompt: prompt || 'Analyze this delivery proof image and describe what you see. Focus on delivery details, package condition, and any delivery confirmations.',
    max_tokens: 300,
  };

  // TODO: Update with actual LongCat Vision API endpoint
  const response = await fetch('https://api.longcat.ai/v1/vision/analyze', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`LongCat Vision API error: ${response.status} ${errorText}`);
  }

  return await response.json();
}

/**
 * Generate delivery summary using LongCat AI
 */
export async function generateDeliverySummary(orderData: any, images?: string[]): Promise<string> {
  const messages: LongCatMessage[] = [
    {
      role: 'system',
      content: 'You are a logistics expert assistant. Generate a brief, professional delivery summary based on the order information and any provided images.'
    },
    {
      role: 'user',
      content: `Order information:
      - Customer: ${orderData.customer_name}
      - Address: ${orderData.address}
      - Amount: ${orderData.amount}
      - Status: ${orderData.status}
      - Type: ${orderData.type}
      
      ${images && images.length > 0 ? `Number of delivery proof images: ${images.length}` : ''}
      
      Please generate a concise delivery summary focusing on the key details.`
    }
  ];

  const response = await callLongCatChat(messages, { max_tokens: 150, temperature: 0.3 });
  return response.choices[0]?.message?.content || '';
}

/**
 * Check if LongCat AI is configured
 */
export function isLongCatConfigured(): boolean {
  return !!process.env.LONG_CAT_API_KEY;
}