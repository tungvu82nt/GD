/**
 * Offline Queue Manager
 * Dùng idb-keyval để lưu trữ các hành động (actions) khi tài xế offline.
 * Khi có lại mạng, tự động gửi các action đó lên server.
 * 
 * Ưu tiên sử dụng: Cập nhật trạng thái đơn hàng (updateOrderStatus)
 */
import { get, set, del, keys } from 'idb-keyval';
import { authAPI } from './api';

const QUEUE_PREFIX = 'offline_action_';

export interface OfflineAction {
    id: string;
    type: 'UPDATE_ORDER_STATUS';
    payload: {
        orderId: string;
        status: string;
    };
    timestamp: number;
    retries: number;
}

// Thêm action vào queue (khi offline)
export async function enqueueOfflineAction(action: Omit<OfflineAction, 'id' | 'timestamp' | 'retries'>): Promise<void> {
    const id = `${QUEUE_PREFIX}${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const fullAction: OfflineAction = {
        ...action,
        id,
        timestamp: Date.now(),
        retries: 0,
    };

    await set(id, fullAction);
    console.log('[OfflineQueue] Enqueued:', fullAction);

    // Đăng ký background sync nếu browser hỗ trợ
    if ('serviceWorker' in navigator && 'SyncManager' in window) {
        try {
            const registration = await navigator.serviceWorker.ready;
            await (registration as any).sync.register('sync-offline-queue');
        } catch (err) {
            console.warn('[OfflineQueue] Background sync not supported:', err);
        }
    }
}

// Lấy tất cả action trong queue
export async function getOfflineQueue(): Promise<OfflineAction[]> {
    const allKeys = await keys();
    const offlineKeys = (allKeys as string[]).filter(k => typeof k === 'string' && k.startsWith(QUEUE_PREFIX));

    const actions: OfflineAction[] = [];
    for (const key of offlineKeys) {
        const action = await get(key);
        if (action) actions.push(action);
    }

    return actions.sort((a, b) => a.timestamp - b.timestamp);
}

// Xóa một action khỏi queue
export async function dequeueOfflineAction(id: string): Promise<void> {
    await del(id);
}

// Sync toàn bộ queue lên server
export async function syncOfflineQueue(): Promise<{ synced: number; failed: number }> {
    const queue = await getOfflineQueue();
    if (queue.length === 0) return { synced: 0, failed: 0 };

    console.log(`[OfflineQueue] Syncing ${queue.length} actions...`);
    let synced = 0;
    let failed = 0;

    for (const action of queue) {
        try {
            if (action.type === 'UPDATE_ORDER_STATUS') {
                const { orderId, status } = action.payload;
                // Import API để update order status
                const { ordersAPI } = await import('./api');
                await ordersAPI.updateOrderStatus(orderId, { status: status as any });
                await dequeueOfflineAction(action.id);
                synced++;
                console.log(`[OfflineQueue] Synced: ${action.id}`);
            }
        } catch (err) {
            console.error(`[OfflineQueue] Failed to sync: ${action.id}`, err);
            // Tăng retry count, nếu quá nhiều lần thì xóa đi
            const updatedAction: OfflineAction = { ...action, retries: action.retries + 1 };
            if (updatedAction.retries >= 3) {
                console.warn(`[OfflineQueue] Dropping action after 3 retries:`, action.id);
                await dequeueOfflineAction(action.id);
            } else {
                await set(action.id, updatedAction);
            }
            failed++;
        }
    }

    return { synced, failed };
}

// Kiểm tra có online không
export function isOnline(): boolean {
    return navigator.onLine;
}
