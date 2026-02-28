import { Response } from 'express';
import { validationResult } from 'express-validator';
import { AuthRequest } from '@/types';
import { createAppError } from '@/middleware/errorHandler';
import prisma from '@/config/database';
import { analyzeImageWithLongCat, generateDeliverySummary } from '@/utils/longCatAI';

export const getOrders = async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const status = req.query.status as string;
    const skip = (page - 1) * limit;

    // Build where clause
    let whereClause: any = {};
    
    // If user is driver, only show their assigned orders
    if (req.user?.role === 'DRIVER') {
      whereClause.driver_id = req.user.id;
    }
    
    // Filter by status if provided
    if (status && ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].includes(status.toUpperCase())) {
      whereClause.status = status.toUpperCase();
    }

    const [orders, totalCount] = await Promise.all([
      prisma.order.findMany({
        where: whereClause,
        include: {
          images: {
            select: {
              id: true,
              image_url: true,
              image_analysis: true,
              uploaded_at: true,
            }
          },
          driver: {
            select: {
              id: true,
              name: true,
              phone: true,
            }
          }
        },
        orderBy: {
          created_at: 'desc'
        },
        skip,
        take: limit,
      }),
      prisma.order.count({ where: whereClause })
    ]);

    const totalPages = Math.ceil(totalCount / limit);

    res.json({
      success: true,
      data: {
        orders,
        pagination: {
          page,
          limit,
          totalCount,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1,
        }
      }
    });
  } catch (error) {
    console.error('Get orders error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to fetch orders'
    });
  }
};

export const getOrderById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        images: {
          select: {
            id: true,
            image_url: true,
            image_public_id: true,
            image_analysis: true,
            uploaded_at: true,
          }
        },
        driver: {
          select: {
            id: true,
            name: true,
            phone: true,
            current_lat: true,
            current_lng: true,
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

    // Check access permissions
    if (req.user?.role === 'DRIVER' && order.driver_id !== req.user.id) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You can only view your assigned orders'
      });
    }

    res.json({
      success: true,
      data: { order }
    });
  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to fetch order'
    });
  }
};

export const updateOrderStatus = async (req: AuthRequest, res: Response) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { id } = req.params;
    const { status } = req.body;

    // Find the order
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        images: true,
        driver: {
          select: {
            id: true,
            name: true,
            phone: true,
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

    // Check access permissions
    if (req.user?.role === 'DRIVER' && order.driver_id !== req.user.id) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'You can only update your assigned orders'
      });
    }

    // Validate status transitions
    const validTransitions: Record<string, string[]> = {
      'PENDING': ['IN_PROGRESS', 'CANCELLED'],
      'IN_PROGRESS': ['COMPLETED', 'CANCELLED'],
      'COMPLETED': [], // Final state
      'CANCELLED': [], // Final state
    };

    const currentStatus = order.status;
    const allowedTransitions = validTransitions[currentStatus] || [];

    if (!allowedTransitions.includes(status)) {
      return res.status(400).json({
        error: 'Invalid status transition',
        message: `Cannot transition from ${currentStatus} to ${status}`
      });
    }

    // Update order status
    const updatedOrder = await prisma.order.update({
      where: { id },
      data: { 
        status,
        updated_at: new Date(),
        // Assign driver if not already assigned and this is a driver
        ...(req.user?.role === 'DRIVER' && !order.driver_id && {
          driver_id: req.user.id
        })
      },
      include: {
        images: true,
        driver: {
          select: {
            id: true,
            name: true,
            phone: true,
          }
        }
      }
    });

    // Generate AI summary if order is completed
    let aiSummary = null;
    if (status === 'COMPLETED' && order.images.length > 0) {
      try {
        aiSummary = await generateDeliverySummary(updatedOrder, order.images.map(img => img.image_url));
      } catch (aiError) {
        console.warn('Failed to generate AI summary:', aiError);
      }
    }

    res.json({
      success: true,
      message: `Order status updated to ${status}`,
      data: {
        order: updatedOrder,
        aiSummary
      }
    });
  } catch (error) {
    console.error('Update order status error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to update order status'
    });
  }
};

export const createOrder = async (req: AuthRequest, res: Response) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const orderData = req.body;

    // Create order
    const order = await prisma.order.create({
      data: {
        ...orderData,
        status: 'PENDING',
        created_at: new Date(),
      },
      include: {
        driver: {
          select: {
            id: true,
            name: true,
            phone: true,
          }
        }
      }
    });

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      data: { order }
    });
  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to create order'
    });
  }
};

export const updateLocation = async (req: AuthRequest, res: Response) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    if (!req.user) {
      return res.status(401).json({
        error: 'Not authenticated',
        message: 'Please login to update location'
      });
    }

    const { latitude, longitude } = req.body;

    // Update user location
    await prisma.user.update({
      where: { id: req.user.id },
      data: {
        current_lat: latitude,
        current_lng: longitude,
        last_location_update: new Date(),
        updated_at: new Date(),
      }
    });

    res.json({
      success: true,
      message: 'Location updated successfully',
      data: {
        latitude,
        longitude,
        timestamp: new Date(),
      }
    });
  } catch (error) {
    console.error('Update location error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to update location'
    });
  }
};