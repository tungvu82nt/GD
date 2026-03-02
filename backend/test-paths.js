require('tsconfig-paths/register');

try {
    const rateLimiter = require('@/middleware/rateLimiter');
    console.log('✅ Successfully loaded @/middleware/rateLimiter');
    console.log('Available exports:', Object.keys(rateLimiter));
} catch (error) {
    console.error('❌ Error loading module:', error.message);
    console.error('Stack:', error.stack);
}
