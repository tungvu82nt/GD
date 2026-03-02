import request from 'supertest';
import app from '../server';
import prisma from '@/config/database';
import { hashPassword } from '@/utils/password';

describe('Auth Controller Tests', () => {
  // Clean up before each test
  beforeEach(async () => {
    // Delete all users to start fresh
    await prisma.user.deleteMany({});
  });

  // Clean up after all tests
  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('POST /api/auth/register', () => {
    it('should register a new user successfully', async () => {
      const userData = {
        name: 'Test User',
        username: 'testuser',
        phone: '0123456789',
        password: 'Test1234!',
        role: 'DRIVER'
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.user).toHaveProperty('id');
      expect(response.body.data.user.name).toBe(userData.name);
      expect(response.body.data.user.username).toBe(userData.username);
      expect(response.body.data.token).toBeDefined();
      expect(response.body.data.token.length).toBeGreaterThan(0);
    });

    it('should fail with missing required fields', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Test User'
        })
        .expect(400);

      expect(response.body.error).toBe('Validation failed');
    });

    it('should fail with weak password', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Test User',
          username: 'testuser',
          phone: '0123456789',
          email: 'test@example.com',
          password: '123',
          role: 'DRIVER'
        })
        .expect(400);

      expect(response.body.error).toBe('Validation failed');
    });

    it('should fail with invalid phone number', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Test User',
          username: 'testuser',
          phone: 'invalid',
          password: 'Test1234!',
          role: 'DRIVER'
        })
        .expect(400);

      expect(response.body.error).toBe('Validation failed');
    });

    it('should fail with duplicate username', async () => {
      const userData = {
        name: 'Test User',
        username: 'duplicateuser',
        phone: '0123456789',
        password: 'Test1234!',
        role: 'DRIVER'
      };

      // First registration
      await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(201);

      // Second registration with same username
      const response = await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(409);

      expect(response.body.error).toBe('User already exists');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      // Create a test user
      const hashedPassword = await hashPassword('Test1234!');
      await prisma.user.create({
        data: {
          name: 'Test User',
          username: 'testuser',
          phone: '0123456789',
          password_hash: hashedPassword,
          role: 'DRIVER'
        }
      });
    });

    it('should login with username and password', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          username: 'testuser',
          password: 'Test1234!'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.user).toHaveProperty('id');
      expect(response.body.data.token).toBeDefined();
    });

    it('should login with phone and password', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          phone: '0123456789',
          password: 'Test1234!'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.token).toBeDefined();
    });

    it('should login with email and password', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          phone: '0123456789',
          password: 'Test1234!'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.token).toBeDefined();
    });

    it('should fail with invalid credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          username: 'testuser',
          password: 'WrongPassword123'
        })
        .expect(401);

      expect(response.body.error).toBe('Invalid credentials');
    });

    it('should fail with non-existent user', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          username: 'nonexistent',
          password: 'Test1234!'
        })
        .expect(401);

      expect(response.body.error).toBe('Invalid credentials');
    });

    it('should fail with missing credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({})
        .expect(400);

      expect(response.body.error).toBe('Validation failed');
    });
  });

  describe('GET /api/auth/me', () => {
    let authToken: string;

    beforeEach(async () => {
      // Create a test user and get token
      const hashedPassword = await hashPassword('Test1234!');
      await prisma.user.create({
        data: {
          name: 'Test User',
          username: 'testuser',
          phone: '0123456789',
          password_hash: hashedPassword,
          role: 'DRIVER'
        }
      });

      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          username: 'testuser',
          password: 'Test1234!'
        });

      authToken = loginResponse.body.data.token;
    });

    it('should get current user profile', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.user).toHaveProperty('id');
      expect(response.body.data.user.username).toBe('testuser');
    });

    it('should fail without authentication', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .expect(401);

      expect(response.body.error).toBe('Not authenticated');
    });

    it('should fail with invalid token', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);

      expect(response.body.error).toBe('Invalid token');
    });
  });
});
