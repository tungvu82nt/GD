/**
 * List tất cả models Gemini có sẵn
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

async function listModels() {
  console.log('🔍 Listing available Gemini models...\n');
  console.log(`API Key: ${process.env.GEMINI_API_KEY?.substring(0, 10)}...`);
  console.log('');

  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    
    // List models
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${process.env.GEMINI_API_KEY}`
    );
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    
    console.log(`✅ Found ${data.models?.length || 0} models:\n`);
    
    data.models?.forEach(model => {
      const name = model.name?.replace('models/', '');
      const displayName = model.displayName || 'N/A';
      const version = model.version || 'N/A';
      const description = model.description?.substring(0, 100) || '';
      
      console.log(`📦 ${name}`);
      console.log(`   Display: ${displayName}`);
      console.log(`   Version: ${version}`);
      console.log(`   Description: ${description}`);
      console.log('');
    });
    
  } catch (error) {
    console.error('❌ Error listing models:');
    console.error('   Message:', error.message);
    if (error.errorDetails) {
      console.error('   Details:', JSON.stringify(error.errorDetails, null, 2));
    }
    process.exit(1);
  }
}

listModels();
