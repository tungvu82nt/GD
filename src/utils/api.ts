import axios from 'axios';
import { useAuthStore } from '../store/useAuthStore';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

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
  phone?: string;
  email?: string;
  password: string;
}

export interface RegisterData {
  name: string;
  phone: string;
  email: string;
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
    const response = await apiClient.post('/auth/login', credentials);
    return response.data;
  },

  register: async (data: RegisterData): Promise<ApiResponse<{ token: string; user: User }>> => {
    const response = await apiClient.post('/auth/register', data);
    return response.data;
  },

  getProfile: async (): Promise<ApiResponse<{ user: User }>> => {
    const response = await apiClient.get('/auth/me');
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
    const response = await apiClient.get('/orders', { params });
    return response.data;
  },

  getOrderById: async (id: string): Promise<ApiResponse<Order>> => {
    const response = await apiClient.get(`/orders/${id}`);
    return response.data;
  },

  createOrder: async (data: Partial<Order>): Promise<ApiResponse<Order>> => {
    const response = await apiClient.post('/orders', data);
    return response.data;
  },

  updateOrderStatus: async (id: string, status: Order['status']): Promise<ApiResponse<Order>> => {
    const response = await apiClient.patch(`/orders/${id}/status`, { status });
    return response.data;
  },

  updateLocation: async (data: LocationUpdate): Promise<ApiResponse<Order>> => {
    const response = await apiClient.post('/orders/location/update', data);
    return response.data;
  },

  assignDriver: async (orderId: string, driverId: string): Promise<ApiResponse<Order>> => {
    const response = await apiClient.patch(`/orders/${orderId}/assign`, { driverId });
    return response.data;
  },
};

// Image API
export const imageAPI = {
  uploadImage: async (file: File): Promise<ApiResponse<{ url: string }>> => {
    const formData = new FormData();
    formData.append('image', file);

    const response = await apiClient.post('/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  analyzeImage: async (imageUrl: string): Promise<ApiResponse<{ description: string }>> => {
    const response = await apiClient.post('/analyze-image', { imageUrl });
    return response.data;
  },

  deleteImage: async (orderId: string, imageId: string): Promise<ApiResponse<{ success: boolean }>> => {
    const response = await apiClient.delete(`/orders/${orderId}/images/${imageId}`);
    return response.data;
  },

  getOrderImages: async (orderId: string): Promise<ApiResponse<{ images: Array<{ id: string; url: string; image_public_id?: string }> }>> => {
    const response = await apiClient.get(`/orders/${orderId}/images`);
    return response.data;
  },
};

export default apiClient;
