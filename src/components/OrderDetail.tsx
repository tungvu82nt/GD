import React, { useEffect, useState, useRef } from 'react';
import { 
  ArrowLeft, MapPin, User, Phone, X, Camera, Image as ImageIcon, CheckCircle, ChevronRight 
} from 'lucide-react';
import { Order } from '../types';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import { motion, useAnimation, useMotionValue, useTransform } from 'framer-motion';
import { useOrderStore } from '../store/useOrderStore';
import { compressImage } from '../utils/imageCompression';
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

export default function OrderDetail({ order, onBack }: { order: Order, onBack: () => void }) {
  const { updateOrder, addOrderImage, removeOrderImage } = useOrderStore();
  const [showProofUpload, setShowProofUpload] = useState(false);

  const handleRemoveImage = (index: number) => {
    removeOrderImage(order.id, index);
  };

  const handleComplete = () => {
    if (order.status !== 'Hoàn Thành') {
      updateOrder({
        ...order,
        status: 'Hoàn Thành'
      });
    }
  };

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
            <span className="text-xs text-slate-500 dark:text-slate-400">Cập nhật: {order.date.split(', ')[1]}</span>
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
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">Minh Chứng Giao Hàng</h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">{order.images.length}/5 ảnh</span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {order.images.map((img, idx) => (
                <div 
                  key={idx}
                  className="aspect-square relative group rounded-xl overflow-hidden shadow-sm border border-slate-200 dark:border-slate-700"
                  style={{
                    backgroundImage: `url('${img}')`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center'
                  }}
                >
                  <div 
                    onClick={() => handleRemoveImage(idx)}
                    className="absolute top-1 right-1 bg-black/50 rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer z-10"
                  >
                    <X size={14} className="text-white" />
                  </div>
                </div>
              ))}
              
              {order.images.length < 5 && (
                <button 
                  onClick={() => setShowProofUpload(true)}
                  className="aspect-square rounded-xl border-2 border-dashed border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/40 flex flex-col items-center justify-center gap-1 transition-colors relative overflow-hidden group"
                >
                  <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Camera size={16} className="text-blue-600 dark:text-blue-400" />
                  </div>
                  <span className="text-[10px] font-medium text-blue-600 dark:text-blue-400">Thêm ảnh</span>
                </button>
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
