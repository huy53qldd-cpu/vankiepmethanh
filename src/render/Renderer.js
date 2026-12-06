import * as THREE from 'three';

// Tạo WebGLRenderer, scene, ánh sáng nền và tự co giãn theo màn hình.
export function createRenderer(container, cfg) {
  const renderer = new THREE.WebGLRenderer({
    antialias: cfg.renderer.antialias,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cfg.renderer.maxPixelRatio));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const bg = new THREE.Color(cfg.renderer.background);
  scene.background = bg;
  scene.fog = new THREE.Fog(bg, cfg.renderer.fogNear, cfg.renderer.fogFar);

  const ambient = new THREE.HemisphereLight(0xfff1d6, 0x3a2a1c, cfg.light.ambient);
  scene.add(ambient);

  const sun = new THREE.DirectionalLight(0xffe2b0, cfg.light.sun);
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
    onResize(fn) {
      listeners.push(fn);
    },
    resize,
  };
}
