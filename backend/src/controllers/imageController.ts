import { Response } from 'express';
import { AuthRequest } from '@/types';
import { createAppError } from '@/middleware/errorHandler';
import prisma from '@/config/database';
import cloudinary from '@/config/cloudinary';
import { analyzeImageWithLongCat } from '@/utils/longCatAI';

export const uploadImage = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    // Check if order exists and user has permission
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        driver: {
          select: {
            id: true,
          }
        }
      }
    });

    if (!order) {
      return res.status(404).json({
        error: 'Order not found',
        message: 'The requested order does not exist'
      });
    }

    // Check permissions
    if (req.user?.role === 'DRIVER' && order.driver_id !== req.user.id) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You can only upload images to your assigned orders'
      });
    }

    if (!req.file) {
      return res.status(400).json({
        error: 'No file uploaded',
        message: 'Please provide an image file'
      });
    }

    // Upload to Cloudinary
    const result = await new Promise<any>((resolve, reject) => {
      cloudinary.uploader.upload_stream(
        {
          resource_type: 'image',
          folder: 'logistics-delivery-proofs',
          public_id: `${id}-${Date.now()}`,
          quality: 'auto:good',
          fetch_format: 'auto',
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      ).end(req.file.buffer);
    });

    // Analyze image with LongCat AI if available
    let imageAnalysis = null;
    try {
      const imageBase64 = req.file.buffer.toString('base64');
      imageAnalysis = await analyzeImageWithLongCat(
        imageBase64,
        'Analyze this delivery proof image. Describe what you see including: package status, delivery confirmation, any delivery documents, recipient if visible, and overall delivery completion status.'
      );
    } catch (aiError) {
      console.warn('Failed to analyze image with LongCat AI:', aiError);
    }

    // Save image record to database
    const imageRecord = await prisma.orderImage.create({
      data: {
        order_id: id,
        image_url: result.secure_url,
        image_public_id: result.public_id,
        image_analysis: imageAnalysis?.analysis || null,
      }
    });

    res.status(201).json({
      success: true,
      message: 'Image uploaded successfully',
      data: {
        image: imageRecord,
        cloudinary_result: {
          public_id: result.public_id,
          secure_url: result.secure_url,
          format: result.format,
          width: result.width,
          height: result.height,
        },
        ai_analysis: imageAnalysis
      }
    });
  } catch (error) {
    console.error('Upload image error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to upload image'
    });
  }
};

export const uploadMultipleImages = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    // Check if order exists and user has permission
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        driver: {
          select: {
            id: true,
          }
        }
      }
    });

    if (!order) {
      return res.status(404).json({
        error: 'Order not found',
        message: 'The requested order does not exist'
      });
    }

    // Check permissions
    if (req.user?.role === 'DRIVER' && order.driver_id !== req.user.id) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You can only upload images to your assigned orders'
      });
    }

    if (!req.files || !Array.isArray(req.files) || req.files.length === 0) {
      return res.status(400).json({
        error: 'No files uploaded',
        message: 'Please provide at least one image file'
      });
    }

    const uploadPromises = req.files.map(async (file, index) => {
      try {
        // Upload to Cloudinary
        const cloudinaryResult = await new Promise<any>((resolve, reject) => {
          cloudinary.uploader.upload_stream(
            {
              resource_type: 'image',
              folder: 'logistics-delivery-proofs',
              public_id: `${id}-${Date.now()}-${index}`,
              quality: 'auto:good',
              fetch_format: 'auto',
            },
            (error, result) => {
              if (error) reject(error);
              else resolve(result);
            }
          ).end(file.buffer);
        });

        // Analyze image with LongCat AI if available
        let imageAnalysis = null;
        try {
          const imageBase64 = file.buffer.toString('base64');
          imageAnalysis = await analyzeImageWithLongCat(
            imageBase64,
            'Analyze this delivery proof image. Describe what you see including: package status, delivery confirmation, any delivery documents, recipient if visible, and overall delivery completion status.'
          );
        } catch (aiError) {
          console.warn(`Failed to analyze image ${index} with LongCat AI:`, aiError);
        }

        // Save image record to database
        return await prisma.orderImage.create({
          data: {
            order_id: id,
            image_url: cloudinaryResult.secure_url,
            image_public_id: cloudinaryResult.public_id,
            image_analysis: imageAnalysis?.analysis || null,
          }
        });
      } catch (error) {
        console.error(`Failed to upload image ${index}:`, error);
        throw error;
      }
    });

    const uploadedImages = await Promise.all(uploadPromises);

    res.status(201).json({
      success: true,
      message: `${uploadedImages.length} images uploaded successfully`,
      data: {
        images: uploadedImages,
        count: uploadedImages.length,
      }
    });
  } catch (error) {
    console.error('Upload multiple images error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to upload images'
    });
  }
};

export const deleteImage = async (req: AuthRequest, res: Response) => {
  try {
    const { id, imageId } = req.params;

    // Find the image
    const image = await prisma.orderImage.findUnique({
      where: { id: imageId },
      include: {
        order: {
          include: {
            driver: {
              select: {
                id: true,
              }
            }
          }
        }
      }
    });

    if (!image) {
      return res.status(404).json({
        error: 'Image not found',
        message: 'The requested image does not exist'
      });
    }

    // Verify image belongs to the specified order
    if (image.order_id !== id) {
      return res.status(400).json({
        error: 'Invalid request',
        message: 'This image does not belong to the specified order'
      });
    }

    // Check permissions
    if (req.user?.role === 'DRIVER' && image.order.driver_id !== req.user.id) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You can only delete images from your assigned orders'
      });
    }

    // Delete from Cloudinary if public_id exists
    if (image.image_public_id) {
      try {
        await cloudinary.uploader.destroy(image.image_public_id);
      } catch (cloudinaryError) {
        console.warn('Failed to delete from Cloudinary:', cloudinaryError);
      }
    }

    // Delete from database
    await prisma.orderImage.delete({
      where: { id: imageId }
    });

    res.json({
      success: true,
      message: 'Image deleted successfully'
    });
  } catch (error) {
    console.error('Delete image error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to delete image'
    });
  }
};

export const getOrderImages = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    // Check if order exists and user has permission
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        driver: {
          select: {
            id: true,
          }
        }
      }
    });

    if (!order) {
      return res.status(404).json({
        error: 'Order not found',
        message: 'The requested order does not exist'
      });
    }

    // Check permissions
    if (req.user?.role === 'DRIVER' && order.driver_id !== req.user.id) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You can only view images from your assigned orders'
      });
    }

    // Get all images for this order
    const images = await prisma.orderImage.findMany({
      where: { order_id: id },
      orderBy: { uploaded_at: 'desc' }
    });

    res.json({
      success: true,
      data: {
        images,
        count: images.length,
      }
    });
  } catch (error) {
    console.error('Get order images error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to fetch images'
    });
  }
};