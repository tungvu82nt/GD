# Logistics Dispatch App

Ứng dụng quản lý và điều phối giao hàng dành cho tài xế, được thiết kế với giao diện hiện đại, tối ưu hóa cho thiết bị di động (Mobile-First) và có khả năng hoạt động ngoại tuyến (Offline-capable).

## 🌟 Tính năng nổi bật

- **Bảng tin (Dashboard):** Thống kê tổng quan về số lượng đơn hàng, hiệu suất giao hàng và danh sách các đơn hàng cần xử lý gấp.
- **Điều phối (Dispatch List):** Quản lý danh sách đơn hàng với tính năng tìm kiếm và lọc theo trạng thái (Chờ Lấy Hàng, Đang Giao, Hoàn Thành).
- **Chi tiết Đơn hàng:** Xem thông tin khách hàng, địa chỉ, số tiền thu hộ. Tích hợp bản đồ chỉ đường mini.
- **Minh chứng Giao hàng:** Chụp ảnh trực tiếp từ camera hoặc tải lên từ thư viện. Ảnh được tự động nén (compress) ở phía client để tiết kiệm dung lượng và băng thông.
- **Bản đồ Thời gian thực (Map View):** Hiển thị vị trí của tất cả các đơn hàng và vị trí hiện tại của tài xế trên bản đồ tương tác.
- **Hoạt động Ngoại tuyến (Offline Mode):** Dữ liệu được lưu trữ cục bộ bằng IndexedDB, giúp tài xế vẫn có thể xem thông tin và cập nhật trạng thái ngay cả khi mất kết nối mạng.
- **Giao diện Tối ưu (Dark Mode):** Hỗ trợ chế độ sáng/tối tự động hoặc tùy chỉnh, bảo vệ mắt khi làm việc vào ban đêm.

## 🛠 Công nghệ sử dụng

### Frontend
- **React 18** & **TypeScript**
- **Vite** (Build tool siêu tốc)
- **Tailwind CSS** (Utility-first styling)
- **Framer Motion** (Animation mượt mà)
- **Lucide React** (Hệ thống icon)
- **Leaflet** & **React Leaflet** (Bản đồ)
- **Zustand** (Quản lý State toàn cục)
- **idb-keyval** (Lưu trữ IndexedDB)
- **LongCat AI** (AI integration for image analysis and chat)

## 📂 Cấu trúc Thư mục

```text
├── docs/                   # Tài liệu chi tiết dự án
│   ├── frontend.md         # Tài liệu kiến trúc Frontend
│   └── backend.md          # Tài liệu thiết kế Backend (Dự kiến)
├── src/
│   ├── components/         # Các UI Components (Dashboard, MapView, OrderDetail...)
│   ├── store/              # Zustand stores (useOrderStore.ts)
│   ├── utils/              # Các hàm tiện ích (imageCompression.ts)
│   ├── types.ts            # Định nghĩa TypeScript Interfaces
│   ├── App.tsx             # Component gốc, quản lý Layout & Navigation
│   ├── main.tsx            # Entry point của ứng dụng
│   └── index.css           # Global CSS & Tailwind imports
├── package.json
├── tailwind.config.js
├── vite.config.ts
└── README.md
```

## 🚀 Hướng dẫn Cài đặt & Chạy dự án

1. **Cài đặt dependencies:**
   ```bash
   npm install
   ```

2. **Chạy server phát triển (Development):**
   ```bash
   npm run dev
   ```
   Ứng dụng sẽ chạy tại `http://localhost:3000` (hoặc port được cấu hình).

3. **Build cho Production:**
   ```bash
   npm run build
   ```

## 📚 Tài liệu chi tiết

Để tìm hiểu sâu hơn về kiến trúc và cách thức hoạt động của hệ thống, vui lòng tham khảo thư mục `docs/`:
- [Tài liệu Frontend](./docs/frontend.md)
- [Tài liệu Backend (Dự kiến)](./docs/backend.md)

## 🤖 AI Integration (LongCat AI)

Ứng dụng đã tích hợp **LongCat AI** để cung cấp các tính năng AI nâng cao:

### Cấu hình
1. Tạo file `.env` từ `.env.example`:
   ```bash
   cp .env.example .env
   ```
2. Cập nhật các biến môi trường trong `.env`:
   ```
   VITE_LONG_CAT_API_KEY="your_api_key_here"
   VITE_LONG_CAT_MODEL="LongCat-Flash-Lite"
   ```

### Tính năng
- **Phân tích ảnh tự động**: Sử dụng hàm `analyzeImageWithLongCat()` để phân tích nội dung ảnh minh chứng giao hàng.
- **Chat AI**: Sử dụng hàm `callLongCatChat()` để giao tiếp với AI.
- **Text completion**: Sử dụng hàm `completeText()` để hoàn thành văn bản.

### Ví dụ sử dụng
```typescript
import { analyzeImageWithLongCat } from './utils/longCatAI';

// Phân tích ảnh base64
const result = await analyzeImageWithLongCat(imageBase64, "Phân tích ảnh giao hàng này");
console.log(result.analysis);
```

### API Endpoints (TODO)
Cần cập nhật endpoint thực tế trong file `src/utils/longCatAI.ts`:
- Chat: `https://api.longcat.ai/v1/chat/completions`
- Vision: `https://api.longcat.ai/v1/vision/analyze`

## 💡 Ghi chú Phát triển (Phase 2 - Đánh bóng & Nâng cao)

Trong giai đoạn 2, ứng dụng đã được tái cấu trúc (Refactor) để chuyển từ UI tĩnh sang ứng dụng có dữ liệu động:
- Thay thế `useState` cục bộ bằng **Zustand Store** để quản lý trạng thái đơn hàng toàn cục.
- Tích hợp **IndexedDB** để lưu trữ dữ liệu vĩnh viễn, giải quyết vấn đề mất dữ liệu khi F5.
- Xây dựng module **Image Compression** (Canvas API) để nén ảnh trước khi lưu Base64, ngăn chặn lỗi Memory Leak.
- Các tính năng lọc, tìm kiếm, thống kê và cập nhật trạng thái đã hoạt động thật 100% dựa trên dữ liệu trong Store.
