import * as THREE from 'three';
import { gach_lua as theme } from './data/themes.json';
import renderCfg from './data/render.json';
import { applyLights } from './render/Look.js';
import { loadHero, makeHero } from './render/hero.js';
import { loadRoomModels, placeRoomModel, roomModelNames } from './map/RoomModels.js';

// Trang duyệt model đồ vật và quái, không thuộc game. Địa chỉ: /xem-do-vat.html?mon=tru_bieu
// Trái: góc nhìn và ánh sáng trong game, có nhân vật đứng cạnh để so cỡ (kéo chuột để xoay). Phải: 4 phía, ánh sáng đều.
const bar = document.getElementById('bar');
const name = new URLSearchParams(location.search).get('mon') || roomModelNames[0];
for (const n of roomModelNames) bar.append(Object.assign(document.createElement('a'), { href: `?mon=${n}`, textContent: n }));
if (!roomModelNames.includes(name)) {
  bar.append('Chưa có model nào trong src/assets/do-vat/');
  throw new Error('Chưa có model để xem');
}
await Promise.all([loadRoomModels([name]), loadHero()]);

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.setScissorTest(true);
document.body.append(renderer.domElement);

function stage(background, ground) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(background);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 40).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: ground }));
  floor.receiveShadow = true;
  const lights = { ambient: new THREE.HemisphereLight(), sun: new THREE.DirectionalLight(), rim: new THREE.DirectionalLight() };
  lights.sun.position.set(...renderCfg.light.sunDirection).multiplyScalar(12);
  lights.sun.castShadow = true;
  Object.assign(lights.sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 });
  lights.sun.shadow.normalBias = 0.02;
  lights.rim.position.set(-1, 0.55, -1);
  scene.add(floor, ...Object.values(lights));
  return { scene, lights };
}
const game = stage(theme.background, '#4a3a30');
applyLights(game.lights, theme.colors);
const lamp = new THREE.PointLight(theme.light.color, theme.light.hero, 9, 1.4);
const plain = stage('#b9c3cf', '#a9a596');
applyLights(plain.lights, { sky: '#ffffff', earth: '#b8a890', ambient: 2.2, sunColor: '#ffffff', sun: 1.2, rimColor: '#ffffff', rim: 0.8 });

const model = placeRoomModel(name, [{ x: 0, z: 0 }], { emissive: '#3a3028' });
game.scene.add(model);
plain.scene.add(placeRoomModel(name, [{ x: 0, z: 0 }]));
const box = new THREE.Box3().setFromBufferAttribute(model.geometry.attributes.position);
const size = box.getSize(new THREE.Vector3());
const hero = makeHero();
hero.root.position.x = box.max.x + 0.8;
lamp.position.set(hero.root.position.x, 2.6, box.max.z + 1.4);
game.scene.add(hero.root, lamp);
hero.update(0.016, { run: 0, speed: 0 });
bar.append(`${name}: ${model.geometry.index.count / 3} mặt, rộng ${size.x.toFixed(2)} m, cao ${size.y.toFixed(2)} m, sâu ${size.z.toFixed(2)} m`);

const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
function view(scene, x, y, w, h, yaw, pitch, radius, at) {
  // Lùi đủ xa để thấy trọn cả vật theo chiều hẹp của khung
  cam.aspect = w / h;
  const half = Math.atan(Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * Math.min(1, cam.aspect));
  cam.position.setFromSphericalCoords(radius / Math.sin(half), Math.PI / 2 - pitch, yaw).add(at);
  cam.lookAt(at);
  cam.updateProjectionMatrix();
  renderer.setViewport(x, y, w, h);
  renderer.setScissor(x, y, w, h);
  renderer.render(scene, cam);
}
let yaw = 0.5;
let pitch = THREE.MathUtils.degToRad(renderCfg.camera.pitch);
function draw() {
  const [W, H] = [innerWidth, innerHeight];
  renderer.setSize(W, H);
  const mid = box.getCenter(new THREE.Vector3());
  const r = size.length() / 2;
  view(game.scene, 0, 0, W / 2, H, yaw, pitch, Math.max(r, 1.2) + 0.8, mid.clone().add(new THREE.Vector3(0.6, 0, 0)));
  // Trước, phải, sau, trái
  [0, 1, 2, 3].forEach((i) => view(plain.scene, W / 2 + ((i % 2) * W) / 4, i < 2 ? H / 2 : 0, W / 4, H / 2, (i * Math.PI) / 2, 0.08, r, mid));
}
addEventListener('resize', draw);
renderer.domElement.addEventListener('pointermove', (e) => {
  if (!e.buttons) return;
  yaw -= e.movementX * 0.01;
  pitch = THREE.MathUtils.clamp(pitch + e.movementY * 0.01, 0.02, 1.5);
  draw();
});
draw();
