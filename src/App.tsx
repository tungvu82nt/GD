/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import Dashboard from './components/Dashboard';
import OrderDetail from './components/OrderDetail';
import DispatchList from './components/DispatchList';
import MapView from './components/MapView';
import Settings from './components/Settings';
import Login from './components/Login';
import ImageUpload from './components/ImageUpload';
import { LayoutDashboard, Truck, Map as MapIcon, Settings as SettingsIcon, Upload } from 'lucide-react';
import { Order } from './types';
import { AnimatePresence, motion } from 'motion/react';
import { useOrderStore } from './store/useOrderStore';
import { useAuthStore } from './store/useAuthStore';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentTab, setCurrentTab] = useState<'dashboard' | 'dispatch' | 'map' | 'upload' | 'settings'>('dashboard');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  // Check auth state on app load
  useEffect(() => {
    // Wait for zustand persist to restore state from IndexedDB
    const checkAuthState = () => {
      const { isAuthenticated: storedIsAuthenticated } = useAuthStore.getState();
      console.log('Checking auth state on load:', storedIsAuthenticated);
      setIsAuthenticated(storedIsAuthenticated);
      setIsCheckingAuth(false);
    };
    
    // Give zustand time to restore state
    const timer = setTimeout(checkAuthState, 50);
    
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isCheckingAuth) {
      if (isAuthenticated) {
        const { user } = useAuthStore.getState();
        if (user) {
          useOrderStore.getState().initializeSocket(user.id);
        }
      } else {
        useOrderStore.getState().cleanupSocket();
      }
    }
    
    return () => {
      useOrderStore.getState().cleanupSocket();
    };
  }, [isAuthenticated, isCheckingAuth]);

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
    return <Login onLogin={() => setIsAuthenticated(true)} />;
  }

  const renderContent = () => {
    if (selectedOrderId) {
      return <OrderDetail orderId={selectedOrderId} onBack={() => setSelectedOrderId(null)} />;
    }
    switch (currentTab) {
      case 'dashboard': return <Dashboard onNavigate={(order) => {
        if (order) setSelectedOrderId(order.id);
        else setCurrentTab('dispatch');
      }} onNavigateMap={() => setCurrentTab('map')} />;
      case 'dispatch': return <DispatchList onNavigate={(order) => setSelectedOrderId(order.id)} />;
      case 'map': return <MapView onNavigate={(order) => setSelectedOrderId(order.id)} />;
      case 'upload': return <ImageUpload />;
      case 'settings': return <Settings onLogout={() => setIsAuthenticated(false)} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans text-slate-900 dark:text-slate-100 flex justify-center transition-colors duration-300">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 shadow-xl overflow-hidden min-h-screen relative flex flex-col transition-colors duration-300">
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedOrderId ? 'order-detail' : currentTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="flex-1 overflow-hidden flex flex-col h-full"
          >
            {renderContent()}
          </motion.div>
        </AnimatePresence>
        
        {/* Bottom Nav */}
        {!selectedOrderId && (
          <nav className="absolute bottom-0 left-0 right-0 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 pb-safe pt-2 px-6 flex justify-between items-center z-50 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] dark:shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.2)] transition-colors duration-300">
            <button onClick={() => setCurrentTab('dashboard')} className={`flex flex-col items-center gap-1 p-2 transition-colors ${currentTab === 'dashboard' ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'}`}>
              <LayoutDashboard size={24} />
              <span className="text-[10px] font-medium">Bảng tin</span>
            </button>
            <button onClick={() => setCurrentTab('dispatch')} className={`flex flex-col items-center gap-1 p-2 transition-colors ${currentTab === 'dispatch' ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'}`}>
              <Truck size={24} />
              <span className="text-[10px] font-medium">Điều phối</span>
            </button>
            <button onClick={() => setCurrentTab('map')} className={`flex flex-col items-center gap-1 p-2 transition-colors ${currentTab === 'map' ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'}`}>
              <MapIcon size={24} />
              <span className="text-[10px] font-medium">Bản đồ</span>
            </button>
            <button onClick={() => setCurrentTab('upload')} className={`flex flex-col items-center gap-1 p-2 transition-colors ${currentTab === 'upload' ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'}`}>
              <Upload size={24} />
              <span className="text-[10px] font-medium">Upload AI</span>
            </button>
            <button onClick={() => setCurrentTab('settings')} className={`flex flex-col items-center gap-1 p-2 transition-colors ${currentTab === 'settings' ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'}`}>
              <SettingsIcon size={24} />
              <span className="text-[10px] font-medium">Cài đặt</span>
            </button>
          </nav>
        )}
      </div>
    </div>
  );
}
