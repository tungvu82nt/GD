import multer from 'multer';
import path from 'path';
import { Request } from 'express';

// Configure multer for image uploads
const storage = multer.memoryStorage();

const fileFilter = (req: Request, file: Express.Multer.File, cb: any) => {
  // Accept only image files
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed'), false);
  }
};

// Configure multer
export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
    files: 5 // Maximum 5 files at once
  }
});

// For single image upload
export const uploadSingle = upload.single('image');

// For multiple image upload
export const uploadMultiple = upload.array('images', 5);