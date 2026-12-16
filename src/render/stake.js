import * as THREE from 'three';

// Cây Cọc Trấn Yểm (GDD 10, CotTruyen_50Map mục 3.2):
// - Lõi trong (tà thuật Cao Biền): đinh đồng đen pha sắt hàn bát giác cao ~2.85 m, mũ đinh cổ nở to,
//   thân rạn các khe nứt đỏ chu sa đập theo nhịp tim rồng bị nghẹt.
// - Lớp ngoài ("Trận đè lên trận" của tổ sư tông môn): vòng đai đồng vàng Đông Sơn khắc chim Lạc và
//   số thứ tự tầng (1..49), ghim 3 sợi xích đồng chéo xuống bệ đá.
// - Chân cọc biến đổi theo Ngũ Hành của tầng (Kim, Mộc, Thủy, Hỏa, Thổ).
// - Dải vân rồng dưới sàn: xám tro lạnh ngắt khi cọc còn cắm, bừng sáng vàng kim chảy vào cổng khi cọc vỡ.
// - Tầng 50: chỉ dựng bệ hố cọc trống rỗng (cọc thứ 50 là viên ngọc bội trên ngực nhân vật chính).

const ROMAN_TENS = ['', 'X', 'XX', 'XXX', 'XL', 'L'];
const ROMAN_ONES = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];

function toRoman(n) {
  const v = Math.max(1, Math.min(50, Math.floor(n || 1)));
  return ROMAN_TENS[Math.floor(v / 10)] + ROMAN_ONES[v % 10];
}

// Vẽ vòng đai đồng vàng Đông Sơn khắc chim Lạc và số thứ tự cọc (1..49)
function makeCollarTextures(mapIndex) {
  const w = 512;
  const h = 192;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');

  // Nền đồng cổ sẫm
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#6e4f20');
  bg.addColorStop(0.5, '#9d7432');
  bg.addColorStop(1, '#5d4118');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // Canvas cho kênh phát sáng (emissive) chỉ sáng các nét khắc chim Lạc, răng cưa và chữ số
  const ce = document.createElement('canvas');
  ce.width = w;
  ce.height = h;
  const ge = ce.getContext('2d');
  ge.fillStyle = '#000000';
  ge.fillRect(0, 0, w, h);

  const drawMotif = (ctx, stroke, fill) => {
    ctx.strokeStyle = stroke;
    ctx.fillStyle = fill;
    ctx.lineWidth = 3;

    // Viền răng cưa mặt trời Đông Sơn trên và dưới
    for (const y of [14, h - 14]) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    for (let i = 0; i < 32; i++) {
      const x = (i / 32) * w;
      ctx.beginPath();
      ctx.moveTo(x, 14);
      ctx.lineTo(x + 8, 30);
      ctx.lineTo(x + 16, 14);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(x, h - 14);
      ctx.lineTo(x + 8, h - 30);
      ctx.lineTo(x + 16, h - 14);
      ctx.closePath();
      ctx.fill();
    }

    // Vòng chấm đồng tâm nhỏ
    for (let i = 0; i < 40; i++) {
      const x = ((i + 0.5) / 40) * w;
      ctx.beginPath();
      ctx.arc(x, 40, 2.6, 0, Math.PI * 2);
      ctx.arc(x, h - 40, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Chim Lạc tung cánh hai bên mặt trước và mặt sau
    const drawLacBird = (cx, cy, dir) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(dir, 1);
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      // Mỏ dài + mào chim Lạc
      ctx.moveTo(34, -4);
      ctx.lineTo(14, -4);
      ctx.lineTo(4, -14);
      ctx.moveTo(14, -4);
      // Cánh vươn cao
      ctx.lineTo(-8, -26);
      ctx.lineTo(-22, -16);
      ctx.lineTo(-6, -2);
      // Đuôi xòe dài
      ctx.lineTo(-34, 8);
      ctx.lineTo(-24, 16);
      ctx.lineTo(-2, 4);
      ctx.lineTo(14, -4);
      ctx.stroke();
      ctx.restore();
    };

    const tagNum = String(Math.max(1, Math.min(49, mapIndex || 1))).padStart(2, '0');
    const roman = toRoman(mapIndex);

    // Hai bảng bài vị khắc số thứ tự cọc (mặt trước hướng camera và mặt đối diện)
    for (const cx of [w * 0.25, w * 0.75]) {
      drawLacBird(cx - 64, h * 0.5, 1);
      drawLacBird(cx + 64, h * 0.5, -1);

      ctx.lineWidth = 3;
      ctx.strokeRect(cx - 34, 52, 68, h - 104);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 32px Georgia, serif';
      ctx.fillText(tagNum, cx, h * 0.46);
      ctx.font = '700 15px Georgia, serif';
      ctx.fillText(roman, cx, h * 0.70);
    }
  };

  drawMotif(g, '#ffe39a', '#f5cb6e');
  drawMotif(ge, '#ffcf66', '#ffba42');

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;

  const emissiveMap = new THREE.CanvasTexture(ce);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;

  return { map, emissiveMap };
}

// Shader dải vân rồng dưới sàn: uAwake = 0 là vết mạch xám tro tắt ngấm,
// uAwake chạy từ 0 tới 1 khi cọc vỡ sẽ thắp sáng luồng long mạch vàng kim chảy từ tâm ra hai phía.
const VEIN_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}',
].join('\n');

const VEIN_FRAG = [
  'uniform float uTime;',
  'uniform float uAwake;',
  'uniform float uBeat;',
  'varying vec2 vUv;',
  'void main() {',
  '  float y = vUv.y;',
  '  float distCenter = abs(y - 0.5) * 2.0;',
  '  float wave1 = sin(y * 22.0 + sin(y * 9.0) * 1.4) * 0.14;',
  '  float wave2 = sin(y * 37.0 - 1.2) * 0.05;',
  '  float spineX = 0.5 + (wave1 + wave2) * smoothstep(0.03, 0.22, distCenter);',
  '  float dx = abs(vUv.x - spineX);',
  '  float mainVein = 1.0 - smoothstep(0.018, 0.085, dx);',
  '  float coreVein = 1.0 - smoothstep(0.005, 0.028, dx);',
  '  float branchWave = abs( fract(y * 9.0) - 0.5 ) * 2.0;',
  '  float branchDx = abs(dx - (1.0 - branchWave) * 0.22);',
  '  float branch = (1.0 - smoothstep(0.008, 0.038, branchDx)) * step(0.05, dx) * (1.0 - smoothstep(0.16, 0.30, dx));',
  '  float mask = clamp(mainVein + branch * 0.68, 0.0, 1.0);',
  '  float endFade = 1.0 - smoothstep(0.80, 1.0, distCenter);',
  '  mask *= endFade;',
  '  if (mask < 0.02) discard;',
  '  vec3 deadAsh = vec3(0.20, 0.21, 0.23);',
  '  vec3 faintEmber = vec3(0.55, 0.14, 0.06);',
  '  float chokedPulse = uBeat * (1.0 - smoothstep(0.0, 0.42, distCenter)) * (1.0 - uAwake);',
  '  vec3 dormantCol = mix(deadAsh, faintEmber, chokedPulse * 0.65 * coreVein);',
  '  float litFront = smoothstep(distCenter - 0.12, distCenter + 0.06, uAwake * 1.18);',
  '  float flow = 0.72 + 0.28 * sin(distCenter * 18.0 - uTime * 4.2);',
  '  vec3 goldEdge = vec3(0.86, 0.56, 0.14);',
  '  vec3 goldCore = vec3(1.0, 0.90, 0.52);',
  '  vec3 awakeCol = mix(goldEdge, goldCore, clamp(coreVein * flow + 0.2, 0.0, 1.0));',
  '  vec3 col = mix(dormantCol, awakeCol, litFront);',
  '  float alpha = mask * mix(0.58, 0.94, litFront);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

function makeDarkStakeMaterial(pulseUniform) {
  const mat = new THREE.MeshStandardMaterial({
    color: 0x241f23,
    roughness: 0.46,
    metalness: 0.58,
    emissive: 0x3a0b04,
    emissiveIntensity: 1.0,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uStakePulse = pulseUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vStakePos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvStakePos = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vStakePos;\nuniform float uStakePulse;')
      .replace(
        '#include <emissivemap_fragment>',
        [
          '#include <emissivemap_fragment>',
          'vec3 sp = vStakePos * 7.5;',
          'sp += 0.85 * sin(sp.yzx * 1.9);',
          'float seam = 1.0 - smoothstep(0.025, 0.115, abs(sin(sp.x + sp.y * 0.7) * cos(sp.z - sp.y * 0.85) + 0.22 * sin(sp.y * 2.4)));',
          'vec3 cinnabar = vec3(0.95, 0.18, 0.05);',
          'vec3 breakGold = vec3(1.0, 0.82, 0.34);',
          'float kGold = clamp((uStakePulse - 1.35) * 0.55, 0.0, 1.0);',
          'vec3 seamCol = mix(cinnabar, breakGold, kGold);',
          'totalEmissiveRadiance = seamCol * seam * (0.35 + uStakePulse * 1.65);',
        ].join('\n'),
      );
  };
  return mat;
}

// Dựng chân cọc biến đổi theo 5 hành (Kim, Mộc, Thủy, Hỏa, Thổ)
function buildElementBase(element) {
  const group = new THREE.Group();
  const animItems = [];

  if (element === 'kim') {
    // Gông đồng xanh gỉ và 4 mảnh mũi giáo, lưỡi qua cổ gãy cắm chéo quanh gốc
    const bronzePatina = new THREE.MeshStandardMaterial({ color: 0x3b6e63, roughness: 0.48, metalness: 0.62 });
    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0xd9c282,
      roughness: 0.32,
      metalness: 0.78,
      emissive: 0x423010,
      emissiveIntensity: 0.55,
    });
    const cangue = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.075, 8, 16), bronzePatina);
    cangue.rotation.x = Math.PI / 2;
    cangue.position.y = 0.24;
    cangue.castShadow = true;
    group.add(cangue);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.38;
      const spear = new THREE.Group();
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.62, 4), bladeMat);
      tip.scale.set(1.35, 1, 0.36);
      tip.position.y = 0.42;
      tip.castShadow = true;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.42, 6), bronzePatina);
      shaft.position.y = 0.12;
      spear.add(tip, shaft);
      spear.position.set(Math.cos(a) * 0.66, 0.04, Math.sin(a) * 0.66);
      spear.rotation.y = -a + Math.PI / 2;
      spear.rotation.x = 0.48;
      group.add(spear);
    }
  } else if (element === 'moc') {
    // Rễ cổ thụ hóa đá đen siết quanh chân cọc, rỉ các mấu nhựa xanh lục phát sáng
    const barkMat = new THREE.MeshStandardMaterial({ color: 0x1c241d, roughness: 0.85, flatShading: true });
    const sapMat = new THREE.MeshStandardMaterial({
      color: 0x5ff5a6,
      emissive: 0x28c776,
      emissiveIntensity: 1.35,
      roughness: 0.3,
    });
    for (let i = 0; i < 5; i++) {
      const a0 = (i / 5) * Math.PI * 2;
      const pts = [];
      for (let s = 0; s <= 6; s++) {
        const k = s / 6;
        const ang = a0 + k * 1.45;
        const rad = 0.92 * (1 - k * 0.58) + Math.sin(k * Math.PI) * 0.06;
        pts.push(new THREE.Vector3(Math.cos(ang) * rad, 0.03 + k * 0.96, Math.sin(ang) * rad));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const rootMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.068, 6, false), barkMat);
      rootMesh.castShadow = true;
      group.add(rootMesh);

      const nodePos = curve.getPoint(0.55);
      const sap = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), sapMat);
      sap.position.copy(nodePos);
      group.add(sap);
      animItems.push({ kind: 'sap', mesh: sap, phase: i * 1.3 });
    }
  } else if (element === 'thuy') {
    // Vũng nước đen đóng băng quanh chân cọc và hai tầng sương hàn xoay là là mặt đất
    const poolMat = new THREE.MeshStandardMaterial({
      color: 0x081520,
      roughness: 0.14,
      metalness: 0.65,
      emissive: 0x0a2942,
      emissiveIntensity: 0.6,
    });
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1.12, 28), poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.025;
    group.add(pool);

    const mistMat = new THREE.MeshBasicMaterial({
      color: 0x7fd4ff,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    for (let i = 0; i < 2; i++) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.46 + i * 0.24, 0.88 + i * 0.32, 24), mistMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.09 + i * 0.09;
      group.add(ring);
      animItems.push({ kind: 'mist', mesh: ring, speed: i === 0 ? 0.55 : -0.4 });
    }
  } else if (element === 'hoa') {
    // Xỉ đồng nóng chảy đông cứng nứt lửa đỏ quanh bệ cọc + tàn lửa lửng lơ
    const slagMat = new THREE.MeshStandardMaterial({
      color: 0x26110c,
      roughness: 0.72,
      emissive: 0xc83208,
      emissiveIntensity: 0.9,
      flatShading: true,
    });
    const emberMat = new THREE.MeshBasicMaterial({ color: 0xff9a38, transparent: true, opacity: 0.9 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.2;
      const crust = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24 + (i % 2) * 0.07, 0), slagMat);
      crust.scale.set(1.2, 0.65, 0.95);
      crust.position.set(Math.cos(a) * 0.64, 0.14, Math.sin(a) * 0.64);
      crust.rotation.set(0.2 * i, a, 0.15);
      crust.castShadow = true;
      group.add(crust);

      const ember = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), emberMat);
      ember.position.set(Math.cos(a + 0.3) * 0.55, 0.25 + (i % 3) * 0.22, Math.sin(a + 0.3) * 0.55);
      group.add(ember);
      animItems.push({ kind: 'ember', mesh: ember, baseX: ember.position.x, baseZ: ember.position.z, phase: i * 1.1 });
    }
  } else {
    // Hành Thổ (mặc định cho 'tho'): 4 tảng đá ong / nhũ đá nhọn trồi nghiêng kẹp chặt 4 mặt cọc
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x7c5430,
      roughness: 0.88,
      metalness: 0.08,
      emissive: 0x2a1808,
      emissiveIntensity: 0.35,
      flatShading: true,
    });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.95, 5), stoneMat);
      fang.position.set(Math.cos(a) * 0.68, 0.38, Math.sin(a) * 0.68);
      fang.rotation.y = -a + Math.PI / 2;
      fang.rotation.x = -0.36;
      fang.castShadow = true;
      group.add(fang);
    }
  }

  return { group, animItems };
}

export function makeStake({ mapIndex = 1, element = 'kim', faceDir = new THREE.Vector3(0, 0, 1), roomSpan = 20 } = {}) {
  const root = new THREE.Group();
  root.name = `coc_tran_yem_${mapIndex}`;

  const pulseUniform = { value: 0.35 };
  const veinUniforms = {
    uTime: { value: 0 },
    uAwake: { value: 0 },
    uBeat: { value: 0 },
  };

  // 1) Dải vân rồng dưới sàn chạy dọc phòng Boss xuyên qua tâm cọc
  const veinMat = new THREE.ShaderMaterial({
    vertexShader: VEIN_VERT,
    fragmentShader: VEIN_FRAG,
    uniforms: veinUniforms,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const veinMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.6, Math.max(15, roomSpan * 0.88)), veinMat);
  veinMesh.rotation.x = -Math.PI / 2;
  veinMesh.rotation.z = -Math.atan2(faceDir.x, faceDir.z);
  veinMesh.position.y = 0.02;
  veinMesh.renderOrder = 2;
  root.add(veinMesh);

  // 2) Bệ đá miệng huyệt bát giác (còn lại trên sàn sau khi cọc vỡ, và là thứ duy nhất ở tầng 50)
  const socketGroup = new THREE.Group();
  const socketStoneMat = new THREE.MeshStandardMaterial({ color: 0x2c2825, roughness: 0.82, metalness: 0.2, flatShading: true });
  const socketGoldMat = new THREE.MeshStandardMaterial({
    color: 0xc9963b,
    roughness: 0.38,
    metalness: 0.65,
    emissive: 0x8a5a14,
    emissiveIntensity: 0.45,
  });
  const outerRim = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 1.12, 0.14, 8), socketStoneMat);
  outerRim.position.y = 0.07;
  outerRim.receiveShadow = true;
  const innerRim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.055, 8, 16), socketGoldMat);
  innerRim.rotation.x = Math.PI / 2;
  innerRim.position.y = 0.14;
  const darkPit = new THREE.Mesh(
    new THREE.CircleGeometry(0.52, 16),
    new THREE.MeshBasicMaterial({ color: 0x090708 }),
  );
  darkPit.rotation.x = -Math.PI / 2;
  darkPit.position.y = 0.142;
  socketGroup.add(outerRim, innerRim, darkPit);
  root.add(socketGroup);

  const hasStake = mapIndex < 50;
  const nailGroup = new THREE.Group();
  const shardsGroup = new THREE.Group();
  shardsGroup.visible = false;

  const darkMat = makeDarkStakeMaterial(pulseUniform);
  const { map: collarMap, emissiveMap: collarEmissive } = makeCollarTextures(mapIndex);
  const collarMat = new THREE.MeshStandardMaterial({
    map: collarMap,
    emissiveMap: collarEmissive,
    emissive: new THREE.Color(0xffbe45),
    emissiveIntensity: 0.85,
    roughness: 0.34,
    metalness: 0.68,
  });
  const trimGoldMat = new THREE.MeshStandardMaterial({
    color: 0xdca84a,
    roughness: 0.34,
    metalness: 0.72,
    emissive: 0x6e440c,
    emissiveIntensity: 0.55,
  });
  const chainMat = new THREE.MeshStandardMaterial({
    color: 0xb88636,
    roughness: 0.42,
    metalness: 0.7,
    emissive: 0x452906,
    emissiveIntensity: 0.4,
  });

  const chains = [];
  const shards = [];
  let elemBase = { group: new THREE.Group(), animItems: [] };

  if (hasStake) {
    // 3) Thân đinh bát giác đồng đen Cao Biền (cao ~2.85 m, cắm hơi nghiêng 4.3 độ)
    const lowerShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.17, 1.35, 8), darkMat);
    lowerShaft.position.y = 0.62;
    lowerShaft.castShadow = true;

    const upperShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.31, 1.12, 8), darkMat);
    upperShaft.position.y = 1.82;
    upperShaft.castShadow = true;

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.22, 8), darkMat);
    neck.position.y = 2.46;
    neck.castShadow = true;

    // Mũ đinh cổ nở to + chóp búa đóng từ trời xuống
    const capFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.40, 0.26, 8), darkMat);
    capFlange.position.y = 2.68;
    capFlange.castShadow = true;

    const capCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.54, 0.14, 8), darkMat);
    capCrown.position.y = 2.86;
    capCrown.castShadow = true;

    // 4) Vòng đai vàng Đông Sơn ("Trận đè lên trận" của tổ sư) khóa ngang ngực cọc
    const collarCylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.415, 0.405, 0.48, 24, 1, true), collarMat);
    collarCylinder.position.y = 1.44;
    // Xoay mặt bài vị số thứ tự hướng về góc nhìn camera (+X, +Z)
    collarCylinder.rotation.y = Math.PI * 0.25;
    collarCylinder.castShadow = true;

    const collarTopRim = new THREE.Mesh(new THREE.TorusGeometry(0.415, 0.036, 8, 20), trimGoldMat);
    collarTopRim.rotation.x = Math.PI / 2;
    collarTopRim.position.y = 1.68;

    const collarBotRim = new THREE.Mesh(new THREE.TorusGeometry(0.405, 0.036, 8, 20), trimGoldMat);
    collarBotRim.rotation.x = Math.PI / 2;
    collarBotRim.position.y = 1.20;

    nailGroup.add(lowerShaft, upperShaft, neck, capFlange, capCrown, collarCylinder, collarTopRim, collarBotRim);
    nailGroup.rotation.z = -0.065;
    nailGroup.rotation.x = 0.04;

    // 5) Ba sợi xích đồng ghim chéo từ đai Đông Sơn xuống vành bệ đá
    const linkGeo = new THREE.TorusGeometry(0.055, 0.018, 6, 10);
    const pegGeo = new THREE.ConeGeometry(0.075, 0.26, 6);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + Math.PI * 0.25;
      const topPt = new THREE.Vector3(Math.cos(a) * 0.41, 1.24, Math.sin(a) * 0.41);
      const botPt = new THREE.Vector3(Math.cos(a) * 0.98, 0.14, Math.sin(a) * 0.98);
      const chainGroup = new THREE.Group();
      const links = 11;
      for (let k = 0; k < links; k++) {
        const u = (k + 0.5) / links;
        const pos = new THREE.Vector3().lerpVectors(topPt, botPt, u);
        const link = new THREE.Mesh(linkGeo, chainMat);
        link.position.copy(pos);
        link.lookAt(botPt);
        if (k % 2 === 1) link.rotateZ(Math.PI / 2);
        link.castShadow = true;
        chainGroup.add(link);
      }
      const peg = new THREE.Mesh(pegGeo, trimGoldMat);
      peg.position.copy(botPt);
      peg.rotation.x = Math.PI;
      socketGroup.add(peg);

      root.add(chainGroup);
      chains.push({
        group: chainGroup,
        dir: new THREE.Vector3(Math.cos(a), 0.35, Math.sin(a)).normalize(),
      });
    }

    // 6) Chân cọc theo Ngũ Hành của tầng
    elemBase = buildElementBase(element);
    root.add(elemBase.group);
    root.add(nailGroup);

    // 7) 8 mảnh vỡ đồng đen & mảnh đai vàng cho nhịp nổ tung ở giây 1.80
    const shardGeoDark = new THREE.DodecahedronGeometry(0.24, 0);
    const shardGeoGold = new THREE.BoxGeometry(0.22, 0.16, 0.08);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const isGold = i % 3 === 0;
      const m = new THREE.Mesh(isGold ? shardGeoGold : shardGeoDark, isGold ? trimGoldMat : darkMat);
      if (!isGold) m.scale.set(0.85, 1.45, 0.75);
      const startPos = new THREE.Vector3(Math.cos(a) * 0.22, 1.45 + (i % 4) * 0.48, Math.sin(a) * 0.22);
      const vel = new THREE.Vector3(Math.cos(a) * (2.6 + (i % 3) * 0.7), 2.2 + (i % 2) * 1.3, Math.sin(a) * (2.6 + (i % 3) * 0.7));
      const spin = new THREE.Vector3(3.5 - i, 4.2, -2.8 + i * 0.7);
      shardsGroup.add(m);
      shards.push({ mesh: m, startPos, vel, spin });
    }
    root.add(shardsGroup);
  }

  let clock = 0;
  let burstTriggered = false;

  function setClearedImmediate() {
    burstTriggered = true;
    nailGroup.visible = false;
    shardsGroup.visible = false;
    elemBase.group.visible = false;
    for (const c of chains) c.group.visible = false;
    veinUniforms.uAwake.value = 1;
    socketGoldMat.emissiveIntensity = 1.35;
    darkPit.material.color.setHex(0x3d2808);
  }

  function resetSealed() {
    burstTriggered = false;
    if (hasStake) {
      nailGroup.visible = true;
      nailGroup.position.set(0, 0, 0);
      nailGroup.rotation.set(0.04, 0, -0.065);
      elemBase.group.visible = true;
      elemBase.group.scale.set(1, 1, 1);
      shardsGroup.visible = false;
      for (const c of chains) {
        c.group.visible = true;
        c.group.position.set(0, 0, 0);
        c.group.rotation.set(0, 0, 0);
        c.group.scale.setScalar(1);
      }
    }
    veinUniforms.uAwake.value = hasStake ? 0 : 1;
    pulseUniform.value = 0.35;
    collarMat.emissiveIntensity = 0.85;
    socketGoldMat.emissiveIntensity = 0.45;
    darkPit.material.color.setHex(0x090708);
  }

  // breakT: null khi Boss còn sống; 0..2.6 khi đang diễn hoạt nhổ/phá cọc; >= 2.6 khi đã thông mạch.
  // Trả về true đúng một khung ở khoảnh khắc cọc nổ tung (1.80s) để BossRoom phát sóng chấn & rung camera.
  function update(dt, breakT = null) {
    clock += dt;
    veinUniforms.uTime.value = clock;

    if (!hasStake) {
      veinUniforms.uAwake.value = 1;
      socketGoldMat.emissiveIntensity = 0.9 + Math.sin(clock * 2.4) * 0.25;
      return false;
    }

    // Nhịp tim rồng hai nhịp (thình-thịch... nghỉ)
    const cycle = clock % 1.85;
    const beat1 = Math.exp(-((cycle - 0.18) ** 2) / 0.008);
    const beat2 = 0.72 * Math.exp(-((cycle - 0.44) ** 2) / 0.011);
    const beat = Math.min(1, beat1 + beat2);
    veinUniforms.uBeat.value = beat;

    // Chuyển động phụ ở chân cọc Ngũ Hành
    for (const item of elemBase.animItems) {
      if (item.kind === 'mist') {
        item.mesh.rotation.z += dt * item.speed;
      } else if (item.kind === 'ember') {
        const u = (clock * 0.8 + item.phase) % 1;
        item.mesh.position.y = 0.14 + u * 0.78;
        item.mesh.position.x = item.baseX + Math.sin(clock * 3 + item.phase) * 0.05;
        item.mesh.position.z = item.baseZ + Math.cos(clock * 2.7 + item.phase) * 0.05;
        item.mesh.scale.setScalar(1 - u * 0.65);
      } else if (item.kind === 'sap') {
        const s = 0.88 + 0.22 * Math.sin(clock * 3.2 + item.phase);
        item.mesh.scale.setScalar(s);
      }
    }

    if (breakT === null) {
      // Nhịp 1: Đang trấn yểm
      pulseUniform.value = 0.28 + beat * 0.85;
      collarMat.emissiveIntensity = 0.75 + (1 - beat) * 0.25;
      veinUniforms.uAwake.value = 0;
      return false;
    }

    if (breakT >= 2.6) {
      if (!burstTriggered) setClearedImmediate();
      socketGoldMat.emissiveIntensity = 1.15 + Math.sin(clock * 3.0) * 0.25;
      veinUniforms.uAwake.value = 1;
      return false;
    }

    // Nhịp 2: Diễn hoạt phá cọc trong 2.6 giây sau khi hạ Boss
    let justShattered = false;

    if (breakT < 0.65) {
      // 0.0s..0.65s: Đai vàng Đông Sơn rực sáng, cọc rung dữ dội, 3 xích đồng đứt văng ra ở 0.32s
      const k = breakT / 0.65;
      collarMat.emissiveIntensity = 1.0 + k * 2.8;
      pulseUniform.value = 0.8 + k * 1.4;
      const shake = (0.02 + k * 0.045) * Math.sin(breakT * 68);
      nailGroup.position.set(shake, k * 0.08, -shake * 0.7);

      if (breakT > 0.32) {
        const ck = (breakT - 0.32) / 0.33;
        for (const c of chains) {
          c.group.position.copy(c.dir).multiplyScalar(ck * 0.85);
          c.group.rotation.x = ck * 0.7;
          c.group.scale.setScalar(Math.max(0.01, 1 - ck * 0.85));
        }
      }
    } else if (breakT < 1.80) {
      // 0.65s..1.80s: Xích đã đứt hẳn, thân cọc đồng đen trồi bật ngược khỏi mặt đất 1.55 m, rạn ánh kim
      for (const c of chains) c.group.visible = false;
      const k = (breakT - 0.65) / 1.15;
      const easeOut = 1 - (1 - k) ** 2.4;
      const tremble = 0.035 * Math.sin(breakT * 82);
      nailGroup.position.set(tremble, 0.08 + easeOut * 1.52, -tremble);
      nailGroup.rotation.y = easeOut * 0.55;
      collarMat.emissiveIntensity = 3.8 + k * 1.6;
      pulseUniform.value = 2.2 + k * 1.8;
      elemBase.group.scale.y = Math.max(0.08, 1 - easeOut * 0.88);
      veinUniforms.uAwake.value = k * 0.25;
      socketGoldMat.emissiveIntensity = 0.6 + k * 0.8;
    } else {
      // 1.80s..2.60s: Thân cọc nổ vỡ thành 8 mảnh bay tản và tan biến, dải vân rồng bừng sáng vàng kim
      if (!burstTriggered) {
        burstTriggered = true;
        justShattered = true;
        nailGroup.visible = false;
        elemBase.group.visible = false;
        for (const c of chains) c.group.visible = false;
        shardsGroup.visible = true;
        darkPit.material.color.setHex(0x3d2808);
      }
      const st = breakT - 1.80;
      const sk = Math.min(1, st / 0.78);
      for (const s of shards) {
        s.mesh.position.copy(s.startPos).addScaledVector(s.vel, st);
        s.mesh.position.y -= 3.8 * st * st;
        s.mesh.rotation.set(s.spin.x * st, s.spin.y * st, s.spin.z * st);
        s.mesh.scale.setScalar(Math.max(0.001, (1 - sk) ** 1.3));
      }
      if (sk >= 1) shardsGroup.visible = false;
      veinUniforms.uAwake.value = 0.25 + 0.75 * Math.min(1, st / 0.68);
      socketGoldMat.emissiveIntensity = 1.4;
    }

    return justShattered;
  }

  return {
    root,
    hasStake,
    radius: 0.68,
    update,
    setClearedImmediate,
    resetSealed,
  };
}
