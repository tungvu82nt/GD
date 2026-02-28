/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

/**
 * Kết quả upload ảnh
 */
export interface UploadResult {
  success: boolean;
  imageUrl?: string;
  error?: string;
}

/**
 * Upload ảnh lên Cloudinary thông qua backend API
 * @param file File cần upload
 * @param orderId ID của order (optional)
 * @returns Kết quả upload
 */
export const uploadImage = async (file: File, orderId?: string): Promise<UploadResult> => {
  try {
    // Đọc file và chuyển sang base64
    const base64 = await fileToBase64(file);
    
    // Gọi API upload
    const response = await axios.post(
      `${API_URL}/api/upload`,
      {
        image: base64,
        orderId,
      },
      {
        headers: {
          'Content-Type': 'application/json',
        },
        timeout: 30000, // 30 giây
      }
    );

    return {
      success: true,
      imageUrl: response.data.imageUrl,
    };
  } catch (error) {
    console.error('Lỗi khi upload ảnh:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Không thể upload ảnh',
    };
  }
};

/**
 * Upload nhiều ảnh cùng lúc
 * @param files Danh sách file cần upload
 * @param orderId ID của order (optional)
 * @returns Danh sách kết quả upload
 */
export const uploadMultipleImages = async (
  files: File[],
  orderId?: string
): Promise<UploadResult[]> => {
  const results: UploadResult[] = [];
  
  for (const file of files) {
    const result = await uploadImage(file, orderId);
    results.push(result);
  }
  
  return results;
};

/**
 * Chuyển File sang base64
 */
const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result);
    };
    reader.onerror = error => reject(error);
  });
};

/**
 * Nén ảnh trước khi upload (optional)
 * @param file File cần nén
 * @param maxWidth Chiều rộng tối đa (default: 1920)
 * @param maxHeight Chiều cao tối đa (default: 1920)
 * @param quality Chất lượng ảnh (0.1 - 1.0, default: 0.8)
 * @returns File đã nén
 */
export const compressImage = async (
  file: File,
  maxWidth: number = 1920,
  maxHeight: number = 1920,
  quality: number = 0.8
): Promise<File> => {
  // Nếu file đã nhỏ hơn 1MB, không cần nén
  if (file.size < 1024 * 1024) {
    return file;
  }

  try {
    const bitmap = await createImageBitmap(file);
    
    // Tính toán kích thước mới
    let width = bitmap.width;
    let height = bitmap.height;
    
    if (width > height) {
      if (width > maxWidth) {
        height = (height * maxWidth) / width;
        width = maxWidth;
      }
    } else {
      if (height > maxHeight) {
        width = (width * maxHeight) / height;
        height = maxHeight;
      }
    }
    
    // Tạo canvas để resize
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return file;
    }
    
    ctx.drawImage(bitmap, 0, 0, width, height);
    
    // Chuyển canvas sang blob
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Không thể tạo blob'));
        },
        'image/jpeg',
        quality
      );
    });
    
    // Tạo file mới từ blob
    return new File([blob], file.name, {
      type: 'image/jpeg',
      lastModified: Date.now(),
    });
  } catch (error) {
    console.error('Lỗi khi nén ảnh:', error);
    return file;
  }
};

/**
 * Validate file ảnh
 * @param file File cần validate
 * @returns Kết quả validate
 */
export const validateImageFile = (file: File): { valid: boolean; error?: string } => {
  // Kiểm tra loại file
  const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
  if (!validTypes.includes(file.type)) {
    return {
      valid: false,
      error: 'Chỉ chấp nhận file JPG, PNG hoặc WebP',
    };
  }
  
  // Kiểm tra kích thước (tối đa 10MB)
  if (file.size > 10 * 1024 * 1024) {
    return {
      valid: false,
      error: 'Kích thước file không được vượt quá 10MB',
    };
  }
  
  return { valid: true };
};
