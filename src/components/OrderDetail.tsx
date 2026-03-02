import React, { useEffect, useState } from 'react';
import {
  ArrowLeft, MapPin, User, Phone, X, CheckCircle, Wallet
} from 'lucide-react';
import { Order } from '../types';
import { MapContainer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import { GoongMapLayer } from './GoongMapLayer';
import { motion } from 'framer-motion';
import { useOrderStore } from '../store/useOrderStore';

// Custom icon for mini-map
const createCustomIcon = (status: string) => {
  const color = status === 'Đang Giao' ? '#2563eb' : status === 'Chờ Lấy Hàng' ? '#d97706' : '#16a34a';
  return L.divIcon({
    className: 'custom-marker',
    html: `
      <div style="
        background-color: ${color};
        width: 24px;
        height: 24px;
        border-radius: 50%;
        border: 3px solid white;
        box-shadow: 0 2px 5px rgba(0,0,0,0.3);
      "></div>
    `,
    iconSize: [24, 24],
    iconAnchor: [12, 12]
  });
};

function MiniMapUpdater({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
}



import { useParams, useNavigate } from 'react-router-dom';

export default function OrderDetail() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const onBack = () => navigate(-1);
  const { fetchOrderById, updateOrderStatus } = useOrderStore();
  const [isLoading, setIsLoading] = useState(true);
  const [isCompleting, setIsCompleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<Order | null>(null);

  const handleCompleteOrder = async (isPaidContext: string) => {
    if (!orderId) return;
    setIsCompleting(true);
    try {
      await updateOrderStatus(orderId, 'COMPLETED');
      // Could display a toast here
      navigate(-1);
    } catch (err) {
      console.error('Lỗi khi hoàn thành đơn hàng:', err);
      setError('Không thể hoàn thành đơn hàng. Vui lòng thử lại.');
      setIsCompleting(false);
    }
  };

  useEffect(() => {
    const loadOrder = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const fetchedOrder = await fetchOrderById(orderId!);
        if (fetchedOrder) {
          setOrder(fetchedOrder);
        } else {
          setError('Không tìm thấy đơn hàng');
        }
      } catch (err: any) {
        setError(err.message || 'Không thể tải thông tin đơn hàng');
      } finally {
        setIsLoading(false);
      }
    };

    if (orderId) {
      loadOrder();
    }
  }, [orderId, fetchOrderById]);

  if (isLoading) {
    return (
      <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950 items-center justify-center p-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
        <p className="text-sm text-slate-500 dark:text-slate-400">Đang tải thông tin đơn hàng...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950 items-center justify-center p-4">
        <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mb-4">
          <X size={32} className="text-red-600 dark:text-red-400" />
        </div>
        <p className="text-sm text-red-600 dark:text-red-400 font-medium text-center mb-4">
          {error || 'Không tìm thấy đơn hàng'}
        </p>
        <button
          onClick={onBack}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
        >
          Quay lại
        </button>
      </div>
    );
  }
  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950 relative transition-colors duration-300">
      {/* Header */}
      <div className="sticky top-0 z-50 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center gap-4 transition-colors duration-300">
        <button
          onClick={onBack}
          className="flex items-center justify-center w-10 h-10 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-slate-700 dark:text-slate-300"
        >
          <ArrowLeft size={24} />
        </button>
        <h1 className="text-lg font-bold flex-1 text-center pr-10 truncate text-slate-900 dark:text-white">Chi Tiết #{order.code || order.id}</h1>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto pb-24 md:pb-4">
        <div className="p-4 md:p-8 space-y-4 max-w-4xl mx-auto">
          {/* Status */}
          <div className="flex justify-between items-center">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-wide uppercase ${order.status === 'Đang Giao' ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400' :
              order.status === 'Chờ Lấy Hàng' ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400' :
                'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400'
              }`}>
              {order.status === 'Đang Giao' && <span className="w-2 h-2 rounded-full bg-blue-600 dark:bg-blue-400 animate-pulse"></span>}
              {order.status}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">Cập nhật: {order.date ? order.date.split(', ')[1] : 'Chưa cập nhật'}</span>
          </div>

          {/* Map & Customer Card */}
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden transition-colors duration-300">
            <div className="h-32 w-full bg-slate-200 dark:bg-slate-800 relative overflow-hidden z-0">
              <MapContainer
                center={[order.lat || 10.762622, order.lng || 106.660172]}
                zoom={15}
                style={{ height: '100%', width: '100%' }}
                zoomControl={false}
                dragging={false}
                touchZoom={false}
                scrollWheelZoom={false}
                doubleClickZoom={false}
              >
                <GoongMapLayer />
                <Marker
                  position={[order.lat || 10.762622, order.lng || 106.660172]}
                  icon={createCustomIcon(order.status)}
                />
                <MiniMapUpdater center={[order.lat || 10.762622, order.lng || 106.660172]} />
              </MapContainer>
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent pointer-events-none z-10"></div>
            </div>

            <div className="p-4 space-y-4 relative z-20">
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white leading-tight">{order.customer || order.customer_name || 'Khách hàng'}</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
                    <User size={16} />
                    Khách hàng cá nhân
                  </p>
                </div>
                <a
                  href={`tel:${order.phone || order.customer_phone || ''}`}
                  onClick={(e) => { if (!order.phone && !order.customer_phone) { e.preventDefault(); alert('Không có số điện thoại'); } }}
                  className="flex items-center justify-center w-10 h-10 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 active:scale-95 transition-all shadow-sm"
                  title={`Gọi ${order.phone || order.customer_phone || 'N/A'}`}
                >
                  <Phone size={20} />
                </a>
              </div>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.address || order.delivery_address || order.pickup_address || '')}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => { if (!order.address && !order.delivery_address && !order.pickup_address) e.preventDefault(); }}
                className="flex gap-3 items-start p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 active:scale-[0.98] transition-all cursor-pointer group"
                title="Mở Google Maps"
              >
                <MapPin size={20} className="text-blue-600 dark:text-blue-400 mt-0.5 shrink-0 group-hover:scale-110 transition-transform" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-200 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                    {order.address || order.delivery_address || order.pickup_address || 'Chưa cung cấp địa chỉ'}
                  </p>
                  <p className="text-[10px] text-blue-500 dark:text-blue-400 mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity">Nhấn để mở Google Maps →</p>
                </div>
              </a>
            </div>
          </div>

          {/* Order Info */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 transition-colors duration-300">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white uppercase tracking-wider mb-2">Thông tin đơn hàng</h3>
            <div className="flex justify-between text-sm py-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400">Mã đơn hàng</span>
              <span className="font-medium text-slate-900 dark:text-white">#{order.code || order.id}</span>
            </div>
            <div className="flex justify-between text-sm py-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400">Loại hàng</span>
              <span className="font-medium text-slate-900 dark:text-white">{order.type || 'Giao hàng'}</span>
            </div>
            <div className="flex justify-between text-sm py-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400">Phí vận chuyển</span>
              <span className="font-medium text-slate-900 dark:text-white">{order.fee || (order.deliveryFee ? order.deliveryFee.toLocaleString('vi-VN') + 'đ' : '0đ')}</span>
            </div>
            <div className="flex justify-between items-center pt-2">
              <span className="text-slate-500 dark:text-slate-400 text-sm">Tổng tiền thu hộ</span>
              <div className="text-right">
                <p className="font-bold text-lg text-blue-600 dark:text-blue-400">{order.amount || (order.totalAmount ? order.totalAmount.toLocaleString('vi-VN') + 'đ' : '0đ')}</p>
                <span className="text-[10px] px-2 py-0.5 rounded bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400 font-semibold inline-block mt-1">ĐÃ THANH TOÁN</span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          {order.status !== 'Hoàn thành' && order.status !== 'COMPLETED' && (
            <div className="grid grid-cols-2 gap-3 mt-4">
              <button
                onClick={() => handleCompleteOrder('Thu tiền')}
                disabled={isCompleting}
                className="flex items-center justify-center gap-2 bg-white dark:bg-slate-800 text-slate-800 dark:text-white border-2 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 py-3.5 rounded-xl font-bold shadow-sm active:scale-[0.98] transition-all disabled:opacity-50"
              >
                <Wallet size={20} className="text-slate-600 dark:text-slate-400" />
                {isCompleting ? 'Đang xử lý...' : 'Thu tiền'}
              </button>
              <button
                onClick={() => handleCompleteOrder('Đã thanh toán')}
                disabled={isCompleting}
                className="flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-700 hover:to-indigo-700 py-3.5 rounded-xl font-bold shadow-md shadow-blue-500/30 active:scale-[0.98] transition-all disabled:opacity-50"
              >
                <CheckCircle size={20} />
                {isCompleting ? 'Đang xử lý...' : 'Đã thanh toán'}
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
