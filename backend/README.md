# Logistics Dispatch Backend API

Backend API cho ứng dụng Logistics Dispatch với đầy đủ tính năng quản lý đơn hàng, tải ảnh minh chứng và tích hợp AI.

## 🚀 Tính năng chính

- **Xác thực JWT** với phân vai trò (Driver/Admin)
- **Quản lý đơn hàng** với trạng thái chi tiết
- **Tải ảnh minh chứng** với Cloudinary và LongCat AI
- **Real-time updates** qua Socket.IO
- **Location tracking** cho tài xế
- **AI Image Analysis** với LongCat AI
- **Rate limiting** và security headers
- **Health monitoring** và graceful shutdown

## 🛠 Công nghệ

- **Node.js 18** + **TypeScript**
- **Express.js** - REST API framework
- **Prisma** - ORM cho PostgreSQL
- **Neon Database** - PostgreSQL serverless
- **Cloudinary** - Lưu trữ ảnh
- **Socket.IO** - Real-time communication
- **LongCat AI** - Phân tích ảnh
- **JWT** - Xác thực
- **Docker** - Containerization

## 📦 Cài đặt

### 1. Clone repository
```bash
git clone <repository-url>
cd logistics-dispatch/backend
```

### 2. Cài đặt dependencies
```bash
npm install
```

### 3. Cấu hình environment
```bash
cp .env.example .env
# Chỉnh sửa .env với thông tin của bạn
```

### 4. Setup database
```bash
# Generate Prisma client
npm run db:generate

# Push schema to database
npm run db:push

# (Optional) Seed sample data
npm run db:seed
```

### 5. Chạy server
```bash
# Development mode
npm run dev

# Production mode
npm start
```

## 📡 API Endpoints

### Authentication
- `POST /api/auth/login` - Đăng nhập
- `POST /api/auth/register` - Đăng ký
- `GET /api/auth/me` - Lấy thông tin user

### Orders
- `GET /api/orders` - Lấy danh sách đơn hàng
- `GET /api/orders/:id` - Lấy chi tiết đơn hàng
- `POST /api/orders` - Tạo đơn hàng (Admin only)
- `PATCH /api/orders/:id/status` - Cập nhật trạng thái
- `POST /api/orders/location/update` - Cập nhật vị trí tài xế

### Images
- `POST /api/:id/images` - Upload ảnh đơn
- `POST /api/:id/images/multiple` - Upload nhiều ảnh
- `GET /api/:id/images` - Lấy danh sách ảnh
- `DELETE /api/:id/images/:imageId` - Xóa ảnh

### Health
- `GET /health` - Health check

## 🔐 Authentication

API sử dụng JWT tokens. Include token trong header:
```
Authorization: Bearer <your-jwt-token>
```

## 📡 Real-time Events

Server hỗ trợ Socket.IO cho các event:
- `join-driver-room` - Join room của tài xế
- `location-update` - Cập nhật vị trí real-time
- `order-status-update` - Cập nhật trạng thái đơn hàng
- `driver-location` - Broadcast vị trí tài xế
- `order-update` - Broadcast cập nhật đơn hàng

## 🤖 AI Integration

### LongCat AI Features
- **Image Analysis**: Tự động phân tích ảnh minh chứng
- **Delivery Summary**: Tạo tổng hợp giao hàng tự động
- **Smart Detection**: Phát hiện trạng thái giao hàng

### Sử dụng AI
```typescript
// Analyze image with AI
const analysis = await analyzeImageWithLongCat(imageBase64, prompt);

// Generate delivery summary
const summary = await generateDeliverySummary(orderData, images);
```

## 🗄️ Database Schema

```sql
-- Users table
CREATE TABLE users (
  id UUID PRIMARY KEY,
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

-- Orders table
CREATE TABLE orders (
  id VARCHAR(50) PRIMARY KEY,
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

-- Order images table
CREATE TABLE order_images (
  id UUID PRIMARY KEY,
  order_id VARCHAR(50) REFERENCES orders(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  image_public_id VARCHAR(255),
  image_analysis TEXT,
  uploaded_at TIMESTAMP DEFAULT NOW()
);
```

## 🐳 Docker Deployment

### Build và run với Docker
```bash
# Build image
docker build -t logistics-backend .

# Run container
docker run -p 5000:5000 --env-file .env logistics-backend
```

### Sử dụng Docker Compose
```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

## 📊 Monitoring

### Health Check
```bash
curl http://localhost:5000/health
```

### Environment
Server hiển thị thông tin environment khi start:
- Port
- Environment (development/production)
- CORS origin
- Health check URL

## 🔧 Development

### Commands
```bash
npm run dev          # Development server with hot reload
npm run build        # Build TypeScript
npm start           # Production server
npm run db:generate # Generate Prisma client
npm run db:push     # Push schema to database
npm run db:studio   # Open Prisma Studio
npm run db:seed     # Seed sample data
```

### Environment Variables
```env
# Database
DATABASE_URL="postgresql://..."

# Server
PORT=5000
NODE_ENV=development

# JWT
JWT_SECRET="your-secret-key"
JWT_EXPIRES_IN="7d"

# Cloudinary
CLOUDINARY_CLOUD_NAME="..."
CLOUDINARY_API_KEY="..."
CLOUDINARY_API_SECRET="..."

# LongCat AI
LONG_CAT_API_KEY="..."
LONG_CAT_MODEL="LongCat-Flash-Lite"

# CORS
FRONTEND_URL="http://localhost:3000"
```

## 🔒 Security

- **JWT authentication** với expiry
- **Rate limiting** (100 requests/15 phút)
- **Helmet.js** security headers
- **CORS** được cấu hình proper
- **Input validation** với express-validator
- **Password hashing** với bcrypt
- **Role-based access control**
- **SQL injection protection** qua Prisma

## 📝 Logs

Server sử dụng Morgan cho HTTP logging:
- Development: `dev` format với màu sắc
- Production: `combined` format cho file logs

## 🔄 Deployment Scripts

### Deploy to Production
```bash
chmod +x scripts/deploy.sh
./scripts/deploy.sh
```

### Environment-specific deployment
```bash
NODE_ENV=production ./scripts/deploy.sh
```

## 🤝 Contributing

1. Fork repository
2. Create feature branch
3. Commit changes
4. Push to branch
5. Create Pull Request

## 📄 License

MIT License