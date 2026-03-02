import React, { useState, useMemo, useEffect } from 'react';
import { Search, Filter, MapPin, Package, ChevronRight, User, Phone, MapPin as MapPinIcon, DollarSign } from 'lucide-react';
import { Order } from '../types';
import { motion, AnimatePresence } from 'framer-motion';
import { useOrderStore } from '../store/useOrderStore';

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }
};

import { useNavigate } from 'react-router-dom';

// Haversine formula to calculate distance in km
function getDistanceFromLatLonInKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; // Radius of the earth in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2)
    ;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c; // Distance in km
  return d;
}

function deg2rad(deg: number) {
  return deg * (Math.PI / 180);
}

// Extends Order with temporary UI state for distance
interface OrderWithDistance extends Order {
  distanceToMe?: number;
}

export default function DispatchList() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('Tất cả');
  const [searchQuery, setSearchQuery] = useState('');
  const tabs = ['Tất cả', 'Chờ Lấy Hàng', 'Đang Giao', 'Hoàn Thành'];

  const orders = useOrderStore((state) => state.orders);
  const fetchOrders = useOrderStore((state) => state.fetchOrders);
  const [userLoc, setUserLoc] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    fetchOrders({ limit: 500 });

    let watchId: number;
    if ("geolocation" in navigator) {
      watchId = navigator.geolocation.watchPosition(
        (position) => {
          setUserLoc({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          console.warn("Lỗi định vị:", error.message);
        },
        { enableHighAccuracy: true, maximumAge: 10000, timeout: 5000 }
      );
    }
    return () => {
      if (watchId !== undefined) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, []);

  const filteredOrders = useMemo(() => {
    let result: OrderWithDistance[] = orders.filter(order => {
      const matchesTab = activeTab === 'Tất cả' || order.status === activeTab;
      const customerName = order.customer || order.customer_name || 'Khách hàng';
      const matchesSearch = order.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        customerName.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesTab && matchesSearch;
    });

    if (userLoc) {
      result = result.map(order => {
        // Chỉ tính khoảng cách nếu đơn hàng có tọa độ thực tế
        if (order.lat && order.lng) {
          return {
            ...order,
            distanceToMe: getDistanceFromLatLonInKm(userLoc.lat, userLoc.lng, order.lat, order.lng)
          };
        }
        return { ...order, distanceToMe: 99999 }; // Rất xa nếu không có tọa độ
      }).sort((a, b) => (a.distanceToMe || 99999) - (b.distanceToMe || 99999));
    }

    return result;
  }, [orders, activeTab, searchQuery, userLoc]);

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
      {/* Header */}
      <header className="px-4 py-4 sticky top-0 z-40 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 shadow-sm transition-colors duration-300">
        <h1 className="font-bold text-xl text-slate-900 dark:text-white mb-3">Điều phối đơn hàng</h1>

        {/* Search */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" size={18} />
            <input
              type="text"
              placeholder="Tìm mã đơn, tên khách hàng..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-100 dark:bg-slate-800 border-transparent focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-900 rounded-xl py-2.5 pl-10 pr-4 text-sm transition-all outline-none text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500"
            />
          </div>
          <button className="bg-slate-100 dark:bg-slate-800 p-2.5 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
            <Filter size={20} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex overflow-x-auto hide-scrollbar gap-2 mt-4 pb-1">
          {tabs.map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`whitespace-nowrap px-4 py-1.5 rounded-full text-sm font-medium transition-colors relative ${activeTab === tab
                ? 'text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
            >
              {activeTab === tab && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute inset-0 bg-blue-600 dark:bg-blue-500 rounded-full shadow-sm"
                  style={{ zIndex: -1 }}
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                />
              )}
              <span className="relative z-10">{tab}</span>
            </button>
          ))}
        </div>
      </header>

      {/* List */}
      <main className="flex-1 overflow-y-auto p-0">
        {/* Table Header (Desktop Only) */}
        <div className="hidden md:grid grid-cols-[2fr_1.5fr_3fr_1fr_100px] gap-4 px-6 py-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-10 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide shadow-sm">
          <div className="flex items-center gap-2">
            <User size={14} className="text-blue-500" />
            <span>Khách hàng</span>
          </div>
          <div className="flex items-center gap-2">
            <Phone size={14} className="text-green-500" />
            <span>Liên hệ</span>
          </div>
          <div className="flex items-center gap-2 pl-2">
            <MapPinIcon size={14} className="text-red-500" />
            <span>Địa chỉ giao</span>
          </div>
          <div className="flex items-center gap-2 justify-end pl-2">
            <DollarSign size={14} className="text-amber-500" />
            <span>Thu hộ (COD)</span>
          </div>
          <div className="flex items-center justify-end">
            <span>Trạng thái</span>
          </div>
        </div>

        {/* Table Body */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="divide-y divide-slate-100 dark:divide-slate-800"
        >
          <AnimatePresence mode="popLayout">
            {filteredOrders.map(order => (
              <motion.div
                key={order.id}
                variants={itemVariants}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
                onClick={() => navigate(`/order/${order.id}`)}
                className="flex flex-col md:grid md:grid-cols-[2fr_1.5fr_3fr_1fr_100px] gap-3 md:gap-4 px-4 md:px-6 py-4 bg-white dark:bg-slate-900 md:hover:bg-blue-50/50 md:dark:hover:bg-slate-800/50 cursor-pointer transition-all border-b border-slate-100 dark:border-slate-800/50 group"
              >
                {/* Mobile View: Top Row w/ Avatar & Status */}
                <div className="flex justify-between items-start md:hidden mb-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white font-bold text-sm shadow-sm">
                      {(order.customer || order.customer_name || 'K').charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 dark:text-white text-base leading-tight">
                        {order.customer || order.customer_name || 'Khách hàng'}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">#{order.id}</p>
                    </div>
                  </div>
                  <span className={`text-[10px] px-2.5 py-1 rounded-full font-bold uppercase tracking-wider shadow-sm ${order.status === 'Đang Giao' ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400' :
                    order.status === 'Chờ Lấy Hàng' ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400' :
                      'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400'
                    }`}>
                    {order.status}
                  </span>
                </div>

                {/* Desktop View: Customer Info */}
                <div className="hidden md:flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white font-bold flex-shrink-0 shadow-sm">
                    {(order.customer || order.customer_name || 'K').charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-white truncate">{order.customer || order.customer_name || 'Khách hàng'}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">#{order.id}</p>
                  </div>
                </div>

                {/* SDT - Mobile & Desktop */}
                <div className="flex items-center min-w-0 md:pl-0 pl-[52px]">
                  <Phone size={14} className="text-slate-400 dark:text-slate-500 mr-2 flex-shrink-0 md:hidden" />
                  <span className="text-sm text-slate-700 dark:text-slate-300 font-medium truncate">{order.phone || order.customer_phone || 'Chưa cập nhật'}</span>
                </div>

                {/* Địa chỉ - Mobile & Desktop */}
                <div className="flex flex-col justify-center gap-1 min-w-0 md:border-l border-slate-200 dark:border-slate-800 md:pl-4 pl-[52px]">
                  <div className="flex items-start gap-2">
                    <MapPin size={14} className="text-slate-400 dark:text-slate-500 mt-0.5 flex-shrink-0 md:hidden" />
                    <span className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">{order.address || order.delivery_address || 'Chưa cung cấp địa chỉ'}</span>
                  </div>
                  {order.distanceToMe !== undefined && order.distanceToMe < 99999 && (
                    <div className="flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 font-bold bg-blue-50 dark:bg-blue-900/30 w-fit px-2 py-0.5 rounded-full mt-0.5">
                      <MapPinIcon size={12} />
                      Cách bạn {order.distanceToMe < 1 ? (order.distanceToMe * 1000).toFixed(0) + ' m' : order.distanceToMe.toFixed(1) + ' km'}
                    </div>
                  )}
                </div>

                {/* Giá - Mobile & Desktop */}
                <div className="flex items-center justify-between md:justify-end min-w-0 md:border-l border-slate-200 dark:border-slate-800 md:pl-4 pl-[52px] mt-2 md:mt-0">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400 md:hidden uppercase tracking-wider">Thu hộ:</span>
                  <div className="text-right">
                    <p className="font-bold text-base text-slate-900 dark:text-white truncate">{order.amount || '0 ₫'}</p>
                    {order.fee && <p className="text-xs text-slate-500 dark:text-slate-400">Phí: {order.fee || order.deliveryFee}</p>}
                  </div>
                </div>

                {/* Desktop View: Status Badge */}
                <div className="hidden md:flex items-center justify-end min-w-0">
                  <span className={`text-[10px] px-2.5 py-1 rounded-full font-bold uppercase tracking-wider ${order.status === 'Đang Giao' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400 border border-blue-200 dark:border-blue-800' :
                    order.status === 'Chờ Lấy Hàng' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400 border border-amber-200 dark:border-amber-800' :
                      'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400 border border-green-200 dark:border-green-800'
                    }`}>
                    {order.status}
                  </span>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {filteredOrders.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-10"
            >
              <Package size={48} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
              <p className="text-slate-500 dark:text-slate-400 font-medium">Không tìm thấy đơn hàng nào</p>
            </motion.div>
          )}
        </motion.div>
      </main>
    </div>
  );
}
