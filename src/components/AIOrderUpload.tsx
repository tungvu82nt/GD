import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, X, CheckCircle, AlertCircle, Loader2, Package, User, MapPin, Phone, DollarSign, FileText } from 'lucide-react';
import { aiOrderAPI, type AIOrderExtractionResult } from '../utils/api';

export default function AIOrderUpload() {
  const navigate = useNavigate();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [extractionResult, setExtractionResult] = useState<AIOrderExtractionResult | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleFileSelect = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Vui lòng chọn file ảnh (JPG, PNG, etc.)');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('File quá lớn. Kích thước tối đa là 10MB');
      return;
    }

    setError(null);
    setSelectedFile(file);
    setExtractionResult(null);
    setSuccess(false);

    const reader = new FileReader();
    reader.onloadend = () => {
      setPreviewUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  }, [handleFileSelect]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleUploadAndExtract = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    setIsProcessing(true);
    setError(null);

    try {
      const result = await aiOrderAPI.extractFromImage(selectedFile);
      setExtractionResult(result.data);
    } catch (err: any) {
      console.error('Lỗi khi trích xuất:', err);
      setError(err.response?.data?.message || 'Có lỗi xảy ra khi trích xuất thông tin. Vui lòng thử lại.');
    } finally {
      setIsUploading(false);
      setIsProcessing(false);
    }
  };

  const handleCreateOrder = async () => {
    if (!extractionResult) return;

    setIsCreating(true);
    setError(null);

    try {
      const result = await aiOrderAPI.createOrderFromExtraction(extractionResult);
      setSuccess(true);
      
      setTimeout(() => {
        navigate(`/order/${result.data.id}`);
      }, 2000);
    } catch (err: any) {
      console.error('Lỗi khi tạo đơn hàng:', err);
      setError(err.response?.data?.message || 'Có lỗi xảy ra khi tạo đơn hàng. Vui lòng thử lại.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setExtractionResult(null);
    setError(null);
    setSuccess(false);
  };

  return (
    <div className="flex-1 overflow-auto p-4 md:p-6">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white mb-2">
            Tạo Đơn Hàng Từ Hình Ảnh AI
          </h1>
          <p className="text-slate-600 dark:text-slate-400">
            Upload hình ảnh đơn hàng, AI sẽ tự động trích xuất thông tin và tạo đơn hàng
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-red-800 dark:text-red-200 font-medium">Có lỗi xảy ra</p>
              <p className="text-red-700 dark:text-red-300 text-sm mt-1">{error}</p>
            </div>
            <button onClick={() => setError(null)} className="text-red-600 dark:text-red-400 hover:text-red-800">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {success && (
          <div className="mb-6 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-green-800 dark:text-green-200 font-medium">Tạo đơn hàng thành công!</p>
              <p className="text-green-700 dark:text-green-300 text-sm mt-1">Đang chuyển hướng đến chi tiết đơn hàng...</p>
            </div>
          </div>
        )}

        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
          {!selectedFile ? (
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              className="p-8 md:p-12 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl m-4 hover:border-blue-500 dark:hover:border-blue-400 transition-colors cursor-pointer"
              onClick={() => document.getElementById('file-input')?.click()}
            >
              <div className="text-center">
                <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Upload className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                  Kéo thả ảnh vào đây
                </h3>
                <p className="text-slate-600 dark:text-slate-400 mb-4">
                  hoặc click để chọn file
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-500">
                  Hỗ trợ: JPG, PNG (Tối đa 10MB)
                </p>
              </div>
            </div>
          ) : (
            <div className="p-4 md:p-6">
              <div className="flex flex-col md:flex-row gap-6">
                <div className="w-full md:w-1/3">
                  <div className="relative aspect-square rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800">
                    {previewUrl && (
                      <img src={previewUrl} alt="Preview" className="w-full h-full object-contain" />
                    )}
                  </div>
                  <button
                    onClick={handleReset}
                    className="mt-3 w-full py-2 px-4 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                  >
                    <X className="w-4 h-4" />
                    Xóa ảnh
                  </button>
                </div>

                <div className="flex-1">
                  {!extractionResult ? (
                    <div className="text-center py-8">
                      <p className="text-slate-600 dark:text-slate-400 mb-4">
                        Ảnh đã chọn: <span className="font-medium text-slate-900 dark:text-white">{selectedFile.name}</span>
                      </p>
                      <button
                        onClick={handleUploadAndExtract}
                        disabled={isUploading || isProcessing}
                        className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-xl font-semibold transition-colors"
                      >
                        {isUploading || isProcessing ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            Đang xử lý...
                          </>
                        ) : (
                          <>
                            <Upload className="w-5 h-5" />
                            Trích xuất thông tin bằng AI
                          </>
                        )}
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 pb-3 border-b border-slate-200 dark:border-slate-700">
                        <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
                        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                          Đã trích xuất thành công
                        </h3>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                          <div className="flex items-center gap-2 mb-3">
                            <User className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                            <h4 className="font-semibold text-slate-900 dark:text-white">Khách hàng</h4>
                          </div>
                          <div className="space-y-2 text-sm">
                            <p className="text-slate-700 dark:text-slate-300">
                              <span className="font-medium">Tên:</span> {extractionResult.orderData.customerInfo.name}
                            </p>
                            <p className="text-slate-700 dark:text-slate-300">
                              <span className="font-medium">SĐT:</span> {extractionResult.orderData.customerInfo.phone}
                            </p>
                            <p className="text-slate-700 dark:text-slate-300">
                              <span className="font-medium">Địa chỉ:</span> {extractionResult.orderData.customerInfo.address}
                            </p>
                          </div>
                        </div>

                        <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                          <div className="flex items-center gap-2 mb-3">
                            <DollarSign className="w-5 h-5 text-green-600 dark:text-green-400" />
                            <h4 className="font-semibold text-slate-900 dark:text-white">Thanh toán</h4>
                          </div>
                          <div className="space-y-2 text-sm">
                            <p className="text-slate-700 dark:text-slate-300">
                              <span className="font-medium">Tổng tiền:</span> {extractionResult.orderData.totalAmount.toLocaleString('vi-VN')}đ
                            </p>
                            <p className="text-slate-700 dark:text-slate-300">
                              <span className="font-medium">Phí giao:</span> {extractionResult.orderData.shippingFee.toLocaleString('vi-VN')}đ
                            </p>
                            <p className="text-slate-700 dark:text-slate-300 font-semibold">
                              <span className="font-medium">Tổng cộng:</span> {extractionResult.orderData.totalPayment.toLocaleString('vi-VN')}đ
                            </p>
                          </div>
                        </div>
                      </div>

                      {extractionResult.orderData.orderItems.length > 0 && (
                        <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                          <div className="flex items-center gap-2 mb-3">
                            <Package className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                            <h4 className="font-semibold text-slate-900 dark:text-white">Sản phẩm ({extractionResult.orderData.orderItems.length})</h4>
                          </div>
                          <div className="space-y-2">
                            {extractionResult.orderData.orderItems.map((item, index) => (
                              <div key={index} className="flex justify-between items-start text-sm">
                                <div className="flex-1">
                                  <p className="text-slate-900 dark:text-white font-medium">{item.productName}</p>
                                  <p className="text-slate-500 dark:text-slate-400 text-xs">
                                    SL: {item.quantity} × {item.price.toLocaleString('vi-VN')}đ
                                  </p>
                                </div>
                                <p className="text-slate-900 dark:text-white font-semibold">
                                  {item.subtotal.toLocaleString('vi-VN')}đ
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {extractionResult.orderData.notes && (
                        <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                          <div className="flex items-center gap-2 mb-2">
                            <FileText className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                            <h4 className="font-semibold text-slate-900 dark:text-white">Ghi chú</h4>
                          </div>
                          <p className="text-slate-700 dark:text-slate-300 text-sm">{extractionResult.orderData.notes}</p>
                        </div>
                      )}

                      <div className="flex gap-3 pt-4">
                        <button
                          onClick={handleCreateOrder}
                          disabled={isCreating}
                          className="flex-1 py-3 px-4 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white rounded-xl font-semibold transition-colors flex items-center justify-center gap-2"
                        >
                          {isCreating ? (
                            <>
                              <Loader2 className="w-5 h-5 animate-spin" />
                              Đang tạo...
                            </>
                          ) : (
                            <>
                              <CheckCircle className="w-5 h-5" />
                              Tạo đơn hàng
                            </>
                          )}
                        </button>
                        <button
                          onClick={handleReset}
                          disabled={isCreating}
                          className="py-3 px-4 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:bg-slate-300 text-slate-700 dark:text-slate-300 rounded-xl font-semibold transition-colors"
                        >
                          Hủy
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <input
          id="file-input"
          type="file"
          accept="image/*"
          onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
          className="hidden"
        />
      </div>
    </div>
  );
}
