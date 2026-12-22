import thuTuUrl from '../assets/giao-dien/npc/thu_tu.webp';
import thoRenUrl from '../assets/giao-dien/npc/tho_ren.webp';
import ongLangUrl from '../assets/giao-dien/npc/ong_lang.webp';
import baHangUrl from '../assets/giao-dien/npc/ba_hang.webp';
import thayDiaLyUrl from '../assets/giao-dien/npc/thay_dia_ly.webp';
import lamUrl from '../assets/giao-dien/npc/lam.webp';

// Chân dung khảm đồng Đông Sơn & xưng hô đậm tình làng quê Bắc Bộ cho 5+1 NPC Làng Thát Đoài
export const NPC_META = {
  ba_hang: {
    portrait: baHangUrl,
    title: 'Bà Hàng Chợ Phiên',
    seal: 'CHỢ TRE',
    subtitle: 'Sạp Chợ Phiên Làng Đoài · Mua bán binh khí & y phục',
    greet: (name) => (name ? `Này ${name}, lại sạp tre cô chọn cho món binh khí vừa tay nào!` : 'Lại sạp tre cô chọn cho món binh khí vừa tay nào!'),
  },
  // Chưa có chân dung: tạm ghi chữ, chờ Gemini vẽ
  tien_chi: {
    portrait: null,
    title: 'Cụ Tiên Chỉ',
    seal: 'TIÊN CHỈ',
    subtitle: 'Đình Thát Đoài · Giữ hương ước, giao việc làng và phát thưởng',
    greet: (name) => (name ? `${name} đấy à? Làng đang có mấy việc cần người gánh vác, con xem đi.` : 'Làng đang có mấy việc cần người gánh vác, con xem đi.'),
  },
  tho_ren: {
    portrait: thoRenUrl,
    title: 'Thợ Rèn Đa Sỹ',
    seal: 'ĐA SỸ',
    subtitle: 'Lò Rèn Lửa Hồng · Tôi luyện thần binh & Phân giải đồng vụn',
    greet: (name) => (name ? `${name} đưa binh khí đây! Lửa bễ đang đượm, chú tôi luyện cho sắc nước thép!` : 'Đưa binh khí đây! Lửa bễ đang đượm, chú tôi luyện cho sắc nước thép!'),
  },
  thu_tu: {
    portrait: thuTuUrl,
    title: 'Ông Thủ Từ',
    seal: 'THỦ TỪ',
    subtitle: 'Đình Thát Đoài 5 Gian · Thủ hộ rương báu & chiến lợi phẩm',
    greet: (name) => (name ? `Cháu ${name} đi xa mới về đấy ư? Đồ quý chưa dùng cứ gửi trong hậu cung, già giữ cho.` : 'Đồ quý chưa dùng cứ gửi trong hậu cung đình làng, già giữ cho.'),
  },
  ong_lang: {
    portrait: ongLangUrl,
    title: 'Ông Lang Thuốc Nam',
    seal: 'NAM DƯỢC',
    subtitle: 'Hiên Thuốc Thảo Dược · Bốc thuốc hộ thân & Khai lò luyện Đột Phá Đan',
    greet: (name) => (name ? `${name} ngồi xuống hiên gỗ nghỉ chân, để lão bốc thang thuốc Nam trợ lực xuất chinh!` : 'Ngồi xuống hiên gỗ nghỉ chân, để lão bốc thang thuốc Nam trợ lực xuất chinh!'),
  },
  thay_dia_ly: {
    portrait: thayDiaLyUrl,
    title: 'Thầy Địa Lý',
    seal: 'ĐỊA ĐỒ',
    subtitle: 'Giếng Đá Ong Cổ · Khai mở Huyệt Mê Thành & Sổ Long Mạch',
    greet: (name) => (name ? `${name} thiếu hiệp, la bàn Đông Sơn đã chỉ rõ long mạch biến động qua từng tầng!` : 'La bàn Đông Sơn đã chỉ rõ long mạch biến động qua từng tầng!'),
  },
  lam: {
    portrait: lamUrl,
    title: 'Cô Lái Đò Lam',
    seal: 'BẾN ĐÒ',
    subtitle: 'Bến Nước Ao Sen · Đưa thuyền xuôi mạch Sông Hồng & Sổ Long Mạch',
    greet: (name) => (name ? `${name} thiếu hiệp muốn sang bến sông nào? Mở Sổ Long Mạch em chèo đò đưa người đi!` : 'Mở Sổ Long Mạch, em chèo thuyền nan đưa người xuôi dòng cứu Rồng!'),
  },
};

export function renderNpcHeaderHtml(npcId, heroName = '', customSpeech = '', rightHtml = '') {
  const meta = NPC_META[npcId] || NPC_META.thu_tu;
  const cleanName = (heroName || '').trim();
  const speech = customSpeech || meta.greet(cleanName);
  return `
    <div class="sm-npc-header">
      <div class="sm-portrait-frame">
        ${meta.portrait ? `<img src="${meta.portrait}" alt="${meta.title}" />` : '<span class="sm-portrait-chu">Lệ</span>'}
        <span class="sm-seal-stamp">${meta.seal}</span>
      </div>
      <div class="sm-npc-talk">
        <div class="sm-npc-title-row">
          <b class="sm-npc-name">${meta.title}</b>
          <span class="sm-npc-sub">${meta.subtitle}</span>
        </div>
        <div class="sm-giay-do-quote">
          <i class="sm-quote-mark">❝</i>
          <span>${speech}</span>
        </div>
      </div>
      <div class="sm-header-right">
        ${rightHtml}
      </div>
    </div>
  `;
}
