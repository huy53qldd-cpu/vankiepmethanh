import * as THREE from 'three';
import { WALL } from './MazeGen.js';
import { disposeTree } from '../render/disposeTree.js';
import { FireDecor, placeFire } from './FireDecor.js';
import { BiomeDecor, getLandmarkSpriteTex } from './BiomeDecor.js';
import { createTerrainSampler } from './TerrainHeight.js';
import { datMocXuatPhat } from './MocXuatPhat.js';
import { khongKhiCua } from '../render/khongKhi.js';
import { buildCanhRieng, capNhatGio } from './CanhRieng.js';
import { ThoiTiet } from './ThoiTiet.js';

// Dựng hình 3D cho map theo phong cách của map (themes.json) và cung cấp:
// va chạm hình tròn với tường, kiểm tra tầm nhìn (tường chắn), đổi tọa độ, cùng Cảnh quan & Cơ chế đặc trưng 10 Map (BiomeDecor).

export class MapView {
  constructor(scene, maze, layout, theme, mapDef = null) {
    this.maze = maze;
    this.mapDef = mapDef;
    this.biomeId = mapDef?.biome || maze?.biome || 'cuc_phuong';
    this.biome = this.biomeId;
    this.W = maze.W;
    this.H = maze.H;
    this.ts = maze.tileSize;
    this.wallHeight = layout.wallHeight;
    this.closedTiles = new Set(); // ô đang bị kết giới chắn (coi như tường)
    this.group = new THREE.Group();
    scene.add(this.group);

    const sizeX = this.W * this.ts;
    const sizeZ = this.H * this.ts;
    this.sizeX = sizeX;
    this.sizeZ = sizeZ;

    // Lưới độ cao địa hình 3D liên tục & pháp tuyến mặt dốc riêng cho từng thắng cảnh
    const sampler = createTerrainSampler(maze, this.biome);
    this.heightAt = sampler.heightAt;
    this.normalAt = sampler.normalAt;
    this.cutawayCrustY = sampler.cutawayCrustY;

    // Bản cũ lấy một số ngẫu nhiên cho mỗi ô tường; giữ nguyên để chỗ đứng của quái không đổi
    for (const t of maze.tiles) if (t === WALL) maze.rng.next();
    this.decor = new FireDecor({ map: this, height: this.wallHeight, theme, ...placeFire(this, theme) });
    this.group.add(this.decor.group);

    this.biome = new BiomeDecor(this, mapDef, theme);
    this.group.add(this.biome.group);
    datMocXuatPhat(this, mapDef);

    // Cảnh vật và thời tiết riêng của map (khong_khi.json)
    const kk = khongKhiCua(this.biomeId);
    if (kk) this.group.add(buildCanhRieng(this, kk, getLandmarkSpriteTex, this.biome.solidObstacles));
    if (kk?.thoiTiet) {
      this.thoiTiet = new ThoiTiet(kk.thoiTiet);
      this.group.add(this.thoiTiet.group);
    }

    // Mặt trống đồng ở phòng xuất phát làm mốc
    this.addDrumMark(maze.startRoom.center, 3.2, '#d9a441');
  }

  update(dt, game) {
    this.decor.update(dt, game);
    this.biome.update(dt, game);
    this.t = (this.t || 0) + dt;
    capNhatGio(this.t);
    this.thoiTiet?.update(dt, game.player.pos);
  }

  addDrumMark([x, z], radius, color) {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d');
    const m = 256;
    g.strokeStyle = color;
    g.fillStyle = color;
    g.globalAlpha = 0.75;
    g.beginPath();
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const r = i % 2 === 0 ? 60 : 18;
      g.lineTo(m + Math.cos(a) * r, m + Math.sin(a) * r);
    }
    g.closePath();
    g.fill();
    for (const r of [70, 95, 150, 175, 240]) {
      g.lineWidth = 4;
      g.beginPath();
      g.arc(m, m, r, 0, Math.PI * 2);
      g.stroke();
    }
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      g.beginPath();
      g.arc(m + Math.cos(a) * 122, m + Math.sin(a) * 122, 5, 0, Math.PI * 2);
      g.fill();
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.save();
      g.translate(m + Math.cos(a) * 208, m + Math.sin(a) * 208);
      g.rotate(a + Math.PI / 2);
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(-24, 6);
      g.lineTo(0, -6);
      g.lineTo(24, 6);
      g.moveTo(0, -6);
      g.lineTo(0, 16);
      g.stroke();
      g.restore();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const geo = new THREE.PlaneGeometry(radius * 2, radius * 2, 14, 14);
    geo.rotateX(-Math.PI / 2);
    const posAttr = geo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const lx = posAttr.getX(i);
      const lz = posAttr.getZ(i);
      const gy = this.heightAt ? this.heightAt(x + lx, z + lz) : 0;
      posAttr.setY(i, gy + 0.024);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        map: tex,
        transparent: true,
        alphaTest: 0.03,
        depthWrite: false,
        roughness: 0.6,
        metalness: 0.2,
      }),
    );
    mesh.position.set(x, 0, z);
    mesh.renderOrder = 2;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    return mesh;
  }

  tileAt(x, z) {
    return [Math.floor(x / this.ts), Math.floor(z / this.ts)];
  }

  isWallTile(tx, tz) {
    if (tx < 0 || tz < 0 || tx >= this.W || tz >= this.H) return true;
    const i = tz * this.W + tx;
    return this.maze.tiles[i] === WALL || this.closedTiles.has(i);
  }

  setClosed(tiles, closed) {
    for (const i of tiles) {
      if (closed) this.closedTiles.add(i);
      else this.closedTiles.delete(i);
    }
  }

  isWallAt(x, z) {
    return this.isWallTile(Math.floor(x / this.ts), Math.floor(z / this.ts));
  }

  // Đẩy hình tròn (tâm pos.x, pos.z, bán kính r) ra khỏi tường. Sửa trực tiếp pos.
  resolveCircle(pos, r) {
    const ts = this.ts;
    for (let pass = 0; pass < 2; pass++) {
      const x0 = Math.floor((pos.x - r) / ts);
      const x1 = Math.floor((pos.x + r) / ts);
      const z0 = Math.floor((pos.z - r) / ts);
      const z1 = Math.floor((pos.z + r) / ts);
      for (let tz = z0; tz <= z1; tz++)
        for (let tx = x0; tx <= x1; tx++) {
          if (!this.isWallTile(tx, tz)) continue;
          const minX = tx * ts;
          const minZ = tz * ts;
          const cx = Math.min(Math.max(pos.x, minX), minX + ts);
          const cz = Math.min(Math.max(pos.z, minZ), minZ + ts);
          let dx = pos.x - cx;
          let dz = pos.z - cz;
          const d2 = dx * dx + dz * dz;
          if (d2 >= r * r) continue;
          if (d2 > 1e-9) {
            const d = Math.sqrt(d2);
            const push = (r - d) / d;
            pos.x += dx * push;
            pos.z += dz * push;
          } else {
            // tâm nằm trong ô tường: đẩy ra cạnh gần nhất
            const left = pos.x - minX;
            const right = minX + ts - pos.x;
            const top = pos.z - minZ;
            const bottom = minZ + ts - pos.z;
            const mn = Math.min(left, right, top, bottom);
            if (mn === left) pos.x = minX - r;
            else if (mn === right) pos.x = minX + ts + r;
            else if (mn === top) pos.z = minZ - r;
            else pos.z = minZ + ts + r;
          }
        }
    }
  }

  // Như resolveCircle nhưng chống văng khỏi map: thân to bị hai vách ép mà tâm lọt vào ô tường thì
  // trả về chỗ đứng hợp lệ gần nhất (safe). Dùng cho quái, nhất là Cự Yêu và Đại Yêu.
  settleCircle(pos, r, safe) {
    this.resolveCircle(pos, r);
    if (!this.isWallAt(pos.x, pos.z)) {
      safe.x = pos.x;
      safe.z = pos.z;
    } else if (!this.isWallAt(safe.x, safe.z)) {
      pos.x = safe.x;
      pos.z = safe.z;
    } else {
      // Vừa sinh ra đã kẹt trong tường: đưa tới tâm ô đi được gần nhất
      const [tx, tz] = this.tileAt(pos.x, pos.z);
      let best = Infinity;
      for (let dz = -6; dz <= 6; dz++)
        for (let dx = -6; dx <= 6; dx++) {
          const d = dx * dx + dz * dz;
          if (d >= best || this.isWallTile(tx + dx, tz + dz)) continue;
          best = d;
          safe.x = (tx + dx + 0.5) * this.ts;
          safe.z = (tz + dz + 0.5) * this.ts;
        }
      if (best < Infinity) {
        pos.x = safe.x;
        pos.z = safe.z;
      }
    }
  }

  // Dời một điểm tới chỗ trống gần nhất mà người chơi đứng được: ngoài tường và ngoài vật cứng (nhà, thuyền, cột đá).
  // Quái đi xuyên vật cứng nên có thể chết bên trong; đồ, ấn triện rơi ở đó thì người chơi không với tới.
  clearSpot(pos, r) {
    const solids = this.biome?.solidObstacles || [];
    const free = (x, z) => !this.isWallAt(x, z) && !solids.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + r - 0.01);
    this.resolveCircle(pos, r);
    if (free(pos.x, pos.z)) return;
    for (let d = 0.4; d < 14; d += 0.4)
      for (let k = 0; k < 16; k++) {
        const x = pos.x + Math.cos((k / 16) * Math.PI * 2) * d;
        const z = pos.z + Math.sin((k / 16) * Math.PI * 2) * d;
        if (!free(x, z)) continue;
        pos.x = x;
        pos.z = z;
        this.resolveCircle(pos, r);
        return;
      }
  }

  // Có nhìn thẳng được từ a tới b không (tường chắn thì không) – GDD 9.2
  hasLineOfSight(ax, az, bx, bz) {
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    const steps = Math.ceil(len / (this.ts * 0.25));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (this.isWallAt(ax + dx * t, az + dz * t)) return false;
    }
    return true;
  }

  // Đi theo đường thẳng từ a theo hướng (dx,dz) tối đa dist mét, dừng trước tường.
  // Trả về quãng đường đi được.
  castRay(ax, az, dx, dz, dist) {
    const step = this.ts * 0.2;
    let d = 0;
    while (d < dist) {
      const nd = Math.min(dist, d + step);
      if (this.isWallAt(ax + dx * nd, az + dz * nd)) return d;
      d = nd;
    }
    return dist;
  }

  // Trả lại cả hình khối, vật liệu, ảnh và bộ xương (rễ đa) khi bỏ map (việc 3.1)
  dispose() {
    disposeTree(this.group);
    this.group.removeFromParent();
  }
}
