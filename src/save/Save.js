// Lưu game (GDD 12.1): có saveVersion và hàm chuyển đổi bản lưu cũ.
// store chỉ cần read() / write(text) / clear(), sau này thay bằng Firebase mà không sửa chỗ khác.

export const SAVE_VERSION = 2;
const KEY = 'vkmt_save';

const localStore = {
  read: () => localStorage.getItem(KEY),
  write: (text) => localStorage.setItem(KEY, text),
  clear: () => localStorage.removeItem(KEY),
};

// Nâng dần từng bản: MIGRATE[1] đổi bản 1 thành bản 2, v.v.
const MIGRATE = {
  // Bản 2: thêm trang bị (char), bỏ bình HP
  1: (d) => {
    if (d.map) d.map.drops = (d.map.drops || []).filter((x) => x[0] === 'seal');
    return { ...d, char: null };
  },
};

export class Save {
  constructor(store = localStore) {
    this.store = store;
    this.data = this.load();
  }

  load() {
    const fresh = { saveVersion: SAVE_VERSION, settings: {}, char: null, mapId: null, map: null, place: null };
    try {
      let d = JSON.parse(this.store.read() || 'null');
      if (!d || !d.saveVersion || d.saveVersion > SAVE_VERSION) return fresh;
      while (d.saveVersion < SAVE_VERSION) {
        const v = d.saveVersion;
        d = MIGRATE[v](d);
        d.saveVersion = v + 1;
      }
      return { ...fresh, ...d };
    } catch {
      return fresh; // bản lưu hỏng hoặc trình duyệt chặn lưu (chế độ riêng tư): chơi từ đầu
    }
  }

  flush() {
    try {
      this.store.write(JSON.stringify(this.data));
    } catch {
      // không lưu được thì vẫn chơi bình thường
    }
  }

  setSettings(s) {
    Object.assign(this.data.settings, s);
    this.flush();
  }

  setChar(char) {
    this.data.char = char;
    this.flush();
  }

  // place: 'lang' (ở làng) | 'map' (trong mê cung)
  setPlace(place) {
    this.data.place = place;
    this.flush();
  }

  setMap(mapId, map) {
    this.data.mapId = mapId;
    this.data.map = map;
    this.flush();
  }
}

// Phần map đã khám phá: mỗi ô 1 bit, gói thành chữ cho gọn
export function packBits(arr, min = 128) {
  let out = '';
  for (let i = 0; i < arr.length; i += 8) {
    let b = 0;
    for (let k = 0; k < 8; k++) if (arr[i + k] > min) b |= 1 << k;
    out += b.toString(16).padStart(2, '0');
  }
  return out;
}

export function unpackBits(text, arr) {
  for (let i = 0; i < arr.length; i++) {
    const b = parseInt(text.substr((i >> 3) * 2, 2), 16) || 0;
    arr[i] = b & (1 << (i & 7)) ? 255 : 0;
  }
}
