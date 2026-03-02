import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = process.env.GEMINI_API_KEY;
const model = process.env.GEMINI_MODEL || 'gemini-1.5-flash';

const genAI = new GoogleGenerativeAI(apiKey!);

export interface GeminiMessage {
  role: 'user' | 'model';
  parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }>;
}

export interface GeminiResponse {
  candidates: Array<{
    content: {
      parts: Array<{ text: string }>;
    };
  }>;
}

export async function callGeminiVision(
  imageBase64: string,
  prompt: string,
  options: { maxTokens?: number } = {}
): Promise<string> {
  try {
    const geminiModel = genAI.getGenerativeModel({ model: model });

    // Convert base64 to image parts
    const imagePart = {
      inlineData: {
        mimeType: 'image/jpeg',
        data: imageBase64,
      },
    };

    const result = await geminiModel.generateContent([
      { text: prompt },
      imagePart
    ]);

    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error('Gemini Vision API error:', error);
    throw error;
  }
}

export async function callGeminiChat(
  prompt: string,
  context?: string
): Promise<string> {
  try {
    const geminiModel = genAI.getGenerativeModel({ model: model });

    const fullPrompt = context 
      ? `${context}\n\n${prompt}`
      : prompt;

    const result = await geminiModel.generateContent(fullPrompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error('Gemini Chat API error:', error);
    throw error;
  }
}
