/**
 * Test script cho Gemini API
 * Kiểm tra xem Gemini 1.5-flash có hoạt động với API version v1 không
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

async function testGeminiAPI() {
  console.log('🔍 Testing Gemini API...');
  console.log(`   Model: ${process.env.GEMINI_MODEL}`);
  console.log(`   API Version: ${process.env.GEMINI_API_VERSION || 'v1'}`);
  console.log(`   API Key: ${process.env.GEMINI_API_KEY?.substring(0, 10)}...`);
  console.log('');

  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    
    // SDK @google/generative-ai tự động chọn API version
    // Không thể override apiVersion, phải dùng model name đúng
    const model = genAI.getGenerativeModel({
      model: process.env.GEMINI_MODEL,
    });

    console.log('✅ Model initialized successfully');
    console.log('');

    // Test với text đơn giản (không cần ảnh)
    console.log('📝 Testing with simple text prompt...');
    const result = await model.generateContent('Hello! Reply with just "OK" if you can read this.');
    const response = await result.response;
    const text = response.text();
    
    console.log('✅ Gemini responded:', text);
    console.log('');
    console.log('🎉 Gemini API is working correctly!');
    
  } catch (error) {
    console.error('❌ Gemini API Error:');
    console.error('   Message:', error.message);
    if (error.errorDetails) {
      console.error('   Details:', JSON.stringify(error.errorDetails, null, 2));
    }
    process.exit(1);
  }
}

testGeminiAPI();
