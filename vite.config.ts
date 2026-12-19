import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/viberoll/',
  plugins: [react()],
  build: {
    outDir: 'dist/site',
    license: { fileName: 'licenses/dependencies.txt' },
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
});
