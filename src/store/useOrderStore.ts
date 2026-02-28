import { create } from 'zustand';
import { persist, StateStorage, createJSONStorage } from 'zustand/middleware';
import { get, set, del } from 'idb-keyval';
import { Order, INITIAL_ORDERS } from '../types';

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
  updateOrder: (updatedOrder: Order) => void;
  addOrderImage: (orderId: string, imageBase64: string) => void;
  removeOrderImage: (orderId: string, imageIndex: number) => void;
  resetOrders: () => void;
}

export const useOrderStore = create<OrderState>()(
  persist(
    (set) => ({
      orders: INITIAL_ORDERS,
      updateOrder: (updatedOrder) => set((state) => ({
        orders: state.orders.map(o => o.id === updatedOrder.id ? updatedOrder : o)
      })),
      addOrderImage: (orderId, imageBase64) => set((state) => ({
        orders: state.orders.map(o => o.id === orderId ? { ...o, images: [...o.images, imageBase64] } : o)
      })),
      removeOrderImage: (orderId, imageIndex) => set((state) => ({
        orders: state.orders.map(o => {
          if (o.id === orderId) {
            const newImages = [...o.images];
            newImages.splice(imageIndex, 1);
            return { ...o, images: newImages };
          }
          return o;
        })
      })),
      resetOrders: () => set({ orders: INITIAL_ORDERS })
    }),
    {
      name: 'logistics-order-storage',
      storage: createJSONStorage(() => storage),
    }
  )
);
