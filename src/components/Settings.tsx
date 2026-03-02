import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User, Bell, Shield, Moon, CircleHelp, LogOut,
  ChevronRight, Smartphone, Globe
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';

export default function Settings() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    // Check initial state
    if (document.documentElement.classList.contains('dark')) {
      setIsDarkMode(true);
    }
  }, []);

  const toggleDarkMode = () => {
    if (isDarkMode) {
      document.documentElement.classList.remove('dark');
      setIsDarkMode(false);
    } else {
      document.documentElement.classList.add('dark');
      setIsDarkMode(true);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-900 overflow-y-auto transition-colors duration-200">
      <header className="px-4 py-6 bg-white dark:bg-slate-800 border-b border-slate-100 dark:border-slate-700 shadow-sm transition-colors duration-200">
        <h1 className="font-bold text-xl text-slate-900 dark:text-white mb-6">Cài đặt</h1>

        <div className="flex items-center gap-4">
          <img
            alt="User Avatar"
            className="w-16 h-16 rounded-full border-2 border-slate-100 dark:border-slate-700 object-cover shadow-sm"
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuAVBsi1SFXUrNZGtU2PPYWAs2N1tL03Nti44TjFlMACclWncub-vcOIyC1U-oWobHuY32-U4wpUOiKcEaNOX4llGzSJO6ARCZFjQgYXR0fFoInVDizCNEb13MwJp7PFunuqfvnSXRbB4PCgh6obQv2zhLMoYO1bIp5QxJTwNm02STcXGba7bZeS4rGkHQ3aCT18V6c_YhwpLb9YaIkYizf9wRfaheuDXrV7We0yR8fgElyiAwITJSzadEGn8owZR3v66ln502dRvfQ"
          />
          <div>
            <h2 className="font-bold text-lg text-slate-900 dark:text-white capitalize">{user?.name || 'Nguyễn Văn Tài Xế'}</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">SĐT: {user?.phone || 'Chưa cập nhật'}</p>
            <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-[10px] font-bold uppercase tracking-wide">
              {user?.role === 'DRIVER' ? 'Tài Xế' : user?.role === 'ADMIN' ? 'Quản Trị' : 'Đang hoạt động'}
            </span>
          </div>
        </div>
      </header>

      <main className="p-4 space-y-6">
        {/* Section 1 */}
        <section>
          <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3 ml-2">Tài khoản</h3>
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden transition-colors duration-200">
            <SettingItem icon={<User size={20} />} title="Thông tin cá nhân" onClick={() => navigate('/profile')} />
            <SettingItem icon={<Shield size={20} />} title="Bảo mật & Mật khẩu" onClick={() => navigate('/security')} />
            <SettingItem icon={<Smartphone size={20} />} title="Thiết bị đăng nhập" hasBorder={false} />
          </div>
        </section>

        {/* Section 2 */}
        <section>
          <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3 ml-2">Tùy chọn ứng dụng</h3>
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden transition-colors duration-200">
            <SettingItem icon={<Bell size={20} />} title="Thông báo" value="Bật" />
            <SettingItem icon={<Globe size={20} />} title="Ngôn ngữ" value="Tiếng Việt" />
            <SettingItem
              icon={<Moon size={20} />}
              title="Chế độ tối"
              isToggle={true}
              toggleValue={isDarkMode}
              onToggle={toggleDarkMode}
              hasBorder={false}
            />
          </div>
        </section>

        {/* Section 3 */}
        <section>
          <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3 ml-2">Hỗ trợ</h3>
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden transition-colors duration-200">
            <SettingItem icon={<CircleHelp size={20} />} title="Trung tâm trợ giúp" />
            <SettingItem icon={<LogOut size={20} className="text-red-500" />} onClick={handleLogout} title="Đăng xuất" titleColor="text-red-600 dark:text-red-400" hasBorder={false} hideArrow={true} />
          </div>
        </section>

        <div className="text-center pb-6">
          <p className="text-xs text-slate-400 dark:text-slate-500">Phiên bản 2.4.1 (Build 842)</p>
        </div>
      </main>
    </div>
  );
}

function SettingItem({
  icon, title, value, isToggle, toggleValue, onToggle, onClick, hasBorder = true, titleColor = "text-slate-700 dark:text-slate-200", hideArrow = false
}: {
  icon: React.ReactNode, title: string, value?: string, isToggle?: boolean, toggleValue?: boolean, onToggle?: () => void, onClick?: () => void, hasBorder?: boolean, titleColor?: string, hideArrow?: boolean
}) {
  return (
    <div
      onClick={isToggle ? onToggle : onClick}
      className={`flex items-center justify-between p-4 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors ${isToggle || onClick ? 'cursor-pointer' : ''} ${hasBorder ? 'border-b border-slate-100 dark:border-slate-700' : ''}`}
    >
      <div className="flex items-center gap-3">
        <div className="text-slate-400 dark:text-slate-500">
          {icon}
        </div>
        <span className={`font-medium text-sm ${titleColor}`}>{title}</span>
      </div>
      <div className="flex items-center gap-2">
        {value && <span className="text-sm text-slate-500 dark:text-slate-400">{value}</span>}
        {isToggle ? (
          <div className={`w-11 h-6 rounded-full relative transition-colors duration-200 ${toggleValue ? 'bg-blue-600' : 'bg-slate-200 dark:bg-slate-600'}`}>
            <div className={`w-5 h-5 bg-white rounded-full absolute top-0.5 shadow-sm transition-transform duration-200 ${toggleValue ? 'left-[22px]' : 'left-0.5'}`}></div>
          </div>
        ) : !hideArrow && (
          <ChevronRight size={18} className="text-slate-300 dark:text-slate-600" />
        )}
      </div>
    </div>
  );
}
