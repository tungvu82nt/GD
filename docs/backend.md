# Tài liệu Backend (Dự kiến) - Logistics Dispatch App

*Lưu ý: Hiện tại ứng dụng đang chạy hoàn toàn ở phía Frontend với dữ liệu giả lập (Mock Data) và IndexedDB. Tài liệu này mô tả kiến trúc Backend dự kiến để tích hợp trong tương lai.*

## 1. Tổng quan Kiến trúc
Backend sẽ đóng vai trò là API Server cung cấp dữ liệu cho ứng dụng di động của tài xế và hệ thống quản lý (Admin Web). Nó sẽ xử lý xác thực, quản lý đơn hàng, lưu trữ hình ảnh và theo dõi vị trí theo thời gian thực.

## 2. Công nghệ Đề xuất
- **Ngôn ngữ/Framework:** Node.js với Express hoặc NestJS (TypeScript).
- **Cơ sở dữ liệu:** PostgreSQL (cho dữ liệu có cấu trúc như User, Order) kết hợp với PostGIS (để truy vấn không gian/bản đồ).
- **Lưu trữ Object (Hình ảnh):** AWS S3, Google Cloud Storage hoặc Cloudinary.
- **Real-time:** Socket.io hoặc Redis Pub/Sub (để cập nhật vị trí tài xế và trạng thái đơn hàng theo thời gian thực).
- **Xác thực:** JWT (JSON Web Tokens).

## 3. Thiết kế Cơ sở dữ liệu (Database Schema)

### Bảng `Users` (Tài xế/Admin)
- `id`: UUID (Primary Key)
- `name`: String
- `phone`: String (Unique)
- `role`: Enum ('DRIVER', 'ADMIN')
- `password_hash`: String
- `current_location`: Point (PostGIS)

### Bảng `Orders`
- `id`: String (Primary Key, VD: 'ORD-001')
- `customer_name`: String
- `customer_phone`: String
- `address`: String
- `latitude`: Float
- `longitude`: Float
- `type`: String (VD: 'Giao hàng nhanh', 'Hàng cồng kềnh')
- `amount`: String/Decimal (Tiền thu hộ)
- `fee`: String/Decimal (Phí vận chuyển)
- `status`: Enum ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')
- `driver_id`: UUID (Foreign Key -> Users.id)
- `created_at`: Timestamp
- `updated_at`: Timestamp

### Bảng `Order_Images` (Minh chứng giao hàng)
- `id`: UUID (Primary Key)
- `order_id`: String (Foreign Key -> Orders.id)
- `image_url`: String (URL từ S3/Cloud Storage)
- `uploaded_at`: Timestamp

## 4. API Endpoints Chính

### Authentication
- `POST /api/auth/login`: Đăng nhập tài xế, trả về JWT token.
- `GET /api/auth/me`: Lấy thông tin tài xế hiện tại.

### Orders
- `GET /api/orders`: Lấy danh sách đơn hàng được giao cho tài xế (có hỗ trợ phân trang, lọc theo trạng thái).
- `GET /api/orders/:id`: Lấy chi tiết một đơn hàng.
- `PATCH /api/orders/:id/status`: Cập nhật trạng thái đơn hàng (VD: Từ 'PENDING' sang 'IN_PROGRESS' hoặc 'COMPLETED').

### Images
- `POST /api/orders/:id/images`: Upload ảnh minh chứng cho đơn hàng. (Frontend sẽ gửi file ảnh, Backend lưu lên S3 và lưu URL vào DB).
- `DELETE /api/orders/:id/images/:imageId`: Xóa ảnh minh chứng.

### Location
- `POST /api/location/update`: Cập nhật vị trí hiện tại của tài xế (có thể gọi định kỳ mỗi 1-5 phút hoặc qua WebSocket).

## 5. Kế hoạch Tích hợp (Frontend -> Backend)
1. **Thay thế Zustand Initial State:** Thay vì dùng `INITIAL_ORDERS`, Zustand store sẽ gọi API `GET /api/orders` khi ứng dụng khởi động để lấy dữ liệu thật.
2. **Thay đổi Logic Upload Ảnh:** Thay vì nén và lưu Base64 vào IndexedDB, hàm `addOrderImage` sẽ gọi API `POST /api/orders/:id/images` với `FormData` chứa file ảnh đã nén. API sẽ trả về URL ảnh để hiển thị.
3. **Đồng bộ Trạng thái:** Khi tài xế "Trượt để hoàn tất", gọi API `PATCH /api/orders/:id/status` trước khi cập nhật state trong Zustand.
