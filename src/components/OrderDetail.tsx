import React, { useEffect, useState, useRef } from 'react';
import { 
  ArrowLeft, MapPin, User, Phone, X, Camera, Image as ImageIcon, CheckCircle, ChevronRight, Upload, Loader2 
} from 'lucide-react';
import { Order } from '../types';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import { motion, useAnimation, useMotionValue, useTransform } from 'framer-motion';
import { useOrderStore } from '../store/useOrderStore';
import { compressImage } from '../utils/imageCompression';
import { uploadImage, validateImageFile } from '../utils/imageUpload';
import ProofUpload from './ProofUpload';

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

function SlideToComplete({ onComplete, isCompleted }: { onComplete: () => void, isCompleted: boolean }) {
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const controls = useAnimation();
  
  // Calculate progress for styling
  const width = useTransform(x, [0, 250], [56, 320]); // 56px is button width, 320px is max width
  const opacity = useTransform(x, [0, 200], [1, 0]);
  const textOpacity = useTransform(x, [0, 100], [1, 0]);

  const handleDragEnd = (event: any, info: any) => {
    setIsDragging(false);
    const containerWidth = containerRef.current?.offsetWidth || 300;
    const threshold = containerWidth - 80; // 80px from right edge

    if (info.offset.x > threshold) {
      // Completed
      controls.start({ x: containerWidth - 56, transition: { type: 'spring', stiffness: 300, damping: 20 } });
      onComplete();
    } else {
      // Reset
      controls.start({ x: 0, transition: { type: 'spring', stiffness: 300, damping: 20 } });
    }
  };

  if (isCompleted) {
    return (
      <div className="w-full font-bold py-3.5 px-6 rounded-xl shadow-lg flex items-center justify-center gap-2 bg-green-500 dark:bg-green-600 text-white shadow-green-500/20">
        <span>ĐÃ HOÀN TẤT</span>
        <CheckCircle size={20} />
      </div>
    );
  }

  return (
    <div 
      ref={containerRef}
      className="relative w-full h-14 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-hidden shadow-inner border border-slate-200 dark:border-slate-700"
    >
      {/* Background text */}
      <motion.div 
        style={{ opacity: textOpacity }}
        className="absolute inset-0 flex items-center justify-center text-slate-500 dark:text-slate-400 font-semibold text-sm pointer-events-none"
      >
        Trượt để hoàn tất
      </motion.div>

      {/* Progress fill */}
      <motion.div 
        style={{ width }}
        className="absolute top-0 left-0 bottom-0 bg-blue-600 dark:bg-blue-500 rounded-xl"
      />

      {/* Draggable button */}
      <motion.div
        drag="x"
        dragConstraints={containerRef}
        dragElastic={0.1}
        dragMomentum={false}
        onDragStart={() => setIsDragging(true)}
        onDragEnd={handleDragEnd}
        animate={controls}
        style={{ x }}
        className="absolute top-1 left-1 bottom-1 w-12 bg-white dark:bg-slate-900 rounded-lg shadow-md flex items-center justify-center cursor-grab active:cursor-grabbing z-10"
      >
        <ChevronRight size={24} className="text-blue-600 dark:text-blue-400" />
      </motion.div>
    </div>
  );
}

export default function OrderDetail({ orderId, onBack }: { orderId: string, onBack: () => void }) {
  const { fetchOrderById, updateOrder, addOrderImage, removeOrderImage } = useOrderStore();
  const [showProofUpload, setShowProofUpload] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ current: number; total: number } | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<{ success: boolean; message?: string; data?: any } | null>(null);

  useEffect(() => {
    const loadOrder = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const fetchedOrder = await fetchOrderById(orderId);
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

    loadOrder();
  }, [orderId, fetchOrderById]);

  const handleRemoveImage = async (imageId: string, imageUrl: string) => {
    if (!order) return;
    
    // Xác nhận trước khi xóa
    const confirmed = window.confirm(
      `Bạn có chắc chắn muốn xóa ảnh này?\n\nẢnh: ${imageUrl.substring(imageUrl.lastIndexOf('/') + 1).substring(0, 30)}...`
    );
    
    if (!confirmed) return;
    
    try {
      await removeOrderImage(order.id, imageId);
    } catch (error: any) {
      console.error('Error removing image:', error);
      alert(error?.response?.data?.error || 'Không thể xóa ảnh. Vui lòng thử lại.');
    }
  };

  const handleUploadImage = async (file: File) => {
    // Validate file
    const validation = validateImageFile(file);
    if (!validation.valid) {
      alert(validation.error);
      return;
    }

    setIsUploading(true);
    setUploadProgress({ current: 0, total: 1 });
    
    try {
      // Compress image if needed
      const compressedFile = await compressImage(file);
      
      // Upload image
      const result = await uploadImage(compressedFile, order?.id);
      
      if (result.success && result.imageUrl) {
        // Add image to order
        if (order) {
          addOrderImage(order.id, result.imageUrl);
        }
        
        // Display AI analysis if available
        if (result.aiAnalysis) {
          setAiAnalysis(result.aiAnalysis);
          setTimeout(() => setAiAnalysis(null), 5000); // Hide after 5 seconds
        }
      } else {
        alert(result.error || 'Upload thất bại');
      }
    } catch (err: any) {
      console.error('Upload error:', err);
      alert('Không thể upload ảnh. Vui lòng thử lại.');
    } finally {
      setIsUploading(false);
      setUploadProgress(null);
    }
  };

  const handleComplete = async () => {
    if (order && order.status !== 'Hoàn Thành') {
      updateOrder({
        ...order,
        status: 'Hoàn Thành'
      });
    }
  };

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

  if (showProofUpload) {
    return (
      <ProofUpload 
        onBack={() => setShowProofUpload(false)}
        onUpload={(base64) => {
          addOrderImage(order.id, base64);
          setShowProofUpload(false);
        }}
      />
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
        <h1 className="text-lg font-bold flex-1 text-center pr-10 truncate text-slate-900 dark:text-white">Chi Tiết #{order.id}</h1>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto pb-24">
        <div className="p-4 space-y-4">
          {/* Status */}
          <div className="flex justify-between items-center">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-wide uppercase ${
              order.status === 'Đang Giao' ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400' : 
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
                center={[order.lat, order.lng]} 
                zoom={15} 
                style={{ height: '100%', width: '100%' }}
                zoomControl={false}
                dragging={false}
                touchZoom={false}
                scrollWheelZoom={false}
                doubleClickZoom={false}
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <Marker 
                  position={[order.lat, order.lng]}
                  icon={createCustomIcon(order.status)}
                />
                <MiniMapUpdater center={[order.lat, order.lng]} />
              </MapContainer>
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent pointer-events-none z-10"></div>
            </div>
            
            <div className="p-4 space-y-4 relative z-20">
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white leading-tight">{order.customer}</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
                    <User size={16} />
                    Khách hàng cá nhân
                  </p>
                </div>
                <a href={`tel:${order.phone}`} className="flex items-center justify-center w-10 h-10 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors">
                  <Phone size={20} />
                </a>
              </div>
              <div className="flex gap-3 items-start p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                <MapPin size={20} className="text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-200">{order.address}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Order Info */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 transition-colors duration-300">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white uppercase tracking-wider mb-2">Thông tin đơn hàng</h3>
            <div className="flex justify-between text-sm py-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400">Mã đơn hàng</span>
              <span className="font-medium text-slate-900 dark:text-white">#{order.id}</span>
            </div>
            <div className="flex justify-between text-sm py-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400">Loại hàng</span>
              <span className="font-medium text-slate-900 dark:text-white">{order.type}</span>
            </div>
            <div className="flex justify-between text-sm py-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400">Phí vận chuyển</span>
              <span className="font-medium text-slate-900 dark:text-white">{order.fee}</span>
            </div>
            <div className="flex justify-between items-center pt-2">
              <span className="text-slate-500 dark:text-slate-400 text-sm">Tổng tiền thu hộ</span>
              <div className="text-right">
                <p className="font-bold text-lg text-blue-600 dark:text-blue-400">{order.amount}</p>
                <span className="text-[10px] px-2 py-0.5 rounded bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400 font-semibold inline-block mt-1">ĐÃ THANH TOÁN</span>
              </div>
            </div>
          </div>

          {/* Proof of Delivery */}
          <div>
            {/* AI Analysis Detailed Display */}
            {aiAnalysis && (
              <motion.div 
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className={`mb-4 rounded-xl border shadow-lg overflow-hidden ${
                  aiAnalysis.success 
                    ? 'bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border-green-200 dark:border-green-800' 
                    : 'bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 border-amber-200 dark:border-amber-800'
                }`}
              >
                {/* Header */}
                <div className={`px-4 py-3 border-b ${
                  aiAnalysis.success 
                    ? 'border-green-200 dark:border-green-800 bg-green-100/50 dark:bg-green-900/30' 
                    : 'border-amber-200 dark:border-amber-800 bg-amber-100/50 dark:bg-amber-900/30'
                }`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                      aiAnalysis.success ? 'bg-green-500' : 'bg-amber-500'
                    }`}>
                      <CheckCircle size={16} className="text-white" />
                    </div>
                    <div className="flex-1">
                      <p className={`text-sm font-bold ${
                        aiAnalysis.success ? 'text-green-800 dark:text-green-400' : 'text-amber-800 dark:text-amber-400'
                      }`}>
                        AI Analysis - Phân Tích Đơn Hàng
                      </p>
                      <p className={`text-xs ${
                        aiAnalysis.success ? 'text-green-700 dark:text-green-500' : 'text-amber-700 dark:text-amber-500'
                      }`}>
                        {new Date().toLocaleTimeString('vi-VN')}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Content */}
                <div className="p-4 space-y-3">
                  {/* Main Message */}
                  <div className={`p-3 rounded-lg ${
                    aiAnalysis.success 
                      ? 'bg-green-100/50 dark:bg-green-900/20' 
                      : 'bg-amber-100/50 dark:bg-amber-900/20'
                  }`}>
                    <p className={`text-sm font-semibold ${
                      aiAnalysis.success ? 'text-green-800 dark:text-green-400' : 'text-amber-800 dark:text-amber-400'
                    }`}>
                      {aiAnalysis.message || 'Đang phân tích...'}
                    </p>
                  </div>

                  {/* Detailed Data */}
                  {aiAnalysis.data && (
                    <div className="space-y-2">
                      <p className={`text-xs font-semibold uppercase tracking-wider ${
                        aiAnalysis.success ? 'text-green-700 dark:text-green-500' : 'text-amber-700 dark:text-amber-500'
                      }`}>
                        Chi Tiết Phân Tích:
                      </p>
                      
                      {/* Confidence Score */}
                      {aiAnalysis.data.confidence && (
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-slate-600 dark:text-slate-400 w-24">Độ tin cậy:</span>
                          <div className="flex-1 h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                            <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: `${aiAnalysis.data.confidence}%` }}
                              transition={{ duration: 0.5, ease: 'easeOut' }}
                              className={`h-full rounded-full ${
                                aiAnalysis.data.confidence >= 80 
                                  ? 'bg-green-500' 
                                  : aiAnalysis.data.confidence >= 60 
                                  ? 'bg-yellow-500' 
                                  : 'bg-red-500'
                              }`}
                            />
                          </div>
                          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 w-12 text-right">
                            {aiAnalysis.data.confidence}%
                          </span>
                        </div>
                      )}

                      {/* Detected Objects */}
                      {aiAnalysis.data.detectedObjects && aiAnalysis.data.detectedObjects.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-2">
                          {aiAnalysis.data.detectedObjects.map((obj: string, idx: number) => (
                            <span 
                              key={idx}
                              className={`px-2 py-1 rounded-md text-xs font-medium ${
                                aiAnalysis.success 
                                  ? 'bg-green-200 dark:bg-green-900/40 text-green-800 dark:text-green-400' 
                                  : 'bg-amber-200 dark:bg-amber-900/40 text-amber-800 dark:text-amber-400'
                              }`}
                            >
                              {obj}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Quality Metrics */}
                      {aiAnalysis.data.quality && (
                        <div className="grid grid-cols-2 gap-2 pt-2">
                          {Object.entries(aiAnalysis.data.quality).map(([key, value]: [string, any]) => (
                            <div 
                              key={key}
                              className={`p-2 rounded-lg ${
                                aiAnalysis.success 
                                  ? 'bg-green-100/50 dark:bg-green-900/20' 
                                  : 'bg-amber-100/50 dark:bg-amber-900/20'
                              }`}
                            >
                              <p className={`text-xs ${
                                aiAnalysis.success ? 'text-green-700 dark:text-green-500' : 'text-amber-700 dark:text-amber-500'
                              }`}>
                                {key.replace(/([A-Z])/g, ' $1').trim()}
                              </p>
                              <p className={`text-sm font-bold mt-1 ${
                                aiAnalysis.success ? 'text-green-800 dark:text-green-400' : 'text-amber-800 dark:text-amber-400'
                              }`}>
                                {typeof value === 'boolean' ? (value ? '✓ Đạt' : '✗ Không đạt') : value}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* Upload Progress */}
            {isUploading && uploadProgress && (
              <div className="mb-4 p-4 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800">
                <div className="flex items-center gap-3 mb-2">
                  <Loader2 size={16} className="text-blue-600 dark:text-blue-400 animate-spin" />
                  <p className="text-sm font-semibold text-blue-800 dark:text-blue-400">
                    Đang upload ảnh...
                  </p>
                </div>
                <div className="w-full bg-blue-100 dark:bg-blue-900/30 rounded-full h-2 overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${(uploadProgress.current / uploadProgress.total) * 100}%` }}
                    className="h-full bg-blue-600 dark:bg-blue-500"
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">Minh Chứng Giao Hàng</h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">{order.images.length}/5 ảnh</span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {order.images.map((img, idx) => (
                <div 
                  key={typeof img === 'string' ? idx : img.id}
                  className="aspect-square relative group rounded-xl overflow-hidden shadow-sm border border-slate-200 dark:border-slate-700"
                  style={{
                    backgroundImage: `url('${typeof img === 'string' ? img : img.url}')`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center'
                  }}
                >
                  <div 
                    onClick={() => handleRemoveImage(
                      typeof img === 'string' ? `img-${idx}` : img.id, 
                      typeof img === 'string' ? img : img.url
                    )}
                    className="absolute top-1 right-1 bg-black/50 rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer z-10"
                  >
                    <X size={14} className="text-white" />
                  </div>
                </div>
              ))}
              
              {order.images.length < 5 && (
                <label className="aspect-square rounded-xl border-2 border-dashed border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/40 flex flex-col items-center justify-center gap-1 transition-colors relative overflow-hidden group cursor-pointer">
                  <input 
                    type="file" 
                    accept="image/*" 
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleUploadImage(file);
                    }}
                    disabled={isUploading}
                  />
                  <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center group-hover:scale-110 transition-transform">
                    {isUploading ? (
                      <Loader2 size={16} className="text-blue-600 dark:text-blue-400 animate-spin" />
                    ) : (
                      <Upload size={16} className="text-blue-600 dark:text-blue-400" />
                    )}
                  </div>
                  <span className="text-[10px] font-medium text-blue-600 dark:text-blue-400">
                    {isUploading ? 'Đang upload...' : 'Thêm ảnh'}
                  </span>
                </label>
              )}
            </div>

            {order.images.length < 5 && (
              <div className="mt-4 grid grid-cols-1 gap-3">
                <button 
                  onClick={() => setShowProofUpload(true)}
                  className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 transition-colors shadow-lg shadow-blue-600/30 active:scale-[0.98]"
                >
                  <Camera size={20} />
                  Tải lên minh chứng
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Action */}
      <div className="absolute bottom-0 left-0 right-0 p-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)] transition-colors duration-300">
        <SlideToComplete 
          onComplete={handleComplete} 
          isCompleted={order.status === 'Hoàn Thành'} 
        />
      </div>
    </div>
  );
}
