// Menu tạm dừng & Cài đặt: hỗ trợ cả nút bấm thường và thanh trượt chỉnh cự ly góc nhìn (11.0m – 19.0m, mặc định 15.1m).
export class Menu {
  // items:
  // - Nút thường: { label(opening) → chữ, act() → true thì đóng menu, show() → false thì ẩn }
  // - Thanh trượt: { type: 'slider', min, max, step, defaultVal, get(), set(v), label(v), show() }
  constructor(el, openBtn, items, onClick) {
    this.el = el;
    this.buttons = [];
    this.sliders = [];
    const list = el.querySelector('.menu-list');
    list.setAttribute('data-native-touch', '');

    for (const it of items) {
      if (it.type === 'slider') {
        const wrap = document.createElement('div');
        wrap.className = 'menu-slider-row';
        wrap.setAttribute('data-native-touch', '');

        const head = document.createElement('div');
        head.className = 'ms-head';
        const title = document.createElement('span');
        title.className = 'ms-title';
        const resetBtn = document.createElement('button');
        resetBtn.type = 'button';
        resetBtn.className = 'ms-reset';
        resetBtn.textContent = `Mặc định ${it.defaultVal.toFixed(1)}m`;
        head.append(title, resetBtn);

        const track = document.createElement('div');
        track.className = 'ms-track';
        const minus = document.createElement('button');
        minus.type = 'button';
        minus.className = 'ms-step';
        minus.textContent = '−';

        const input = document.createElement('input');
        input.type = 'range';
        input.min = String(it.min);
        input.max = String(it.max);
        input.step = String(it.step || 0.1);
        input.setAttribute('data-native-touch', '');

        const plus = document.createElement('button');
        plus.type = 'button';
        plus.className = 'ms-step';
        plus.textContent = '+';

        track.append(minus, input, plus);
        wrap.append(head, track);
        list.appendChild(wrap);

        const applyVal = (raw, playSnd = false) => {
          const v = Math.round(Math.max(it.min, Math.min(it.max, Number(raw))) * 10) / 10;
          input.value = String(v);
          it.set(v);
          title.textContent = it.label(v);
          if (playSnd) onClick?.();
        };

        input.addEventListener('input', () => applyVal(input.value, false));
        minus.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          e.stopPropagation();
          applyVal(it.get() - (it.step || 0.5), true);
        });
        plus.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          e.stopPropagation();
          applyVal(it.get() + (it.step || 0.5), true);
        });
        resetBtn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          e.stopPropagation();
          applyVal(it.defaultVal, true);
        });

        this.sliders.push({ wrap, input, title, it });
        continue;
      }

      const b = document.createElement('button');
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        onClick();
        if (it.act()) this.close();
        else this.refresh();
      });
      list.appendChild(b);
      this.buttons.push([b, it]);
    }

    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    openBtn?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      onClick();
      this.open();
    });
  }

  get isOpen() {
    return !this.el.hidden;
  }

  open() {
    this.refresh(true);
    this.el.hidden = false;
  }

  close() {
    this.el.hidden = true;
  }

  refresh(opening = false) {
    for (const [b, it] of this.buttons) {
      b.hidden = !!it.show && !it.show();
      b.textContent = it.label(opening);
    }
    for (const s of this.sliders) {
      s.wrap.hidden = !!s.it.show && !s.it.show();
      const v = s.it.get();
      s.input.value = String(v);
      s.title.textContent = s.it.label(v);
    }
  }
}
