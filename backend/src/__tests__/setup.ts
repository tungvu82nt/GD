import dotenv from 'dotenv';

// Load environment variables for testing
dotenv.config({ path: '.env.test' });

// Mock environment variables if not present
process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/logistics_dispatch_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-for-testing-only';
process.env.FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

// Increase timeout for all tests
jest.setTimeout(10000);

// Clean up after all tests
afterAll(async () => {
  // Force exit to prevent hanging
  await new Promise(resolve => setTimeout(resolve, 500));
});
