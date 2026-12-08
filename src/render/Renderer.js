import * as THREE from 'three';
import { applyLights, look } from './Look.js';

// Tạo WebGLRenderer, scene, ánh sáng nền và tự co giãn theo màn hình.
// antialias: tắt khi cảnh vẽ qua Bloom.js (ở đó đã khử răng cưa)
export function createRenderer(container, cfg, antialias = cfg.renderer.antialias) {
  const renderer = new THREE.WebGLRenderer({
    antialias,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cfg.renderer.maxPixelRatio));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const bg = new THREE.Color(look.maze.background);
  scene.background = bg;
  scene.fog = new THREE.Fog(bg, cfg.renderer.fogNear, cfg.renderer.fogFar);

  const ambient = new THREE.HemisphereLight();
  scene.add(ambient);

  const sun = new THREE.DirectionalLight();
  const [sx, sy, sz] = cfg.light.sunDirection;
  sun.position.set(sx, sy, sz).normalize().multiplyScalar(30);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const s = sun.shadow.camera;
  s.left = -18;
  s.right = 18;
  s.top = 18;
  s.bottom = -18;
  s.near = 1;
  s.far = 80;
  scene.add(sun);
  scene.add(sun.target);

  // Đèn viền: chiếu từ phía xa camera tới, không đổ bóng
  const rim = new THREE.DirectionalLight();
  rim.position.set(-1, 0.55, -1);
  scene.add(rim);
  const lights = { ambient, sun, rim };
  applyLights(lights, look.maze);

  const listeners = [];
  function resize() {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    for (const fn of listeners) fn(w, h);
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 200));

  return {
    renderer,
    scene,
    sun,
    lights,
    onResize(fn) {
      listeners.push(fn);
    },
    resize,
  };
}
