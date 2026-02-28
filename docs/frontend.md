# Tài liệu Frontend - Logistics Dispatch App

## 1. Tổng quan Kiến trúc
Ứng dụng được xây dựng dưới dạng Single Page Application (SPA) sử dụng React và TypeScript. Giao diện được thiết kế theo hướng Mobile-First, tối ưu hóa cho trải nghiệm của tài xế giao hàng trên thiết bị di động.

## 2. Công nghệ sử dụng
- **Framework:** React 18, TypeScript
- **Build Tool:** Vite
- **Styling:** Tailwind CSS
- **Icons:** Lucide React
- **Animation:** Framer Motion
- **Bản đồ:** Leaflet, React Leaflet
- **State Management:** Zustand
- **Local Storage:** idb-keyval (IndexedDB)

## 3. Quản lý Trạng thái (State Management)
Ứng dụng sử dụng **Zustand** để quản lý trạng thái toàn cục (Global State), cụ thể là dữ liệu các đơn hàng (`orders`).
- **File:** `src/store/useOrderStore.ts`
- **Persistence:** Sử dụng middleware `persist` của Zustand kết hợp với `idb-keyval` để lưu trữ dữ liệu xuống IndexedDB của trình duyệt. Điều này giúp ứng dụng có khả năng hoạt động offline và không bị mất dữ liệu khi tải lại trang.
- **Actions:**
  - `updateOrder`: Cập nhật thông tin/trạng thái của một đơn hàng.
  - `addOrderImage`: Thêm ảnh minh chứng giao hàng (đã nén Base64).
  - `removeOrderImage`: Xóa ảnh minh chứng.
  - `resetOrders`: Khôi phục dữ liệu mẫu ban đầu.

## 4. Xử lý Hình ảnh (Image Processing)
Do ứng dụng lưu trữ ảnh dưới dạng Base64 trong IndexedDB, việc nén ảnh trước khi lưu là bắt buộc để tránh lỗi tràn bộ nhớ (Memory Leak).
- **File:** `src/utils/imageCompression.ts`
- **Logic:** Sử dụng HTML5 Canvas để thay đổi kích thước ảnh (tối đa 1024x1024) và nén xuống định dạng JPEG với chất lượng 70%.

## 5. Cấu trúc Component Chính
- `App.tsx`: Component gốc, quản lý điều hướng (Bottom Navigation) và hiển thị các màn hình chính.
- `Dashboard.tsx`: Bảng tin tổng quan, hiển thị thống kê hiệu suất và danh sách đơn hàng cần xử lý gấp.
- `DispatchList.tsx`: Danh sách toàn bộ đơn hàng, hỗ trợ tìm kiếm và lọc theo trạng thái.
- `OrderDetail.tsx`: Chi tiết một đơn hàng, bao gồm bản đồ vị trí, thông tin khách hàng, tính năng chụp/tải ảnh minh chứng và nút "Trượt để hoàn tất".
- `MapView.tsx`: Bản đồ tổng quan hiển thị vị trí của tất cả các đơn hàng và vị trí hiện tại của tài xế.
- `Settings.tsx`: Cài đặt ứng dụng (Chế độ tối, ngôn ngữ, v.v.).

## 6. Tích hợp Bản đồ
Sử dụng `react-leaflet` để hiển thị bản đồ.
- Các marker được tùy chỉnh màu sắc dựa trên trạng thái đơn hàng (Đang Giao: Xanh dương, Chờ Lấy Hàng: Cam, Hoàn Thành: Xanh lá).
- Hỗ trợ lấy vị trí hiện tại của người dùng thông qua Geolocation API.
