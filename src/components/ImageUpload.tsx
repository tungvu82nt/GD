import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Upload, Image, Loader, CheckCircle, AlertCircle, X, Package, User, MapPin, DollarSign, Brain, Info, Phone } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';

interface AIAnalysisResult {
  analysis: string;
  tags?: string[];
  confidence?: number;
}

interface ExtractedOrderData {
  customer_name: string;
  customer_phone: string;
  address: string;
  order_type: string;
  amount: number;
  notes?: string;
}

export default function ImageUpload() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysisResult | null>(null);
  const [extractedData, setExtractedData] = useState<ExtractedOrderData | null>(null);
  const [createdOrder, setCreatedOrder] = useState<any>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { token } = useAuthStore();

  const handleFileSelect = (file: File) => {
    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Vui lòng chọn file hình ảnh (JPG, PNG, GIF, WebP)');
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setError('File quá lớn. Kích thước tối đa là 10MB');
      return;
    }

    setError(null);
    setSelectedFile(file);
    
    // Create preview URL
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setAiAnalysis(null);
    setCreatedOrder(null);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    
    const file = e.dataTransfer.files[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError('Vui lòng chọn hình ảnh cần upload');
      return;
    }

    setIsUploading(true);
    setError(null);
    setAiAnalysis(null);
    setExtractedData(null);
    setCreatedOrder(null);
    setImageUrl(null);

    try {
      const formData = new FormData();
      formData.append('image', selectedFile);

      // Step 1: Analyze image only (don't create order yet)
      const response = await fetch('http://localhost:5000/api/ai-orders/analyze', {
        method: 'POST',
        headers: token ? { 'Authorization': `Bearer ${token}` } : {},
        body: formData,
      });

      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.message || 'Upload failed');
      }

      // Store image URL for later use
      if (result.data?.image?.url) {
        setImageUrl(result.data.image.url);
      }

      // Set AI analysis
      if (result.data?.ai_analysis) {
        setAiAnalysis({
          analysis: result.data.ai_analysis.analysis || 'No analysis available',
          tags: result.data.ai_analysis.tags || [],
          confidence: result.data.ai_analysis.confidence || 0,
        });
      }

      // Set extracted data for user review
      if (result.data?.extracted_data) {
        setExtractedData(result.data.extracted_data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setIsUploading(false);
    }
  };

  const handleCreateOrder = async () => {
    if (!extractedData) {
      setError('Không có dữ liệu để tạo đơn hàng');
      return;
    }

    setIsUploading(true);
    setError(null);

    try {
      const orderData = {
        customer_name: extractedData.customer_name,
        customer_phone: extractedData.customer_phone,
        address: extractedData.address,
        latitude: 10.8231,
        longitude: 106.6297,
        order_type: extractedData.order_type,
        amount: extractedData.amount,
        fee: 30000,
        note: extractedData.notes,
        image_url: imageUrl,
        image_analysis: aiAnalysis?.analysis,
      };

      const response = await fetch('http://localhost:5000/api/ai-orders/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(orderData),
      });

      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.message || 'Failed to create order');
      }

      if (result.data?.order) {
        setCreatedOrder({
          id: result.data.order.id,
          customer_name: result.data.order.customer_name,
          customer_phone: result.data.order.customer_phone,
          address: result.data.order.address,
          type: result.data.order.type,
          amount: result.data.order.amount,
          fee: result.data.order.fee,
          status: result.data.order.status,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create order');
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveImage = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(null);
    setUploadResult(null);
    setAiAnalysis(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
            📸 Upload Hình Ảnh & AI Analysis
          </h1>
          <p className="text-slate-600 dark:text-slate-400">
            AI sẽ tự động phân tích hình ảnh và tạo đơn hàng
          </p>
        </div>

        {/* Upload Section */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl p-8 border border-slate-200 dark:border-slate-800">
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              e.currentTarget.classList.add('border-blue-500', 'bg-blue-50', 'dark:bg-blue-900/20');
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              e.currentTarget.classList.remove('border-blue-500', 'bg-blue-50', 'dark:bg-blue-900/20');
            }}
            onDrop={(e) => {
              e.preventDefault();
              e.currentTarget.classList.remove('border-blue-500', 'bg-blue-50', 'dark:bg-blue-900/20');
              const file = e.dataTransfer.files[0];
              if (file && file.type.startsWith('image/')) {
                handleFileSelect(file);
              }
            }}
            className="border-3 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-12 text-center cursor-pointer hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all duration-300 group"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
              className="hidden"
            />
            <Upload className="w-20 h-20 mx-auto text-slate-400 dark:text-slate-500 group-hover:text-blue-500 dark:group-hover:text-blue-400 transition-colors mb-4" />
            <p className="text-lg font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Kéo thả hình ảnh vào đây hoặc click để chọn
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Hỗ trợ: JPG, PNG, GIF, WEBP (Tối đa 10MB)
            </p>
          </div>
        </div>

        {/* Preview Section */}
        {previewUrl && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl overflow-hidden border border-slate-200 dark:border-slate-800"
          >
            <div className="relative">
              <img
                src={previewUrl}
                alt="Preview"
                className="w-full h-auto max-h-[600px] object-contain bg-slate-100 dark:bg-slate-800"
              />
              <button
                onClick={() => {
                  setSelectedFile(null);
                  setPreviewUrl(null);
                  setAiAnalysis(null);
                  setCreatedOrder(null);
                }}
                className="absolute top-4 right-4 bg-red-500 hover:bg-red-600 text-white rounded-full p-3 shadow-lg transition-all hover:scale-110"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6">
              {!aiAnalysis ? (
                <button
                  onClick={handleUpload}
                  disabled={isUploading}
                  className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-bold py-4 px-8 rounded-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-3"
                >
                  {isUploading ? (
                    <>
                      <Loader className="animate-spin" size={24} />
                      <span>Đang upload và phân tích...</span>
                    </>
                  ) : (
                    <>
                      <Upload size={24} />
                      <span>Upload & Phân Tích AI</span>
                    </>
                  )}
                </button>
              ) : !createdOrder ? (
                <button
                  onClick={handleCreateOrder}
                  disabled={isUploading}
                  className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-bold py-4 px-8 rounded-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-3"
                >
                  {isUploading ? (
                    <>
                      <Loader className="animate-spin" size={24} />
                      <span>Đang tạo đơn hàng...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle size={24} />
                      <span>Xác Nhận & Tạo Đơn Hàng</span>
                    </>
                  )}
                </button>
              ) : null}
            </div>
          </motion.div>
        )}

        {/* Error Display */}
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 p-6 rounded-r-xl">
            <div className="flex items-start gap-3">
              <AlertCircle className="text-red-500 flex-shrink-0 mt-1" size={24} />
              <div>
                <h3 className="font-bold text-red-800 dark:text-red-300 text-lg">Lỗi Upload</h3>
                <p className="text-red-700 dark:text-red-400 mt-1">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Created Order Display */}
        {createdOrder && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border-2 border-green-500 rounded-2xl p-8 shadow-xl"
          >
            <div className="flex items-center gap-3 mb-6">
              <CheckCircle className="text-green-600 dark:text-green-400" size={32} />
              <h2 className="text-2xl font-bold text-green-800 dark:text-green-200">
                ✅ Đơn hàng đã được tạo!
              </h2>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-xl p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Mã đơn hàng</p>
                  <p className="font-mono font-bold text-blue-600 dark:text-blue-400 text-lg">{createdOrder.id}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Trạng thái</p>
                  <span className="inline-block bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300 px-3 py-1 rounded-full text-sm font-medium mt-1">
                    {createdOrder.status}
                  </span>
                </div>
              </div>

              <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <User className="text-blue-500 mt-1 flex-shrink-0" size={20} />
                    <div>
                      <p className="text-sm text-slate-500 dark:text-slate-400">Khách hàng</p>
                      <p className="font-semibold text-slate-900 dark:text-white">{createdOrder.customer_name}</p>
                      <p className="text-sm text-slate-600 dark:text-slate-400">📞 {createdOrder.customer_phone}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <MapPin className="text-red-500 mt-1 flex-shrink-0" size={20} />
                    <div>
                      <p className="text-sm text-slate-500 dark:text-slate-400">Địa chỉ</p>
                      <p className="font-medium text-slate-900 dark:text-white">{createdOrder.address}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Package className="text-purple-500 mt-1 flex-shrink-0" size={20} />
                    <div>
                      <p className="text-sm text-slate-500 dark:text-slate-400">Loại hàng</p>
                      <p className="font-medium text-slate-900 dark:text-white">{createdOrder.type}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <DollarSign className="text-green-500 mt-1 flex-shrink-0" size={20} />
                    <div>
                      <p className="text-sm text-slate-500 dark:text-slate-400">Số tiền</p>
                      <p className="font-bold text-green-600 dark:text-green-400 text-lg">
                        {parseInt(createdOrder.amount).toLocaleString('vi-VN')}₫
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mt-4">
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  💡 <strong>Đơn hàng đã được thêm vào Hàng Đợi Điều Phối</strong>
                  <br />
                  Bạn có thể xem và điều phối đơn hàng này trong tab "Điều phối"
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Extracted Order Data - For Review */}
        {extractedData && !createdOrder && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20 border-2 border-yellow-500 rounded-2xl p-8 shadow-xl"
          >
            <div className="flex items-center gap-3 mb-6">
              <Info className="text-yellow-600 dark:text-yellow-400" size={32} />
              <h2 className="text-2xl font-bold text-yellow-800 dark:text-yellow-200">
                📋 Thông Tin Đơn Hàng (Trích xuất từ AI)
              </h2>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-xl p-6 space-y-4">
              <p className="text-sm text-yellow-700 dark:text-yellow-300 mb-4">
                Vui lòng xem lại thông tin AI đã trích xuất trước khi tạo đơn hàng:
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-start gap-3">
                  <User className="text-blue-500 mt-1 flex-shrink-0" size={20} />
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Khách hàng</p>
                    <p className="font-semibold text-slate-900 dark:text-white">{extractedData.customer_name}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="text-green-500 mt-1 flex-shrink-0" size={20} />
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Số điện thoại</p>
                    <p className="font-mono text-slate-900 dark:text-white">{extractedData.customer_phone}</p>
                  </div>
                </div>

                <div className="col-span-1 md:col-span-2 flex items-start gap-3">
                  <MapPin className="text-red-500 mt-1 flex-shrink-0" size={20} />
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Địa chỉ</p>
                    <p className="font-medium text-slate-900 dark:text-white">{extractedData.address}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Package className="text-purple-500 mt-1 flex-shrink-0" size={20} />
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Loại hàng</p>
                    <p className="font-medium text-slate-900 dark:text-white">{extractedData.order_type}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <DollarSign className="text-green-500 mt-1 flex-shrink-0" size={20} />
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Số tiền (dự kiến)</p>
                    <p className="font-bold text-green-600 dark:text-green-400">
                      {extractedData.amount.toLocaleString('vi-VN')}₫
                    </p>
                  </div>
                </div>

                {extractedData.notes && (
                  <div className="col-span-1 md:col-span-2 flex items-start gap-3">
                    <Info className="text-blue-500 mt-1 flex-shrink-0" size={20} />
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Ghi chú</p>
                      <p className="text-slate-700 dark:text-slate-300">{extractedData.notes}</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mt-4">
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  💡 <strong>Lưu ý:</strong> Click nút "Xác Nhận & Tạo Đơn Hàng" bên trên để tạo đơn hàng với thông tin đã trích xuất
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {/* AI Analysis Results */}
        {aiAnalysis && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 border-2 border-purple-500 rounded-2xl p-8 shadow-xl"
          >
            <div className="flex items-center gap-3 mb-6">
              <Brain className="text-purple-600 dark:text-purple-400" size={32} />
              <h2 className="text-2xl font-bold text-purple-800 dark:text-purple-200">
                🤖 Kết Quả Phân Tích AI
              </h2>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-xl p-6 space-y-4">
              <div>
                <p className="text-sm font-medium text-purple-600 dark:text-purple-400 mb-2">Phân tích chi tiết:</p>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                  {aiAnalysis.analysis}
                </p>
              </div>

              {aiAnalysis.tags && aiAnalysis.tags.length > 0 && (
                <div>
                  <p className="text-sm font-medium text-purple-600 dark:text-purple-400 mb-3">Tags nhận diện:</p>
                  <div className="flex flex-wrap gap-2">
                    {aiAnalysis.tags.map((tag, index) => (
                      <span
                        key={index}
                        className="px-3 py-1.5 bg-gradient-to-r from-purple-100 to-pink-100 dark:from-purple-900/30 dark:to-pink-900/30 text-purple-800 dark:text-purple-200 rounded-lg text-sm font-medium border border-purple-200 dark:border-purple-700"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {aiAnalysis.confidence !== undefined && (
                <div>
                  <p className="text-sm font-medium text-purple-600 dark:text-purple-400 mb-3">
                    Độ tin cậy: {Math.round(aiAnalysis.confidence * 100)}%
                  </p>
                  <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-3 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-purple-500 to-pink-500 h-full transition-all duration-500"
                      style={{ width: `${Math.min(aiAnalysis.confidence * 100, 100)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* Instructions */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-lg p-6 border border-slate-200 dark:border-slate-800">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <Info size={20} className="text-blue-500" />
            Hướng dẫn sử dụng
          </h3>
          <div className="space-y-3 text-slate-600 dark:text-slate-400">
            <div className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center text-sm font-bold">1</span>
              <p>Kéo thả hoặc chọn hình ảnh đơn hàng/hóa đơn cần xử lý</p>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center text-sm font-bold">2</span>
              <p>Click "Upload & Phân Tích AI" để AI LongCat tự động phân tích</p>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center text-sm font-bold">3</span>
              <p>AI sẽ trích xuất thông tin và tự động tạo đơn hàng mới</p>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-full flex items-center justify-center text-sm font-bold">4</span>
              <p>Đơn hàng sẽ xuất hiện trong <strong>"Hàng Đợi Điều Phối"</strong> để xử lý</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
