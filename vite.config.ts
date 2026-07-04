import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/fence/',
  plugins: [react()],
  resolve: {
    alias: {
      '@calc-fence/fence-3d': path.resolve(__dirname, 'packages/fence-3d/src'),
    },
  },
});
