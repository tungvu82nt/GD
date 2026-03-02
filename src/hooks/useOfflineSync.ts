/**
 * Hook useOfflineSync
 * - Đăng ký Service Worker 
 * - Lắng nghe sự kiện online/offline
 * - Tự động sync queue khi có mạng trở lại
 * - Hiển thị banner cảnh báo khi offline
 */
import { useState, useEffect, useCallback } from 'react';
import { syncOfflineQueue, getOfflineQueue } from '../utils/offlineQueue';

export function useOfflineSync() {
    const [isOnline, setIsOnline] = useState(navigator.onLine);
    const [pendingCount, setPendingCount] = useState(0);
    const [isSyncing, setIsSyncing] = useState(false);

    // Đăng ký Service Worker
    useEffect(() => {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('/sw.js').then(reg => {
                console.log('[useOfflineSync] SW registered:', reg.scope);
            }).catch(err => {
                console.error('[useOfflineSync] SW registration failed:', err);
            });

            // Lắng nghe message từ SW (trigger sync)
            navigator.serviceWorker.addEventListener('message', (event) => {
                if (event.data?.type === 'SYNC_OFFLINE_QUEUE') {
                    handleSync();
                }
            });
        }
    }, []);

    // Lắng nghe online/offline
    useEffect(() => {
        const handleOnline = () => {
            console.log('[useOfflineSync] Online! Syncing...');
            setIsOnline(true);
            handleSync();
        };

        const handleOffline = () => {
            console.log('[useOfflineSync] Gone offline!');
            setIsOnline(false);
        };

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    // Đọc số lượng pending actions mỗi 10 giây
    useEffect(() => {
        const updatePendingCount = async () => {
            const queue = await getOfflineQueue();
            setPendingCount(queue.length);
        };

        updatePendingCount();
        const interval = setInterval(updatePendingCount, 10000);
        return () => clearInterval(interval);
    }, [isSyncing]);

    const handleSync = useCallback(async () => {
        if (isSyncing) return;
        try {
            setIsSyncing(true);
            const result = await syncOfflineQueue();
            if (result.synced > 0) {
                console.log(`[useOfflineSync] Synced ${result.synced} actions, ${result.failed} failed`);
            }
            const queue = await getOfflineQueue();
            setPendingCount(queue.length);
        } catch (err) {
            console.error('[useOfflineSync] Sync error:', err);
        } finally {
            setIsSyncing(false);
        }
    }, [isSyncing]);

    return { isOnline, pendingCount, isSyncing, syncNow: handleSync };
}
