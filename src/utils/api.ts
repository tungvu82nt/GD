import axios from 'axios';
import { useAuthStore } from '../store/useAuthStore';

const API_BASE_URL = import.meta.env.VITE_API_URL || '';

// Tạo axios instance với cấu hình mặc định
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor để tự động attach JWT token vào request
apiClient.interceptors.request.use((config) => {
  const { token } = useAuthStore.getState();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor để xử lý lỗi global
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token hết hạn, xóa token và redirect về login
      useAuthStore.getState().logout();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Types
export interface LoginCredentials {
  username?: string;
  phone?: string;
  email?: string;
  password: string;
}

// Helper function to map backend order to frontend format
const mapOrderFromBackend = (backendOrder: any): Order => {
  // Map backend status to frontend display status
  let displayStatus: 'Chờ Lấy Hàng' | 'Đang Giao' | 'Hoàn Thành' = 'Chờ Lấy Hàng';
  if (backendOrder.status === 'IN_PROGRESS' || backendOrder.status === 'PICKING_UP' || backendOrder.status === 'DELIVERING' || backendOrder.status === 'ACCEPTED') {
    displayStatus = 'Đang Giao';
  } else if (backendOrder.status === 'COMPLETED' || backendOrder.status === 'DELIVERED') {
    displayStatus = 'Hoàn Thành';
  }

  return {
    id: backendOrder.id,
    code: backendOrder.code || backendOrder.id,
    customer: backendOrder.customer_name || backendOrder.customerName || '',
    phone: backendOrder.customer_phone || backendOrder.phone || backendOrder.customerPhone || '',
    address: backendOrder.delivery_address || backendOrder.pickup_address || backendOrder.address || '',
    status: displayStatus,
    driverId: backendOrder.driver_id || backendOrder.driverId,
    driverName: backendOrder.driver?.name || backendOrder.driverName,
    images: backendOrder.images?.map((img: any) => ({
      id: img.id || Date.now().toString(),
      url: img.image_url || img.url,
      image_public_id: img.image_public_id,
      createdAt: img.uploaded_at || new Date().toISOString()
    })) || [],
    amount: backendOrder.total_amount ? `${backendOrder.total_amount.toLocaleString()}đ` : '0đ',
    fee: backendOrder.delivery_fee ? `${backendOrder.delivery_fee.toLocaleString()}đ` : '0đ',
    type: backendOrder.type || backendOrder.order_type || 'Giao hàng',
    date: backendOrder.created_at ? new Date(backendOrder.created_at).toLocaleString('vi-VN') : new Date().toLocaleString('vi-VN'),
    lat: backendOrder.latitude || backendOrder.lat || 10.762622,
    lng: backendOrder.longitude || backendOrder.lng || 106.660172,
    note: backendOrder.note || backendOrder.notes,
  } as any;
};

export interface RegisterData {
  name: string;
  username?: string;
  phone: string;
  email?: string;
  password: string;
  role: 'ADMIN' | 'DRIVER' | 'USER';
}

export interface User {
  id: string;
  name: string;
  phone: string;
  email: string;
  role: 'ADMIN' | 'DRIVER' | 'USER';
  createdAt: string;
}

export interface Order {
  id: string;
  code: string;
  customerName: string;
  customerPhone: string;
  pickupAddress: string;
  deliveryAddress: string;
  status: 'PENDING' | 'ACCEPTED' | 'PICKING_UP' | 'DELIVERING' | 'DELIVERED' | 'CANCELLED';
  driverId?: string;
  driverName?: string;
  images: string[];
  totalAmount: number;
  deliveryFee: number;
  note?: string;
  paymentMethod: 'CASH' | 'BANK_TRANSFER';
  isPaid: boolean;
  createdAt: string;
  updatedAt: string;
  deliveredAt?: string;
  pickedUpAt?: string;
  acceptedAt?: string;
}

export interface LocationUpdate {
  driverId: string;
  lat: number;
  lng: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: {
    orders: T[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// Auth API
export const authAPI = {
  login: async (credentials: LoginCredentials): Promise<ApiResponse<{ token: string; user: User }>> => {
    const response = await apiClient.post('/api/auth/login', credentials);
    return response.data;
  },

  register: async (data: RegisterData): Promise<ApiResponse<{ token: string; user: User }>> => {
    const response = await apiClient.post('/api/auth/register', data);
    return response.data;
  },

  getProfile: async (): Promise<ApiResponse<{ user: User }>> => {
    const response = await apiClient.get('/api/auth/me');
    return response.data;
  },

  logout: () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_info');
  },
};

// Orders API
export const ordersAPI = {
  getOrders: async (params?: {
    page?: number;
    limit?: number;
    status?: string;
    driverId?: string;
  }): Promise<PaginatedResponse<Order>> => {
    const response = await apiClient.get('/api/orders', { params });
    // Map backend orders to frontend format
    const mappedOrders = response.data.data.orders.map((order: any) => mapOrderFromBackend(order));
    return {
      ...response.data,
      data: {
        ...response.data.data,
        orders: mappedOrders,
      },
    };
  },

  getOrderById: async (id: string): Promise<ApiResponse<Order>> => {
    const response = await apiClient.get(`/api/orders/${id}`);
    return {
      ...response.data,
      data: mapOrderFromBackend(response.data.data),
    };
  },

  createOrder: async (data: Partial<Order>): Promise<ApiResponse<Order>> => {
    const response = await apiClient.post('/api/orders', data);
    return {
      ...response.data,
      data: mapOrderFromBackend(response.data.data),
    };
  },

  updateOrderStatus: async (id: string, status: Order['status']): Promise<ApiResponse<Order>> => {
    const response = await apiClient.patch(`/api/orders/${id}/status`, { status });
    return {
      ...response.data,
      data: mapOrderFromBackend(response.data.data),
    };
  },

  updateLocation: async (data: LocationUpdate): Promise<ApiResponse<Order>> => {
    const response = await apiClient.post('/api/orders/location/update', data);
    return response.data;
  },

  assignDriver: async (orderId: string, driverId: string): Promise<ApiResponse<Order>> => {
    const response = await apiClient.patch(`/api/orders/${orderId}/assign`, { driverId });
    return {
      ...response.data,
      data: mapOrderFromBackend(response.data.data),
    };
  },
};

// Image API
export const imageAPI = {
  uploadImage: async (file: File): Promise<ApiResponse<{ url: string }>> => {
    const formData = new FormData();
    formData.append('image', file);

    const response = await apiClient.post('/api/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  analyzeImage: async (imageUrl: string): Promise<ApiResponse<{ description: string }>> => {
    const response = await apiClient.post('/api/analyze-image', { imageUrl });
    return response.data;
  },

  deleteImage: async (orderId: string, imageId: string): Promise<ApiResponse<{ success: boolean }>> => {
    const response = await apiClient.delete(`/api/orders/${orderId}/images/${imageId}`);
    return response.data;
  },

  getOrderImages: async (orderId: string): Promise<ApiResponse<{ images: Array<{ id: string; url: string; image_public_id?: string }> }>> => {
    const response = await apiClient.get(`/api/orders/${orderId}/images`);
    return response.data;
  },
};

export default apiClient;
