import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, User, Phone, CheckCircle2 } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { authAPI } from '../utils/api';

export default function Profile() {
    const { user, updateUser } = useAuthStore();
    const navigate = useNavigate();

    const [name, setName] = useState(user?.name || '');
    const [phone, setPhone] = useState(user?.phone || '');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim() || !phone.trim()) {
            setError('Vui lòng nhập đầy đủ họ tên và số điện thoại');
            return;
        }

        try {
            setIsLoading(true);
            setError(null);
            setSuccess(false);

            const response = await authAPI.updateProfile({ name, phone });

            if (response.success && response.data?.user) {
                setSuccess(true);
                // Cập nhật lại user info vào store
                updateUser(response.data.user);

                // Return after a moment
                setTimeout(() => {
                    navigate('/settings');
                }, 1500);
            }
        } catch (err: any) {
            setError(err.response?.data?.error || err.response?.data?.message || 'Có lỗi xảy ra khi cập nhật thông tin');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-900 transition-colors duration-200">
            <header className="px-4 py-4 bg-white dark:bg-slate-800 border-b border-slate-100 dark:border-slate-700 flex items-center gap-3">
                <button
                    onClick={() => navigate('/settings')}
                    className="p-2 -ml-2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                >
                    <ArrowLeft size={24} />
                </button>
                <h1 className="font-bold text-lg text-slate-900 dark:text-white">Thông tin cá nhân</h1>
            </header>

            <main className="flex-1 p-4 overflow-y-auto">
                <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 p-6">
                    <div className="flex justify-center mb-8">
                        <div className="relative">
                            <img
                                alt="User Avatar"
                                className="w-24 h-24 rounded-full border-4 border-blue-50 dark:border-slate-700 object-cover"
                                src="https://lh3.googleusercontent.com/aida-public/AB6AXuAVBsi1SFXUrNZGtU2PPYWAs2N1tL03Nti44TjFlMACclWncub-vcOIyC1U-oWobHuY32-U4wpUOiKcEaNOX4llGzSJO6ARCZFjQgYXR0fFoInVDizCNEb13MwJp7PFunuqfvnSXRbB4PCgh6obQv2zhLMoYO1bIp5QxJTwNm02STcXGba7bZeS4rGkHQ3aCT18V6c_YhwpLb9YaIkYizf9wRfaheuDXrV7We0yR8fgElyiAwITJSzadEGn8owZR3v66ln502dRvfQ"
                            />
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        {error && (
                            <div className="p-3 bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 text-sm rounded-xl border border-red-100 dark:border-red-900/50">
                                {error}
                            </div>
                        )}

                        {success && (
                            <div className="p-3 bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 text-sm rounded-xl border border-green-100 dark:border-green-900/50 flex items-center gap-2">
                                <CheckCircle2 size={16} /> Cập nhật thành công!
                            </div>
                        )}

                        <div>
                            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">HỌ VÀ TÊN</label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <User size={18} className="text-slate-400" />
                                </div>
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="w-full pl-10 pr-3 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                    placeholder="Nhập họ và tên"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">SỐ ĐIỆN THOẠI</label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <Phone size={18} className="text-slate-400" />
                                </div>
                                <input
                                    type="tel"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    className="w-full pl-10 pr-3 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                    placeholder="Nhập số điện thoại"
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow-sm shadow-blue-600/20 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all disabled:opacity-70 disabled:cursor-not-allowed mt-4 flex justify-center items-center"
                        >
                            {isLoading ? (
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                            ) : (
                                'Lưu thay đổi'
                            )}
                        </button>
                    </form>
                </div>
            </main>
        </div>
    );
}
