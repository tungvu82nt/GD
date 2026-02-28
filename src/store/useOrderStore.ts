import { create } from 'zustand';
import { persist, StateStorage, createJSONStorage } from 'zustand/middleware';
import { get, set, del } from 'idb-keyval';
import { Order } from '../types';
import { ordersAPI, imageAPI } from '../utils/api';
import { initSocket, joinDriverRoom, onSocketEvent, isSocketConnected } from '../utils/socket';

const storage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    return (await get(name)) || null;
  },
  setItem: async (name: string, value: string): Promise<void> => {
    await set(name, value);
  },
  removeItem: async (name: string): Promise<void> => {
    await del(name);
  },
};

interface OrderState {
  orders: Order[];
  isLoading: boolean;
  error: string | null;
  totalOrders: number;
  currentPage: number;
  socketInitialized: boolean;
  fetchOrders: (params?: { page?: number; limit?: number; status?: string }) => Promise<void>;
  fetchOrderById: (orderId: string) => Promise<Order | null>;
  updateOrder: (updatedOrder: Order) => void;
  updateOrderStatus: (orderId: string, status: string, proofOfDelivery?: string[]) => Promise<void>;
  addOrderImage: (orderId: string, imageUrl: string, imageId?: string, imagePublicId?: string) => void;
  removeOrderImage: (orderId: string, imageId: string) => Promise<void>;
  resetOrders: () => void;
  initializeSocket: (userId: string) => void;
  cleanupSocket: () => void;
}

export const useOrderStore = create<OrderState>()(
  persist(
    (set, get) => ({
      orders: [],
      isLoading: false,
      error: null,
      totalOrders: 0,
      currentPage: 1,
      socketInitialized: false,
      
      fetchOrders: async (params) => {
        set({ isLoading: true, error: null });
        try {
          const response = await ordersAPI.getOrders(params);
          set({ 
            orders: response.data.orders, 
            totalOrders: response.data.total,
            currentPage: params?.page || 1,
            isLoading: false 
          });
        } catch (error: any) {
          set({ 
            error: error.response?.data?.message || 'Không thể tải danh sách đơn hàng',
            isLoading: false 
          });
        }
      },
      
      fetchOrderById: async (orderId: string) => {
        try {
          const response = await ordersAPI.getOrderById(orderId);
          return response.data;
        } catch (error: any) {
          console.error('Error fetching order:', error);
          return null;
        }
      },
      
      updateOrder: (updatedOrder) => set((state) => ({
        orders: state.orders.map(o => o.id === updatedOrder.id ? updatedOrder : o)
      })),
      
      updateOrderStatus: async (orderId, status, proofOfDelivery) => {
        try {
          const response = await ordersAPI.updateOrderStatus(orderId, { status, proofOfDelivery });
          if (response.data) {
            set((state) => ({
              orders: state.orders.map(o => o.id === orderId ? response.data : o)
            }));
          }
        } catch (error: any) {
          console.error('Error updating order status:', error);
          throw error;
        }
      },
      
      addOrderImage: (orderId, imageUrl, imageId, imagePublicId) => set((state) => ({
        orders: state.orders.map(o => 
          o.id === orderId 
            ? { 
                ...o, 
                images: [...o.images, { 
                  id: imageId || Date.now().toString(), 
                  url: imageUrl,
                  image_public_id: imagePublicId,
                  createdAt: new Date().toISOString()
                }] 
              } 
            : o
        )
      })),
      
      removeOrderImage: async (orderId, imageId) => {
        try {
          // Gọi API để xóa ảnh khỏi backend
          await imageAPI.deleteImage(orderId, imageId);
          
          // Cập nhật local state sau khi xóa thành công
          set((state) => ({
            orders: state.orders.map(o => 
              o.id === orderId 
                ? { 
                    ...o, 
                    images: o.images.filter(img => img.id !== imageId) 
                  } 
                : o
            )
          }));
        } catch (error: any) {
          console.error('Error deleting image:', error);
          throw error;
        }
      },
      
      resetOrders: () => set({ orders: [], totalOrders: 0, currentPage: 1, isLoading: false, error: null }),
      
      initializeSocket: (userId: string) => {
        if (get().socketInitialized) {
          console.log('Socket đã được khởi tạo');
          return;
        }
        
        try {
          // Khởi tạo socket connection
          const socket = initSocket();
          
          // Join vào room của driver
          setTimeout(() => {
            joinDriverRoom(userId);
          }, 500);
          
          // Đăng ký lắng nghe order updates
          const unsubscribeOrderUpdate = onSocketEvent('order-update', (data) => {
            console.log('📦 Received order update:', data);
            set((state) => ({
              orders: state.orders.map(o => o.id === data.orderId ? { ...o, ...data } : o)
            }));
          });
          
          const unsubscribeOrderStatus = onSocketEvent('order-status-update', (data) => {
            console.log('🔄 Received order status update:', data);
            set((state) => ({
              orders: state.orders.map(o => o.id === data.orderId ? { ...o, status: data.status } : o)
            }));
          });
          
          const unsubscribeDriverLocation = onSocketEvent('driver-location', (data) => {
            console.log('📍 Received driver location update:', data);
            // Cập nhật vị trí tài xế nếu cần
          });
          
          set({ socketInitialized: true });
          
          // Cleanup function sẽ được gọi khi unmount
          return () => {
            unsubscribeOrderUpdate();
            unsubscribeOrderStatus();
            unsubscribeDriverLocation();
          };
        } catch (error) {
          console.error('Lỗi khi khởi tạo socket:', error);
          set({ error: 'Không thể kết nối real-time' });
        }
      },
      
      cleanupSocket: () => {
        const { socketInitialized } = get();
        if (socketInitialized) {
          import('../utils/socket').then(({ disconnectSocket }) => {
            disconnectSocket();
            set({ socketInitialized: false });
          });
        }
      }
    }),
    {
      name: 'logistics-order-storage',
      storage: createJSONStorage(() => storage),
      partialize: (state) => ({ orders: state.orders, totalOrders: state.totalOrders, currentPage: state.currentPage }),
    }
  )
);
