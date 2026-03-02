import { PrismaClient } from '@prisma/client';
import { hashPassword } from './utils/password';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: '../.env' });

const prisma = new PrismaClient({
  datasourceUrl: process.env.DATABASE_URL,
});

async function seed() {
  console.log('🌱 Starting database seeding...');

  try {
    // Clear existing data
    await prisma.orderImage.deleteMany();
    await prisma.order.deleteMany();
    await prisma.user.deleteMany();

    // Create sample users
    const driverPassword = await hashPassword('password123');
    const adminPassword = await hashPassword('admin123');

    const driver = await prisma.user.create({
      data: {
        name: 'Nguyễn Văn A',
        username: 'driver',
        phone: '0987654321',
        password_hash: driverPassword,
        role: 'DRIVER',
        current_lat: 10.8231,
        current_lng: 106.6297,
      },
    });

    const admin = await prisma.user.create({
      data: {
        name: 'Admin User',
        username: 'admin',
        phone: '0123456789',
        password_hash: adminPassword,
        role: 'ADMIN',
      },
    });

    console.log('👤 Created sample users');
    console.log(`  Driver: phone=0987654321 or username=driver / password123`);
    console.log(`  Admin:  phone=0123456789 or username=admin  / admin123`);

    // Create sample orders
    const orders = await Promise.all([
      prisma.order.create({
        data: {
          id: 'ORD-001',
          customer_name: 'Trần Thị B',
          customer_phone: '0912345678',
          address: '123 Nguyễn Huệ, Quận 1, TP.HCM',
          latitude: 21.0278,
          longitude: 105.8342,
          type: 'Giao hàng nhanh',
          amount: 150000,
          fee: 25000,
          status: 'PENDING',
        },
      }),
      prisma.order.create({
        data: {
          id: 'ORD-002',
          customer_name: 'Lê Văn C',
          customer_phone: '0987654321',
          address: '456 Lê Lợi, Quận 3, TP.HCM',
          latitude: 21.0150,
          longitude: 105.8475,
          type: 'Hàng cồng kềnh',
          amount: 320000,
          fee: 45000,
          status: 'IN_PROGRESS',
          driver_id: driver.id,
        },
      }),
      prisma.order.create({
        data: {
          id: 'ORD-003',
          customer_name: 'Phạm Thị D',
          customer_phone: '0909876543',
          address: '789 Võ Văn Tần, Quận 3, TP.HCM',
          latitude: 21.0205,
          longitude: 105.8242,
          type: 'Giao hàng tiêu chuẩn',
          amount: 85000,
          fee: 20000,
          status: 'COMPLETED',
          driver_id: driver.id,
        },
      }),
    ]);

    console.log('📦 Created sample orders');

    // Create sample order images for completed order
    await prisma.orderImage.createMany({
      data: [
        {
          order_id: orders[2].id,
          image_url: 'https://res.cloudinary.com/demo/image/upload/v1/sample-delivery-1.jpg',
          image_public_id: 'logistics-delivery-proofs/sample-delivery-1',
          image_analysis: 'Package successfully delivered to recipient. Package appears intact with visible delivery confirmation document.',
        },
        {
          order_id: orders[2].id,
          image_url: 'https://res.cloudinary.com/demo/image/upload/v1/sample-delivery-2.jpg',
          image_public_id: 'logistics-delivery-proofs/sample-delivery-2',
          image_analysis: 'Recipient visible in photo with package. Delivery appears successful with proper documentation.',
        },
      ],
    });

    console.log('📸 Created sample order images');

    console.log('✅ Database seeding completed successfully!');
    console.log('\n📋 Summary:');
    console.log(`  Users: ${await prisma.user.count()}`);
    console.log(`  Orders: ${await prisma.order.count()}`);
    console.log(`  Images: ${await prisma.orderImage.count()}`);

  } catch (error) {
    console.error('❌ Error seeding database:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run seed if called directly
if (require.main === module) {
  seed()
    .catch((error) => {
      console.error('Seeding failed:', error);
      process.exit(1);
    });
}

export default seed;