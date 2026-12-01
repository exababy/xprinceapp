import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    fs: { allow: ['..'] },
    proxy: { '/api': 'http://localhost:3000', '/media': 'http://localhost:3000', '/player': 'http://localhost:3000', '/download': 'http://localhost:3000' },
  },
  build: { chunkSizeWarningLimit: 1200 },
});
