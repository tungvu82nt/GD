import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    lib: {
      entry: 'src/seed.ts',
      name: 'seed',
      fileName: 'seed',
      formats: ['cjs']
    },
    rollupOptions: {
      external: ['@prisma/client'],
    },
  },
});