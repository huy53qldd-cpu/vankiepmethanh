import elements from '../data/elements.json';
import hanhNho from '../assets/giao-dien/hanh_nho.webp';

// Màn chuyển tầng: che cảnh trong lúc bỏ tầng cũ, dựng tầng mới; có tên tầng, hành của tầng và thanh tải.
const MEO = [
  'Đọc vòng ngũ hành trên đầu quái: đánh bằng hành khắc nó thì đau hơn.',
  'Vòng đỏ dưới đất là chỗ đòn sắp rơi. Lướt ra trước khi vòng đầy.',
  'Lướt sát lúc quái ra đòn thì thời gian chậm lại một nhịp.',
  'Hạ 3 Tinh Anh lấy đủ Ấn Triện để phá kết giới phòng boss.',
  'Boss còn nửa máu sẽ đổi hành. Nhìn vòng tròn trên thanh máu để biết hành mới.',
  'Quái giơ khiên thì vòng ra sau lưng mà đánh. Hết khiên nó hở sườn, đánh đau hơn.',
  'Có con chết rồi còn nổ. Thấy vòng đỏ quanh xác thì lùi ra.',
  'Quái chui xuống đất sẽ trồi lên đúng chỗ bạn vừa đứng.',
  'Con đang hú gọi bầy mà bị choáng thì bầy không tới.',
  'Quái hiền chỉ đánh trả khi bị đánh. Tránh được thì cứ đi qua.',
  'Gục ngã không mất đồ, chỉ rơi một phần tiền đồng.',
  'Cụ Tiên Chỉ trước đình làng có việc thưởng đan dược giúp độ kiếp.',
];
const THU_TU = ['kim', 'moc', 'thuy', 'hoa', 'tho'];

export class ManTai {
  constructor() {
    const el = (this.el = document.createElement('div'));
    el.id = 'chuyen-tang';
    el.hidden = true;
    el.innerHTML = `<div class="ct-khung"><div class="ct-hanh"></div><div class="ct-tang"></div><div class="ct-ten"></div><div class="ct-thanh"><i></i></div><div class="ct-meo"></div></div>`;
    document.body.append(el);
    const q = (c) => el.querySelector(c);
    [this.hanh, this.tang, this.ten, this.thanh, this.meo] = ['.ct-hanh', '.ct-tang', '.ct-ten', '.ct-thanh i', '.ct-meo'].map(q);
    this.hanh.style.backgroundImage = `url(${hanhNho})`;
    for (const ev of ['pointerdown', 'pointerup', 'touchstart']) el.addEventListener(ev, (e) => e.stopPropagation());
  }

  mo(def) {
    const p = elements.palettes[def.element];
    this.el.style.setProperty('--mau', p.primary);
    this.hanh.style.backgroundPosition = `${(THU_TU.indexOf(def.element) / (THU_TU.length - 1)) * 100}% 0`;
    this.tang.textContent = def.nhan || `Tầng ${def.index} · Hành ${p.name}`;
    this.ten.textContent = def.name;
    this.meo.textContent = MEO[Math.floor(Math.random() * MEO.length)];
    this.el.classList.remove('tan');
    this.el.onclick = null;
    this.el.hidden = false;
    this.k = 0;
    this.dat(0);
  }

  dat(k) {
    this.k = Math.max(this.k, Math.min(1, k)); // thanh tải không bao giờ lùi
    this.thanh.style.transform = `scaleX(${this.k})`;
  }

  dong() {
    this.dat(1);
    this.el.classList.add('tan');
    setTimeout(() => (this.el.hidden = this.el.classList.contains('tan')), 380);
  }

  loi(chu, bam) {
    this.meo.textContent = chu;
    this.el.onclick = bam;
  }
}
