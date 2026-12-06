import { defineConfig } from 'vite';

export default defineConfig({
  // Đường dẫn tương đối để chạy được trên GitHub Pages (huy53qldd-cpu.github.io/vankiepmethanh/)
  base: './',
  server: {
    host: true,
    port: 5173,
  },
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 1000,
  },
});
