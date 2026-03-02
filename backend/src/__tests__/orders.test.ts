import request from 'supertest';
import app from '../server';
import prisma from '@/config/database';
import { hashPassword } from '@/utils/password';

describe('Order Controller Tests', () => {
  let authToken: string;
  let testUserId: string;

  // Setup: Create test user and login before all tests
  beforeAll(async () => {
    // Create test user
    const hashedPassword = await hashPassword('Test1234!');
    const user = await prisma.user.create({
      data: {
        name: 'Test Driver',
        username: 'testdriver',
        phone: '0123456789',
        password_hash: hashedPassword,
        role: 'DRIVER'
      }
    });
    testUserId = user.id;

    // Login to get token
    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        username: 'testdriver',
        password: 'Test1234!'
      });

    authToken = loginResponse.body.data.token;
  });

  // Clean up after all tests
  afterAll(async () => {
    // Delete all orders first (foreign key constraint)
    await prisma.orderImage.deleteMany({});
    await prisma.order.deleteMany({});
    await prisma.user.deleteMany({});
    await prisma.$disconnect();
  });

  describe('GET /api/orders', () => {
    it('should get empty list of orders', async () => {
      const response = await request(app)
        .get('/api/orders')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.orders).toEqual([]);
      expect(response.body.data.pagination).toHaveProperty('page', 1);
      expect(response.body.data.pagination).toHaveProperty('limit', 20);
      expect(response.body.data.pagination).toHaveProperty('totalCount', 0);
    });

    it('should create an order and then get it', async () => {
      // Create an order first
      const orderData = {
        customer_name: 'Test Customer',
        customer_phone: '0987654321',
        customer_address: '123 Test Street',
        delivery_address: '456 Delivery Ave',
        notes: 'Test notes',
        status: 'PENDING'
      };

      const createResponse = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${authToken}`)
        .send(orderData)
        .expect(201);

      expect(createResponse.body.success).toBe(true);
      const orderId = createResponse.body.data.order.id;

      // Now get all orders
      const response = await request(app)
        .get('/api/orders')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.orders.length).toBeGreaterThan(0);
      expect(response.body.data.orders[0].id).toBe(orderId);
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .get('/api/orders')
        .expect(401);

      expect(response.body.error).toBe('Not authenticated');
    });
  });

  describe('POST /api/orders', () => {
    it('should create a new order successfully', async () => {
      const orderData = {
        customer_name: 'John Doe',
        customer_phone: '0123456789',
        customer_address: '123 Main St',
        delivery_address: '456 Oak Ave',
        notes: 'Handle with care',
        status: 'PENDING'
      };

      const response = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${authToken}`)
        .send(orderData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.order).toHaveProperty('id');
      expect(response.body.data.order.customer_name).toBe(orderData.customer_name);
      expect(response.body.data.order.status).toBe('PENDING');
    });

    it('should fail with missing required fields', async () => {
      const response = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          customer_name: 'John Doe'
        })
        .expect(400);

      expect(response.body.error).toBe('Validation failed');
    });

    it('should fail with invalid phone number', async () => {
      const response = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          customer_name: 'John Doe',
          customer_phone: 'invalid',
          customer_address: '123 Main St',
          delivery_address: '456 Oak Ave'
        })
        .expect(400);

      expect(response.body.error).toBe('Validation failed');
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .post('/api/orders')
        .send({
          customer_name: 'John Doe',
          customer_phone: '0123456789',
          customer_address: '123 Main St',
          delivery_address: '456 Oak Ave'
        })
        .expect(401);

      expect(response.body.error).toBe('Not authenticated');
    });
  });

  describe('GET /api/orders/:id', () => {
    let createdOrderId: string;

    beforeEach(async () => {
      // Create an order for testing
      const orderData = {
        customer_name: 'Test Customer',
        customer_phone: '0987654321',
        customer_address: '123 Test St',
        delivery_address: '456 Test Ave',
        notes: 'Test order',
        status: 'PENDING'
      };

      const createResponse = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${authToken}`)
        .send(orderData);

      createdOrderId = createResponse.body.data.order.id;
    });

    it('should get order by id', async () => {
      const response = await request(app)
        .get(`/api/orders/${createdOrderId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.order.id).toBe(createdOrderId);
      expect(response.body.data.order).toHaveProperty('images');
      expect(response.body.data.order).toHaveProperty('driver');
    });

    it('should fail with non-existent order id', async () => {
      const response = await request(app)
        .get('/api/orders/non-existent-id')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body.error).toBe('Order not found');
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .get(`/api/orders/${createdOrderId}`)
        .expect(401);

      expect(response.body.error).toBe('Not authenticated');
    });
  });

  describe('PUT /api/orders/:id', () => {
    let createdOrderId: string;

    beforeEach(async () => {
      const orderData = {
        customer_name: 'Test Customer',
        customer_phone: '0987654321',
        customer_address: '123 Test St',
        delivery_address: '456 Test Ave',
        status: 'PENDING'
      };

      const createResponse = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${authToken}`)
        .send(orderData);

      createdOrderId = createResponse.body.data.order.id;
    });

    it('should update order status', async () => {
      const updateData = {
        status: 'IN_PROGRESS'
      };

      const response = await request(app)
        .put(`/api/orders/${createdOrderId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.order.status).toBe('IN_PROGRESS');
    });

    it('should fail with invalid status', async () => {
      const response = await request(app)
        .put(`/api/orders/${createdOrderId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          status: 'INVALID_STATUS'
        })
        .expect(400);

      expect(response.body.error).toBe('Validation failed');
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .put(`/api/orders/${createdOrderId}`)
        .send({
          status: 'IN_PROGRESS'
        })
        .expect(401);

      expect(response.body.error).toBe('Not authenticated');
    });
  });

  describe('DELETE /api/orders/:id', () => {
    let createdOrderId: string;

    beforeEach(async () => {
      const orderData = {
        customer_name: 'Test Customer',
        customer_phone: '0987654321',
        customer_address: '123 Test St',
        delivery_address: '456 Test Ave',
        status: 'PENDING'
      };

      const createResponse = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${authToken}`)
        .send(orderData);

      createdOrderId = createResponse.body.data.order.id;
    });

    it('should delete order', async () => {
      const response = await request(app)
        .delete(`/api/orders/${createdOrderId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);

      // Verify order is deleted
      const getResponse = await request(app)
        .get(`/api/orders/${createdOrderId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .delete(`/api/orders/${createdOrderId}`)
        .expect(401);

      expect(response.body.error).toBe('Not authenticated');
    });
  });
});
