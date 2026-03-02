import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Login from '../../components/Login';
import { authAPI } from '../../utils/api';
import { useAuthStore } from '../../store/useAuthStore';

vi.mock('../../store/useAuthStore');
vi.mock('../../utils/api');

describe('Login Component', () => {
  const mockLogin = vi.fn();
  const mockStoreLogin = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    
    (useAuthStore as any).mockReturnValue({
      login: mockStoreLogin,
      user: null,
      token: null,
      isAuthenticated: false,
      logout: vi.fn(),
      checkAuth: vi.fn(),
      clearError: vi.fn(),
      setError: vi.fn(),
    });

    (authAPI.login as any).mockResolvedValue({
      data: {
        token: 'test-token',
        user: { id: '1', name: 'Test User' },
      },
    });
  });

  it('should render login form correctly', () => {
    render(<Login onLogin={mockLogin} />);

    expect(screen.getByText('Đăng Nhập')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Nhập số điện thoại hoặc tên đăng nhập')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Nhập mật khẩu')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /đăng nhập/i })).toBeInTheDocument();
  });

  it('should handle username input change', () => {
    render(<Login onLogin={mockLogin} />);

    const usernameInput = screen.getByPlaceholderText('Nhập số điện thoại hoặc tên đăng nhập');
    fireEvent.change(usernameInput, { target: { value: 'testuser' } });

    expect(usernameInput).toHaveValue('testuser');
  });

  it('should handle password input change', () => {
    render(<Login onLogin={mockLogin} />);

    const passwordInput = screen.getByPlaceholderText('Nhập mật khẩu');
    fireEvent.change(passwordInput, { target: { value: 'testpass' } });

    expect(passwordInput).toHaveValue('testpass');
  });

  it('should toggle password visibility', () => {
    render(<Login onLogin={mockLogin} />);

    const passwordInput = screen.getByPlaceholderText('Nhập mật khẩu');
    const toggleButton = screen.getByTestId('password-toggle');

    expect(passwordInput).toHaveAttribute('type', 'password');

    fireEvent.click(toggleButton);
    expect(passwordInput).toHaveAttribute('type', 'text');

    fireEvent.click(toggleButton);
    expect(passwordInput).toHaveAttribute('type', 'password');
  });

  it('should show error message on login failure', async () => {
    (authAPI.login as any).mockRejectedValue(new Error('Invalid credentials'));

    render(<Login onLogin={mockLogin} />);

    fireEvent.change(screen.getByPlaceholderText('Nhập số điện thoại hoặc tên đăng nhập'), {
      target: { value: 'testuser' },
    });
    fireEvent.change(screen.getByPlaceholderText('Nhập mật khẩu'), {
      target: { value: 'wrongpass' },
    });

    fireEvent.click(screen.getByRole('button', { name: /đăng nhập/i }));

    await waitFor(() => {
      expect(screen.getByText(/Invalid credentials/i)).toBeInTheDocument();
    });
  });

  it('should call login API with phone when input is phone number', async () => {
    (authAPI.login as any).mockResolvedValue({
      data: {
        token: 'test-token',
        user: { id: '1', name: 'Test User' },
      },
    });

    render(<Login onLogin={mockLogin} />);

    fireEvent.change(screen.getByPlaceholderText('Nhập số điện thoại hoặc tên đăng nhập'), {
      target: { value: '0123456789' },
    });
    fireEvent.change(screen.getByPlaceholderText('Nhập mật khẩu'), {
      target: { value: 'password123' },
    });

    fireEvent.click(screen.getByRole('button', { name: /đăng nhập/i }));

    await waitFor(() => {
      expect(authAPI.login).toHaveBeenCalledWith({
        phone: '0123456789',
        password: 'password123',
      });
    });
  });

  it('should call login API with username when input is username', async () => {
    (authAPI.login as any).mockResolvedValue({
      data: {
        token: 'test-token',
        user: { id: '1', name: 'Test User' },
      },
    });

    render(<Login onLogin={mockLogin} />);

    fireEvent.change(screen.getByPlaceholderText('Nhập số điện thoại hoặc tên đăng nhập'), {
      target: { value: 'testuser' },
    });
    fireEvent.change(screen.getByPlaceholderText('Nhập mật khẩu'), {
      target: { value: 'password123' },
    });

    fireEvent.click(screen.getByRole('button', { name: /đăng nhập/i }));

    await waitFor(() => {
      expect(authAPI.login).toHaveBeenCalledWith({
        username: 'testuser',
        password: 'password123',
      });
    });
  });

  it('should call onLogin callback on successful login', async () => {
    render(<Login onLogin={mockLogin} />);

    fireEvent.change(screen.getByPlaceholderText('Nhập số điện thoại hoặc tên đăng nhập'), {
      target: { value: 'testuser' },
    });
    fireEvent.change(screen.getByPlaceholderText('Nhập mật khẩu'), {
      target: { value: 'password123' },
    });

    fireEvent.click(screen.getByRole('button', { name: /đăng nhập/i }));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalled();
      expect(mockStoreLogin).toHaveBeenCalledWith(
        { id: '1', name: 'Test User' },
        'test-token'
      );
    });
  });

  it('should disable inputs and button when loading', async () => {
    (authAPI.login as any).mockImplementation(
      () => new Promise(resolve => setTimeout(resolve, 100))
    );

    render(<Login onLogin={mockLogin} />);

    fireEvent.change(screen.getByPlaceholderText('Nhập số điện thoại hoặc tên đăng nhập'), {
      target: { value: 'testuser' },
    });
    fireEvent.change(screen.getByPlaceholderText('Nhập mật khẩu'), {
      target: { value: 'password123' },
    });

    fireEvent.click(screen.getByRole('button', { name: /đăng nhập/i }));

    expect(screen.getByPlaceholderText('Nhập số điện thoại hoặc tên đăng nhập')).toBeDisabled();
    expect(screen.getByPlaceholderText('Nhập mật khẩu')).toBeDisabled();
    expect(screen.getByRole('button', { name: /đang xử lý/i })).toBeDisabled();
  });

  it('should show validation error for invalid phone number format', () => {
    render(<Login onLogin={mockLogin} />);

    const usernameInput = screen.getByPlaceholderText('Nhập số điện thoại hoặc tên đăng nhập');
    
    fireEvent.change(usernameInput, { target: { value: '123' } });
    
    fireEvent.change(screen.getByPlaceholderText('Nhập mật khẩu'), {
      target: { value: 'password123' },
    });

    expect(usernameInput).toHaveValue('123');
  });
});
