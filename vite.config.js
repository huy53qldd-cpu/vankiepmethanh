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
      // 4 trang: game, trang thử VFX (GDD 11.5), phòng mẫu (việc 2.5e), bản thử gameplay 3D hướng A
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        vfxLab: resolve(import.meta.dirname, 'vfx-lab.html'),
        phongMau: resolve(import.meta.dirname, 'phong-mau.html'),
        thu3d: resolve(import.meta.dirname, 'thu-3d.html'),
        xemNhanVat: resolve(import.meta.dirname, 'xem-nhan-vat.html'),
      },
    },
  },
});
