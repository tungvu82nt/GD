import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  PORT: z.string().default('5000'),
  NODE_ENV: z.string().default('development'),
  JWT_SECRET: z.string(),
  JWT_EXPIRES_IN: z.string().default('7d'),
  CLOUDINARY_CLOUD_NAME: z.string(),
  CLOUDINARY_API_KEY: z.string(),
  CLOUDINARY_API_SECRET: z.string(),
  FRONTEND_URL: z.string().default('http://localhost:3000'),
  
  // Gemini API cho vision tasks va phan tich (free tier)
  GEMINI_API_KEY: z.string(),
  GEMINI_MODEL: z.string().default('gemini-1.5-flash'),
  GEMINI_API_VERSION: z.string().default('v1'),
  
  // Alibaba Cloud Coding Plan AI (8 models)
  CODING_PLAN_API_KEY: z.string(),
  CODING_PLAN_MODEL: z.string().default('qwen3.5-plus'),
  
  // AI Provider Selection
  AI_PROVIDER: z.string().default('gemini'),
});

export const env = envSchema.parse(process.env);