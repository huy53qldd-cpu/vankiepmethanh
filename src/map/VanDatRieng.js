// Vân mặt đất của map 31–50, chọn bằng khong_khi.json → rieng.van. Vẽ gần như đen trắng, màu do bảng không khí nhuộm lên.
// Mỗi hàm vẽ lên khung 512 x 512 lát liền bốn phía.
const S = 512;

function so(seed) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}
// Vẽ một món tại (x, y), lặp qua mép để lát liền
function dat(g, x, y, r, ve) {
  for (const dx of [0, S, -S])
    for (const dy of [0, S, -S]) {
      if (x + dx < -r || x + dx > S + r || y + dy < -r || y + dy > S + r) continue;
      g.save();
      g.translate(x + dx, y + dy);
      ve();
      g.restore();
    }
}
const xam = (v, a = 1) => `rgba(${v | 0},${v | 0},${v | 0},${a})`;
function hat(g, r, n = 3000, k = 0.12) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = i % 2 ? `rgba(0,0,0,${k * r()})` : `rgba(255,255,255,${k * r()})`;
    g.fillRect(r() * S, r() * S, 1 + r() * 2.4, 1 + r() * 2.4);
  }
}
function nen(g, v) {
  g.fillStyle = xam(v);
  g.fillRect(0, 0, S, S);
}
function manh(g, r, lon, canh, sang, vien) {
  g.beginPath();
  for (let i = 0; i < canh; i++) {
    const a = (i / canh) * Math.PI * 2 + (r() - 0.5) * 0.5;
    const d = lon * (0.72 + r() * 0.4);
    g.lineTo(Math.cos(a) * d, Math.sin(a) * d);
  }
  g.closePath();
  g.fillStyle = xam(sang);
  g.fill();
  if (vien) {
    g.lineWidth = vien;
    g.strokeStyle = xam(sang * 0.35);
    g.stroke();
  }
}
// Mạng nứt: đường gấp khúc giữa các điểm gần nhau trên lưới xô lệch, tự lát liền
function mangNut(g, r, n, ve) {
  const o = S / n;
  const p = Array.from({ length: n * n }, () => [r() * 0.8 + 0.1, r() * 0.8 + 0.1]);
  const at = (i, j) => {
    const [a, b] = p[((j + n) % n) * n + ((i + n) % n)];
    return [(i + a) * o, (j + b) * o];
  };
  for (let j = -1; j <= n; j++)
    for (let i = -1; i <= n; i++)
      for (const [di, dj] of [[1, 0], [0, 1]]) {
        if ((((i + n) % n) * 7 + ((j + n) % n) * 13 + di * 3) % 5 === 0) continue;
        ve(at(i, j), at(i + di, j + dj));
      }
}

const VE = {
  // Đá tai mèo, đá hoa cương: phiến nhọn chồng nhau
  da_manh(g, r) {
    nen(g, 96);
    for (let i = 0; i < 70; i++) {
      const v = 95 + r() * 85;
      const a = -0.6 + r() * 0.5;
      dat(g, r() * S, r() * S, 80, () => {
        g.rotate(a);
        g.scale(1, 0.42);
        manh(g, r, 30 + r() * 40, 6, v, 3);
      });
    }
    hat(g, r);
  },
  da_lon(g, r) {
    nen(g, 105);
    for (let i = 0; i < 22; i++) {
      const v = 112 + r() * 55;
      dat(g, r() * S, r() * S, 120, () => manh(g, r, 60 + r() * 46, 9, v, 4));
    }
    hat(g, r, 7000, 0.24);
  },
  // Đường đồng mức uốn cong như bờ ruộng bậc thang
  luong(g, r) {
    nen(g, 140);
    for (let k = 0; k < 8; k++) {
      const y0 = (k + 0.5) * (S / 8);
      for (const dy of [-S, 0, S])
        for (const [lech, v, w] of [[5, 78, 9], [-3, 205, 5]]) {
          g.strokeStyle = xam(v, 0.85);
          g.lineWidth = w;
          g.beginPath();
          for (let x = -10; x <= S + 10; x += 8)
            g.lineTo(x, y0 + dy + lech + Math.sin((x / S) * Math.PI * 2 + k * 0.5) * 15 + Math.sin((x / S) * Math.PI * 4 + k) * 5);
          g.stroke();
        }
    }
    hat(g, r, 4000, 0.16);
  },
  // Rêu, bèo: cụm tròn nhỏ chen nhau
  reu(g, r) {
    nen(g, 92);
    for (let i = 0; i < 520; i++) {
      const v = 95 + r() * 110;
      dat(g, r() * S, r() * S, 24, () => {
        g.fillStyle = xam(v, 0.7);
        g.beginPath();
        g.arc(0, 0, 4 + r() * 15, 0, 7);
        g.fill();
      });
    }
    hat(g, r, 5000, 0.2);
  },
  // Sân chầu lát gạch vuông lớn, mạch sẫm, vài viên sẫm hơn vì ướt
  gach_san(g, r) {
    nen(g, 70);
    const n = 4;
    const o = S / n;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const v = 128 + r() * 42;
        g.fillStyle = xam(v);
        g.fillRect(i * o + 3, j * o + 3, o - 6, o - 6);
        g.strokeStyle = xam(v + 32, 0.7);
        g.lineWidth = 3;
        g.strokeRect(i * o + 11, j * o + 11, o - 22, o - 22);
        g.fillStyle = xam(v - 34, 0.5);
        g.beginPath();
        g.ellipse((i + 0.3 + r() * 0.4) * o, (j + 0.3 + r() * 0.4) * o, 12 + r() * 24, 8 + r() * 16, r() * 3, 0, 7);
        g.fill();
      }
    hat(g, r, 3000, 0.12);
  },
  // Gạch Chăm nhỏ so le, có viên vỡ
  gach_nho(g, r) {
    nen(g, 74);
    for (let j = 0; j < 16; j++)
      for (let i = 0; i < 8; i++) {
        const x = i * 64 + (j % 2) * 32;
        const v = 108 + r() * 78;
        for (const dx of [0, -S]) {
          g.fillStyle = xam(v);
          g.fillRect(x + dx + 2, j * 32 + 2, 60, 28);
          g.fillStyle = xam(v + 28, 0.6);
          g.fillRect(x + dx + 2, j * 32 + 2, 60, 5);
        }
        if (r() < 0.12) dat(g, x + 30, j * 32 + 16, 30, () => manh(g, r, 18, 6, 66));
      }
    hat(g, r, 4000, 0.16);
  },
  // Ván cầu, ván bè
  van_go(g, r) {
    nen(g, 60);
    for (let k = 0; k < 8; k++) {
      const v = 128 + r() * 50;
      g.fillStyle = xam(v);
      g.fillRect(0, k * 64 + 3, S, 58);
      g.fillStyle = xam(v + 36, 0.6);
      g.fillRect(0, k * 64 + 3, S, 6);
      for (let i = 0; i < 5; i++) {
        g.strokeStyle = xam(v - 42, 0.45);
        g.lineWidth = 1.6;
        const y = k * 64 + 12 + r() * 44;
        const p = r() * 6;
        g.beginPath();
        for (let x = 0; x <= S; x += 16) g.lineTo(x, y + Math.sin((x / S) * Math.PI * 2 + p) * 3);
        g.stroke();
      }
      const x = 60 + r() * 380;
      g.fillStyle = xam(56);
      g.fillRect(x, k * 64 + 3, 4, 58);
      for (const c of [-12, 14]) {
        g.beginPath();
        g.arc(x + c, k * 64 + 32, 4, 0, 7);
        g.fill();
      }
    }
    hat(g, r, 2400, 0.1);
  },
  // Cát gợn sóng
  cat(g, r) {
    const im = g.createImageData(S, S);
    const t = (Math.PI * 2) / S;
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const u = Math.sin(y * t * 15 + Math.sin(x * t * 2) * 2.2 + Math.sin(x * t * 5 + y * t) * 0.6);
        const v = 150 + u * 11 + (r() - 0.5) * 16 + Math.sin(x * t + y * t * 2) * 8;
        im.data.set([v, v, v, 255], (y * S + x) * 4);
      }
    g.putImageData(im, 0, 0);
  },
  // Đất đỏ rơi cánh dã quỳ
  dat_hoa(g, r) {
    nen(g, 118);
    for (let i = 0; i < 90; i++) {
      const v = 100 + r() * 52;
      dat(g, r() * S, r() * S, 44, () => manh(g, r, 12 + r() * 26, 8, v));
    }
    for (let i = 0; i < 90; i++)
      dat(g, r() * S, r() * S, 12, () => {
        g.rotate(r() * 6);
        g.fillStyle = r() < 0.5 ? '#ffd428' : '#ffb814';
        g.beginPath();
        g.ellipse(0, 0, 8, 3.4, 0, 0, 7);
        g.fill();
      });
    hat(g, r, 5000, 0.2);
  },
  // Vỏ đất nứt, khe sáng màu riêng
  nut(g, r, mau = '#ff5418') {
    nen(g, 150);
    for (let i = 0; i < 60; i++) {
      const v = 132 + r() * 44;
      dat(g, r() * S, r() * S, 60, () => manh(g, r, 24 + r() * 30, 7, v));
    }
    const nets = [];
    mangNut(g, r, 6, (a, b) => nets.push([a, b, [(a[0] + b[0]) / 2 + (r() - 0.5) * 26, (a[1] + b[1]) / 2 + (r() - 0.5) * 26]]));
    for (const [w, st, al] of [[13, '#241814', 0.75], [6, mau, 0.85], [2.2, '#fff4cc', 0.8]]) {
      g.strokeStyle = st;
      g.globalAlpha = al;
      g.lineWidth = w;
      g.lineJoin = g.lineCap = 'round';
      for (const [a, b, m] of nets)
        for (const dx of [0, S, -S])
          for (const dy of [0, S, -S]) {
            g.beginPath();
            g.moveTo(a[0] + dx, a[1] + dy);
            g.lineTo(m[0] + dx, m[1] + dy);
            g.lineTo(b[0] + dx, b[1] + dy);
            g.stroke();
          }
    }
    g.globalAlpha = 1;
    hat(g, r, 3400, 0.14);
  },
  // Bùn đen lẫn mảnh vàng, viên gạch cổ
  bun_vang(g, r) {
    nen(g, 104);
    for (let i = 0; i < 80; i++) {
      const v = 80 + r() * 54;
      dat(g, r() * S, r() * S, 60, () => manh(g, r, 18 + r() * 34, 9, v));
    }
    for (let i = 0; i < 9; i++)
      dat(g, r() * S, r() * S, 50, () => {
        g.rotate(r() * 0.5);
        g.fillStyle = '#b08458';
        g.fillRect(-34, -15, 68, 30);
        g.strokeStyle = '#2c2018';
        g.lineWidth = 4;
        g.strokeRect(-34, -15, 68, 30);
      });
    for (let i = 0; i < 70; i++)
      dat(g, r() * S, r() * S, 14, () => {
        g.fillStyle = r() < 0.4 ? '#fff0a0' : '#ffc428';
        manhVang(g, r);
      });
    hat(g, r, 3000, 0.16);
  },
  // Vảy trăn gấm: vảy chồng ba màu nâu, đen, vàng
  vay(g, r) {
    nen(g, 60);
    const n = 8;
    const o = S / n;
    for (let j = 0; j <= n * 2 + 1; j++)
      for (let i = -1; i <= n; i++) {
        const jj = j % (n * 2);
        const x = (i + (j % 2) * 0.5 + 0.5) * o;
        const y = (j - 1) * (o / 2);
        const m = Math.abs((((((i + n) % n) + (jj % 2) * 0.5) * 2 + jj) % 8) - 4);
        const v = m < 1.2 ? 62 : m < 2.4 ? 215 : 138;
        const gr = g.createRadialGradient(x, y, 4, x, y, o * 0.6);
        gr.addColorStop(0, xam(v + 26));
        gr.addColorStop(1, xam(v * 0.72));
        g.fillStyle = gr;
        g.strokeStyle = xam(26);
        g.lineWidth = 3.4;
        g.beginPath();
        g.moveTo(x - o / 2, y - o * 0.12);
        g.quadraticCurveTo(x - o * 0.42, y + o * 0.42, x, y + o * 0.6);
        g.quadraticCurveTo(x + o * 0.42, y + o * 0.42, x + o / 2, y - o * 0.12);
        g.quadraticCurveTo(x, y - o * 0.5, x - o / 2, y - o * 0.12);
        g.fill();
        g.stroke();
      }
  },
  // Sân gạch rắc cánh mai, cánh đào
  tham_hoa(g, r) {
    nen(g, 120);
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 8; i++) {
        g.fillStyle = xam(146 + r() * 28);
        g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60);
      }
    for (let i = 0; i < 210; i++)
      dat(g, r() * S, r() * S, 12, () => {
        g.rotate(r() * 6);
        g.fillStyle = ['#ffd43c', '#ff9cbc', '#ffc4d8', '#ffe88c'][(r() * 4) | 0];
        g.beginPath();
        g.ellipse(0, 0, 7.5, 4.4, 0, 0, 7);
        g.fill();
      });
    hat(g, r, 2000, 0.1);
  },
  // Mặt đồng xanh rèn, vòng tròn đồng tâm và đinh tán
  dong_tron(g, r) {
    nen(g, 124);
    for (let i = 0; i < 160; i++) {
      const v = 104 + r() * 46;
      dat(g, r() * S, r() * S, 40, () => {
        g.fillStyle = xam(v, 0.4);
        g.beginPath();
        g.arc(0, 0, 8 + r() * 24, 0, 7);
        g.fill();
      });
    }
    for (const [x, y] of [[S / 2, S / 2], [0, 0], [S, 0], [0, S], [S, S]])
      for (const [R, w, v] of [[236, 10, 66], [226, 4, 196], [172, 5, 74], [118, 8, 70], [110, 3, 190], [52, 5, 78]]) {
        g.strokeStyle = xam(v, 0.8);
        g.lineWidth = w;
        g.beginPath();
        g.arc(x, y, R, 0, 7);
        g.stroke();
        if (R === 172)
          for (let k = 0; k < 24; k++) {
            g.fillStyle = xam(200);
            g.beginPath();
            g.arc(x + Math.cos((k * Math.PI) / 12) * 199, y + Math.sin((k * Math.PI) / 12) * 199, 6, 0, 7);
            g.fill();
          }
      }
    hat(g, r, 3000, 0.16);
  },
  // Mảnh đất muôn miền ghép lại, mạch vàng chảy giữa các mảnh
  manh_vo(g, r) {
    nen(g, 120);
    for (let i = 0; i < 60; i++) {
      const v = 104 + r() * 70;
      const [a, b, c] = [[1.12, 0.96, 0.86], [0.92, 1.1, 0.9], [0.92, 0.98, 1.16]][(r() * 3) | 0];
      dat(g, r() * S, r() * S, 80, () => {
        manh(g, r, 34 + r() * 40, 6, v);
        g.fillStyle = `rgba(${v * a},${v * b},${v * c},.8)`;
        g.fill();
      });
    }
    const nets = [];
    mangNut(g, r, 5, (a, b) => nets.push([a, b]));
    for (const [w, st, al] of [[12, '#2a2030', 0.7], [5, '#ffbc30', 0.95], [1.8, '#fff6c8', 0.9]]) {
      g.strokeStyle = st;
      g.globalAlpha = al;
      g.lineWidth = w;
      for (const [a, b] of nets)
        for (const dx of [0, S, -S])
          for (const dy of [0, S, -S]) {
            g.beginPath();
            g.moveTo(a[0] + dx, a[1] + dy);
            g.lineTo(b[0] + dx, b[1] + dy);
            g.stroke();
          }
    }
    g.globalAlpha = 1;
    hat(g, r, 3000, 0.14);
  },
};
function manhVang(g, r) {
  g.beginPath();
  for (let i = 0; i < 5; i++) g.lineTo(Math.cos(i * 1.256) * (3 + r() * 6), Math.sin(i * 1.256) * (3 + r() * 6));
  g.fill();
}

// ve(khóa, hàm vẽ) là bộ đệm vân đất của BiomeTextures.js
export function vanDatRieng(ve, biome, rieng) {
  const s = [...biome].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const f = VE[rieng.van];
  const phu = { gach_san: 'da_lon', van_go: 'da_lon', gach_nho: 'reu', tham_hoa: 'reu', dong_tron: 'da_lon', vay: 'da_lon', manh_vo: 'reu' }[rieng.van];
  return {
    floor: ve(`${biome}_san`, (g) => f(g, so(s + 1), rieng.vanMau)),
    wildFloor: ve(`${biome}_hoang`, (g) => f(g, so(s + 2), rieng.vanMau)),
    wall: ve(`${biome}_vach`, (g) => (phu ? VE[phu] : f)(g, so(s + 3), rieng.vanMau)),
  };
}
