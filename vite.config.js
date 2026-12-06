import { defineConfig } from 'vite';
import { resolve } from 'node:path';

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
    rollupOptions: {
      // 2 trang: game và trang thử VFX (GDD 11.5)
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        vfxLab: resolve(import.meta.dirname, 'vfx-lab.html'),
      },
    },
  },
});
