// 3D 정보 디자인 무대: 투명 캔버스(HTML 배경 위) + 그림자만 받는 배경면 + 문서 판
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
export { THREE };

export async function fonts() {
  await Promise.all(['200', '300', '400', '500', '600', '700', '800'].map(w => document.fonts.load(`${w} 40px "Pretendard Variable"`, '가나다 0123')));
  await Promise.all(['400', '600', '700'].map(w => document.fonts.load(`${w} 40px "Noto Serif KR"`, '가나다 0123')));
  await document.fonts.ready;
}
// 아트보드를 창 크기에 맞춤(캡처 시 1920×1080이면 1배)
export function fit() {
  const ab = document.querySelector('.ab'); const f = () => { const s = Math.min(innerWidth / 1920, innerHeight / 1080);
    ab.style.transform = `translate(${(innerWidth - 1920 * s) / 2}px, ${(innerHeight - 1080 * s) / 2}px) scale(${s})`; };
  f(); addEventListener('resize', f);
}

export function stage({ fov = 18, pos = [0, 0, 10], look = [0, 0, 0], shadowPlane = null, light = [-4, 6, 8], env = 0.35, exposure = 1.0, shadowSoft = 6 } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(2); renderer.setSize(1920, 1080, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = exposure;
  renderer.domElement.className = 'gl';
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = env;
  const camera = new THREE.PerspectiveCamera(fov, 1920 / 1080, 0.1, 200); camera.position.set(...pos); camera.lookAt(...look);
  scene.add(new THREE.HemisphereLight('#ffffff', '#c9c0b0', 1.1));
  const key = new THREE.DirectionalLight('#fff6ea', 2.2); key.position.set(...light); key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096); key.shadow.radius = shadowSoft; key.shadow.blurSamples = 24; key.shadow.bias = -0.0004;
  Object.assign(key.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 0.5, far: 60 });
  scene.add(key);
  if (shadowPlane) { // 그림자만 받는 면(배경은 HTML 종이)
    const p = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: shadowPlane.opacity ?? 0.16 }));
    p.receiveShadow = true; p.position.set(...(shadowPlane.pos || [0, 0, 0])); if (shadowPlane.rot) p.rotation.set(...shadowPlane.rot); scene.add(p);
  }
  return { renderer, scene, camera, key, render: () => renderer.render(scene, camera) };
}

export function canvasTex(wpx, hpx, draw, renderer, transparent = false) {
  const c = document.createElement('canvas'); c.width = wpx; c.height = hpx; const g = c.getContext('2d');
  if (transparent) g.clearRect(0, 0, wpx, hpx);
  const anchors = draw(g, wpx, hpx) || {};
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return { tex: t, anchors };
}
// 문서 판: 앞면 텍스처 + 얇은 두께, 둥근 모서리
export function docMesh(draw, { w = 2, ratio = 1.414, px = 1500, thick = 0.012, renderer, transparent = false, opacity = 1, edge = '#e4ddcf', radius = 0.006, unlit = false } = {}) {
  const h = w * ratio; const { tex, anchors } = canvasTex(px, Math.round(px * ratio), draw, renderer, transparent);
  const front = unlit ? new THREE.MeshBasicMaterial({ map: tex, transparent: transparent || opacity < 1, opacity, toneMapped: false })
    : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, transparent: transparent || opacity < 1, opacity });
  let mesh;
  if (transparent) { mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), front); }
  else {
    const side = new THREE.MeshStandardMaterial({ color: edge, roughness: 0.95, transparent: opacity < 1, opacity });
    mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, thick), [side, side, side, side, front, side]);
  }
  mesh.castShadow = !transparent; mesh.receiveShadow = false;
  mesh.userData = { w, h, anchors };
  return mesh;
}
// 판 위의 기준점(u,v) → 화면 좌표(px)
const _v = new THREE.Vector3();
export function screenOf(mesh, uv, camera, dz = 0.01) {
  const { w, h } = mesh.userData; _v.set((uv[0] - 0.5) * w, (0.5 - uv[1]) * h, dz); mesh.updateMatrixWorld(); _v.applyMatrix4(mesh.matrixWorld);
  _v.project(camera); return [(_v.x + 1) / 2 * 1920, (1 - _v.y) / 2 * 1080];
}
export function worldToScreen(p, camera) { _v.copy(p).project(camera); return [(_v.x + 1) / 2 * 1920, (1 - _v.y) / 2 * 1080]; }
export function rbox(w, h, d, r, mat) { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), mat); m.castShadow = true; m.receiveShadow = true; return m; }

// SVG 도우미
export function svg(el, tag, attrs) { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) n.setAttribute(k, attrs[k]); el.appendChild(n); return n; }
export function ready() { window.__setTime = () => true; window.__ready = true; }
