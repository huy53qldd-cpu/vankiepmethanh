# CẤU TRÚC THƯ MỤC VÀ ĐỊNH DẠNG JSON (việc 0.3)

> Trạng thái: ĐÃ DUYỆT 2026-12-05 (chủ dự án chọn phương án đề xuất cho cả 3 câu ở mục 5).
> File mẫu nằm ở `docs/mau-json/`. Khi duyệt xong, các file thật sẽ đặt vào `src/data/` ở các việc sau (0.4, 1.x).

---

## 1. Cấu trúc thư mục

```
VanKiepMeThanh/
├── CLAUDE.md, GDD.md, PLAN.md, README.md
├── index.html              ← trang game (tạo ở việc 1.1)
├── vfx-lab.html            ← trang thử VFX (việc 1.6, GDD 11.5)
├── package.json            ← danh sách thư viện (Three.js, Vite)
├── vite.config.js
│
├── docs/                   ← tài liệu, không đưa vào game
│   ├── BangSkill.xlsx
│   ├── CauTrucDuAn.md      ← file này
│   ├── PROMPT_VFX_GEMINI.md
│   └── mau-json/           ← file JSON mẫu của việc 0.3
│
├── public/                 ← file tĩnh, game tải khi chạy
│   └── assets/
│       ├── CREDITS.md      ← nguồn và giấy phép mọi asset ngoài (GDD 11.3)
│       ├── models/         ← model 3D (.glb)
│       ├── textures/       ← hoa văn, texture map
│       ├── audio/          ← nhạc, tiếng động
│       ├── fonts/
│       └── ui/             ← ảnh giao diện, chân dung NPC, bóng thần 2D
│
├── src/                    ← code game
│   ├── main.js             ← điểm khởi động
│   ├── core/               ← vòng lặp game, sự kiện, đọc dữ liệu JSON
│   ├── render/             ← scene, camera chéo, ánh sáng, 3 mức đồ họa
│   ├── vfx/
│   │   ├── VfxManager.js   ← AI chính
│   │   ├── placeholder/    ← hiệu ứng tạm (AI chính)
│   │   ├── effects/        ← CỦA GEMINI: mỗi vfxId 1 file
│   │   └── shaders/        ← CỦA GEMINI: shader dùng chung
│   ├── combat/             ← công thức sát thương, hiệu ứng hành, ngũ hành
│   ├── skills/             ← chạy skill theo dữ liệu, tự nhắm
│   ├── items/              ← trang bị, rơi đồ, rèn
│   ├── map/                ← sinh mê cung theo seed, mây mù, bẫy, câu đố
│   ├── ai/                 ← hành vi quái, tinh anh, boss
│   ├── ui/                 ← giao diện, minimap, thoại
│   ├── input/              ← joystick ảo, nút cảm ứng
│   ├── audio/
│   ├── save/               ← lưu game localStorage, saveVersion
│   └── data/               ← TOÀN BỘ SỐ LIỆU (JSON), xem mục 3
│
└── tools/                  ← công cụ phụ (đổi Excel → JSON, kiểm tra JSON)
```

Mỗi thư mục trong `src/` ứng với 1 module ở GDD 12.2. Hai thư mục của Gemini giữ đúng như GDD 11.5.

---

## 2. Quy ước chung cho mọi file JSON

| Quy ước | Cách làm | Ví dụ |
|---|---|---|
| Mã (id) | chữ thường, không dấu, nối bằng `_`, không trùng trong cả game | `tt_dk`, `quai_ho_xam`, `map_01` |
| Mã từ Excel | giữ nguyên mã trong Excel, chỉ viết thường | `TT_DK` → `tt_dk` |
| Tên trường | tiếng Anh ngắn (để code dễ đọc), giống các trường GDD đã dùng (`aimType`, `vfxId`, `timing`) | `cooldown`, `range` |
| Chữ hiện cho người chơi | tiếng Việt có dấu, trong trường `name`, `desc`, `text` | `"name": "Đoản kiếm"` |
| Hành | `kim`, `moc`, `thuy`, `hoa`, `tho` | |
| Khoảng cách | mét (m) | `"range": 2.5` |
| Thời gian | giây (s); riêng `timing` của VFX dùng mili giây (ms) theo GDD 11.5 | `"cooldown": 4` |
| Phần trăm | số thập phân: 0.2 = 20% (giống Excel) | `"elementProcChance": 0.2` |
| Ghi chú | JSON không có chú thích, nên dùng trường `"_note"`; game bỏ qua mọi trường bắt đầu bằng `_` | `"_note": "số tạm"` |
| Số chưa duyệt | ghi vào `"_pending": [...]` danh sách tên trường còn ⚠ | `"_pending": ["hp"]` |

---

## 3. Danh sách file dữ liệu trong `src/data/`

| File | Chứa gì | Mục GDD | Mẫu |
|---|---|---|---|
| `elements.json` | 5 hành: màu, sinh/khắc, hệ số sát thương ngũ hành | 6, 11.1 | — |
| `element_effects.json` | Phá giáp, Độc, Làm chậm, Hỏa ấn, Chùn chân | 5.1 | — |
| `balance.json` | Số chung: trần chỉ số, công thức giáp, bình HP/MP, MP theo nghề | 4.6, 5.5, 7.3 | — |
| `realms.json` | 5 cảnh giới, 50 cấp, EXP cần (sau việc 0.5) | 3 | — |
| `skills/main_weapons.json` | Đánh thường mọi vũ khí chính | 5.2 | ✅ `skill.json` |
| `skills/sub_weapons.json` | Skill vũ khí phụ | 5.2 | (cùng định dạng) |
| `skills/ultimates.json`, `skills/passives.json` | Ultimate, nội tại | 4.4, 4.5 | sau |
| `items/bases.json` | Món đồ gốc theo ô (mũ, áo, vũ khí...) | 7.1 | ✅ `item.json` |
| `items/rarities.json` | 6 phẩm cấp, tỷ lệ rơi, số dòng phụ | 7.3 | ✅ trong `item.json` |
| `items/affixes.json`, `items/sets.json` | Dòng phụ, bộ đồ | 7.2 | sau |
| `monsters.json` | Quái thường, tinh anh, boss | 2.2, 2.5 | ✅ `monster.json` |
| `maps.json` | 50 map: vùng, hành, seed, quái, bẫy | 2 | ✅ `map.json` |
| `regions.json` | 5 vùng: bảng màu, địa hình, đan dược | 2.5, 2.6 | sau |
| `dialogue/map_01.json`... | Thoại đầu/cuối map | 10 | ✅ `dialogue.json` |
| `speakers.json` | Người nói: tên, chân dung | 8, 10 | trong `dialogue.json` |

Chỉ có file đánh dấu ✅ là có mẫu trong việc này (GDD 13 yêu cầu 1 skill, 1 món đồ, 1 quái, 1 map, 1 đoạn thoại). Các file còn lại làm ở việc cần tới.

---

## 4. Giải thích từng mẫu

### 4.1 Skill – `docs/mau-json/skill.json`
Lấy đúng dòng `TT_DK` (Đoản kiếm Tán tu) trong sheet "Vũ khí chính". Mỗi cột Excel thành 1 trường:

| Trường | Cột Excel | Ý nghĩa |
|---|---|---|
| `id`, `class`, `name`, `desc` | ID, Nghề, Vũ khí, Mô tả | |
| `slot` | — | `main` (vũ khí chính) / `sub` (vũ khí phụ) / `ultimate` / `ultimate_skill` |
| `aimType` | aimType | `self` / `direction` / `area` / `dash` (GDD 5.3) |
| `shape` | Hình vùng, Góc nón, Rộng đường | `{ type: "cone", angle: 60 }` hoặc `{ type: "line", width: 0.3 }` |
| `range`, `castTime`, `moveWhileCasting` | Tầm, Cast, Di chuyển khi cast | |
| `attackSpeed` | Tốc đánh | chỉ có ở vũ khí chính |
| `cooldown`, `mpCost` | Hồi chiêu, MP tốn | chỉ có ở vũ khí phụ, tuyệt chiêu |
| `hits`, `maxTargets`, `projectileSpeed`, `homing` | Số đòn, Số mục tiêu, Tốc độ đạn, Đạn bám | |
| `damageType`, `damageCoef` | Loại sát thương, Hệ số | `physical` / `magic` |
| `elementProcChance` | Tỷ lệ kích hoạt hiệu ứng hành | |
| `vfxId`, `timing`, `vfxDesc` | VFX Tụ lực / Bùng nổ / Tan biến | Đúng giao diện GDD 11.5 |
| `animDesc` | Animation | |
| `balance` | DPS, Nhóm mục tiêu, Khống chế cứng, Mặt mạnh | Chỉ để kiểm tra cân bằng, game không dùng |

### 4.2 Món đồ – `docs/mau-json/item.json`
Đồ rơi ngẫu nhiên (GDD 7), nên JSON không lưu từng món cụ thể mà lưu **khuôn**:
- `bases`: món gốc theo ô, chỉ số chính theo cảnh giới, công vật lý hay phép.
- `rarities`: 6 phẩm cấp, hệ số chỉ số, số dòng phụ, tỷ lệ rơi (số ở GDD 7.3).
- Khi quái rơi đồ, game chọn khuôn + phẩm + hành + dòng phụ rồi tạo ra món thật, lưu vào save.

### 4.3 Quái – `docs/mau-json/monster.json`
Một quái thường (Hổ xám) có: chỉ số, hành, cách di chuyển, danh sách đòn. Mỗi đòn của quái dùng cùng giao diện VFX như skill người chơi (`vfxId`, `timing`) và có `warningTime` (vòng cảnh báo tím, tối thiểu 0.8s theo GDD 9.3 ⚠). Tinh anh và boss cùng định dạng, thêm `phases` (giai đoạn boss) và `eliteTraits`.

### 4.4 Map – `docs/mau-json/map.json`
Map sinh theo seed nên JSON chỉ ghi **tham số**: seed, kích thước, vùng, hành, quái nào xuất hiện, bao nhiêu tinh anh, boss, loại bẫy, loại câu đố, kho báu. Phòng boss thiết kế tay ghi trong `bossRoom`.

### 4.5 Thoại – `docs/mau-json/dialogue.json`
Thoại ngắn đầu/cuối map (GDD 10.1). Mỗi đoạn có `trigger` (khi nào hiện) và danh sách câu `lines`. Người nói khai báo 1 lần trong `speakers`.

---

## 5. Quyết định (đã chốt 2026-12-05: chọn A, A, đồng ý đổi đường dẫn)

**Câu 1. Số liệu skill sửa ở đâu sau này?**
- **A (đề xuất):** Anh tiếp tục sửa trong Excel. Em viết công cụ `tools/` đổi Excel sang JSON bằng 1 lệnh. Lý do: anh quen Excel, có công thức tự tính DPS và MP, không phải sửa 2 nơi.
- B: Sau việc 0.4, JSON là bản chính; Excel chỉ để tham khảo. Đơn giản hơn nhưng anh phải sửa file JSON bằng tay.

**Câu 2. Đặt file JSON ở đâu?**
- **A (đề xuất):** `src/data/`. Game gói JSON vào cùng code; sửa số thì trang thử tự tải lại ngay. Ít lỗi khi đưa lên mạng.
- B: `public/data/`. Game tải JSON khi chạy; sau này có thể đổi số mà không cần build lại. Chưa cần ở giai đoạn này.

**Câu 3. Đường dẫn file ghi nguồn asset**
GDD 11.3 ghi `assets/CREDITS.md`. Vite (công cụ chạy game) đọc file tĩnh từ thư mục `public/`, nên em đề xuất đổi thành `public/assets/CREDITS.md`. Anh đồng ý thì em sửa GDD.
