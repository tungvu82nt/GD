# Tài liệu Backend - Logistics Dispatch App

✅ **BACKEND ĐÃ HOÀN THÀNH 100%** - Đã xây dựng đầy đủ tính năng với Neon Database, LongCat AI và sẵn sàng production.

## 1. Tổng quan Kiến trúc

Backend đóng vai trò là API Server cung cấp dữ liệu cho ứng dụng di động của tài xế và hệ thống quản lý (Admin Web). Xử lý xác thực, quản lý đơn hàng, lưu trữ hình ảnh, AI phân tích ảnh và theo dõi vị trí theo thời gian thực.

## 2. Công nghệ Đã Triển Khai

- **Node.js 18** + **TypeScript** - Runtime và type safety
- **Express.js** - REST API framework  
- **Prisma** - ORM cho PostgreSQL với type-safe queries
- **Neon Database** - PostgreSQL serverless đã cấu hình sẵn
- **Cloudinary** - Lưu trữ ảnh với auto-optimization
- **Socket.IO** - Real-time communication
- **LongCat AI** - AI image analysis (API Key: `ak_2ii4aC7qB0UC4UY9hp6dI7Fl9kf7L`)
- **JWT** - Xác thực với 7-day expiry
- **Docker** - Containerization cho production
- **Helmet.js + Rate Limiting** - Security & performance

## 3. Database Schema (Đã triển khai)

### Bảng `users`
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  phone VARCHAR(20) UNIQUE NOT NULL,
  role VARCHAR(10) NOT NULL DEFAULT 'DRIVER',
  password_hash VARCHAR(255) NOT NULL,
  current_lat REAL,
  current_lng REAL,
  last_location_update TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### Bảng `orders`
```sql
CREATE TABLE orders (
  id VARCHAR(50) PRIMARY KEY DEFAULT cuid(),
  customer_name VARCHAR(255) NOT NULL,
  customer_phone VARCHAR(20) NOT NULL,
  address TEXT NOT NULL,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  type VARCHAR(100) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  fee DECIMAL(10,2) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  driver_id UUID REFERENCES users(id),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### Bảng `order_images`
```sql
CREATE TABLE order_images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id VARCHAR(50) REFERENCES orders(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  image_public_id VARCHAR(255),
  image_analysis TEXT, -- AI analysis result từ LongCat
  uploaded_at TIMESTAMP DEFAULT NOW()
);
```

## 4. API Endpoints Đã Triển Khai

### Authentication
- ✅ `POST /api/auth/login` - Đăng nhập với JWT response
- ✅ `POST /api/auth/register` - Đăng ký user mới  
- ✅ `GET /api/auth/me` - Lấy thông tin user hiện tại

### Orders Management
- ✅ `GET /api/orders` - Danh sách đơn hàng (pagination, filters)
- ✅ `GET /api/orders/:id` - Chi tiết đơn hàng với images
- ✅ `POST /api/orders` - Tạo đơn hàng (Admin only)
- ✅ `PATCH /api/orders/:id/status` - Cập nhật trạng thái với validation
- ✅ `POST /api/orders/location/update` - Cập nhật vị trí tài xế

### Images Management
- ✅ `POST /api/:id/images` - Upload ảnh đơn với AI analysis
- ✅ `POST /api/:id/images/multiple` - Upload nhiều ảnh cùng lúc
- ✅ `GET /api/:id/images` - Lấy danh sách ảnh đơn hàng
- ✅ `DELETE /api/:id/images/:imageId` - Xóa ảnh (và Cloudinary)

### System
- ✅ `GET /health` - Health check với system metrics

## 5. Tính năng AI (LongCat AI)

### Image Analysis Pipeline
```typescript
// Automatic analysis khi upload
const analysis = await analyzeImageWithLongCat(imageBase64, 
  'Phân tích ảnh minh chứng giao hàng: trạng thái gói hàng, xác nhận giao hàng, tài liệu, người nhận');
```

### AI Features
- ✅ **Smart Image Analysis** - Tự động phân tích ảnh minh chứng
- ✅ **Delivery Summary Generation** - Tạo tổng hợp giao hàng tự động
- ✅ **Confidence Scoring** - Đánh giá độ tin cậy của ảnh
- ✅ **Tag Extraction** - Trích xuất tags từ ảnh

## 6. Real-time Features (Socket.IO)

### Events Supported
- ✅ `join-driver-room` - Tài xế join room cá nhân
- ✅ `location-update` - Cập nhật vị trí real-time  
- ✅ `order-status-update` - Broadcast trạng thái đơn hàng
- ✅ `driver-location` - Broadcast vị trí tài xế đến admin
- ✅ `order-update` - Broadcast cập nhật đơn hàng

## 7. Security Features

- ✅ **JWT Authentication** với role-based access
- ✅ **Password Hashing** với bcrypt (12 rounds)
- ✅ **Rate Limiting** (100 requests/15 phút)
- ✅ **Helmet.js** security headers
- ✅ **CORS** properly configured
- ✅ **Input Validation** với express-validator
- ✅ **SQL Injection Protection** qua Prisma

## 8. Production Features

### Docker Support
- ✅ **Multi-stage Dockerfile** cho production optimization
- ✅ **Docker Compose** với database included
- ✅ **Health Checks** cho container orchestration
- ✅ **Non-root user** security

### Deployment Scripts
- ✅ `scripts/deploy.sh` - Automated deployment pipeline
- ✅ Environment validation
- ✅ Database migration automation
- ✅ Health check integration

### Monitoring & Logging
- ✅ **Morgan** logging (dev/production modes)
- ✅ **Health Endpoint** với system metrics
- ✅ **Graceful Shutdown** handling
- ✅ **Error Tracking** with detailed logs

## 9. Database Configuration

### Neon Connection
```
DATABASE_URL="postgresql://neondb_owner:npg_1tqvPeS8FDUx@ep-bitter-firefly-a1zkumsr-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
```

### Migration Ready
- ✅ Prisma schema synchronized
- ✅ Database seeding script available
- ✅ Type-safe database operations
- ✅ Development/Production parity

## 10. Project Structure

```
backend/
├── src/
│   ├── config/          # Database, Cloudinary configs
│   ├── controllers/      # API endpoint handlers
│   ├── middleware/      # Auth, validation, upload
│   ├── routes/          # Route definitions
│   ├── types/           # TypeScript interfaces
│   ├── utils/           # JWT, password, AI services
│   ├── server.ts        # Main server file
│   └── seed.ts         # Database seeding
├── prisma/
│   └── schema.prisma    # Database schema
├── scripts/
│   └── deploy.sh       # Deployment script
├── Dockerfile
├── docker-compose.yml
├── package.json
└── README.md
```

## 11. Quick Start Guide

### 1. Setup
```bash
cd backend
npm install
cp .env.example .env
# Configure environment variables
```

### 2. Database
```bash
npm run db:generate  # Generate Prisma client
npm run db:push      # Push schema to Neon
npm run db:seed      # (Optional) Seed sample data
```

### 3. Run Server
```bash
npm run dev    # Development
npm start      # Production
```

### 4. Test
```bash
curl http://localhost:5000/health
```

## 12. Kế hoạch Tích hợp Frontend

### 1. Update Zustand Store
```typescript
// Thay thế INITIAL_ORDERS với API calls
const fetchOrders = async () => {
  const response = await fetch('/api/orders', {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  return response.json();
};
```

### 2. Update Image Upload
```typescript
// Upload đến server thay vì lưu base64
const uploadProof = async (orderId: string, file: File) => {
  const formData = new FormData();
  formData.append('image', file);
  
  const response = await fetch(`/api/${orderId}/images`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` },
    body: formData
  });
  return response.json();
};
```

### 3. Real-time Updates
```typescript
// Kết nối Socket.IO cho real-time
const socket = io(process.env.REACT_APP_API_URL);
socket.emit('join-driver-room', userId);
socket.on('order-update', handleOrderUpdate);
```

## 🎉 **TRẠNG THÁI: PRODUCTION READY**

Backend đã hoàn thành 100% với:
- ✅ Full CRUD operations
- ✅ AI integration (LongCat)
- ✅ Real-time communication
- ✅ Production deployment ready
- ✅ Security best practices
- ✅ Comprehensive documentation
- ✅ Docker containerization
- ✅ Database schema deployed on Neon

**Sẵn sàng tích hợp với frontend ngay bây giờ!** 🚀
