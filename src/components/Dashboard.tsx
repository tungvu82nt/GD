import React, { useState, useEffect } from 'react';
import {
  Truck, Camera, Image as ImageIcon, Map, Filter, Download,
  ClipboardList, Plus, MapPin, Package, ChevronRight,
  Brain, X, User, Phone, DollarSign, Info, CheckCircle
} from 'lucide-react';
import { Order } from '../types';
import { motion } from 'framer-motion';
import { useOrderStore } from '../store/useOrderStore';
import { useAuthStore } from '../store/useAuthStore';

import { useNavigate } from 'react-router-dom';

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

export default function Dashboard() {
  const navigate = useNavigate();
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [showAnalysisModal, setShowAnalysisModal] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [extractedData, setExtractedData] = useState<any[] | null>(null);
  const [tempImageData, setTempImageData] = useState<any>(null);

  const { fetchOrders } = useOrderStore();
  const { isAuthenticated, token } = useAuthStore();
  const orders = useOrderStore((state) => state.orders);
  const isLoading = useOrderStore((state) => state.isLoading);
  const error = useOrderStore((state) => state.error);

  useEffect(() => {
    if (isAuthenticated) {
      fetchOrders({ limit: 500 });
    }
  }, [isAuthenticated, fetchOrders]);

  const pendingOrders = orders.filter(o => o.status === 'Chờ Lấy Hàng');
  const deliveringOrders = orders.filter(o => o.status === 'Đang Giao');
  const completedOrders = orders.filter(o => o.status === 'Hoàn Thành');
  const totalOrders = orders.length;
  const performance = totalOrders === 0 ? 0 : Math.round((completedOrders.length / totalOrders) * 100);

  const handleQuickUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;

    // Check authentication first
    if (!token) {
      setToastMessage('❌ Vui lòng đăng nhập để sử dụng AI Upload');
      setTimeout(() => setToastMessage(null), 3000);
      if (e.target) {
        e.target.value = '';
      }
      return;
    }

    const file = e.target.files[0];
    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append('image', file);

      const response = await fetch('/api/ai-orders/analyze', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      const result = await response.json();

      console.log('📩 API response:', result);
      console.log('✅ response.ok:', response.ok);
      console.log('📊 result.data:', result.data);
      console.log('🔍 result.data.extracted_data:', result.data?.extracted_data);

      if (!response.ok) {
        throw new Error(result.message || 'Upload failed');
      }

      if (result.data?.extracted_data) {
        console.log('✅ extracted_data found, showing modal');
        setAiAnalysis(result.data.ai_analysis);
        setExtractedData(result.data.extracted_data);
        setTempImageData({
          image_url: result.data.image?.url,
        });
        setShowAnalysisModal(true);
      } else {
        console.log('❌ extracted_data is missing!');
        setToastMessage('⚠️ Không thể trích xuất thông tin từ ảnh. Vui lòng thử lại.');
      }
    } catch (err) {
      console.error('Upload error:', err);
      setToastMessage('❌ Lỗi: ' + (err instanceof Error ? err.message : 'Không thể upload'));
    } finally {
      setIsUploading(false);
      setTimeout(() => setToastMessage(null), 4000);
      if (e.target) {
        e.target.value = '';
      }
    }
  };

  const handleCreateOrderFromModal = async () => {
    if (!extractedData || extractedData.length === 0) return;

    console.log('📦 Creating orders with extractedData:', extractedData);

    setIsUploading(true);

    try {
      const ordersPayload = extractedData.map((data: any) => ({
        customer_name: data.customer_name || 'Khách hàng',
        customer_phone: data.customer_phone || '0900000000',
        address: data.address || 'Chưa xác định',
        latitude: data.latitude || 10.8231,
        longitude: data.longitude || 106.6297,
        order_type: data.order_type || 'Hỏa Tốc',
        amount: data.amount || 50000,
        fee: 30000,
        note: data.notes || null,
      }));

      const requestBody = {
        orders: ordersPayload,
        image_url: tempImageData?.image_url,
        image_analysis: aiAnalysis?.analysis,
      };

      console.log('📤 Sending to backend:', requestBody);

      const response = await fetch('/api/ai-orders/create-bulk-orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(requestBody),
      });

      const result = await response.json();

      if (result.success) {
        setToastMessage(`✅ Đã tạo thành công ${result.data.orders.length} đơn hàng!`);
        await fetchOrders();
        setShowAnalysisModal(false);
        setAiAnalysis(null);
        setExtractedData(null);
        setTempImageData(null);
      } else {
        setToastMessage('⚠️ ' + (result.message || 'Không thể tạo đơn hàng'));
      }
    } catch (err) {
      setToastMessage('❌ Lỗi: ' + (err instanceof Error ? err.message : 'Không thể tạo đơn'));
    } finally {
      setIsUploading(false);
      setTimeout(() => setToastMessage(null), 4000);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950 relative transition-colors duration-300">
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
      <main className="flex-1 p-4 md:p-8 overflow-y-auto">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="max-w-5xl mx-auto space-y-4 md:space-y-6 lg:grid lg:grid-cols-2 lg:gap-6 lg:space-y-0"
        >
          {/* Left Column for Desktop */}
          <div className="space-y-4 md:space-y-6">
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
              <div className="grid grid-cols-2 gap-3 md:gap-4">
                <button
                  disabled={isUploading}
                  className={`bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/40 text-blue-600 dark:text-blue-400 p-4 rounded-xl flex flex-col items-center justify-center gap-2 transition-colors h-28 border border-blue-100 dark:border-blue-800/50 relative overflow-hidden group ${isUploading ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleQuickUpload}
                    disabled={isUploading}
                    className="absolute inset-0 opacity-0 cursor-pointer z-10 disabled:cursor-not-allowed"
                  />
                  <div className="w-10 h-10 rounded-full bg-white dark:bg-slate-800 flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                    {isUploading ? (
                      <div className="animate-spin rounded-full h-5 w-5 border-2 border-blue-600 border-t-transparent"></div>
                    ) : (
                      <Camera size={20} />
                    )}
                  </div>
                  <span className="font-semibold text-sm">{isUploading ? 'Đang xử lý...' : 'Máy ảnh'}</span>
                </button>
                <button
                  disabled={isUploading}
                  className={`bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 p-4 rounded-xl flex flex-col items-center justify-center gap-2 transition-colors h-28 border border-slate-100 dark:border-slate-700 relative overflow-hidden group ${isUploading ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleQuickUpload}
                    disabled={isUploading}
                    className="absolute inset-0 opacity-0 cursor-pointer z-10 disabled:cursor-not-allowed"
                  />
                  <div className="w-10 h-10 rounded-full bg-white dark:bg-slate-700 flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                    {isUploading ? (
                      <div className="animate-spin rounded-full h-5 w-5 border-2 border-slate-600 border-t-transparent"></div>
                    ) : (
                      <ImageIcon size={20} />
                    )}
                  </div>
                  <span className="font-semibold text-sm">{isUploading ? 'Đang xử lý...' : 'Bộ sưu tập'}</span>
                </button>
              </div>
              {isUploading && !showAnalysisModal && (
                <p className="text-xs text-center text-slate-500 dark:text-slate-400 mt-3">
                  🤖 AI đang phân tích hình ảnh...
                </p>
              )}
            </motion.section>

            {/* Map */}
          </div>

          {/* Right Column for Desktop */}
          <div className="space-y-4 md:space-y-6">
            <motion.section variants={itemVariants} className="bg-sky-900 dark:bg-sky-950 rounded-2xl p-5 shadow-sm text-white relative overflow-hidden transition-colors duration-300">
              <div className="absolute right-0 bottom-0 opacity-20 transform translate-y-1/4 translate-x-1/4">
                <svg fill="currentColor" height="120" viewBox="0 0 100 100" width="120">
                  <path d="M50 0 L100 100 L0 100 Z"></path>
                </svg>
              </div>
              <div className="relative z-10">
                <h2 className="text-lg font-bold mb-1">Bản đồ Thời gian thực</h2>
                <p className="text-sm text-blue-100 mb-4 opacity-90">Xem vị trí đội xe của bạn trong thời gian thực.</p>
                <button onClick={() => navigate('/map')} className="bg-white dark:bg-slate-800 text-sky-900 dark:text-sky-400 font-semibold text-sm px-4 py-2 rounded-lg hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors shadow-sm inline-flex items-center gap-2">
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
                      navigate('/dispatch');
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
                          navigate(`/order/${order.id}`);
                        }}
                        className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 border border-slate-100 dark:border-slate-700 cursor-pointer hover:border-blue-300 dark:hover:border-blue-500 transition-colors group"
                      >
                        <div className="flex justify-between items-start mb-2">
                          <span className="font-bold text-slate-900 dark:text-white">{order.id}</span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wide ${order.status === 'Đang Giao' ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400' : 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400'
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
          </div>
        </motion.div>
      </main>

      {/* Analysis Modal */}
      {showAnalysisModal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setShowAnalysisModal(false)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                  <Brain className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-slate-900 dark:text-white">AI Phân Tích Đơn Hàng</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Kiểm tra thông tin trước khi tạo</p>
                </div>
              </div>
              <button
                onClick={() => setShowAnalysisModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* AI Analysis */}
              {aiAnalysis && (
                <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-4 border border-slate-200 dark:border-slate-700">
                  <div className="flex items-center gap-2 mb-3">
                    <Info size={18} className="text-blue-600 dark:text-blue-400" />
                    <h4 className="font-semibold text-slate-900 dark:text-white">Phân Tích Chi Tiết</h4>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                    {aiAnalysis.analysis}
                  </p>
                </div>
              )}

              {/* Extracted Data Array */}
              {extractedData && extractedData.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 mb-4">
                    <ClipboardList size={20} className="text-green-600 dark:text-green-400" />
                    <h4 className="font-semibold text-slate-900 dark:text-white">
                      Đã trích xuất {extractedData.length} đơn hàng
                    </h4>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {extractedData.map((order, idx) => (
                      <div key={idx} className="bg-white dark:bg-slate-800 rounded-xl p-4 border border-slate-200 dark:border-slate-700 shadow-sm relative overflow-hidden transition-all hover:shadow-md">
                        <div className="absolute top-0 right-0 bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400 px-3 py-1 text-xs font-bold rounded-bl-lg">#{idx + 1}</div>
                        <div className="space-y-3 mt-2">
                          <div className="flex items-start gap-2">
                            <User size={16} className="text-slate-400 shrink-0 mt-0.5" />
                            <div className="flex-1">
                              <span className="font-semibold text-slate-900 dark:text-white block">{order.customer_name || 'Khách hàng'}</span>
                              <span className="text-xs text-slate-500">{order.customer_phone || 'Không có số ĐT'}</span>
                            </div>
                          </div>

                          <div className="flex items-start gap-2">
                            <MapPin size={16} className="text-slate-400 shrink-0 mt-0.5" />
                            <span className="text-sm font-medium text-slate-700 dark:text-slate-300 line-clamp-2">{order.address || 'Chưa có địa chỉ'}</span>
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-700">
                            <div className="flex items-center gap-1.5">
                              <Package size={14} className="text-slate-400" />
                              <span className="text-xs font-medium text-slate-600 dark:text-slate-400 max-w-[120px] truncate">{order.order_type || 'Hàng hóa'}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <DollarSign size={14} className="text-green-600 dark:text-green-400" />
                              <span className="font-bold text-green-600 dark:text-green-400 text-sm">
                                {new Intl.NumberFormat('vi-VN').format(order.amount || 0)}đ
                              </span>
                            </div>
                          </div>
                          {order.notes && (
                            <div className="pt-2">
                              <p className="text-xs text-slate-500 italic line-clamp-1">Ghi chú: {order.notes}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="sticky bottom-0 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-6 py-4 flex gap-3 justify-end">
              <button
                onClick={() => {
                  setShowAnalysisModal(false);
                  setAiAnalysis(null);
                  setExtractedData(null);
                  setTempImageData(null);
                }}
                disabled={isUploading}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Hủy
              </button>
              <button
                onClick={handleCreateOrderFromModal}
                disabled={isUploading}
                className="px-6 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-colors"
              >
                {isUploading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Đang Tạo...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle size={18} />
                    <span>Tạo {extractedData?.length || ''} Đơn Hàng</span>
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}
