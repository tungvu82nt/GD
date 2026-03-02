import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useOrderStore } from '../../store/useOrderStore';
import { ordersAPI } from '../../utils/api';

vi.mock('../../utils/api', () => ({
  ordersAPI: {
    getOrders: vi.fn(),
    getOrderById: vi.fn(),
    updateOrderStatus: vi.fn(),
  },
  imageAPI: {
    deleteImage: vi.fn(),
  },
}));

vi.mock('idb-keyval', () => ({
  get: vi.fn().mockResolvedValue(null),
  set: vi.fn().mockResolvedValue(undefined),
  del: vi.fn().mockResolvedValue(undefined),
  clear: vi.fn().mockResolvedValue(undefined),
  keys: vi.fn().mockResolvedValue([]),
}));

describe('useOrderStore', () => {
  beforeEach(() => {
    const store = useOrderStore.getState();
    store.resetOrders();
    vi.clearAllMocks();
  });

  it('should initialize with default values', () => {
    const store = useOrderStore.getState();
    expect(store.orders).toEqual([]);
    expect(store.isLoading).toBe(false);
    expect(store.error).toBeNull();
    expect(store.totalOrders).toBe(0);
    expect(store.currentPage).toBe(1);
    expect(store.socketInitialized).toBe(false);
  });

  it('should fetch orders successfully', async () => {
    const mockOrders = [
      {
        id: '1',
        customer_name: 'John Doe',
        customer_phone: '0123456789',
        status: 'PENDING',
        created_at: new Date().toISOString(),
      },
      {
        id: '2',
        customer_name: 'Jane Smith',
        customer_phone: '9876543210',
        status: 'COMPLETED',
        created_at: new Date().toISOString(),
      },
    ];

    (ordersAPI.getOrders as any).mockResolvedValue({
      data: {
        orders: mockOrders,
        total: 2,
      },
    });

    const store = useOrderStore.getState();
    await store.fetchOrders({ page: 1, limit: 10 });

    const state = useOrderStore.getState();
    expect(state.orders).toEqual(mockOrders);
    expect(state.totalOrders).toBe(2);
    expect(state.currentPage).toBe(1);
    expect(state.isLoading).toBe(false);
    expect(ordersAPI.getOrders).toHaveBeenCalledWith({ page: 1, limit: 10 });
  });

  it('should handle fetch orders error', async () => {
    (ordersAPI.getOrders as any).mockRejectedValue({
      response: {
        data: {
          message: 'Không thể tải danh sách đơn hàng',
        },
      },
    });

    const store = useOrderStore.getState();
    await store.fetchOrders();

    const state = useOrderStore.getState();
    expect(state.orders).toEqual([]);
    expect(state.error).toBe('Không thể tải danh sách đơn hàng');
    expect(state.isLoading).toBe(false);
  });

  it('should update order status successfully', async () => {
    const mockOrder = {
      id: '1',
      customer_name: 'John Doe',
      customer_phone: '0123456789',
      status: 'PENDING',
      created_at: new Date().toISOString(),
    };

    (ordersAPI.updateOrderStatus as any).mockResolvedValue({
      success: true,
      data: {
        ...mockOrder,
        id: '1',
        status: 'COMPLETED',
      },
    });

    const store = useOrderStore.getState();
    
    store.updateOrder(mockOrder);

    await store.updateOrderStatus('1', 'COMPLETED');

    const state = useOrderStore.getState();
    expect(state.orders[0].status).toBe('COMPLETED');
    expect(ordersAPI.updateOrderStatus).toHaveBeenCalledWith('1', { status: 'COMPLETED' });
  });

  it('should reset orders state', () => {
    const store = useOrderStore.getState();
    
    store.updateOrder({
      id: '1',
      customer_name: 'John Doe',
      customer_phone: '0123456789',
      status: 'PENDING',
      created_at: new Date().toISOString(),
    });

    store.resetOrders();

    const state = useOrderStore.getState();
    expect(state.orders).toEqual([]);
    expect(state.totalOrders).toBe(0);
    expect(state.currentPage).toBe(1);
  });
});
