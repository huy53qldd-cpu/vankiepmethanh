import renderCfg from './data/render.json';
import inputCfg from './data/input.json';
import playerCfg from './data/player.json';
import { createRenderer } from './render/Renderer.js';
import { CameraRig } from './render/CameraRig.js';
import { buildTestScene } from './render/TestScene.js';
import { setupOrientationGuard } from './ui/OrientationGuard.js';
import { FpsCounter } from './ui/FpsCounter.js';
import { Joystick } from './input/Joystick.js';
import { Keyboard } from './input/Keyboard.js';
import { Player } from './core/Player.js';

const container = document.getElementById('game');
const { renderer, scene, sun, onResize, resize } = createRenderer(container, renderCfg);

const rig = new CameraRig(renderCfg.camera);
onResize((w, h) => rig.setAspect(w, h));

const world = buildTestScene(scene);
rig.follow(world.hero);
const player = new Player(world.hero, playerCfg, world.parts);

const joystick = new Joystick(document.getElementById('controls'), inputCfg.joystick);
const keyboard = new Keyboard();
const moveInput = {
  get x() {
    return joystick.active ? joystick.x : keyboard.x;
  },
  get y() {
    return joystick.active ? joystick.y : keyboard.y;
  },
};

const fps = new FpsCounter(document.getElementById('fps'));
const orientation = setupOrientationGuard(document.getElementById('rotate-overlay'), {
  onChange: () => resize(),
});

const sunOffset = sun.position.clone();
resize();

let last = performance.now();
function frame(now) {
  // Giới hạn dt để khi chuyển tab quay lại không bị nhảy cóc
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;

  if (!orientation.isPortrait()) {
    world.update(dt);
    player.update(dt, moveInput, rig.camera);
    rig.update(dt);
    // Bóng đổ đi theo nhân vật
    sun.position.copy(world.hero.position).add(sunOffset);
    sun.target.position.copy(world.hero.position);
    renderer.render(scene, rig.camera);
    fps.update(dt);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Cho phép kiểm tra từ bảng điều khiển trình duyệt khi cần
window.__vkmt = { renderer, scene, camera: rig.camera, player, joystick };
