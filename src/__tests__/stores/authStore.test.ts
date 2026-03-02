import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useAuthStore } from '../../store/useAuthStore';

vi.mock('idb-keyval', () => ({
  get: vi.fn().mockResolvedValue(null),
  set: vi.fn().mockResolvedValue(undefined),
  del: vi.fn().mockResolvedValue(undefined),
  clear: vi.fn().mockResolvedValue(undefined),
  keys: vi.fn().mockResolvedValue([]),
}));

describe('useAuthStore', () => {
  beforeEach(() => {
    // Reset store before each test
    const store = useAuthStore.getState();
    store.logout();
  });

  it('should initialize with default values', () => {
    const store = useAuthStore.getState();
    expect(store.user).toBeNull();
    expect(store.token).toBeNull();
    expect(store.isAuthenticated).toBe(false);
  });

  it('should login successfully', () => {
    const mockUser = {
      id: '1',
      name: 'Test User',
      username: 'testuser',
      phone: '0123456789',
      email: 'test@example.com',
      role: 'driver'
    };
    const mockToken = 'test-jwt-token';

    const store = useAuthStore.getState();
    store.login(mockUser, mockToken);

    const state = useAuthStore.getState();
    expect(state.user).toEqual(mockUser);
    expect(state.token).toBe(mockToken);
    expect(state.isAuthenticated).toBe(true);
  });

  it('should logout successfully', () => {
    const mockUser = {
      id: '1',
      name: 'Test User',
      username: 'testuser',
      phone: '0123456789',
      email: 'test@example.com',
      role: 'driver'
    };
    const mockToken = 'test-jwt-token';

    const store = useAuthStore.getState();
    store.login(mockUser, mockToken);
    
    // Verify logged in
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    
    // Logout
    store.logout();
    
    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.token).toBeNull();
    expect(state.isAuthenticated).toBe(false);
  });

  it('should update user information', () => {
    const mockUser = {
      id: '1',
      name: 'Test User',
      username: 'testuser',
      phone: '0123456789',
      email: 'test@example.com',
      role: 'driver'
    };
    const mockToken = 'test-jwt-token';

    const store = useAuthStore.getState();
    store.login(mockUser, mockToken);
    
    // Update user
    store.updateUser({ name: 'Updated Name', phone: '9876543210' });
    
    const state = useAuthStore.getState();
    expect(state.user?.name).toBe('Updated Name');
    expect(state.user?.phone).toBe('9876543210');
    expect(state.user?.id).toBe('1'); // Should keep original id
  });

  it('should reset auth state', () => {
    const mockUser = {
      id: '1',
      name: 'Test User',
      username: 'testuser',
      phone: '0123456789',
      email: 'test@example.com',
      role: 'driver'
    };
    const mockToken = 'test-jwt-token';

    const store = useAuthStore.getState();
    store.login(mockUser, mockToken);
    
    // Reset auth
    store.resetAuth();
    
    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.token).toBeNull();
    expect(state.isAuthenticated).toBe(false);
  });
});
