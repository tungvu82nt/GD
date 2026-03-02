import React, { useState } from 'react';
import { Truck, User, Lock, Eye, EyeOff, Fingerprint } from 'lucide-react';
import { authAPI } from '../utils/api';
import { useAuthStore } from '../store/useAuthStore';

export default function Login({ onLogin }: { onLogin: () => void }) {
  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState('0123456789');
  const [password, setPassword] = useState('admin123');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuthStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      // Gửi phone hoặc username tùy theo input
      const isPhone = /^[0-9]{9,15}$/.test(username.trim());
      const credentials = isPhone
        ? { phone: username.trim(), password }
        : { username: username.trim(), password };

      console.log('[Login] Sending:', JSON.stringify(credentials));
      const response = await authAPI.login(credentials);
      console.log('[Login] Response:', JSON.stringify(response));

      // Extract token + user (hỗ trợ cả hai cấu trúc response)
      const token = response.data?.token || (response as any).token;
      const user = response.data?.user || (response as any).user;

      if (token && user) {
        login(user, token);
        onLogin();
      } else {
        setError('Phản hồi server không hợp lệ. Thử lại.');
      }
    } catch (err: any) {
      console.error('[Login] Error:', err);
      const msg = err.response?.data?.message || err.message || 'Đăng nhập thất bại. Vui lòng thử lại.';
      setError(`❌ ${msg}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-slate-50 dark:bg-slate-950 font-sans min-h-screen flex items-center justify-center p-0 sm:p-4 transition-colors duration-300">
      {/* Mobile Container */}
      <div className="w-full max-w-md bg-white dark:bg-slate-900 min-h-screen sm:min-h-0 sm:h-auto sm:rounded-2xl shadow-xl overflow-hidden relative flex flex-col transition-colors duration-300">
        {/* Header / Decoration */}
        <div className="relative h-48 w-full bg-blue-600/5 dark:bg-blue-600/10 flex flex-col items-center justify-center p-6 overflow-hidden">
          <div className="absolute inset-0 opacity-10 dark:opacity-20" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%232563eb' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")" }}></div>

          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2"></div>
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-blue-600/10 rounded-full blur-xl translate-y-1/2 -translate-x-1/2"></div>

          <div className="z-10 bg-white dark:bg-slate-800 p-4 rounded-xl shadow-lg mb-2">
            <Truck className="text-blue-600 dark:text-blue-500" size={36} />
          </div>
          <h2 className="text-blue-600 dark:text-blue-500 font-bold text-lg tracking-wide z-10">Logistics Dispatch</h2>
        </div>

        {/* Login Form Section */}
        <div className="flex-1 flex flex-col px-6 py-8">
          <h1 className="text-slate-900 dark:text-slate-100 text-3xl font-bold mb-8 text-center">Đăng Nhập</h1>

          {error && (
            <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            </div>
          )}

          <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
            {/* Username Field */}
            <div className="flex flex-col gap-2">
              <label className="text-slate-900 dark:text-slate-200 text-sm font-medium">Số điện thoại / Tên đăng nhập</label>
              <div className="relative group">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500">
                  <User size={20} />
                </div>
                <input
                  className="w-full pl-10 pr-4 h-12 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-blue-600 focus:border-blue-600 focus:outline-none transition-all"
                  placeholder="Nhập số điện thoại hoặc tên đăng nhập"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-center">
                <label className="text-slate-900 dark:text-slate-200 text-sm font-medium">Mật khẩu</label>
              </div>
              <div className="relative group">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500">
                  <Lock size={20} />
                </div>
                <input
                  className="w-full pl-10 pr-10 h-12 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-blue-600 focus:border-blue-600 focus:outline-none transition-all"
                  placeholder="Nhập mật khẩu"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                />
                <button
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-blue-600 transition-colors"
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={isLoading}
                  data-testid="password-toggle"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
              <div className="flex justify-end mt-1">
                <a className="text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors" href="#">Quên mật khẩu?</a>
              </div>
            </div>

            {/* Submit Button */}
            <button
              className="mt-4 w-full h-12 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold rounded-lg shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center gap-2 active:scale-[0.98] disabled:cursor-not-allowed"
              type="submit"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>ĐANG XỬ LÝ...</span>
                </>
              ) : (
                <span>ĐĂNG NHẬP</span>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="relative flex py-6 items-center">
            <div className="flex-grow border-t border-slate-200 dark:border-slate-800"></div>
            <span className="flex-shrink-0 mx-4 text-xs text-slate-400 font-medium uppercase">Hoặc</span>
            <div className="flex-grow border-t border-slate-200 dark:border-slate-800"></div>
          </div>

          {/* Biometric Login */}
          <div className="flex flex-col items-center gap-4">
            <button className="flex flex-col items-center justify-center gap-2 group cursor-pointer" onClick={onLogin}>
              <div className="w-14 h-14 rounded-full bg-slate-50 dark:bg-slate-800 flex items-center justify-center border border-slate-200 dark:border-slate-700 group-hover:border-blue-600 group-hover:bg-blue-600/5 transition-all">
                <Fingerprint className="text-blue-600 dark:text-blue-400" size={28} />
              </div>
              <span className="text-xs text-slate-500 font-medium">Vân tay / FaceID</span>
            </button>
          </div>

          {/* Register Link */}
          <div className="mt-auto pt-8 text-center">
            <p className="text-slate-600 dark:text-slate-400 text-sm">
              Chưa có tài khoản? <a className="text-blue-600 dark:text-blue-400 font-bold hover:underline" href="#">Đăng ký ngay</a>
            </p>
          </div>

          {/* Debug info - show in dev */}
          <div className="mt-4 p-2 bg-slate-50 dark:bg-slate-800 rounded text-[10px] text-slate-400 text-center">
            Admin: 0123456789 / admin123 · Driver: 0987654321 / password123
          </div>
        </div>
      </div>
    </div>
  );
}
