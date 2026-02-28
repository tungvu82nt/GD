import React, { useState } from 'react';
import { ArrowLeft, Camera, Image as ImageIcon, Info, X } from 'lucide-react';
import { compressImage } from '../utils/imageCompression';

export default function ProofUpload({ onBack, onUpload }: { onBack: () => void, onUpload: (base64: string) => void }) {
  const [isCompressing, setIsCompressing] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        setIsCompressing(true);
        const compressedBase64 = await compressImage(file);
        setPreview(compressedBase64);
      } catch (error) {
        console.error("Error compressing image:", error);
        alert("Không thể tải ảnh lên. Vui lòng thử lại.");
      } finally {
        setIsCompressing(false);
      }
    }
  };

  const handleContinue = () => {
    if (preview) {
      onUpload(preview);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 absolute inset-0 z-50 transition-colors duration-300">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 px-4 py-4 flex items-center justify-between shadow-sm transition-colors duration-300">
        <button onClick={onBack} className="flex items-center justify-center p-2 -ml-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors text-slate-900 dark:text-slate-100">
          <ArrowLeft size={24} />
        </button>
        <h1 className="text-lg font-bold text-center flex-1 pr-8">TẢI LÊN MINH CHỨNG</h1>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col p-4 w-full max-w-lg mx-auto overflow-y-auto">
        {/* Progress Indicator */}
        <div className="mb-6">
          <div className="flex justify-between items-end mb-2">
            <span className="text-sm font-medium text-slate-600 dark:text-slate-400">Bước 2/3</span>
            <span className="text-base font-bold text-blue-600 dark:text-blue-400">Chụp ảnh giao hàng</span>
          </div>
          <div className="h-2 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-blue-600 dark:bg-blue-500 rounded-full transition-all duration-300" style={{ width: '66%' }}></div>
          </div>
        </div>

        {/* Upload Area */}
        <div className="flex flex-col flex-1 gap-6">
          {preview ? (
            <div className="relative w-full aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-sm">
              <img src={preview} alt="Preview" className="w-full h-full object-cover" />
              <button 
                onClick={() => setPreview(null)}
                className="absolute top-2 right-2 bg-black/50 text-white p-2 rounded-full hover:bg-black/70 transition-colors"
              >
                <X size={20} />
              </button>
            </div>
          ) : (
            <button className="group relative flex flex-col items-center justify-center w-full aspect-[4/3] rounded-xl border-2 border-dashed border-blue-600/40 hover:border-blue-600 bg-blue-600/5 dark:bg-blue-600/10 transition-all hover:bg-blue-600/10 dark:hover:bg-blue-600/20">
              <input type="file" accept="image/*" onChange={handleImageUpload} disabled={isCompressing} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
              <div className="p-4 bg-white dark:bg-slate-800 rounded-full shadow-sm mb-3 group-hover:scale-110 transition-transform">
                {isCompressing ? (
                  <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <Camera className="text-blue-600 dark:text-blue-400" size={36} />
                )}
              </div>
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-1">
                {isCompressing ? 'Đang xử lý...' : 'Nhấn để chụp hoặc tải ảnh lên'}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 text-center px-8">Vui lòng tải lên ảnh minh chứng giao hàng rõ nét.</p>
            </button>
          )}

          {/* Action Buttons */}
          {!preview && (
            <div className="grid grid-cols-1 gap-4 mt-2">
              <button className="relative flex items-center justify-center w-full h-14 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm hover:shadow-md hover:bg-slate-50 dark:hover:bg-slate-700 transition-all active:scale-[0.98]">
                <input type="file" accept="image/*" capture="environment" onChange={handleImageUpload} disabled={isCompressing} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
                <Camera className="text-blue-600 dark:text-blue-400 mr-3" size={24} />
                <span className="text-base font-bold text-slate-800 dark:text-slate-100">Chụp ảnh mới</span>
              </button>
              <button className="relative flex items-center justify-center w-full h-14 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm hover:shadow-md hover:bg-slate-50 dark:hover:bg-slate-700 transition-all active:scale-[0.98]">
                <input type="file" accept="image/*" onChange={handleImageUpload} disabled={isCompressing} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
                <ImageIcon className="text-blue-600 dark:text-blue-400 mr-3" size={24} />
                <span className="text-base font-bold text-slate-800 dark:text-slate-100">Chọn từ thư viện</span>
              </button>
            </div>
          )}
        </div>

        {/* Tips / Helper Text */}
        <div className="mt-8 mb-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg flex gap-3 items-start border border-blue-100 dark:border-blue-900/50">
          <Info className="text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" size={20} />
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Đảm bảo ảnh chụp rõ mã vận đơn và tình trạng gói hàng nguyên vẹn khi giao cho khách.
          </p>
        </div>
      </main>

      {/* Bottom Actions */}
      <div className="sticky bottom-0 bg-slate-50 dark:bg-slate-950 p-4 border-t border-slate-200 dark:border-slate-800 transition-colors duration-300">
        <div className="w-full max-w-lg mx-auto">
          <button 
            onClick={handleContinue}
            disabled={!preview}
            className={`w-full h-12 rounded-xl font-bold text-base flex items-center justify-center transition-all ${
              preview 
                ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-600/30 active:scale-[0.98]' 
                : 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
            }`}
          >
            Tiếp tục
          </button>
        </div>
      </div>
    </div>
  );
}
