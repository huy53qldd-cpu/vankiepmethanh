// Tải trước hình giao diện (src/assets/giao-dien/) để mở bảng lần đầu không bị trống khung.
const urls = Object.values(import.meta.glob('../assets/giao-dien/*.webp', { eager: true, query: '?url', import: 'default' }));

// Gọi sau khi tải xong phần cần ngay, để hình giao diện không giành đường mạng
let uiImages = null;
export const loadUiImages = () => (uiImages ||= urls.map((src) => Object.assign(new Image(), { src })));
