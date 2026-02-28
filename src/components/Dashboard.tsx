import React, { useState, useEffect } from 'react';
import { 
  Truck, Camera, Image as ImageIcon, Map, Filter, Download, 
  ClipboardList, Plus, MapPin, Package, ChevronRight 
} from 'lucide-react';
import { Order } from '../types';
import { motion } from 'framer-motion';
import { useOrderStore } from '../store/useOrderStore';
import { useAuthStore } from '../store/useAuthStore';

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }
};

export default function Dashboard({ onNavigate, onNavigateMap }: { onNavigate: (order: Order | null) => void, onNavigateMap: () => void }) {
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  
  const { fetchOrders } = useOrderStore();
  const { isAuthenticated } = useAuthStore();
  const orders = useOrderStore((state) => state.orders);
  const isLoading = useOrderStore((state) => state.isLoading);
  const error = useOrderStore((state) => state.error);
  
  useEffect(() => {
    if (isAuthenticated) {
      fetchOrders();
    }
  }, [isAuthenticated, fetchOrders]);
  
  const pendingOrders = orders.filter(o => o.status !== 'Hoàn Thành');
  const completedOrders = orders.filter(o => o.status === 'Hoàn Thành');
  const totalOrders = orders.length;
  const performance = totalOrders === 0 ? 0 : Math.round((completedOrders.length / totalOrders) * 100);

  const handleQuickUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setToastMessage('Đã lưu minh chứng tạm thời. Vui lòng gắn vào đơn hàng cụ thể sau.');
      setTimeout(() => setToastMessage(null), 3000);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950 pb-20 relative transition-colors duration-300">
      {/* Toast */}
      {toastMessage && (
        <motion.div 
          initial={{ opacity: 0, y: -20, x: '-50%' }}
          animate={{ opacity: 1, y: 0, x: '-50%' }}
          exit={{ opacity: 0, y: -20, x: '-50%' }}
          className="absolute top-20 left-1/2 z-50 bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 px-4 py-2 rounded-lg shadow-lg text-sm whitespace-nowrap"
        >
          {toastMessage}
        </motion.div>
      )}

      {/* Header */}
      <header className="px-4 py-4 sticky top-0 z-40 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shadow-sm transition-colors duration-300">
        <div className="flex items-center gap-2">
          <div className="bg-blue-600 h-8 w-8 rounded-lg flex items-center justify-center text-white shrink-0">
            <Truck size={18} />
          </div>
          <h1 className="font-bold text-lg tracking-tight text-slate-900 dark:text-white">
            Logistics<span className="text-blue-600 dark:text-blue-400">Dispatch</span>
          </h1>
        </div>
        <div className="flex flex-col items-end">
          <div className="flex items-center gap-2">
            <div className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wide hidden sm:block">TRẠNG THÁI VẬN HÀNH</div>
            <img 
              alt="User Avatar" 
              className="w-8 h-8 rounded-full border-2 border-slate-100 dark:border-slate-700 object-cover" 
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuAVBsi1SFXUrNZGtU2PPYWAs2N1tL03Nti44TjFlMACclWncub-vcOIyC1U-oWobHuY32-U4wpUOiKcEaNOX4llGzSJO6ARCZFjQgYXR0fFoInVDizCNEb13MwJp7PFunuqfvnSXRbB4PCgh6obQv2zhLMoYO1bIp5QxJTwNm02STcXGba7bZeS4rGkHQ3aCT18V6c_YhwpLb9YaIkYizf9wRfaheuDXrV7We0yR8fgElyiAwITJSzadEGn8owZR3v66ln502dRvfQ" 
            />
          </div>
          <div className="flex items-center gap-1 mt-0.5">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
            <span className="text-xs font-medium text-green-600 dark:text-green-400">Hệ thống Trực tuyến</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-4 overflow-y-auto">
        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="space-y-4"
        >
          {/* Overview */}
          <motion.section variants={itemVariants} className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-800 transition-colors duration-300">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Tổng quan Điều phối</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">
              Chào mừng trở lại. Bạn đang có {pendingOrders.length} yêu cầu điều phối đang chờ xử lý hôm nay.
            </p>
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-3 flex flex-col items-start">
                <span className="text-[10px] font-bold text-blue-500 dark:text-blue-400 uppercase tracking-wider mb-1">ĐANG CHỜ</span>
                <span className="text-2xl font-bold text-blue-700 dark:text-blue-300">{pendingOrders.length}</span>
              </div>
              <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-3 flex flex-col items-start">
                <span className="text-[10px] font-bold text-green-600 dark:text-green-400 uppercase tracking-wider mb-1">HOÀN THÀNH</span>
                <span className="text-2xl font-bold text-green-700 dark:text-green-300">{completedOrders.length}</span>
              </div>
              <div className="bg-slate-100 dark:bg-slate-800 rounded-xl p-3 flex flex-col items-start">
                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">HIỆU SUẤT</span>
                <span className="text-2xl font-bold text-slate-700 dark:text-slate-300">{performance}%</span>
              </div>
            </div>
          </motion.section>

          {/* Upload Proof */}
          <motion.section variants={itemVariants} className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-800 transition-colors duration-300">
            <h2 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">TẢI LÊN MINH CHỨNG NHANH</h2>
            <div className="grid grid-cols-2 gap-3">
              <button className="bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/40 text-blue-600 dark:text-blue-400 p-4 rounded-xl flex flex-col items-center justify-center gap-2 transition-colors h-28 border border-blue-100 dark:border-blue-800/50 relative overflow-hidden group">
                <input type="file" accept="image/*" capture="environment" onChange={handleQuickUpload} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
                <div className="w-10 h-10 rounded-full bg-white dark:bg-slate-800 flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                  <Camera size={20} />
                </div>
                <span className="font-semibold text-sm">Máy ảnh</span>
              </button>
              <button className="bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 p-4 rounded-xl flex flex-col items-center justify-center gap-2 transition-colors h-28 border border-slate-100 dark:border-slate-700 relative overflow-hidden group">
                <input type="file" accept="image/*" onChange={handleQuickUpload} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
                <div className="w-10 h-10 rounded-full bg-white dark:bg-slate-700 flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                  <ImageIcon size={20} />
                </div>
                <span className="font-semibold text-sm">Bộ sưu tập</span>
              </button>
            </div>
          </motion.section>

          {/* Map */}
          <motion.section variants={itemVariants} className="bg-sky-900 dark:bg-sky-950 rounded-2xl p-5 shadow-sm text-white relative overflow-hidden transition-colors duration-300">
            <div className="absolute right-0 bottom-0 opacity-20 transform translate-y-1/4 translate-x-1/4">
              <svg fill="currentColor" height="120" viewBox="0 0 100 100" width="120">
                <path d="M50 0 L100 100 L0 100 Z"></path>
              </svg>
            </div>
            <div className="relative z-10">
              <h2 className="text-lg font-bold mb-1">Bản đồ Thời gian thực</h2>
              <p className="text-sm text-blue-100 mb-4 opacity-90">Xem vị trí đội xe của bạn trong thời gian thực.</p>
              <button onClick={onNavigateMap} className="bg-white dark:bg-slate-800 text-sky-900 dark:text-sky-400 font-semibold text-sm px-4 py-2 rounded-lg hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors shadow-sm inline-flex items-center gap-2">
                <span>Xem Bản đồ</span>
                <Map size={16} />
              </button>
            </div>
          </motion.section>

          {/* Queue */}
          <motion.div variants={itemVariants} className="pt-2">
            <div className="bg-white dark:bg-slate-900 rounded-t-2xl p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col gap-3 transition-colors duration-300">
              <div className="flex justify-between items-end">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">Hàng đợi Điều phối</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Các đơn hàng cần xử lý hôm nay.</p>
                </div>
                <button 
                  onClick={() => {
                    setSelectedOrder(null);
                    onNavigate(null);
                  }}
                  className="text-blue-600 dark:text-blue-400 text-sm font-semibold flex items-center gap-1 hover:text-blue-700 dark:hover:text-blue-300"
                >
                  Xem tất cả <ChevronRight size={16} />
                </button>
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-b-2xl shadow-sm p-4 space-y-3 transition-colors duration-300">
              {isLoading ? (
                <div className="text-center py-6">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Đang tải đơn hàng...</p>
                </div>
              ) : error ? (
                <div className="text-center py-6">
                  <ClipboardList size={32} className="mx-auto text-red-300 dark:text-red-600 mb-2" />
                  <p className="text-sm text-red-500 dark:text-red-400">{error}</p>
                </div>
              ) : (
                <>
                  {pendingOrders.slice(0, 2).map(order => (
                    <div 
                      key={order.id}
                      onClick={() => {
                        setSelectedOrder(order);
                        onNavigate(order);
                      }}
                      className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 border border-slate-100 dark:border-slate-700 cursor-pointer hover:border-blue-300 dark:hover:border-blue-500 transition-colors group"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span className="font-bold text-slate-900 dark:text-white">{order.id}</span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wide ${
                          order.status === 'Đang Giao' ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400' : 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400'
                        }`}>
                          {order.status}
                        </span>
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <MapPin size={14} className="text-slate-400 dark:text-slate-500 shrink-0" />
                          <span className="text-sm text-slate-600 dark:text-slate-300 line-clamp-1">{order.address}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Package size={14} className="text-slate-400 dark:text-slate-500 shrink-0" />
                          <span className="text-sm text-slate-600 dark:text-slate-300">{order.customer}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                  {pendingOrders.length === 0 && (
                    <div className="text-center py-6">
                      <ClipboardList size={32} className="mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                      <p className="text-sm text-slate-500 dark:text-slate-400">Không có đơn hàng nào đang chờ.</p>
                    </div>
                  )}
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      </main>
    </div>
  );
}
