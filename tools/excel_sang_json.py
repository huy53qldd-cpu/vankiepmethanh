"""Đổi docs/BangSkill.xlsx sang JSON trong src/data/.

Cách chạy (PowerShell, ở thư mục dự án):
    python tools\\excel_sang_json.py

Đọc 3 sheet: "Vũ khí chính", "Vũ khí phụ", "Hiệu ứng hành".
Ghi ra:
    src/data/skills/main_weapons.json
    src/data/skills/sub_weapons.json
    src/data/element_effects.json
    docs/SoLieuChuaChot.md   (danh sách ô vàng chưa xác nhận và ô trống)

Chỉ dùng thư viện có sẵn của Python, không cần cài thêm.
Gặp chữ lạ trong ô (ví dụ gõ sai "Vât lý") thì dừng và báo đúng ô để sửa.
"""
import json
import re
import sys
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parent.parent
EXCEL = ROOT / "docs" / "BangSkill.xlsx"
OUT_DATA = ROOT / "src" / "data"
OUT_REPORT = ROOT / "docs" / "SoLieuChuaChot.md"

NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
NS_R = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"
HEADER_ROW = 4
FIRST_DATA_ROW = 5
YELLOW = {"FFFFFF00", "00FFFF00"}
BLUE = {"FFDDEBF7", "00DDEBF7"}
GRAY = {"FFF2F2F2", "00F2F2F2"}


class ExcelError(Exception):
    pass


# ---------------------------------------------------------------- đọc Excel

def load_workbook(path):
    """Trả về {tên sheet: {"cells": {(hàng, cột): (giá trị, màu)}}}."""
    z = zipfile.ZipFile(path)
    names = z.namelist()
    shared = []
    if "xl/sharedStrings.xml" in names:
        for si in ET.fromstring(z.read("xl/sharedStrings.xml")).findall(NS + "si"):
            shared.append("".join(t.text or "" for t in si.iter(NS + "t")))
    styles = ET.fromstring(z.read("xl/styles.xml"))
    fills = []
    for f in styles.find(NS + "fills"):
        pf = f.find(NS + "patternFill")
        fg = pf.find(NS + "fgColor") if pf is not None else None
        fills.append(fg.get("rgb") if fg is not None else None)
    xf_fill = [int(x.get("fillId", 0)) for x in styles.find(NS + "cellXfs")]

    wb = ET.fromstring(z.read("xl/workbook.xml"))
    rels = ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))
    targets = {r.get("Id"): r.get("Target") for r in rels}
    sheets = {}
    for s in wb.find(NS + "sheets"):
        target = targets[s.get(NS_R + "id")].lstrip("/")
        if not target.startswith("xl/"):
            target = "xl/" + target
        cells = {}
        for c in ET.fromstring(z.read(target)).iter(NS + "c"):
            m = re.match(r"([A-Z]+)(\d+)", c.get("r"))
            col, row = m.group(1), int(m.group(2))
            t = c.get("t")
            v = c.find(NS + "v")
            if t == "s" and v is not None:
                val = shared[int(v.text)]
            elif t == "inlineStr":
                val = "".join(x.text or "" for x in c.iter(NS + "t"))
            elif t == "str":
                val = v.text if v is not None else ""
            elif v is not None:
                num = float(v.text)
                val = int(num) if num.is_integer() else round(num, 6)
            else:
                val = None
            if isinstance(val, str):
                val = val.strip()
                if val == "":
                    val = None
            color = fills[xf_fill[int(c.get("s", 0))]]
            cells[(row, col)] = (val, color)
        sheets[s.get("name")] = cells
    return sheets


def read_table(cells, sheet_name):
    """Đọc bảng: hàng 4 là tiêu đề, từ hàng 5 là dữ liệu (dừng khi cột A trống)."""
    headers = {}
    for (row, col), (val, _) in cells.items():
        if row == HEADER_ROW and val is not None:
            headers[str(val)] = col
    rows = []
    row = FIRST_DATA_ROW
    while cells.get((row, "A"), (None, None))[0] is not None:
        rows.append(row)
        row += 1
    return headers, rows


# ---------------------------------------------------------------- đổi giá trị

CLASS = {"Tán tu": "tan_tu", "Đấu sĩ": "dau_si", "Xạ tiễn": "xa_tien", "Pháp sư": "phap_su"}
DAMAGE_TYPE = {"Vật lý": "physical", "Phép": "magic"}
AIM = {"self", "direction", "area", "dash"}
SHAPE = {
    "Nón": "cone",
    "Nón (5 mũi)": "cone_volley",
    "Đường thẳng": "line",
    "Đường thẳng xuyên": "line_pierce",
    "Đạn đường thẳng": "projectile_line",
    "Đạn 1 mục tiêu": "projectile_single",
    "Đường bay đi – về": "boomerang",
    "Tức thì dưới chân": "ground_instant",
    "Thiên thạch": "meteor",
}
PROC_PER = {"Mỗi đòn": "hit", "Mỗi lần trúng": "hit", "Mỗi loạt (tối đa 1 lần)": "volley_once"}
TARGET_GROUP = {"Đơn": "single", "Diện nhỏ": "small_aoe", "Diện lớn": "large_aoe", "Toàn màn": "screen"}
STRENGTH = {"Sát thương": "damage", "Tầm": "range", "Diện tích": "area", "An toàn": "safety"}
ELEMENT = {"Kim": "kim", "Mộc": "moc", "Thủy": "thuy", "Hỏa": "hoa", "Thổ": "tho"}
ALL_TARGETS = {"Tất cả", "Tất cả trên đường", "Tất cả trên đường bay"}
NONE_MARK = {"—", "-", "–"}


class Row:
    """Một dòng Excel: lấy giá trị theo tên cột, ghi nhớ ô vàng / ô trống."""

    def __init__(self, sheet_name, cells, headers, row):
        self.sheet = sheet_name
        self.cells = cells
        self.headers = headers
        self.row = row
        self.pending = []   # (trường JSON, địa chỉ ô, tiêu đề cột, giá trị)
        self.empty = []

    def addr(self, header):
        return f"{self.headers[header]}{self.row}"

    def raw(self, header, field=None, required=True):
        if header not in self.headers:
            raise ExcelError(f'Sheet "{self.sheet}": không thấy cột "{header}" ở hàng {HEADER_ROW}.')
        val, color = self.cells.get((self.row, self.headers[header]), (None, None))
        if field is not None:
            if color in YELLOW:
                self.pending.append((field, self.addr(header), header, val))
            if val is None and required:
                self.empty.append((field, self.addr(header), header))
        if val in NONE_MARK:
            return None
        return val

    def fail(self, header, val, allowed):
        raise ExcelError(
            f'Sheet "{self.sheet}", ô {self.addr(header)} (cột "{header}"): '
            f'không hiểu giá trị "{val}". Giá trị hợp lệ: {", ".join(allowed)}.'
        )

    def num(self, header, field):
        val = self.raw(header, field)
        if val is None or isinstance(val, (int, float)):
            return val
        self.fail(header, val, ["một con số", "—"])

    def pick(self, header, field, table, none_ok=True):
        val = self.raw(header, field)
        if val is None and none_ok:
            return None
        if val in table:
            return table[val]
        self.fail(header, val, list(table) + (["—"] if none_ok else []))

    def yes_no(self, header, field):
        val = self.raw(header, field)
        if val is None:
            return None
        if isinstance(val, str) and val.startswith("Có"):
            return True
        if isinstance(val, str) and val.startswith("Không"):
            return False
        self.fail(header, val, ["Có", "Không", "—"])

    def text(self, header, field):
        return self.raw(header, field)


def parse_name(raw_name):
    """'Gậy thần (Kim, Mộc, Thủy, Hỏa)' -> ('Gậy thần', ['kim','moc','thuy','hoa'])."""
    m = re.match(r"^(.*?)\s*\(([^)]*)\)\s*$", raw_name or "")
    if m:
        parts = [p.strip() for p in m.group(2).split(",")]
        if parts and all(p in ELEMENT for p in parts):
            return m.group(1), [ELEMENT[p] for p in parts]
    return raw_name, None


def parse_strengths(r, header, field):
    val = r.raw(header, field)
    if val is None:
        return [], None
    found = []
    for part in re.split(r",\s*", re.sub(r"\([^)]*\)", "", val)):
        part = part.strip()
        if not part:
            continue
        if part not in STRENGTH:
            r.fail(header, part, list(STRENGTH))
        found.append(STRENGTH[part])
    notes = re.findall(r"\(([^)]*)\)", val)
    return found, ("; ".join(notes) or None)


def hard_cc(r, header, field):
    val = r.raw(header, field)
    if val is None:
        return False, None
    if val.startswith("Không"):
        return False, None
    if val.startswith("Có"):
        m = re.search(r"\(([^)]*)\)", val)
        return True, (m.group(1) if m else None)
    r.fail(header, val, ["Có (…)", "Không"])


def max_targets(r, header, field):
    val = r.raw(header, field)
    if val is None or isinstance(val, (int, float)):
        return val
    if val in ALL_TARGETS:
        return "all"
    r.fail(header, val, ["một con số"] + sorted(ALL_TARGETS))


def projectile_speed(r, header, field):
    val = r.raw(header, field)
    if val is None or isinstance(val, (int, float)):
        return val
    if val == "Tức thì":
        return "instant"
    r.fail(header, val, ["một con số", "Tức thì", "—"])


def vfx_block(r, h_charge, h_burst, h_fade):
    return {
        "charge": r.text(h_charge, "vfxDesc.charge"),
        "burst": r.text(h_burst, "vfxDesc.burst"),
        "fade": r.text(h_fade, "vfxDesc.fade"),
    }


def finish(r, obj):
    if r.pending:
        obj["_pending"] = sorted({p[0] for p in r.pending})
    return obj


# ---------------------------------------------------------------- từng sheet

def convert_main(sheet, cells):
    headers, rows = read_table(cells, sheet)
    skills, rowinfo = [], []
    for row in rows:
        r = Row(sheet, cells, headers, row)
        sid = r.text("ID", "id").lower()
        name, elements = parse_name(r.text("Vũ khí", "name"))
        strengths, strengths_note = parse_strengths(r, "Mặt mạnh (tối đa 2 trong 4)", "balance.strengths")
        cc, cc_note = hard_cc(r, "Khống chế cứng", "balance.hardCC")
        aim = r.text("aimType", "aimType")
        if aim not in AIM:
            r.fail("aimType", aim, sorted(AIM))
        skill = {
            "id": sid,
            "class": r.pick("Nghề", "class", CLASS, none_ok=False),
            "slot": "main",
            "name": name,
            "forElements": elements,
            "desc": r.text("Mô tả cơ chế", "desc"),
            "aimType": aim,
            "autoAimDesc": r.text("Cách tự nhắm", "autoAimDesc"),
            "homing": bool(r.yes_no("Đạn bám mục tiêu", "homing")),
            "shape": {
                "type": r.pick("Hình vùng", "shape.type", SHAPE),
                "angle": r.num("Góc nón (độ)", "shape.angle"),
                "width": r.num("Rộng đường (m)", "shape.width"),
            },
            "range": r.num("Tầm (m)", "range"),
            "castTime": r.num("Cast (s)", "castTime"),
            "moveWhileCasting": bool(r.yes_no("Di chuyển khi cast", "moveWhileCasting")),
            "attackSpeed": r.num("Tốc đánh (lần/s)", "attackSpeed"),
            "hitsPerAttack": r.num("Số đòn mỗi lần", "hitsPerAttack"),
            "hitsPerTarget": r.num("Số đòn trúng 1 mục tiêu", "hitsPerTarget"),
            "maxTargets": max_targets(r, "Số mục tiêu tối đa mỗi đòn", "maxTargets"),
            "projectileSpeed": projectile_speed(r, "Tốc độ đạn (m/s)", "projectileSpeed"),
            "damageType": r.pick("Loại sát thương", "damageType", DAMAGE_TYPE),
            "damageCoef": r.num("Hệ số sát thương mỗi đòn (% công)", "damageCoef"),
            "elementProcChance": r.num("Tỷ lệ kích hoạt hiệu ứng hành", "elementProcChance"),
            "elementProcPer": r.pick("Kích hoạt hiệu ứng theo", "elementProcPer", PROC_PER),
            "elementVariantDesc": r.text("Khác biệt theo hành", "elementVariantDesc"),
            "animDesc": r.text("Animation (mô tả động tác)", "animDesc"),
            "vfxId": f"{sid}_attack",
            "timing": None,
            "vfxDesc": vfx_block(r, "VFX – Tụ lực", "VFX – Bùng nổ", "VFX – Tan biến"),
            "balance": {
                "dpsSingle": r.num("DPS đơn mục tiêu (% công/s)", "balance.dpsSingle"),
                "targetGroup": r.pick("Nhóm mục tiêu", "balance.targetGroup", TARGET_GROUP),
                "hardCC": cc,
                "hardCCDesc": cc_note,
                "strengths": strengths,
                "strengthsNote": strengths_note,
            },
        }
        skills.append(finish(r, skill))
        rowinfo.append((sid, name, r))
    return skills, rowinfo


def target_rule(r, header, field):
    val = r.raw(header, field)
    if val is None:
        return None
    if val == "Có":
        return True
    if val == "Không":
        return False
    return val


def convert_sub(sheet, cells):
    headers, rows = read_table(cells, sheet)
    skills, rowinfo = [], []
    for row in rows:
        r = Row(sheet, cells, headers, row)
        sid = r.text("ID", "id").lower()
        name, elements = parse_name(r.text("Vũ khí", "name"))
        strengths, strengths_note = parse_strengths(r, "Mặt mạnh (tối đa 2 trong 4)", "balance.strengths")
        cc, cc_note = hard_cc(r, "Khống chế cứng", "balance.hardCC")
        aim = r.text("aimType", "aimType")
        if aim not in AIM:
            r.fail("aimType", aim, sorted(AIM))
        skill = {
            "id": sid,
            "class": r.pick("Nghề", "class", CLASS, none_ok=False),
            "slot": "sub",
            "name": name,
            "forElements": elements,
            "desc": r.text("Mô tả cơ chế", "desc"),
            "aimType": aim,
            "autoAimDesc": r.text("Cách tự nhắm", "autoAimDesc"),
            "cooldown": r.num("Hồi chiêu (s)", "cooldown"),
            "castTime": r.num("Cast (s)", "castTime"),
            "range": r.num("Tầm (m)", "range"),
            "radius": r.num("Bán kính tác dụng (m)", "radius"),
            "triggerRadius": r.num("Bán kính kích hoạt (m)", "triggerRadius"),
            "duration": r.num("Thời gian tác dụng (s)", "duration"),
            "damageCoef": r.num("Hệ số sát thương mỗi đòn (% công)", "damageCoef"),
            "hits": r.num("Số đòn", "hits"),
            "damageType": r.pick("Loại sát thương", "damageType", DAMAGE_TYPE),
            "elementProcChance": r.num("Tỷ lệ kích hoạt hiệu ứng hành", "elementProcChance"),
            "buffDesc": r.text("Buff / debuff đi kèm", "buffDesc"),
            "buffValue": r.num("Giá trị buff / debuff", "buffValue"),
            "onElite": target_rule(r, "Tác dụng lên tinh anh", "onElite"),
            "onBoss": target_rule(r, "Tác dụng lên boss", "onBoss"),
            "maxActive": r.num("Tối đa cùng lúc", "maxActive"),
            "mpCost": {
                "tu_khi": r.num("MP tốn – Tụ Khí", "mpCost.tu_khi"),
                "ngung_than": r.num("MP tốn – Ngưng Thần", "mpCost.ngung_than"),
                "hoa_dao": r.num("MP tốn – Hóa Đạo", "mpCost.hoa_dao"),
                "chan_tien": r.num("MP tốn – Chân Tiên", "mpCost.chan_tien"),
            },
            "animDesc": r.text("Animation (mô tả động tác)", "animDesc"),
            "vfxId": f"{sid}_skill",
            "timing": None,
            "vfxDesc": vfx_block(r, "VFX – Tụ lực", "VFX – Bùng nổ", "VFX – Tan biến"),
            "balance": {
                "mpCostBase": r.num("MP tốn (gốc, tại Tụ Khí)", "balance.mpCostBase"),
                "damagePerUse": r.num("Sát thương mỗi lần dùng (% công)", "balance.damagePerUse"),
                "mpPerSecond": r.num("MP/giây khi xả liên tục (gốc)", "balance.mpPerSecond"),
                "targetGroup": r.pick("Nhóm mục tiêu", "balance.targetGroup", TARGET_GROUP),
                "hardCC": cc,
                "hardCCDesc": cc_note,
                "strengths": strengths,
                "strengthsNote": strengths_note,
            },
        }
        skills.append(finish(r, skill))
        rowinfo.append((sid, name, r))
    return skills, rowinfo


def convert_effects(sheet, cells):
    headers, rows = read_table(cells, sheet)
    effects, rowinfo = {}, []
    for row in rows:
        r = Row(sheet, cells, headers, row)
        el = r.pick("Hành", "element", ELEMENT, none_ok=False)
        value = r.raw("Giá trị chính", "value")
        if isinstance(value, str):
            try:
                value = [float(x) for x in value.split("/")]
            except ValueError:
                r.fail("Giá trị chính", value, ["một con số", "các số cách nhau bằng /"])
        rule = r.raw("Boss, tinh anh: % thời gian còn lại", "eliteBoss")
        effect = {
            "element": el,
            "name": r.text("Tên hiệu ứng", "name"),
            "desc": r.text("Mô tả", "desc"),
            "value": value,
            "duration": r.num("Thời gian (s)", "duration"),
            "tickInterval": r.num("Chu kỳ tick (s)", "tickInterval"),
            "damageCoef": r.num("Sát thương mỗi tick / lần nổ (% công)", "damageCoef"),
            "radius": r.num("Bán kính (m)", "radius"),
            "damageType": r.pick("Loại sát thương", "damageType", DAMAGE_TYPE),
            "stackingDesc": r.text("Cộng dồn", "stackingDesc"),
            "immunityAfter": r.num("Miễn nhiễm sau khi hết (s)", "immunityAfter"),
            "eliteBossDurationMul": rule if isinstance(rule, (int, float)) else None,
            "eliteBossDesc": rule if isinstance(rule, str) else None,
            "vfxId": f"hieu_ung_{el}",
            "vfxDesc": r.text("VFX trên mục tiêu", "vfxDesc"),
            "iconDesc": r.text("Icon trạng thái", "iconDesc"),
        }
        effects[el] = finish(r, effect)
        rowinfo.append((el, effect["name"], r))
    return effects, rowinfo


def convert_passives(sheet, cells):
    headers, rows = read_table(cells, sheet)
    passives, rowinfo = {}, []
    for row in rows:
        r = Row(sheet, cells, headers, row)
        el = r.pick("Hành", "element", ELEMENT, none_ok=False)
        name = r.text("Tên nội tại", "name")
        desc = r.text("Mô tả", "desc")
        trig = r.text("Điều kiện kích hoạt", "triggerDesc")
        param = r.text("Thông số", "paramDesc")
        raw_val = r.raw("Giá trị", "value")
        cd = r.num("Hồi chiêu nội bộ (s)", "internalCd")
        icon = r.text("Icon", "iconDesc")
        p = {
            "element": el,
            "name": name,
            "desc": desc,
            "triggerDesc": trig,
            "paramDesc": param,
            "internalCd": cd,
            "iconDesc": icon,
        }
        if el == "kim":
            m = re.search(r"(\d+)", str(raw_val or ""))
            p["everyHits"] = int(m.group(1)) if m else 5
        elif el == "moc":
            p["healPct"] = float(raw_val)
            m = re.search(r"(\d+(?:\.\d+)?)s", f"{param} {desc}")
            p["interval"] = float(m.group(1)) if m else 2.0
        elif el == "thuy":
            p["bonusVsSlowed"] = float(raw_val)
        elif el == "hoa":
            p["atkPerStack"] = float(raw_val)
            m_st = re.search(r"tối đa\s*(\d+)", f"{param} {desc}")
            m_du = re.search(r"trong\s*(\d+(?:\.\d+)?)s", desc)
            p["maxStacks"] = int(m_st.group(1)) if m_st else 5
            p["duration"] = float(m_du.group(1)) if m_du else 5.0
        elif el == "tho":
            nums = [float(x) / 100.0 for x in re.findall(r"(\d+(?:\.\d+)?)%", str(raw_val or ""))]
            p["baseArmorPct"] = nums[0] if len(nums) > 0 else 0.1
            p["standArmorPct"] = nums[1] if len(nums) > 1 else 0.2
            m_s = re.search(r"(\d+(?:\.\d+)?)s", f"{trig} {desc}")
            p["standSec"] = float(m_s.group(1)) if m_s else 1.0
        passives[el] = finish(r, p)
        rowinfo.append((el, name, r))
    return passives, rowinfo


# ---------------------------------------------------------------- ghi file

def write_json(path, data, sheet):
    path.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "_note": f'TỰ SINH từ docs/BangSkill.xlsx, sheet "{sheet}". KHÔNG sửa tay: sửa Excel rồi chạy python tools\\excel_sang_json.py',
        "data": data,
    }
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def fmt(val):
    if val is None:
        return "(trống)"
    s = str(val).replace("|", "/").replace("\n", " ")
    return s if len(s) <= 60 else s[:57] + "..."


def write_report(sections):
    lines = [
        "# SỐ LIỆU CHƯA CHỐT TRONG BẢNG SKILL",
        "",
        "> TỰ SINH mỗi lần chạy `python tools\\excel_sang_json.py`. Không sửa tay file này.",
        "> **Ô vàng** = Claude điền nháp, chờ anh xác nhận. Duyệt xong ô nào thì bỏ màu vàng ô đó trong Excel rồi chạy lại công cụ.",
        "> **Ô trống** = chưa có số liệu, cần điền (ô ghi “—” là không áp dụng, không tính là trống).",
        "",
    ]
    total_y = total_e = 0
    summary = []
    for sheet, rowinfo in sections:
        ny = sum(len(r.pending) for _, _, r in rowinfo)
        ne = sum(len(r.empty) for _, _, r in rowinfo)
        total_y += ny
        total_e += ne
        summary.append(f"| {sheet} | {ny} | {ne} |")
    lines += ["## Tổng hợp", "", "| Sheet | Ô vàng chờ xác nhận | Ô trống |", "|---|---|---|"]
    lines += summary
    lines += [f"| **Tổng** | **{total_y}** | **{total_e}** |", ""]
    lines += [
        "## Thông tin chưa có cột trong Excel",
        "",
        "- `timing` (thời gian 3 nhịp VFX, mili giây) của mọi skill và hiệu ứng hành: đang để `null`, sẽ chốt ở việc 0.9 (đơn hàng VFX) rồi thêm cột vào Excel.",
        "- Các sheet Tuyệt chiêu, Nội tại, Ultimate, Đặc tính nghề, Thanh nộ chưa đổi sang JSON (GDD còn ⚠, làm khi tới giai đoạn cần).",
        "",
    ]

    for sheet, rowinfo in sections:
        lines += [f"## Sheet “{sheet}”", ""]
        empties = [(sid, name, e) for sid, name, r in rowinfo for e in r.empty]
        if empties:
            lines += ["### Ô trống cần điền", "", "| Ô | Dòng | Cột |", "|---|---|---|"]
            lines += [f"| {e[1]} | {sid} ({name}) | {e[2]} |" for sid, name, e in empties]
            lines.append("")
        else:
            lines += ["Không có ô trống.", ""]
        # gom ô vàng theo cột để dễ đọc
        by_col = {}
        for sid, name, r in rowinfo:
            for field, addr, header, val in r.pending:
                by_col.setdefault(header, []).append((addr, sid, val))
        if by_col:
            lines += ["### Ô vàng chờ xác nhận (gom theo cột)", "", "| Cột | Ô | Giá trị nháp |", "|---|---|---|"]
            for header, items in by_col.items():
                for addr, sid, val in items:
                    lines.append(f"| {header} | {addr} ({sid}) | {fmt(val)} |")
            lines.append("")
    OUT_REPORT.write_text("\n".join(lines), encoding="utf-8")
    return total_y, total_e


def main():
    if not EXCEL.exists():
        print(f"LỖI: không thấy file {EXCEL}")
        return 1
    try:
        sheets = load_workbook(EXCEL)
        for name in ("Vũ khí chính", "Vũ khí phụ", "Hiệu ứng hành", "Nội tại"):
            if name not in sheets:
                raise ExcelError(f'Không thấy sheet "{name}" trong file Excel.')
        main_skills, main_info = convert_main("Vũ khí chính", sheets["Vũ khí chính"])
        sub_skills, sub_info = convert_sub("Vũ khí phụ", sheets["Vũ khí phụ"])
        effects, eff_info = convert_effects("Hiệu ứng hành", sheets["Hiệu ứng hành"])
        passives, pas_info = convert_passives("Nội tại", sheets["Nội tại"])
    except ExcelError as e:
        print("LỖI:", e)
        print("Chưa ghi file nào. Sửa ô trên trong Excel, lưu lại rồi chạy lại.")
        return 1

    ids = [s["id"] for s in main_skills + sub_skills]
    dup = {i for i in ids if ids.count(i) > 1}
    if dup:
        print("LỖI: trùng ID:", ", ".join(sorted(dup)))
        return 1

    write_json(OUT_DATA / "skills" / "main_weapons.json", main_skills, "Vũ khí chính")
    write_json(OUT_DATA / "skills" / "sub_weapons.json", sub_skills, "Vũ khí phụ")
    write_json(OUT_DATA / "element_effects.json", effects, "Hiệu ứng hành")
    write_json(OUT_DATA / "passives.json", passives, "Nội tại")
    ny, ne = write_report([
        ("Vũ khí chính", main_info),
        ("Vũ khí phụ", sub_info),
        ("Hiệu ứng hành", eff_info),
        ("Nội tại", pas_info),
    ])
    print(f"XONG. Vũ khí chính: {len(main_skills)} · Vũ khí phụ: {len(sub_skills)} · Hiệu ứng hành: {len(effects)} · Nội tại: {len(passives)}")
    print(f"Ô vàng chờ xác nhận: {ny} · Ô trống: {ne} (chi tiết: docs/SoLieuChuaChot.md)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
