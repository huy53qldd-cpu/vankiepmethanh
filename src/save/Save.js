// Lưu game (GDD 12.1): có saveVersion và hàm chuyển đổi bản lưu cũ.
// store chỉ cần read() / write(text) / clear(), sau này thay bằng Firebase mà không sửa chỗ khác.

export const SAVE_VERSION = 2;
const KEY = 'vkmt_save';
const BACKUP_KEY = 'vkmt_save_backup';

const localStore = {
  read: () => localStorage.getItem(KEY),
  write: (text) => localStorage.setItem(KEY, text),
  clear: () => localStorage.removeItem(KEY),
  backup: (text) => localStorage.setItem(BACKUP_KEY, text),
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
    // locked: bản lưu mới hơn bản game này (hoặc hỏng): không ghi đè, để máy chạy bản mới đọc lại được (lỗi 10)
    this.locked = false;
    this.data = this.load();
  }

  load() {
    // mapId, map: map đang chơi và tiến độ của nó (giữ như bản cũ để máy chạy bản game cũ vẫn đọc được).
    // maps: tiến độ từng map; cleared: các map đã qua (mở khóa map sau, việc 3.1)
    const fresh = { saveVersion: SAVE_VERSION, settings: {}, char: null, mapId: null, map: null, maps: {}, cleared: [], lore: [], story: {}, place: null };
    try {
      const search = globalThis.location?.search || '';
      if (search && new URLSearchParams(search).has('reset_save')) {
        this.store.clear();
        return fresh;
      }
      const raw = this.store.read();
      let d;
      try {
        d = JSON.parse(raw || 'null');
      } catch {
        this.keepBackup(raw); // hỏng: giữ bản sao trước khi chơi bản trắng
        return fresh;
      }
      if (!d) return fresh;
      if (!d.saveVersion) {
        this.keepBackup(raw);
        return fresh;
      }
      if (d.saveVersion > SAVE_VERSION) {
        this.locked = true; // đừng ghi đè: bản lưu của bản game mới hơn
        return fresh;
      }
      while (d.saveVersion < SAVE_VERSION) {
        const v = d.saveVersion;
        d = MIGRATE[v](d);
        d.saveVersion = v + 1;
      }
      const out = { ...fresh, ...d };
      out.maps = { ...(d.maps || {}) };
      if (d.mapId && d.map && !out.maps[d.mapId]) out.maps[d.mapId] = d.map;
      out.cleared = Array.isArray(d.cleared) ? d.cleared : [];
      out.lore = Array.isArray(d.lore) ? d.lore : [];
      out.story = d.story && typeof d.story === 'object' ? { ...d.story } : {};
      // Tự khử nhiễm dữ liệu dev-test cũ (?test_5giai / ?test_boss10 / ?xem_coc) lỡ ghi đồ Thiên/Địa/Huyền +15 hoặc mở trắng 10 map ở Dẫn Linh tầng 1
      let sanitized = false;
      const rIdx = out.char?.realm?.realm ?? 0;
      const rTier = out.char?.realm?.tier ?? 1;
      if (out.char && rIdx === 0) {
        const isDevItem = (it) =>
          !!it && (it.rarity === 'huyen' || it.rarity === 'dia' || it.rarity === 'thien' || (it.upgrade || 0) >= 12 || (it.level || 0) > 15);
        if (Array.isArray(out.char.bag) && out.char.bag.some(isDevItem)) {
          out.char.bag = out.char.bag.filter((it) => !isDevItem(it));
          sanitized = true;
        }
        if (Array.isArray(out.char.store) && out.char.store.some(isDevItem)) {
          out.char.store = out.char.store.filter((it) => !isDevItem(it));
          sanitized = true;
        }
        if (out.char.equipped && typeof out.char.equipped === 'object') {
          for (const [slot, it] of Object.entries(out.char.equipped)) {
            if (isDevItem(it)) {
              delete out.char.equipped[slot];
              sanitized = true;
            }
          }
        }
      }
      const devMapPolluted =
        rIdx === 0 && rTier < 8 && (out.cleared.length >= 8 || out.mapId === 'map_10' || out.cleared.includes('map_10'));
      if (sanitized || devMapPolluted) {
        out.cleared = [];
        out.mapId = 'map_01';
        out.map = null;
        out.maps = {};
        out.lore = [];
        if (out.char && rIdx === 0 && rTier < 8) {
          out.char.realm = { realm: 0, tier: 1, xp: 0 };
        }
        if (out.settings && Math.abs((out.settings.camDist ?? 15.1) - 15.1) > 0.05) {
          out.settings.camDist = 15.1;
        }
        sanitized = true;
      }
      if (sanitized && !this.locked) {
        try {
          this.store.write(JSON.stringify(out));
        } catch {
          // bỏ qua
        }
      }
      return out;
    } catch {
      return fresh; // bản lưu hỏng hoặc trình duyệt chặn lưu (chế độ riêng tư): chơi từ đầu
    }
  }

  keepBackup(raw) {
    try {
      if (raw && this.store.backup) this.store.backup(raw);
    } catch {
      // bỏ qua
    }
  }

  flush() {
    if (this.locked) return;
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
    this.data.maps[mapId] = map;
    this.flush();
  }

  // Chọn map sẽ vào khi bước qua cổng làng
  setCurrent(mapId) {
    this.data.mapId = mapId;
    this.data.map = this.data.maps[mapId] || null;
    this.flush();
  }

  // Tiến độ đã lưu của một map (null nếu chưa vào)
  mapProgress(mapId) {
    return this.data.maps[mapId] || null;
  }

  // Qua map: ghi nhận đã qua, xóa tiến độ cũ (vào lại để cày thì đi từ đầu)
  clearMap(mapId) {
    if (!this.data.cleared.includes(mapId)) this.data.cleared.push(mapId);
    delete this.data.maps[mapId];
    if (this.data.mapId === mapId) this.data.map = null;
    this.flush();
  }

  // Ghi nhận đã nhặt thẻ tre ký ức trong hũ kho báu ẩn của map
  addLore(mapId) {
    if (!this.data.lore.includes(mapId)) {
      this.data.lore.push(mapId);
      this.flush();
    }
  }

  setStoryFlag(key, val = true) {
    this.data.story[key] = val;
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
