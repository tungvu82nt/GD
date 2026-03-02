import React, { useEffect, useState } from 'react';
import { Search, Navigation, Layers, MapPin, Crosshair } from 'lucide-react';
import { MapContainer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { GoongMapLayer } from './GoongMapLayer';
import { Order } from '../types';
import { useOrderStore } from '../store/useOrderStore';

// Fix Leaflet's default icon path issues
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom icon for orders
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
    iconAnchor: [12, 12],
    popupAnchor: [0, -12]
  });
};

// Custom icon for user location
const userLocationIcon = L.divIcon({
  className: 'user-location-marker',
  html: `
    <div style="
      background-color: #3b82f6;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      border: 3px solid white;
      box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.3), 0 2px 5px rgba(0,0,0,0.3);
      position: relative;
    ">
      <div style="
        position: absolute;
        top: -3px; left: -3px; right: -3px; bottom: -3px;
        border-radius: 50%;
        background-color: rgba(59, 130, 246, 0.4);
        animation: pulse 2s infinite;
        z-index: -1;
      "></div>
    </div>
    <style>
      @keyframes pulse {
        0% { transform: scale(1); opacity: 1; }
        100% { transform: scale(2.5); opacity: 0; }
      }
    </style>
  `,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

function MapUpdater({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
}

import { useNavigate } from 'react-router-dom';

export default function MapView() {
  const navigate = useNavigate();
  const orders = useOrderStore((state) => state.orders);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>([10.762622, 106.660172]); // HCMC center
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    // Check initial dark mode state
    setIsDarkMode(document.documentElement.classList.contains('dark'));

    let watchId: number;
    // Try to get user location
    if ('geolocation' in navigator) {
      // Đầu tiên lấy nhanh 1 vị trí để focus
      navigator.geolocation.getCurrentPosition((pos) => {
        setMapCenter([pos.coords.latitude, pos.coords.longitude]);
      }, () => { }, { enableHighAccuracy: true });

      // Sau đó theo dõi liên tục
      watchId = navigator.geolocation.watchPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setUserLocation([latitude, longitude]);
        },
        (error) => {
          if (error.code === error.PERMISSION_DENIED) {
            console.warn("Người dùng đã từ chối cập nhật Vị trí. Giữ nguyên toạ độ mặc định.");
          } else {
            console.warn("Không thể lấy toạ độ hiện tại:", error.message);
          }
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

  const handleLocateMe = () => {
    if (userLocation) {
      setMapCenter(userLocation);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-100 dark:bg-slate-950 relative transition-colors duration-300">
      {/* Floating Header */}
      <div className="absolute top-0 left-0 right-0 z-[1000] p-4 pointer-events-none">
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-lg border border-slate-100 dark:border-slate-800 p-2 flex items-center gap-3 pointer-events-auto transition-colors duration-300">
          <div className="bg-slate-100 dark:bg-slate-800 p-2 rounded-xl text-slate-500 dark:text-slate-400">
            <Search size={20} />
          </div>
          <input
            type="text"
            placeholder="Tìm kiếm địa điểm, đơn hàng..."
            className="flex-1 bg-transparent border-none outline-none text-sm font-medium text-slate-700 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500"
          />
          <div className="bg-blue-50 dark:bg-blue-900/30 p-2 rounded-xl text-blue-600 dark:text-blue-400">
            <Layers size={20} />
          </div>
        </div>
      </div>

      {/* Map Container */}
      <div className={`flex-1 w-full h-full relative z-0 ${isDarkMode ? 'brightness-75 contrast-125 invert hue-rotate-180' : ''}`}>
        <MapContainer
          center={mapCenter}
          zoom={13}
          style={{ height: '100%', width: '100%' }}
          zoomControl={false}
        >
          <GoongMapLayer />

          {userLocation && (
            <Marker position={userLocation} icon={userLocationIcon} zIndexOffset={1000}>
              <Popup>Vị trí của bạn</Popup>
            </Marker>
          )}

          {orders.map(order => (
            <Marker
              key={order.id}
              position={[order.lat, order.lng]}
              icon={createCustomIcon(order.status)}
            >
              <Popup>
                <div className="p-1 min-w-[150px]">
                  <h3 className="font-bold text-sm mb-1 text-slate-900">{order.id}</h3>
                  <p className="text-xs text-slate-600 mb-2">{order.customer}</p>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wide inline-block mb-2 ${order.status === 'Đang Giao' ? 'bg-blue-100 text-blue-700' :
                    order.status === 'Chờ Lấy Hàng' ? 'bg-amber-100 text-amber-700' :
                      'bg-green-100 text-green-700'
                    }`}>
                    {order.status}
                  </span>
                  <button
                    onClick={() => navigate(`/order/${order.id}`)}
                    className="w-full bg-blue-600 text-white text-xs py-1.5 rounded hover:bg-blue-700 transition-colors"
                  >
                    Xem chi tiết
                  </button>
                </div>
              </Popup>
            </Marker>
          ))}
          <MapUpdater center={mapCenter} />
        </MapContainer>
      </div>

      {/* Floating Action Buttons */}
      <div className="absolute bottom-24 right-4 flex flex-col gap-3 z-[1000]">
        <button className="bg-white dark:bg-slate-800 p-3 rounded-full shadow-lg border border-slate-100 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
          <Navigation size={24} />
        </button>
        <button
          onClick={handleLocateMe}
          className="bg-blue-600 dark:bg-blue-500 p-3 rounded-full shadow-lg shadow-blue-600/30 text-white hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors"
        >
          <Crosshair size={24} />
        </button>
      </div>
    </div>
  );
}
