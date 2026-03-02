interface DoubaoMessage {
  role: 'system' | 'user' | 'assistant';
  content: string | Array<{ type: 'text' | 'image_url'; text?: string; image_url?: { url: string } }>;
}

interface DoubaoResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: DoubaoMessage;
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export async function callDoubaoVision(
  imageBase64: string,
  prompt: string,
  options: { max_tokens?: number } = {}
): Promise<DoubaoResponse> {
  const apiKey = process.env.DOUBAO_API_KEY;
  const model = process.env.DOUBAO_MODEL || 'Doubao-Seed-1.8';
  const baseUrl = process.env.DOUBAO_BASE_URL || 'https://aiping.cn/api/v1';

  const messages: DoubaoMessage[] = [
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

  return await response.json() as DoubaoResponse;
}

export async function callDoubaoChat(
  messages: DoubaoMessage[],
  options: { max_tokens?: number; temperature?: number } = {}
): Promise<DoubaoResponse> {
  const apiKey = process.env.DOUBAO_API_KEY;
  const model = process.env.DOUBAO_MODEL || 'Doubao-Seed-1.8';
  const baseUrl = process.env.DOUBAO_BASE_URL || 'https://aiping.cn/api/v1';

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

  return await response.json() as DoubaoResponse;
}
