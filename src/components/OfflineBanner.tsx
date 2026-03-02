/**
 * OfflineBanner - Hiển thị thông báo khi mất mạng
 * + Số action đang chờ sync
 * + Nút sync thủ công khi có mạng trở lại
 */
import React from 'react';
import { WifiOff, RefreshCw, Clock } from 'lucide-react';

interface OfflineBannerProps {
    isOnline: boolean;
    pendingCount: number;
    isSyncing: boolean;
    onSync: () => void;
}

export default function OfflineBanner({ isOnline, pendingCount, isSyncing, onSync }: OfflineBannerProps) {
    // Nếu online và không có pending thì ẩn banner
    if (isOnline && pendingCount === 0) return null;

    return (
        <div
            className={`
        fixed top-0 left-0 right-0 z-[99999] flex items-center justify-between
        px-4 py-2 text-sm font-semibold transition-all duration-300
        ${isOnline
                    ? 'bg-amber-500 text-white'   // Online nhưng còn pending -> vàng
                    : 'bg-red-600 text-white'      // Offline -> đỏ
                }
      `}
        >
            <div className="flex items-center gap-2">
                {isOnline ? (
                    <Clock size={16} className="shrink-0" />
                ) : (
                    <WifiOff size={16} className="shrink-0" />
                )}
                <span>
                    {isOnline
                        ? `Đang đồng bộ ${pendingCount} hành động chờ...`
                        : pendingCount > 0
                            ? `Mất mạng • ${pendingCount} hành động đang chờ`
                            : 'Không có kết nối mạng'
                    }
                </span>
            </div>

            {isOnline && (
                <button
                    onClick={onSync}
                    disabled={isSyncing}
                    className="flex items-center gap-1 bg-white/20 hover:bg-white/30 px-2 py-1 rounded text-xs transition-colors"
                >
                    <RefreshCw size={12} className={isSyncing ? 'animate-spin' : ''} />
                    {isSyncing ? 'Đang sync...' : 'Sync ngay'}
                </button>
            )}
        </div>
    );
}
