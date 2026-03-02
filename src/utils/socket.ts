import { io, Socket } from 'socket.io-client';

const SOCKET_URL = (import.meta as any).env?.VITE_API_URL || '';

// Socket instance
let socket: Socket | null = null;

// Connection status
let isConnected = false;
let connectionAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 5;

// Event listeners storage
type EventCallback = (data: any) => void;
const eventListeners = new Map<string, Set<EventCallback>>();

/**
 * Khởi tạo Socket.IO connection
 */
export const initSocket = (): Socket => {
  if (socket?.connected) {
    console.log('Socket đã được kết nối');
    return socket;
  }

  socket = io(SOCKET_URL, {
    autoConnect: true,
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: MAX_RECONNECT_ATTEMPTS,
    transports: ['websocket', 'polling'], // Ưu tiên websocket
    extraHeaders: {
      'ngrok-skip-browser-warning': 'true', // Bypass ngrok interstitial for mobile devices
    },
  });

  // Setup event listeners
  socket.on('connect', () => {
    console.log('✅ Socket connected:', socket?.id);
    isConnected = true;
    connectionAttempts = 0;
    emitEvent('socket-connected', { socketId: socket?.id });
  });

  socket.on('disconnect', (reason) => {
    console.log('❌ Socket disconnected:', reason);
    isConnected = false;
    emitEvent('socket-disconnected', { reason });
  });

  socket.on('connect_error', (error) => {
    console.error('Socket connection error:', error);
    connectionAttempts++;
    emitEvent('socket-error', { error, attempts: connectionAttempts });
  });

  socket.on('reconnect', (attemptNumber) => {
    console.log('🔄 Socket reconnected after', attemptNumber, 'attempts');
    isConnected = true;
    emitEvent('socket-reconnected', { attemptNumber });
  });

  socket.on('reconnect_failed', () => {
    console.error('❌ Socket reconnect failed after max attempts');
    isConnected = false;
    emitEvent('socket-reconnect-failed', {});
  });

  // Lắng nghe các sự kiện từ server
  setupServerEventListeners();

  return socket;
};

/**
 * Setup các event listeners từ server
 */
const setupServerEventListeners = () => {
  if (!socket) return;

  // Order updates
  socket.on('order-update', (data) => {
    console.log('📦 Order update received:', data);
    emitEvent('order-update', data);
  });

  socket.on('order-status-update', (data) => {
    console.log('🔄 Order status update:', data);
    emitEvent('order-status-update', data);
  });

  // Driver location updates
  socket.on('driver-location', (data) => {
    console.log('📍 Driver location update:', data);
    emitEvent('driver-location', data);
  });

  // Location update confirmation
  socket.on('location-updated', (data) => {
    console.log('✅ Location updated:', data);
    emitEvent('location-updated', data);
  });

  // Error messages
  socket.on('error', (data) => {
    console.error('❌ Socket error:', data);
    emitEvent('socket-error', data);
  });
};

/**
 * Phát sự kiện đến các listeners
 */
const emitEvent = (eventName: string, data: any) => {
  const listeners = eventListeners.get(eventName);
  if (listeners) {
    listeners.forEach((callback) => {
      try {
        callback(data);
      } catch (error) {
        console.error(`Error in event listener for ${eventName}:`, error);
      }
    });
  }
};

/**
 * Join vào room của driver để nhận updates
 */
export const joinDriverRoom = (userId: string): boolean => {
  if (!socket || !isConnected) {
    console.error('Socket chưa được kết nối');
    return false;
  }

  socket.emit('join-driver-room', userId);
  console.log(`👤 Joined driver room: ${userId}`);
  return true;
};

/**
 * Gửi cập nhật vị trí
 */
export const updateLocation = (
  lat: number,
  lng: number,
  orderId?: string
): boolean => {
  if (!socket || !isConnected) {
    console.error('Socket chưa được kết nối');
    return false;
  }

  const payload: any = { lat, lng };
  if (orderId) {
    payload.orderId = orderId;
  }

  socket.emit('location-update', payload);
  return true;
};

/**
 * Gửi cập nhật trạng thái đơn hàng
 */
export const updateOrderStatus = (orderId: string, status: string): boolean => {
  if (!socket || !isConnected) {
    console.error('Socket chưa được kết nối');
    return false;
  }

  socket.emit('order-status-update', { orderId, status });
  console.log(`📦 Updated order ${orderId} status to ${status}`);
  return true;
};

/**
 * Đăng ký listener cho sự kiện
 */
export const onSocketEvent = (eventName: string, callback: EventCallback): (() => void) => {
  // Thêm listener vào storage
  if (!eventListeners.has(eventName)) {
    eventListeners.set(eventName, new Set());
  }
  eventListeners.get(eventName)!.add(callback);

  // Return cleanup function
  return () => {
    const listeners = eventListeners.get(eventName);
    if (listeners) {
      listeners.delete(callback);
      if (listeners.size === 0) {
        eventListeners.delete(eventName);
      }
    }
  };
};

/**
 * Hủy đăng ký tất cả listeners của một sự kiện
 */
export const offSocketEvent = (eventName: string): void => {
  eventListeners.delete(eventName);
};

/**
 * Hủy đăng ký tất cả listeners
 */
export const clearAllSocketListeners = (): void => {
  eventListeners.clear();
};

/**
 * Ngắt kết nối socket
 */
export const disconnectSocket = (): void => {
  if (socket) {
    socket.disconnect();
    socket = null;
    isConnected = false;
    clearAllSocketListeners();
    console.log('🔌 Socket disconnected');
  }
};

/**
 * Kiểm tra trạng thái kết nối
 */
export const isSocketConnected = (): boolean => {
  return isConnected && socket?.connected === true;
};

/**
 * Lấy socket instance
 */
export const getSocket = (): Socket | null => {
  return socket;
};

/**
 * Gửi sự kiện custom đến server
 */
export const emitSocketEvent = (eventName: string, data: any): boolean => {
  if (!socket || !isConnected) {
    console.error('Socket chưa được kết nối');
    return false;
  }

  socket.emit(eventName, data);
  return true;
};

export default {
  initSocket,
  joinDriverRoom,
  updateLocation,
  updateOrderStatus,
  onSocketEvent,
  offSocketEvent,
  clearAllSocketListeners,
  disconnectSocket,
  isSocketConnected,
  getSocket,
  emitSocketEvent,
};
