import multer from 'multer';
import path from 'path';
import { Request } from 'express';

// Configure multer for image uploads
const storage = multer.memoryStorage();

// Allowed image MIME types
const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/gif',
  'image/webp'
];

// Allowed file extensions
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];

const fileFilter = (req: Request, file: Express.Multer.File, cb: any) => {
  // Check MIME type
  if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    return cb(new Error('Chỉ chấp nhận file ảnh (JPEG, PNG, GIF, WebP)'), false);
  }

  // Check file extension
  const ext = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return cb(new Error('File extension không hợp lệ'), false);
  }

  cb(null, true);
};

// Configure multer with strict validation
export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
    files: 5, // Maximum 5 files at once
    fieldNameSize: 50, // Max field name size
    fieldSize: 100, // Max field value size
    fields: 10 // Max number of fields
  }
});

// For single image upload
export const uploadSingle = upload.single('image');

// For multiple image upload
export const uploadMultiple = upload.array('images', 5);