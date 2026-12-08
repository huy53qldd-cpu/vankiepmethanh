// Tải trước hình giao diện (src/assets/giao-dien/) để mở bảng lần đầu không bị trống khung.
const urls = Object.values(import.meta.glob('../assets/giao-dien/*.webp', { eager: true, query: '?url', import: 'default' }));

export const uiImages = urls.map((src) => Object.assign(new Image(), { src }));
