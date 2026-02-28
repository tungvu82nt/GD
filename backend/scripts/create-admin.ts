import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/utils/password';

const prisma = new PrismaClient();

async function createAdmin() {
  try {
    // Thông tin admin
    const adminData = {
      name: 'Administrator',
      phone: '0909090909',
      password: 'admin123456',
      role: 'ADMIN' as const,
    };

    // Kiểm tra xem admin đã tồn tại chưa
    const existingAdmin = await prisma.user.findUnique({
      where: { phone: adminData.phone }
    });

    if (existingAdmin) {
      console.log('⚠️ Admin user already exists!');
      console.log('Phone:', adminData.phone);
      console.log('Password: admin123456');
      return;
    }

    // Hash password
    const passwordHash = await hashPassword(adminData.password);

    // Tạo admin user
    const admin = await prisma.user.create({
      data: {
        name: adminData.name,
        phone: adminData.phone,
        password_hash: passwordHash,
        role: adminData.role,
      }
    });

    console.log('✅ Admin user created successfully!');
    console.log('📱 Phone:', adminData.phone);
    console.log('🔑 Password: admin123456');
    console.log('👤 Role: ADMIN');
    console.log('🆔 User ID:', admin.id);

  } catch (error) {
    console.error('❌ Error creating admin:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createAdmin();
