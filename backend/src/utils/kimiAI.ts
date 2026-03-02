import dotenv from 'dotenv';
dotenv.config();

export interface KimiMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface KimiResponse {
  id: string;
  model: string;
  choices: Array<{
    index: number;
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface KimiVisionResponse {
  id: string;
  model: string;
  choices: Array<{
    index: number;
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

/**
 * Call Kimi AI API for chat completion
 */
export async function callKimiChat(
  messages: KimiMessage[],
  options: { max_tokens?: number; temperature?: number } = {}
): Promise<KimiResponse> {
  const apiKey = process.env.KIMI_API_KEY;
  const model = process.env.KIMI_MODEL || 'Kimi-K2-0905';
  const baseUrl = process.env.KIMI_BASE_URL || 'https://aiping.cn/api/v1';

  if (!apiKey) {
    throw new Error('KIMI_API_KEY is not configured in environment variables');
  }

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: model,
      messages: messages,
      max_tokens: options.max_tokens || 1000,
      temperature: options.temperature || 0.7,
      stream: false,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Kimi API error: ${response.status} ${response.statusText} - ${errorText}`);
  }

  return await response.json() as KimiResponse;
}

/**
 * Call Kimi AI API for vision analysis (image + text)
 */
export async function callKimiVision(
  imageBase64: string,
  prompt: string,
  options: { max_tokens?: number } = {}
): Promise<KimiVisionResponse> {
  const apiKey = process.env.KIMI_API_KEY;
  const model = process.env.KIMI_MODEL || 'Kimi-K2-0905';
  const baseUrl = process.env.KIMI_BASE_URL || 'https://aiping.cn/api/v1';

  if (!apiKey) {
    throw new Error('KIMI_API_KEY is not configured in environment variables');
  }

  // Kimi-K2 supports vision with image URLs or base64
  const messages: KimiMessage[] = [
    {
      role: 'user',
      content: [
        { type: 'text', text: prompt },
        { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${imageBase64}` } }
      ] as any
    }
  ];

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: model,
      messages: messages,
      max_tokens: options.max_tokens || 2000,
      stream: false,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Kimi Vision API error: ${response.status} ${response.statusText} - ${errorText}`);
  }

  return await response.json() as KimiVisionResponse;
}
