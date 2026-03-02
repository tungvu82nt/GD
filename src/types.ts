export interface OrderImage {
  id: string;
  url: string;
  image_public_id?: string;
  createdAt?: string;
}

export interface Order {
  id: string;
  customer: string;
  phone: string;
  address: string;
  lat: number;
  lng: number;
  status: 'Chờ Lấy Hàng' | 'Đang Giao' | 'Hoàn Thành';
  amount: string;
  type: string;
  fee: string;
  date: string;
  images: OrderImage[];
  // Additional fields from backend
  customer_name?: string;
  customer_phone?: string;
  pickup_address?: string;
  delivery_address?: string;
  code?: string;
  totalAmount?: number;
  deliveryFee?: number;
}

export interface AIAnalysisData {
  confidence?: number;
  detectedObjects?: string[];
  quality?: {
    clarity?: boolean | string;
    lighting?: boolean | string;
    completeness?: boolean | string;
    [key: string]: boolean | string | undefined;
  };
  [key: string]: any;
}

export interface AIAnalysis {
  success: boolean;
  message: string;
  data?: AIAnalysisData;
  timestamp?: string;
}

export const INITIAL_ORDERS: Order[] = [
  { 
    id: 'DH123456', 
    customer: 'Trần Văn An', 
    phone: '0901234567',
    address: '123 Đường Lê Lợi, Quận 1, TP.HCM', 
    lat: 10.7732,
    lng: 106.7005,
    status: 'Đang Giao', 
    amount: '500.000đ', 
    type: 'Đồ điện tử (Dễ vỡ)', 
    fee: '35.000đ', 
    date: 'Hôm nay, 10:30 AM',
    images: [],
    customer_name: 'Trần Văn An',
    customer_phone: '0901234567',
  },
  { 
    id: 'DH123457', 
    customer: 'Nguyễn Thị B', 
    phone: '0987654321',
    address: '45 Nguyễn Huệ, Quận 1, TP.HCM', 
    lat: 10.7745,
    lng: 106.7032,
    status: 'Chờ Lấy Hàng', 
    amount: '250.000đ', 
    type: 'Quần áo', 
    fee: '20.000đ', 
    date: 'Hôm nay, 09:15 AM',
    images: [],
    customer_name: 'Nguyễn Thị B',
    customer_phone: '0987654321',
  },
  { 
    id: 'DH123458', 
    customer: 'Lê Văn C', 
    phone: '0912345678',
    address: '8 Nguyễn Văn Linh, Quận 7, TP.HCM', 
    lat: 10.7325,
    lng: 106.7135,
    status: 'Hoàn Thành', 
    amount: '1.200.000đ', 
    type: 'Thực phẩm', 
    fee: '50.000đ', 
    date: 'Hôm qua, 14:20 PM',
    images: [
      'https://lh3.googleusercontent.com/aida-public/AB6AXuA0fgJrrehnh-7mYMEEd3sp6oPOGz8XmZmvqy2cZg3AaSdfLN_X-_fBiveYAqCXdmmPvemghJRer6XNKTnHSF9RzJoP5oYCLECz6T7zU0onsUqFhpfel67ZnbJfpylgSUwdNP8zXIniQ6rBWUC2cWh8xN_RLAErIHws9OteHRkA1YfjYzKPtP-bOEBBDcaeeFlLcJas6bIocRGpQrdVotVqVTWNm7e7DZSc0LCT-pGWNO1uyT7Lm4vGIHk_txHZ9daGDoX_M7PZexs',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAVpENa-Wdo1xevCifTUgXoylEJ0MBkpDniD4m8JSCvlrNdn4cACwqSzwm7A9_zkpWT_6JinPXyl2epbcAb76qYeYX8X7ivBJ3e3M6RF1KJHjc7enY83JtSO1zilFK-sk8UqyBR3_pAGAIBMyilgeH_9BHov-l7wFk_9hPjLeoNm-JzgxRjarJJs-k4awMPilrUbkdRvKj_cv4YlB5JtNXoJ0fAIVQELU6gkVTMpU8jmOHWP0ODE0757HOVpg8CLkm60kXWnUS5-NE'
    ],
    customer_name: 'Lê Văn C',
    customer_phone: '0912345678',
  },
];
