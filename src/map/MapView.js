import * as THREE from 'three';
import { WALL } from './MazeGen.js';

// Dựng hình 3D cho map (sàn + tường khối module, GDD 11.3) và cung cấp:
// va chạm hình tròn với tường, kiểm tra tầm nhìn (tường chắn), đổi tọa độ.

function stoneTexture(base, size = 256, seed = 1) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, size, size);
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 1400; i++) {
    const v = Math.floor(rnd() * 60);
    g.fillStyle = `rgba(${v},${v * 0.8},${v * 0.6},0.18)`;
    g.fillRect(rnd() * size, rnd() * size, 2 + rnd() * 3, 2 + rnd() * 3);
  }
  g.strokeStyle = 'rgba(15,10,6,0.85)';
  g.lineWidth = 4;
  g.strokeRect(2, 2, size - 4, size - 4);
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(0, size / 2);
  g.lineTo(size, size / 2);
  g.moveTo(size / 2, 0);
  g.lineTo(size / 2, size / 2);
  g.moveTo(size / 4, size / 2);
  g.lineTo(size / 4, size);
  g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

export class MapView {
  constructor(scene, maze, layout) {
    this.maze = maze;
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

    // Sàn đá
    const floorTex = stoneTexture('#6e5a3e', 256, 7);
    floorTex.repeat.set(this.W / 2, this.H / 2);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(sizeX, sizeZ),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.95 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(sizeX / 2, 0, sizeZ / 2);
    floor.receiveShadow = true;
    this.group.add(floor);

    // Tường: 1 InstancedMesh cho toàn bộ ô tường (1 lần vẽ)
    let count = 0;
    for (let i = 0; i < maze.tiles.length; i++) if (maze.tiles[i] === WALL) count++;
    const wallTex = stoneTexture('#8f7f62', 128, 3);
    const geo = new THREE.BoxGeometry(this.ts, this.wallHeight, this.ts);
    const mat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.9 });
    const walls = new THREE.InstancedMesh(geo, mat, count);
    walls.castShadow = true;
    walls.receiveShadow = true;
    const m = new THREE.Matrix4();
    const col = new THREE.Color();
    let k = 0;
    const rnd = maze.rng;
    for (let tz = 0; tz < this.H; tz++)
      for (let tx = 0; tx < this.W; tx++) {
        if (maze.tiles[tz * this.W + tx] !== WALL) continue;
        m.makeTranslation((tx + 0.5) * this.ts, this.wallHeight / 2, (tz + 0.5) * this.ts);
        walls.setMatrixAt(k, m);
        const v = 0.85 + rnd.next() * 0.25;
        walls.setColorAt(k, col.setRGB(v, v * 0.97, v * 0.9));
        k++;
      }
    walls.instanceMatrix.needsUpdate = true;
    if (walls.instanceColor) walls.instanceColor.needsUpdate = true;
    this.group.add(walls);
    this.walls = walls;

    // Mặt trống đồng ở phòng xuất phát làm mốc
    this.addDrumMark(maze.startRoom.center, 3.2, '#d9a441');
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
    const mesh = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 48),
      new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.6, metalness: 0.2 }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.015, z);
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
    const [tx, tz] = this.tileAt(x, z);
    return this.isWallTile(tx, tz);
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

  dispose() {
    this.group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        if (o.material.map) o.material.map.dispose();
        o.material.dispose();
      }
    });
    this.group.removeFromParent();
  }
}
