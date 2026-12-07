# GEMINI – PHIÊN 11

> Claude gửi file này cho Gemini trên web (skill `vfx-gemini`), cuộc trò chuyện MỚI, model 4 Neon. Phần dưới đường kẻ `=====` là nội dung gửi đi.

=====

Bạn là chuyên gia VFX real-time cho Three.js, chuyên hiệu ứng game trên điện thoại.

Dự án: game nhập vai web 3D tiên hiệp Việt "Vạn Kiếp Mê Thành". Three.js 0.187, Vite, JavaScript ES modules. Chơi trên điện thoại màn hình ngang; máy kiểm tra chuẩn iPhone 13 Pro Max, Safari.
Camera CỐ ĐỊNH, không xoay: nằm phía +X +Z của nhân vật (yaw 45°), nhìn xuống 55°, cách 18 m, fov 40; tức camera nhìn về hướng −X −Z. Nhân vật cao 1,7 m chỉ chiếm khoảng 1/7 chiều cao màn hình, nên chi tiết mảnh dưới 4 cm gần như không thấy.
Nền map thật là gạch nâu vàng khoảng 0x7a5730, sáng vừa: hiệu ứng AdditiveBlending màu vàng / nâu nhạt dễ chìm vào nền, cần lõi sáng hơn hoặc thêm lớp tối NormalBlending lót dưới.

Vai trò của bạn: CHỈ làm hiệu ứng hình ảnh. Game logic do AI khác (Claude) làm. Hai bên nối với nhau qua "hợp đồng giao diện" bên dưới, phải tuân thủ tuyệt đối.

## QUY TẮC ĐỊNH DẠNG CODE (bắt buộc, sai là không dùng được)
- KHÔNG dùng dấu backtick (dấu huyền đơn) ở bất cứ đâu trong code, kể cả trong comment. Không dùng template literal.
- Shader viết bằng mảng chuỗi nháy đơn: ['dòng 1', 'dòng 2'].join('\n'). KHÔNG ghi dòng precision trong shader (Three.js tự thêm).
- Comment chỉ dùng //, không dùng /* */.

Nhiệm vụ là VIẾT MÃ NGUỒN (văn bản JavaScript / GLSL trong khối code), không tạo ảnh hay video.

## Việc của phiên 11: đánh thường đoản kiếm 3 nhịp (2 file)

1. src/vfx/effects/tt_dk_attack.js – SỬA file đang có (code hiện tại ở dưới): thành vệt chém CHÉO
2. src/vfx/effects/tt_dk_attack3.js – MỚI: vệt chém NGANG dồn toàn thân
Dùng lại khối _khoi/vet_chem.js, _khoi/toe_hat.js, _khoi/camera_facing.js, KHÔNG sửa các khối này.

Người chơi đánh liên tục: nhịp 1 → 2 → 3 → về 1. Ba nhát phải nhìn khác nhau rõ ràng từ camera cao 55°, ở bất kỳ hướng chém nào.
Màu theo ctx.palette như cũ. Trái / phải tính theo nhân vật.

## 1. tt_dk_attack – Nhịp 1 và 2, chém chéo từ trên xuống
- ctx: origin = chân người chơi (đứng yên), direction = hướng chém, angle = 60, range = radius = 2,5. Timing 60 / 120 / 200. Budget 40 / 100 / 250. Đánh 2 nhát mỗi giây.
- ctx.swing = -1 (nhịp 1): từ TRÁI TRÊN xuống PHẢI DƯỚI. ctx.swing = 1 (nhịp 2): từ PHẢI TRÊN xuống TRÁI DƯỚI.
- Đầu vệt bắt đầu cao khoảng 1,9 m, đi qua ngang ngực (khoảng 1 m) ở giữa, kết thúc thấp khoảng 0,2 m nhưng KHÔNG chui xuống đất. Độ dốc phải thấy rõ.
- Lưu ý khối vet_chem: mesh.rotation.z = tilt nhân dấu swing, nên tilt DƯƠNG làm đầu vệt thấp và cuối vệt cao (đang ngược). Muốn chém từ trên xuống phải dùng tilt ÂM (khoảng -0,6 đến -0,75). Cung chỉ 60° nên đầu cung lệch ngang khoảng radius * sin(30°) = 1,25 m. Được vẽ cung rộng hơn một chút (tới khoảng 80°) để đường chéo dài và rõ hơn.
- Tia lóe tụ lực đặt đúng đầu vệt trên cao. Hạt tóe văng theo chiều chém chéo xuống.
- Giữ độ sáng, dáng lưỡi liềm như bản cũ (đã được duyệt), chỉ đổi đường chém.

## 2. tt_dk_attack3 – Nhịp 3, dồn toàn thân chém ngang
- ctx: direction = hướng chém, angle = 75, range = radius = 2,5, swing = -1 (trái sang phải; vẫn phải đúng nếu swing = 1). Timing khoảng 75 / 140 / 260 (charge do game tính, có thể 40–80 ms). Budget 60 / 140 / 320. Khoảng 1,6 giây một lần.
- BÁM trong nhịp charge: ctx.origin (chân người chơi) còn thay đổi tới hết nhịp charge, rồi đứng yên. Đọc lại ctx.origin trong update() lúc charge và trong onPhase('burst'); vị trí vệt chém chốt ở lúc burst (tạo khối trong onPhase('burst'), hoặc đặt lại arc.mesh.position).
- Tụ lực: khí màu hành hút nhanh về phía lưỡi kiếm bên đầu vệt, một tia lóe sáng hơn nhịp thường.
- Bùng nổ: một vệt chém NGANG phẳng, cao ngang hông khoảng 0,95 m, tilt gần 0, dày và sáng hơn nhịp 1–2 khoảng 1,4 lần, lõi trắng sắc; lớp dư ảnh thứ hai chậm hơn một chút phía trong; vệt gió mờ mỏng sát đất theo cùng cung (NormalBlending hoặc additive nhẹ). Mép ngoài không vượt quá 2,7 m và góc vẽ không quá 85° để khớp vùng trúng đòn thật. Trả về { shake: 0.08 }.
- Tan biến: vệt mảnh dần từ đuôi lên đầu, tia kim văng theo chiều chém rồi rơi.
- Phải thấy ngay là đòn mạnh nhất của chuỗi, nhưng không che kín quái.

## Code hiện tại của src/vfx/effects/tt_dk_attack.js

```js
// Hiệu ứng đánh thường đoản kiếm (mặc định hành Kim, đổi màu tự động theo ctx.palette).
// Ghép từ khối vet_chem (vệt chém) + toe_hat (hạt kiếm khí rơi) + tia lóe tụ lực.

import * as THREE from 'three';
import { createVetChem } from './_khoi/vet_chem.js';
import { createToeHat } from './_khoi/toe_hat.js';
import { faceFixedCamera } from './_khoi/camera_facing.js';

function createGlintStarGeometry() {
  const geo = new THREE.BufferGeometry();
  const vertices = new Float32Array([
    -0.5, 0, 0,   0, 0.08, 0,   0.5, 0, 0,
    -0.5, 0, 0,   0.5, 0, 0,    0, -0.08, 0,
    0, -0.5, 0,   0.08, 0, 0,   0, 0.5, 0,
    0, -0.5, 0,   0, 0.5, 0,   -0.08, 0, 0,
  ]);
  geo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  return geo;
}

const sharedGlintGeo = createGlintStarGeometry();
const baseGlintMat = new THREE.MeshBasicMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  side: THREE.DoubleSide,
});

const SPARK_COUNT = { low: 14, mid: 32, high: 65 };

export default {
  id: 'tt_dk_attack',
  budget: { low: 40, mid: 100, high: 250 },

  create(ctx) {
    const {
      scene,
      quality = 'mid',
      palette,
      origin,
      direction,
      angle = 60,
      range = 2.5,
      radius = range,
      swing = 1,
      timing,
    } = ctx;

    const slashRadius = radius || range || 2.5;
    const slashHeight = 0.9;
    const dirSign = swing >= 0 ? 1 : -1;
    const yaw = Math.atan2(direction.x, direction.z);
    const halfAngleRad = THREE.MathUtils.degToRad(angle * 0.5);

    // 1. Lớp tụ lực: tia lóe sáng ở đầu mũi đoản kiếm, quay thẳng về camera cố định
    const glintMat = baseGlintMat.clone();
    glintMat.color.copy(palette.glow);
    const glintMesh = new THREE.Mesh(sharedGlintGeo, glintMat);
    const startTheta = yaw - halfAngleRad * dirSign;
    glintMesh.position.set(
      origin.x + Math.sin(startTheta) * (slashRadius * 0.42),
      origin.y + slashHeight + 0.05,
      origin.z + Math.cos(startTheta) * (slashRadius * 0.42)
    );
    faceFixedCamera(glintMesh, 0);
    glintMesh.scale.setScalar(0.01);
    scene.add(glintMesh);

    // 2. Lớp vệt chém chính (khối vet_chem)
    const mainArc = createVetChem(scene, {
      origin,
      direction,
      angle,
      radius: slashRadius,
      thickness: slashRadius * 0.44,
      swing: dirSign,
      height: slashHeight,
      tilt: 0.14,
      trailLength: 0.85,
      coreColor: palette.glow,
      edgeColor: palette.primary,
      trailColor: palette.secondary,
      quality,
    });

    // 3. Lớp viền kiếm khí phụ (mid/high) tăng độ sắc ở mép ngoài mà vẫn gọn khi đánh 2 đòn/giây
    let rimArc = null;
    if (quality !== 'low') {
      rimArc = createVetChem(scene, {
        origin,
        direction,
        angle: angle + 6,
        radius: slashRadius * 1.05,
        thickness: slashRadius * 0.18,
        swing: dirSign,
        height: slashHeight + 0.05,
        tilt: 0.08,
        trailLength: 0.72,
        coreColor: palette.primary,
        edgeColor: palette.secondary,
        trailColor: palette.dark,
        quality,
      });
    }

    let sparks = null;
    let currentPhase = 'charge';
    let elapsedMs = 0;

    return {
      update(dt, phase, tMs) {
        elapsedMs = typeof tMs === 'number' ? tMs : elapsedMs + dt * 1000;
        const p = phase || currentPhase;
        const chargeMs = Math.max(1, timing.charge || 60);
        const burstMs = Math.max(1, timing.burst || 120);
        const fadeMs = Math.max(1, timing.fade || 200);

        mainArc.update(dt);
        if (rimArc) rimArc.update(dt);
        if (sparks) sparks.update(dt);

        if (p === 'charge') {
          const u = THREE.MathUtils.clamp(elapsedMs / chargeMs, 0, 1);
          const ease = 1 - (1 - u) * (1 - u);
          glintMat.opacity = ease * 0.95;
          glintMesh.scale.setScalar(0.15 + ease * 0.75);
          glintMesh.rotation.z = u * 0.8 * dirSign;
        } else if (p === 'burst') {
          const u = THREE.MathUtils.clamp((elapsedMs - chargeMs) / burstMs, 0, 1);
          const sweep = 1 - Math.pow(1 - u, 3);

          glintMat.opacity = Math.max(0, 1 - u * 4) * 0.9;
          glintMesh.scale.setScalar(0.9 * (1 - u * 0.6));

          mainArc.setProgress(sweep);
          mainArc.setOpacity(0.95);
          if (rimArc) {
            rimArc.setProgress(Math.max(0, sweep - 0.05));
            rimArc.setOpacity(0.5);
          }
        } else if (p === 'fade') {
          const u = THREE.MathUtils.clamp((elapsedMs - chargeMs - burstMs) / fadeMs, 0, 1);
          const fadeOut = 1 - u * u;

          glintMat.opacity = 0;
          mainArc.setProgress(1);
          mainArc.setOpacity(0.95 * fadeOut);
          if (rimArc) {
            rimArc.setProgress(1);
            rimArc.setOpacity(0.5 * fadeOut);
          }
        }
      },

      onPhase(phase) {
        currentPhase = phase;
        if (phase === 'burst') {
          const sparkOrigin = new THREE.Vector3(
            origin.x + direction.x * (slashRadius * 0.62),
            origin.y + slashHeight,
            origin.z + direction.z * (slashRadius * 0.62)
          );
          const count = SPARK_COUNT[quality] ?? SPARK_COUNT.mid;
          const totalFadeSec = ((timing.burst || 120) + (timing.fade || 200)) / 1000;

          sparks = createToeHat(scene, {
            origin: sparkOrigin,
            direction,
            count,
            spreadAngle: angle * 0.9,
            verticalSpread: 30,
            speedMin: 1.6,
            speedMax: 4.2,
            gravity: 6.5,
            drag: 2.8,
            sizeMin: 0.06,
            sizeMax: 0.13,
            stretch: 2.2,
            lifeMin: totalFadeSec * 0.55,
            lifeMax: totalFadeSec * 0.95,
            coreColor: palette.glow,
            color: palette.primary,
            spawnRadius: 0.25,
          });
          return { shake: 0.03 };
        }
        return null;
      },

      isDone() {
        return false;
      },

      dispose() {
        glintMesh.removeFromParent();
        glintMat.dispose();
        mainArc.dispose();
        if (rimArc) rimArc.dispose();
        if (sparks) sparks.dispose();
      },
    };
  },
};
```

## Hợp đồng giao diện (GDD mục 11.5) – tuân thủ tuyệt đối

Mỗi hiệu ứng là 1 file src/vfx/effects/<vfxId>.js, xuất đúng dạng:

```js
export default {
  id: 'tt_dk_attack',                       // trùng tên file
  budget: { low: 40, mid: 100, high: 250 }, // số hạt tối đa theo mức đồ họa
  create(ctx) {
    // ctx = { scene, quality: 'low'|'mid'|'high', element, palette:{primary,secondary,glow,dark} (THREE.Color),
    //         warningColor, origin (Vector3), direction (Vector3 đã chuẩn hóa), targetPoint (Vector3),
    //         radius (m), timing:{charge,burst,fade} (ms), angle (độ), range (m), swing (1 | -1) }
    return {
      update(dt, phase, tMs) {},  // gọi mỗi khung hình; dt tính bằng GIÂY; tMs = ms từ lúc phát
      onPhase(phase) {},          // 'charge' | 'burst' | 'fade'; có thể trả về { shake: số 0..1 }
      isDone() { return false; },
      dispose() {}                // gỡ khỏi scene, giải phóng tài nguyên RIÊNG của lần phát này
    };
  }
};
```

Cách VfxManager (do Claude viết, bạn KHÔNG sửa) chạy hiệu ứng:
- Chỉ file nằm TRỰC TIẾP trong effects/ và tên không bắt đầu bằng _ mới là hiệu ứng. Khối dùng chung ở effects/_khoi/, hiệu ứng tự import './_khoi/...'. Shader dùng chung ở src/vfx/shaders/ (từ _khoi import '../../shaders/...', từ effects import '../shaders/...').
- Khi phát: gọi create(ctx), rồi onPhase('charge') ngay. Hết timing.charge gọi onPhase('burst'), hết charge + burst gọi onPhase('fade'), hết charge + burst + fade gọi dispose().
- Hiệu ứng BÁM: ctx.origin (vị trí chân, y = 0) thay đổi mỗi khung, đọc lại trong update(), không chép một lần lúc create(). Hiệu ứng không ghi BÁM thì ctx.origin đứng yên. Không bao giờ ghi đè vào ctx.origin / direction / targetPoint / palette.
- Không đủ ngân sách hạt thì hiệu ứng bị bỏ qua. Rung màn hình do VfxManager làm theo { shake } trả về.
- CHƯA có bloom. Để có cảm giác phát sáng, dùng AdditiveBlending, depthWrite: false, màu glow, lớp viền mờ.

Quy tắc:
- Không sửa file nào ngoài src/vfx/effects/ và src/vfx/shaders/. Không dùng thư viện ngoài Three.js (import * as THREE from 'three'). Không render target, không đọc lại khung hình, không PointLight.
- Chỉ vẽ, không đọc / ghi trạng thái game.
- Thời gian lấy từ ctx.timing, không viết cứng; phải ổn khi timing đổi ±50%. Tuổi thọ hạt suy ra từ timing, không hạt nào bị cắt ngang lúc dispose.
- KHÔNG dùng màu tím ở bất cứ hiệu ứng nào (tím dành riêng cho vùng cảnh báo của quái).
- Không vượt budget (tính tổng mọi hạt). Mức Thấp vẫn phải đẹp, chỉ bớt hạt và lớp phụ. Khối dùng chung nhận maxParticles và dùng đúng số đó, không tự chia lại theo quality. Mỗi hiệu ứng tối đa khoảng 8 draw call.
- Dùng lại geometry / material gốc giữa các lần phát (tạo 1 lần ở cấp module). Cần uniform riêng thì material.clone() và dispose bản clone đó. dispose() KHÔNG dispose đồ dùng chung. Không tạo object mới mỗi khung.
- Mỗi hiệu ứng đủ 3 nhịp (tụ lực, bùng nổ, tan biến), nhiều lớp (lõi, viền phát sáng, tia / hạt). Vào và ra nhịp phải chuyển mượt, không bật tắt đột ngột.
- Hạt phải có hình mềm (vẽ bằng shader hoặc alpha theo uv), không để lộ ô vuông hay cục lục giác.
- Hiệu ứng không được che kín nhân vật hay quái.
- GLSL: smoothstep luôn để edge0 < edge1; với AdditiveBlending (SrcAlpha, One) đừng nhân alpha vào màu thêm lần nữa; instanceColor chỉ có khi đã gọi setColorAt trước lần vẽ đầu; InstancedMesh đặt frustumCulled = false.

## Khối dùng chung đã có (dùng lại nếu hợp, KHÔNG viết lại, KHÔNG sửa)
- _khoi/camera_facing.js: CAMERA_YAW, CAMERA_PITCH, faceFixedCamera(obj, roll) – xoay mặt phẳng quay về camera cố định.
- _khoi/vet_chem.js: createVetChem(scene, { origin (tâm, mặt đất), direction, angle (độ), radius (bán kính ngoài, m), thickness (m), swing (1 | -1), height (độ cao Y, m), tilt (rad), trailLength (0.4..1.0), coreColor, edgeColor, trailColor, quality }) → { setProgress(0..1), setOpacity(0..1), setRadius(r, thickness), update(dt), dispose() }.
- _khoi/toe_hat.js: createToeHat(scene, { origin, direction, count, spreadAngle (độ), verticalSpread (độ), speedMin, speedMax, gravity, drag, sizeMin, sizeMax, stretch, lifeMin, lifeMax (giây), coreColor, color, spawnRadius }) → { update(dt), isFinished(), dispose() }. Tia sáng additive, sinh MỘT LẦN lúc tạo.
Tất cả khối trên xuất dạng named export.

## Khi xong, trả về
1. Code ĐẦY ĐỦ từng file (không rút gọn, không "..."), mỗi file trong MỘT khối code riêng, dòng ĐẦU TIÊN của khối là comment ghi đường dẫn, ví dụ // src/vfx/effects/ho_xam_vo.js. Code tự động tách theo dòng này. Khối code ví dụ / minh họa thì KHÔNG ghi đường dẫn.
2. Với mỗi hiệu ứng: mô tả ngắn từng lớp, số hạt ở 3 mức đồ họa. Với khối dùng chung: ghi rõ API (tham số, hàm trả về).
3. Chỗ nào chưa rõ thì liệt kê thành câu hỏi, không tự đoán.
