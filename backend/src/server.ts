import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import { generalLimiter } from '@/middleware/rateLimiter';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { startDbKeepAlive } from '@/config/database';

import { errorHandler, notFoundHandler } from '@/middleware/errorHandler';
import authRoutes from '@/routes/auth';
import orderRoutes from '@/routes/orders';
import imageRoutes from '@/routes/images';
import aiOrderRoutes from '@/routes/aiOrders';

// Load environment variables
dotenv.config();

const app = express();
const server = createServer(app);

// Trust proxy: needed when behind Vite proxy / reverse proxy
// This ensures express sees real client IP from X-Forwarded-For
app.set('trust proxy', 1);
const io = new SocketIOServer(server, {
  cors: {
    origin: true,
    methods: ["GET", "POST"],
    credentials: true,
  },
});



// Middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:", "http:"],
      connectSrc: ["'self'", "https://api.longcat.ai"],
    },
  },
}));

app.use(compression());
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

app.use(cors({
  origin: (origin, callback) => {
    // In development, allow all origins for easy testing (LAN, ngrok, etc.)
    if (process.env.NODE_ENV !== 'production') {
      return callback(null, true);
    }

    // PRODUCTION: strict whitelist
    // Allow requests with no origin (mobile apps, curl, Postman)
    if (!origin) return callback(null, true);

    // Allow localhost and 127.0.0.1
    if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
      return callback(null, true);
    }

    // Allow ngrok tunnels (*.ngrok-free.dev, *.ngrok.io, *.ngrok.app)
    if (/^https?:\/\/[a-z0-9-]+\.ngrok(-free\.dev|\.io|\.app)$/.test(origin)) {
      return callback(null, true);
    }

    // Allow LAN IPs: 192.168.x.x, 10.x.x.x, 172.16-31.x.x
    if (/^https?:\/\/(192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(:\d+)?$/.test(origin)) {
      return callback(null, true);
    }

    // Allow configured FRONTEND_URL
    const allowedUrl = process.env.FRONTEND_URL;
    if (allowedUrl && origin === allowedUrl) {
      return callback(null, true);
    }

    console.warn(`[CORS] Blocked origin: ${origin}`);
    callback(new Error(`CORS: Origin ${origin} not allowed`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-requested-with', 'ngrok-skip-browser-warning'],
  optionsSuccessStatus: 200,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(generalLimiter);

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api', imageRoutes); // Mount images routes directly to /api for cleaner URLs
app.use('/api/ai-orders', aiOrderRoutes); // AI Orders: upload & analyze flow

// 404 handler
app.use(notFoundHandler);

// Error handler (must be last)
app.use(errorHandler);

// Socket.IO setup for real-time features
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  // Join driver to room for real-time updates
  socket.on('join-driver-room', (driverId: string) => {
    socket.join(`driver-${driverId}`);
    console.log(`Driver ${driverId} joined room`);
  });

  // Handle location updates via socket
  socket.on('location-update', (data: { driverId: string; lat: number; lng: number }) => {
    // Broadcast location to admin dashboard
    socket.broadcast.emit('driver-location', {
      driverId: data.driverId,
      lat: data.lat,
      lng: data.lng,
      timestamp: new Date().toISOString(),
    });
  });

  // Handle order status updates
  socket.on('order-status-update', (data: { orderId: string; status: string }) => {
    socket.broadcast.emit('order-update', {
      orderId: data.orderId,
      status: data.status,
      timestamp: new Date().toISOString(),
    });
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔗 CORS enabled for: ${process.env.FRONTEND_URL || 'http://localhost:3000'}`);
  console.log(`🏥 Health check: http://localhost:${PORT}/health`);
  // Bắt đầu keep-alive ping để tránh Neon PostgreSQL auto-suspend
  startDbKeepAlive();
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  server.close(() => {
    console.log('Process terminated');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  server.close(() => {
    console.log('Process terminated');
    process.exit(0);
  });
});

export default app;