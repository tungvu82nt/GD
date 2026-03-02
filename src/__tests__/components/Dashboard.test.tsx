import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import * as React from 'react';
import Dashboard from '../../components/Dashboard';

vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    button: ({ children, ...props }: any) => <button {...props}>{children}</button>,
  },
  AnimatePresence: ({ children }: any) => <>{children}</>,
}));

vi.mock('../../utils/socket', () => ({
  initSocket: vi.fn(),
  joinDriverRoom: vi.fn(),
  onSocketEvent: vi.fn(),
  isSocketConnected: vi.fn().mockReturnValue(false),
}));

describe('Dashboard Component', () => {
  const mockOnNavigate = vi.fn();
  const mockOnNavigateMap = vi.fn();

  const mockOrders = [
    {
      id: '1',
      customer_name: 'John Doe',
      customer_phone: '0123456789',
      customer_address: '123 Main St',
      status: 'PENDING',
      created_at: new Date().toISOString(),
      notes: 'Test note',
    },
    {
      id: '2',
      customer_name: 'Jane Smith',
      customer_phone: '9876543210',
      customer_address: '456 Oak Ave',
      status: 'COMPLETED',
      created_at: new Date().toISOString(),
      notes: 'Completed order',
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    
    vi.mock('../../store/useAuthStore', () => ({
      useAuthStore: (selector: any) => {
        const mockState = {
          user: { id: '1', name: 'Test User', role: 'admin' },
          token: 'test-token',
          isAuthenticated: true,
          login: vi.fn(),
          logout: vi.fn(),
          checkAuth: vi.fn(),
          clearError: vi.fn(),
          setError: vi.fn(),
          error: null,
          isLoading: false,
        };
        return selector ? selector(mockState) : mockState;
      },
    }));

    vi.mock('../../store/useOrderStore', () => ({
      useOrderStore: (selector: any) => {
        const mockState = {
          orders: mockOrders,
          isLoading: false,
          error: null,
          totalOrders: 2,
          currentPage: 1,
          socketInitialized: false,
          fetchOrders: vi.fn(),
          fetchOrderById: vi.fn(),
          updateOrder: vi.fn(),
          updateOrderStatus: vi.fn(),
          addOrderImage: vi.fn(),
          removeOrderImage: vi.fn(),
          resetOrders: vi.fn(),
          initializeSocket: vi.fn(),
          cleanupSocket: vi.fn(),
        };
        return selector ? selector(mockState) : mockState;
      },
    }));
  });

  it('should render dashboard with statistics', async () => {
    render(<Dashboard onNavigate={mockOnNavigate} onNavigateMap={mockOnNavigateMap} />);

    expect(screen.getByText(/Dashboard/i)).toBeInTheDocument();
    expect(screen.getByText(/Tổng đơn hàng/i)).toBeInTheDocument();
    expect(screen.getByText(/Chờ xử lý/i)).toBeInTheDocument();
    expect(screen.getByText(/Hoàn thành/i)).toBeInTheDocument();
    expect(screen.getByText(/Hiệu suất/i)).toBeInTheDocument();
  });

  it('should display correct order statistics', async () => {
    render(<Dashboard onNavigate={mockOnNavigate} onNavigateMap={mockOnNavigateMap} />);

    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
  });

  it('should render orders list', async () => {
    render(<Dashboard onNavigate={mockOnNavigate} onNavigateMap={mockOnNavigateMap} />);

    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('Jane Smith')).toBeInTheDocument();
    expect(screen.getByText('0123456789')).toBeInTheDocument();
    expect(screen.getByText('9876543210')).toBeInTheDocument();
  });

  it('should show loading state when fetching orders', async () => {
    vi.mock('../../store/useOrderStore', () => ({
      useOrderStore: (selector: any) => {
        const mockState = {
          orders: [],
          isLoading: true,
          error: null,
          totalOrders: 0,
          currentPage: 1,
          socketInitialized: false,
          fetchOrders: vi.fn(),
          fetchOrderById: vi.fn(),
          updateOrder: vi.fn(),
          updateOrderStatus: vi.fn(),
          addOrderImage: vi.fn(),
          removeOrderImage: vi.fn(),
          resetOrders: vi.fn(),
          initializeSocket: vi.fn(),
          cleanupSocket: vi.fn(),
        };
        return selector ? selector(mockState) : mockState;
      },
    }));

    render(<Dashboard onNavigate={mockOnNavigate} onNavigateMap={mockOnNavigateMap} />);

    expect(screen.getByText(/đang tải/i)).toBeInTheDocument();
  });

  it('should show error message when fetch fails', async () => {
    vi.mock('../../store/useOrderStore', () => ({
      useOrderStore: (selector: any) => {
        const mockState = {
          orders: [],
          isLoading: false,
          error: 'Failed to fetch orders',
          totalOrders: 0,
          currentPage: 1,
          socketInitialized: false,
          fetchOrders: vi.fn(),
          fetchOrderById: vi.fn(),
          updateOrder: vi.fn(),
          updateOrderStatus: vi.fn(),
          addOrderImage: vi.fn(),
          removeOrderImage: vi.fn(),
          resetOrders: vi.fn(),
          initializeSocket: vi.fn(),
          cleanupSocket: vi.fn(),
        };
        return selector ? selector(mockState) : mockState;
      },
    }));

    render(<Dashboard onNavigate={mockOnNavigate} onNavigateMap={mockOnNavigateMap} />);

    expect(screen.getByText(/Failed to fetch orders/i)).toBeInTheDocument();
  });

  it('should handle order selection when clicking view details', async () => {
    render(<Dashboard onNavigate={mockOnNavigate} onNavigateMap={mockOnNavigateMap} />);

    const viewButtons = screen.getAllByRole('button', { name: /chi tiết/i });
    if (viewButtons.length > 0) {
      fireEvent.click(viewButtons[0]);
      
      expect(mockOnNavigate).toHaveBeenCalledWith(mockOrders[0]);
    }
  });

  it('should handle navigation to map view', async () => {
    render(<Dashboard onNavigate={mockOnNavigate} onNavigateMap={mockOnNavigateMap} />);

    const mapButton = screen.getByRole('button', { name: /bản đồ/i });
    fireEvent.click(mapButton);

    expect(mockOnNavigateMap).toHaveBeenCalled();
  });

  it('should filter orders by status when using filter dropdown', async () => {
    render(<Dashboard onNavigate={mockOnNavigate} onNavigateMap={mockOnNavigateMap} />);

    const filterSelect = screen.getByRole('combobox');
    expect(filterSelect).toBeInTheDocument();

    fireEvent.change(filterSelect, { target: { value: 'PENDING' } });

    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.queryByText('Jane Smith')).not.toBeInTheDocument();
  });

  it('should handle refresh orders', async () => {
    render(<Dashboard onNavigate={mockOnNavigate} onNavigateMap={mockOnNavigateMap} />);

    const refreshButton = screen.getByRole('button', { name: /làm mới/i });
    fireEvent.click(refreshButton);

    const { useOrderStore } = await import('../../store/useOrderStore');
    const state = useOrderStore.getState();
    expect(state.fetchOrders).toHaveBeenCalled();
  });

  it('should calculate performance percentage correctly', async () => {
    const mixedOrders = [
      { ...mockOrders[0], status: 'PENDING' },
      { ...mockOrders[1], status: 'COMPLETED' },
      { ...mockOrders[0], id: '3', status: 'COMPLETED' },
    ];

    vi.mock('../../store/useOrderStore', () => ({
      useOrderStore: (selector: any) => {
        const mockState = {
          orders: mixedOrders,
          isLoading: false,
          error: null,
          totalOrders: 3,
          currentPage: 1,
          socketInitialized: false,
          fetchOrders: vi.fn(),
          fetchOrderById: vi.fn(),
          updateOrder: vi.fn(),
          updateOrderStatus: vi.fn(),
          addOrderImage: vi.fn(),
          removeOrderImage: vi.fn(),
          resetOrders: vi.fn(),
          initializeSocket: vi.fn(),
          cleanupSocket: vi.fn(),
        };
        return selector ? selector(mockState) : mockState;
      },
    }));

    render(<Dashboard onNavigate={mockOnNavigate} onNavigateMap={mockOnNavigateMap} />);

    expect(screen.getByText(/67%/i)).toBeInTheDocument();
  });

  it('should handle empty orders state', async () => {
    vi.mock('../../store/useOrderStore', () => ({
      useOrderStore: (selector: any) => {
        const mockState = {
          orders: [],
          isLoading: false,
          error: null,
          totalOrders: 0,
          currentPage: 1,
          socketInitialized: false,
          fetchOrders: vi.fn(),
          fetchOrderById: vi.fn(),
          updateOrder: vi.fn(),
          updateOrderStatus: vi.fn(),
          addOrderImage: vi.fn(),
          removeOrderImage: vi.fn(),
          resetOrders: vi.fn(),
          initializeSocket: vi.fn(),
          cleanupSocket: vi.fn(),
        };
        return selector ? selector(mockState) : mockState;
      },
    }));

    render(<Dashboard onNavigate={mockOnNavigate} onNavigateMap={mockOnNavigateMap} />);

    expect(screen.getByText(/không có đơn hàng/i)).toBeInTheDocument();
  });

  it('should display order status badges correctly', async () => {
    render(<Dashboard onNavigate={mockOnNavigate} onNavigateMap={mockOnNavigateMap} />);

    expect(screen.getByText(/PENDING/i)).toBeInTheDocument();
    expect(screen.getByText(/COMPLETED/i)).toBeInTheDocument();
  });

  it('should handle order notes display', async () => {
    render(<Dashboard onNavigate={mockOnNavigate} onNavigateMap={mockOnNavigateMap} />);

    expect(screen.getByText('Test note')).toBeInTheDocument();
    expect(screen.getByText('Completed order')).toBeInTheDocument();
  });
});
