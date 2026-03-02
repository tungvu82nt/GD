import { PrismaClient } from '@prisma/client';

declare global {
  var __prisma: PrismaClient | undefined;
}

export const prisma = globalThis.__prisma || new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
});

if (process.env.NODE_ENV !== 'production') {
  globalThis.__prisma = prisma;
}

// Keep-alive ping mỗi 4 phút để tránh Neon auto-suspend
let keepAliveInterval: ReturnType<typeof setInterval> | null = null;

export function startDbKeepAlive() {
  if (keepAliveInterval) return;
  keepAliveInterval = setInterval(async () => {
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch (err) {
      console.warn('[DB KeepAlive] Ping failed, Neon may be waking up:', (err as Error).message);
      // Prisma sẽ tự reconnect ở lần query tiếp theo
    }
  }, 4 * 60 * 1000); // mỗi 4 phút
  console.log('[DB KeepAlive] Started - pinging Neon every 4 minutes');
}

export default prisma;
