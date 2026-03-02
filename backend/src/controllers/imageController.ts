import { Response } from 'express';
import { AuthRequest } from '@/types';
import prisma from '@/config/database';
import cloudinary from '@/config/cloudinary';

export const uploadImage = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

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

    const result = await new Promise<any>((resolve, reject) => {
      if (!req.file) {
        reject(new Error('No file uploaded'));
        return;
      }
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

    const imageRecord = await prisma.orderImage.create({
      data: {
        order_id: id,
        image_url: result.secure_url,
        image_public_id: result.public_id,
        image_analysis: null,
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

    const uploadPromises = req.files.map((file) => {
      return new Promise<any>((resolve, reject) => {
        cloudinary.uploader.upload_stream(
          {
            resource_type: 'image',
            folder: 'logistics-delivery-proofs',
            public_id: `${id}-${Date.now()}-${file.originalname}`,
            quality: 'auto:good',
            fetch_format: 'auto',
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        ).end(file.buffer);
      });
    });

    const results = await Promise.all(uploadPromises);

    const imageRecords = await prisma.orderImage.createMany({
      data: results.map((result) => ({
        order_id: id,
        image_url: result.secure_url,
        image_public_id: result.public_id,
        image_analysis: null,
      })),
    });

    res.status(201).json({
      success: true,
      message: `${results.length} images uploaded successfully`,
      data: {
        images: imageRecords,
        total: results.length,
      },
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

    if (req.user?.role === 'DRIVER' && order.driver_id !== req.user.id) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You can only delete images from your assigned orders'
      });
    }

    const image = await prisma.orderImage.findUnique({
      where: { id: imageId },
    });

    if (!image) {
      return res.status(404).json({
        error: 'Image not found',
        message: 'The requested image does not exist'
      });
    }

    if (image.image_public_id) {
      await cloudinary.uploader.destroy(image.image_public_id);
    }

    await prisma.orderImage.delete({
      where: { id: imageId },
    });

    res.json({
      success: true,
      message: 'Image deleted successfully',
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

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        images: {
          orderBy: {
            uploaded_at: 'asc',
          },
        },
      },
    });

    if (!order) {
      return res.status(404).json({
        error: 'Order not found',
        message: 'The requested order does not exist'
      });
    }

    res.json({
      success: true,
      data: {
        order_id: id,
        images: order.images,
        total: order.images.length,
      },
    });
  } catch (error) {
    console.error('Get order images error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to get order images'
    });
  }
};
