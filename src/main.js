import renderCfg from './data/render.json';
import { createRenderer } from './render/Renderer.js';
import { CameraRig } from './render/CameraRig.js';
import { buildTestScene } from './render/TestScene.js';
import { setupOrientationGuard } from './ui/OrientationGuard.js';
import { FpsCounter } from './ui/FpsCounter.js';

const container = document.getElementById('game');
const { renderer, scene, sun, onResize, resize } = createRenderer(container, renderCfg);

const rig = new CameraRig(renderCfg.camera);
onResize((w, h) => rig.setAspect(w, h));

const world = buildTestScene(scene);
rig.follow(world.hero);
sun.target.position.copy(world.hero.position);

const fps = new FpsCounter(document.getElementById('fps'));
const orientation = setupOrientationGuard(document.getElementById('rotate-overlay'), {
  onChange: () => resize(),
});

resize();

let last = performance.now();
function frame(now) {
  // Giới hạn dt để khi chuyển tab quay lại không bị nhảy cóc
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;

  if (!orientation.isPortrait()) {
    world.update(dt);
    rig.update(dt);
    renderer.render(scene, rig.camera);
    fps.update(dt);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Cho phép kiểm tra từ bảng điều khiển trình duyệt khi cần
window.__vkmt = { renderer, scene, camera: rig.camera };
