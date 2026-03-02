process.env.TSCONFIG_PATH = './tsconfig.json';

require('tsconfig-paths/register');

try {
    const rateLimiter = require('@/middleware/rateLimiter');
    console.log('✅ Successfully loaded @/middleware/rateLimiter');
    console.log('Available exports:', Object.keys(rateLimiter));
} catch (error) {
    console.error('❌ Error loading module:', error.message);
}
