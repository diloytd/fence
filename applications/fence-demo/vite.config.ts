import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@calc-fence/fence-3d': path.resolve(__dirname, '../../packages/fence-3d/src'),
    },
  },
});
