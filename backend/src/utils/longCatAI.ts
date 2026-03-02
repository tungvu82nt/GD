interface LongCatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string | Array<{ type: 'text' | 'image_url'; text?: string; image_url?: { url: string } }>;
}

interface LongCatResponse {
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

export async function callLongCatVision(
  imageBase64: string,
  prompt: string,
  options: { max_tokens?: number } = {}
): Promise<LongCatResponse> {
  const apiKey = process.env.LONGCAT_API_KEY;
  const model = process.env.LONGCAT_MODEL || 'LongCat-Flash-Chat';
  const baseUrl = process.env.LONGCAT_BASE_URL || 'https://api.longcat.ai/v1';

  const messages: LongCatMessage[] = [
    {
      role: 'user',
      content: [
        { type: 'text', text: prompt },
        { 
          type: 'image_url', 
          image_url: { 
            url: `data:image/jpeg;base64,${imageBase64}` 
          } 
        }
      ]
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

  return await response.json() as LongCatResponse;
}

export async function callLongCatChat(
  messages: LongCatMessage[],
  options: { max_tokens?: number; temperature?: number } = {}
): Promise<LongCatResponse> {
  const apiKey = process.env.LONGCAT_API_KEY;
  const model = process.env.LONGCAT_MODEL || 'LongCat-Flash-Chat';
  const baseUrl = process.env.LONGCAT_BASE_URL || 'https://api.longcat.ai/v1';

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: model,
      messages: messages,
      max_tokens: options.max_tokens || 500,
      temperature: options.temperature ?? 0.3,
      stream: false,
    }),
  });

  return await response.json() as LongCatResponse;
}
