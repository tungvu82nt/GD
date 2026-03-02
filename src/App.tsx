/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Routes, Route, useLocation, useNavigate, Navigate } from 'react-router-dom';
import Dashboard from './components/Dashboard';
import OrderDetail from './components/OrderDetail';
import DispatchList from './components/DispatchList';
import MapView from './components/MapView';
import Settings from './components/Settings';
import Profile from './components/Profile';
import ChangePassword from './components/ChangePassword';
import Login from './components/Login';
import ProofUpload from './components/ProofUpload';
import AIOrderUpload from './components/AIOrderUpload';
import { LayoutDashboard, Truck, Map as MapIcon, Settings as SettingsIcon, Upload } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useOrderStore } from './store/useOrderStore';
import { useAuthStore } from './store/useAuthStore';
import { useOfflineSync } from './hooks/useOfflineSync';
import OfflineBanner from './components/OfflineBanner';

function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const currentTab = location.pathname;

  // Don't show bottom nav on order detail pages, login page, or detail settings pages
  if (currentTab.startsWith('/order/') || currentTab === '/login' || currentTab === '/profile' || currentTab === '/security') {
    return null;
  }

  return (
    <nav className="order-last md:order-first relative bottom-0 left-0 w-full md:w-64 flex-shrink-0 bg-white dark:bg-slate-900 border-t md:border-t-0 md:border-r border-slate-200 dark:border-slate-800 pb-4 md:pb-6 pt-3 md:pt-6 px-6 md:px-4 flex md:flex-col justify-between md:justify-start items-center md:items-stretch z-[9999] shadow-[0_-4px_10px_rgba(0,0,0,0.05)] dark:shadow-none transition-colors duration-300 md:gap-2">
      <div className="hidden md:flex mb-8 px-4 items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-blue-500/30">
          G
        </div>
        <h1 className="text-xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 dark:from-white dark:to-slate-300 bg-clip-text text-transparent">Giao Hàng</h1>
      </div>

      <button onClick={() => navigate('/')} className={`flex flex-col md:flex-row items-center gap-1 md:gap-3 p-2 md:px-4 md:py-3 transition-colors md:rounded-xl relative group ${currentTab === '/' ? 'text-blue-600 dark:text-blue-400 md:bg-blue-50 md:dark:bg-blue-900/20' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 md:hover:bg-slate-50 md:dark:hover:bg-slate-800/50'}`}>
        {currentTab === '/' && <div className="hidden md:block absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-8 bg-blue-600 dark:bg-blue-500 rounded-r-full" />}
        <LayoutDashboard size={24} className="md:w-5 md:h-5 group-hover:scale-110 transition-transform" />
        <span className="text-[10px] md:text-sm font-semibold">Bảng tin</span>
      </button>
      <button onClick={() => navigate('/dispatch')} className={`flex flex-col md:flex-row items-center gap-1 md:gap-3 p-2 md:px-4 md:py-3 transition-colors md:rounded-xl relative group ${currentTab === '/dispatch' ? 'text-blue-600 dark:text-blue-400 md:bg-blue-50 md:dark:bg-blue-900/20' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 md:hover:bg-slate-50 md:dark:hover:bg-slate-800/50'}`}>
        {currentTab === '/dispatch' && <div className="hidden md:block absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-8 bg-blue-600 dark:bg-blue-500 rounded-r-full" />}
        <Truck size={24} className="md:w-5 md:h-5 group-hover:scale-110 transition-transform" />
        <span className="text-[10px] md:text-sm font-semibold">Điều phối</span>
      </button>
      <button onClick={() => navigate('/map')} className={`flex flex-col md:flex-row items-center gap-1 md:gap-3 p-2 md:px-4 md:py-3 transition-colors md:rounded-xl relative group ${currentTab === '/map' ? 'text-blue-600 dark:text-blue-400 md:bg-blue-50 md:dark:bg-blue-900/20' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 md:hover:bg-slate-50 md:dark:hover:bg-slate-800/50'}`}>
        {currentTab === '/map' && <div className="hidden md:block absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-8 bg-blue-600 dark:bg-blue-500 rounded-r-full" />}
        <MapIcon size={24} className="md:w-5 md:h-5 group-hover:scale-110 transition-transform" />
        <span className="text-[10px] md:text-sm font-semibold">Bản đồ</span>
      </button>
      <button onClick={() => navigate('/ai-upload')} className={`flex flex-col md:flex-row items-center gap-1 md:gap-3 p-2 md:px-4 md:py-3 transition-colors md:rounded-xl relative group ${currentTab === '/ai-upload' ? 'text-blue-600 dark:text-blue-400 md:bg-blue-50 md:dark:bg-blue-900/20' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 md:hover:bg-slate-50 md:dark:hover:bg-slate-800/50'}`}>
        {currentTab === '/ai-upload' && <div className="hidden md:block absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-8 bg-blue-600 dark:bg-blue-500 rounded-r-full" />}
        <Upload size={24} className="md:w-5 md:h-5 group-hover:scale-110 transition-transform" />
        <span className="text-[10px] md:text-sm font-semibold">AI Upload</span>
      </button>

      <div className="hidden md:block mt-auto"></div>

      <button onClick={() => navigate('/settings')} className={`flex flex-col md:flex-row items-center gap-1 md:gap-3 p-2 md:px-4 md:py-3 transition-colors md:rounded-xl relative group ${currentTab === '/settings' ? 'text-blue-600 dark:text-blue-400 md:bg-blue-50 md:dark:bg-blue-900/20' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 md:hover:bg-slate-50 md:dark:hover:bg-slate-800/50'}`}>
        {currentTab === '/settings' && <div className="hidden md:block absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-8 bg-blue-600 dark:bg-blue-500 rounded-r-full" />}
        <SettingsIcon size={24} className="md:w-5 md:h-5 group-hover:scale-110 transition-transform" />
        <span className="text-[10px] md:text-sm font-semibold">Cài đặt</span>
      </button>
    </nav>
  );
}

function PageWrapper({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
      className="flex-1 overflow-hidden flex flex-col h-full"
    >
      {children}
    </motion.div>
  );
}

function AppContent() {
  const { isAuthenticated, user } = useAuthStore();
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const location = useLocation();
  const { isOnline, pendingCount, isSyncing, syncNow } = useOfflineSync();

  // Check auth state on app load
  useEffect(() => {
    // Wait for zustand persist to restore state from IndexedDB
    const checkAuthState = () => {
      setIsCheckingAuth(false);
    };

    // Give zustand time to restore state
    const timer = setTimeout(checkAuthState, 50);

    // Yêu cầu quyền định vị ngay khi vào web
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          console.log("Đã cấp quyền định vị:", position.coords);
          // TODO: Có thể lưu vào store nếu cần thiết
        },
        (error) => {
          console.warn("Lỗi hoặc từ chối định vị:", error.message);
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
      );
    }

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isCheckingAuth) {
      if (isAuthenticated && user) {
        useOrderStore.getState().initializeSocket(user.id);
      } else {
        useOrderStore.getState().cleanupSocket();
      }
    }

    return () => {
      useOrderStore.getState().cleanupSocket();
    };
  }, [isAuthenticated, isCheckingAuth, user]);

  // Show loading state while checking auth
  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600 dark:text-slate-400 font-medium">Đang kiểm tra đăng nhập...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login onLogin={() => { }} />;
  }

  return (
    <div className="w-full max-w-md md:max-w-7xl mx-auto bg-white dark:bg-slate-900 shadow-xl overflow-hidden h-[100dvh] max-h-[100dvh] relative flex flex-col md:flex-row transition-colors duration-300">
      <OfflineBanner isOnline={isOnline} pendingCount={pendingCount} isSyncing={isSyncing} onSync={syncNow} />
      <main className={`flex-1 w-full relative flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950 h-full ${!isOnline || pendingCount > 0 ? 'pt-8' : ''}`}>
        <AnimatePresence mode="wait">
          {/* @ts-ignore React Router v6 Routes accepts key, but TS types might object */}
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<PageWrapper><Dashboard /></PageWrapper>} />
            <Route path="/dispatch" element={<PageWrapper><DispatchList /></PageWrapper>} />
            <Route path="/map" element={<PageWrapper><MapView /></PageWrapper>} />
            <Route path="/upload" element={<PageWrapper><ProofUpload /></PageWrapper>} />
            <Route path="/ai-upload" element={<PageWrapper><AIOrderUpload /></PageWrapper>} />
            <Route path="/settings" element={<PageWrapper><Settings /></PageWrapper>} />
            <Route path="/profile" element={<PageWrapper><Profile /></PageWrapper>} />
            <Route path="/security" element={<PageWrapper><ChangePassword /></PageWrapper>} />
            <Route path="/order/:orderId" element={<PageWrapper><OrderDetail /></PageWrapper>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AnimatePresence>
      </main>
      <BottomNav />
    </div>
  );
}

export default function App() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans text-slate-900 dark:text-slate-100 flex justify-center transition-colors duration-300">
      <AppContent />
    </div>
  );
}
