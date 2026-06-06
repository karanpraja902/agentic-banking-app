import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    watch: {
      ignored: ['**/backend/**', '**/__pycache__/**', '**/dist/**'],
    },
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
});
