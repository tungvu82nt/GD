import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function createTestUser() {
  try {
    const passwordHash = await bcrypt.hash('admin123456', 10);
    
    // Check if user exists by phone
    const existingUser = await prisma.user.findUnique({
      where: { phone: '0909090909' }
    });
    
    if (existingUser) {
      // Update existing user
      const user = await prisma.user.update({
        where: { id: existingUser.id },
        data: {
          username: 'admin',
          name: 'Administrator',
          password_hash: passwordHash,
          role: 'ADMIN',
        },
      });
      console.log('✅ Test user updated:', user);
    } else {
      // Create new user
      const user = await prisma.user.create({
        data: {
          username: 'admin',
          name: 'Administrator',
          phone: '0909090909',
          password_hash: passwordHash,
          role: 'ADMIN',
        },
      });
      console.log('✅ Test user created:', user);
    }
  } catch (error) {
    console.error('❌ Error creating user:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createTestUser();
