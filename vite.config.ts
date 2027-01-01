import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/life-after-grad/' : '/',
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
  },
}));
