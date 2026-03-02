import React, { useState, useMemo } from 'react';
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

export default function DispatchList({ onNavigate }: { onNavigate: (order: Order) => void }) {
  const [activeTab, setActiveTab] = useState('Tất cả');
  const [searchQuery, setSearchQuery] = useState('');
  const tabs = ['Tất cả', 'Chờ Lấy Hàng', 'Đang Giao', 'Hoàn Thành'];
  
  const orders = useOrderStore((state) => state.orders);

  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      const matchesTab = activeTab === 'Tất cả' || order.status === activeTab;
      const customerName = order.customer || order.customer_name || 'Khách hàng';
      const matchesSearch = order.id.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            customerName.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesTab && matchesSearch;
    });
  }, [orders, activeTab, searchQuery]);

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950 pb-20 transition-colors duration-300">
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
              className={`whitespace-nowrap px-4 py-1.5 rounded-full text-sm font-medium transition-colors relative ${
                activeTab === tab 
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
        {/* Table Header */}
        <div className="grid grid-cols-12 gap-4 px-4 py-3 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 sticky top-0 z-10 text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wide">
          <div className="col-span-3 flex items-center gap-2">
            <User size={16} />
            <span>Họ tên</span>
          </div>
          <div className="col-span-2 flex items-center gap-2">
            <Phone size={16} />
            <span>SDT</span>
          </div>
          <div className="col-span-5 flex items-center gap-2">
            <MapPinIcon size={16} />
            <span>Địa chỉ</span>
          </div>
          <div className="col-span-2 flex items-center gap-2 justify-end">
            <DollarSign size={16} />
            <span>Giá</span>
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
                onClick={() => onNavigate(order)}
                className="grid grid-cols-12 gap-4 px-4 py-4 bg-white dark:bg-slate-900 hover:bg-blue-50 dark:hover:bg-slate-800 cursor-pointer transition-colors group"
              >
                {/* Họ tên */}
                <div className="col-span-3 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                    {(order.customer || order.customer_name || 'K').charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-white truncate">{order.customer || order.customer_name || 'Khách hàng'}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{order.type}</p>
                  </div>
                </div>

                {/* SDT */}
                <div className="col-span-2 flex items-center">
                  <Phone size={16} className="text-slate-400 dark:text-slate-500 mr-2 flex-shrink-0" />
                  <span className="text-sm text-slate-700 dark:text-slate-300 font-mono">{order.phone || order.customer_phone || 'Chưa có'}</span>
                </div>

                {/* Địa chỉ */}
                <div className="col-span-5 flex items-start gap-2">
                  <MapPinIcon size={16} className="text-slate-400 dark:text-slate-500 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-slate-700 dark:text-slate-300 line-clamp-2">{order.address || order.delivery_address || 'Chưa có'}</span>
                </div>

                {/* Giá */}
                <div className="col-span-2 flex items-center justify-end">
                  <div className="text-right">
                    <p className="font-bold text-lg text-blue-600 dark:text-blue-400">{order.amount || '0đ'}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Phí: {order.fee || order.deliveryFee || '0đ'}</p>
                  </div>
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
