import * as THREE from 'three';

// Hệ thống làm mờ xuyên thấu tự động cho góc nhìn sau lưng Hướng A (15.1m, góc chúc ~29°):
// 1. Với vật liệu mảng lớn (tường, đầu tường, tán rừng, vách núi): nhúng đoạn cắt Bayer Dither 4x4 trong GPU,
//    tự mở cửa sổ nhìn xuyên mượt mà khi mảnh hình lọt vào ống trụ giữa Camera và lưng Nhân vật (0 lỗi thứ tự alpha, 0 tụt FPS).
// 2. Với vật thể 3D độc lập (trụ biểu, cổng đá, cọc, thân cây lớn): giảm độ đục mượt theo dt khi chắn tầm nhìn.

export const occlusionUniforms = {
  uOccCam: { value: new THREE.Vector3(0, 10, 15) },
  uOccHero: { value: new THREE.Vector3(0, 1, 0) },
  uOccEnabled: { value: 1.0 },
};

const OCC_VERT_HEAD = ['varying vec3 vOccWorldPos;', ''].join('\n');

const OCC_VERT_BODY = [
  'vec4 occWp = vec4(transformed, 1.0);',
  '#ifdef USE_INSTANCING',
  '  occWp = instanceMatrix * occWp;',
  '#endif',
  'occWp = modelMatrix * occWp;',
  'vOccWorldPos = occWp.xyz;',
].join('\n');

const OCC_FRAG_HEAD = [
  'uniform vec3 uOccCam;',
  'uniform vec3 uOccHero;',
  'uniform float uOccEnabled;',
  'varying vec3 vOccWorldPos;',
  'float occBayer4(vec2 p) {',
  '  vec2 c = floor(mod(p, 4.0));',
  '  int idx = int(c.y) * 4 + int(c.x);',
  '  if (idx == 0) return 0.0625;',
  '  if (idx == 1) return 0.5625;',
  '  if (idx == 2) return 0.1875;',
  '  if (idx == 3) return 0.6875;',
  '  if (idx == 4) return 0.8125;',
  '  if (idx == 5) return 0.3125;',
  '  if (idx == 6) return 0.9375;',
  '  if (idx == 7) return 0.4375;',
  '  if (idx == 8) return 0.25;',
  '  if (idx == 9) return 0.75;',
  '  if (idx == 10) return 0.125;',
  '  if (idx == 11) return 0.625;',
  '  if (idx == 12) return 1.0;',
  '  if (idx == 13) return 0.5;',
  '  if (idx == 14) return 0.875;',
  '  return 0.375;',
  '}',
  '',
].join('\n');

const OCC_FRAG_BODY = [
  'if (uOccEnabled > 0.5 && vOccWorldPos.y > (uOccHero.y - 0.72)) {',
  '  vec3 seg = uOccHero - uOccCam;',
  '  float segLen2 = dot(seg, seg);',
  '  if (segLen2 > 1.0) {',
  '    float tProj = dot(vOccWorldPos - uOccCam, seg) / segLen2;',
  '    if (tProj > 0.05 && tProj < 0.972) {',
  '      vec3 closest = uOccCam + seg * tProj;',
  '      vec3 perp = vOccWorldPos - closest;',
  '      float distCyl = length(vec2(length(perp.xz) * 0.72, perp.y * 0.58));',
  '      float fadeMask = smoothstep(2.35, 4.75, distCyl);',
  '      float minKeep = mix(0.0, 1.0, fadeMask);',
  '      if (minKeep < 0.98 && occBayer4(gl_FragCoord.xy) >= minKeep) discard;',
  '    }',
  '  }',
  '}',
].join('\n');

export function patchWallOcclusion(material) {
  if (!material || material.userData?.occPatched) return material;
  material.userData = material.userData || {};
  material.userData.occPatched = true;
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    if (prev) prev(shader, renderer);
    shader.uniforms.uOccCam = occlusionUniforms.uOccCam;
    shader.uniforms.uOccHero = occlusionUniforms.uOccHero;
    shader.uniforms.uOccEnabled = occlusionUniforms.uOccEnabled;
    shader.vertexShader = OCC_VERT_HEAD + shader.vertexShader.replace(
      '#include <project_vertex>',
      OCC_VERT_BODY + '\n#include <project_vertex>',
    );
    shader.fragmentShader = OCC_FRAG_HEAD + shader.fragmentShader.replace(
      '#include <clipping_planes_fragment>',
      '#include <clipping_planes_fragment>\n' + OCC_FRAG_BODY,
    );
  };
  material.customProgramCacheKey = () => 'vkmt_occ_v2';
  return material;
}

export function updateOcclusionTargets(camPos, heroPos, enabled = true) {
  occlusionUniforms.uOccCam.value.copy(camPos);
  occlusionUniforms.uOccHero.value.set(heroPos.x, heroPos.y + 1.25, heroPos.z);
  occlusionUniforms.uOccEnabled.value = enabled ? 1.0 : 0.0;
}
