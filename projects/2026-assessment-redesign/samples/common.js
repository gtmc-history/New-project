// 미감 견본 공용 모듈 — 시간 고정 렌더(?t=초), 결정적 난수, 캔버스 텍스처, 카메라 키프레임
import * as THREE from 'three';

export const DUR = 12; // 견본 한 사이클(초)

// ---------- 수학 ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const inv = (a, b, x) => clamp((x - a) / (b - a));
export const smooth = (t) => t * t * (3 - 2 * t);
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);
export const easeSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
// 구간 [a,b]에서 0→1 (이징 적용)
export const seg = (t, a, b, fn = ease) => fn(inv(a, b, t));
// 구간 진입 a~b 0→1, c~d 1→0
export const pulse = (t, a, b, c, d) => smooth(inv(a, b, t)) * (1 - smooth(inv(c, d, t)));

export function rng(seed = 1) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let r = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- 카메라 키프레임 (Catmull-Rom 위치 + 구간별 이징) ----------
// keys: [{t, pos:[x,y,z], look:[x,y,z], fov}]
export function cameraAt(keys, t) {
  if (t <= keys[0].t) return pack(keys[0]);
  if (t >= keys[keys.length - 1].t) return pack(keys[keys.length - 1]);
  let i = 0;
  while (t > keys[i + 1].t) i++;
  const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(keys.length - 1, i + 2)];
  const s = easeSine(inv(k1.t, k2.t, t));
  const cr = (a, b, c, d) => {
    const s2 = s * s, s3 = s2 * s;
    return 0.5 * (2 * b + (-a + c) * s + (2 * a - 5 * b + 4 * c - d) * s2 + (-a + 3 * b - 3 * c + d) * s3);
  };
  const v = (f) => [0, 1, 2].map((j) => cr(k0[f][j], k1[f][j], k2[f][j], k3[f][j]));
  return { pos: v('pos'), look: v('look'), fov: lerp(k1.fov, k2.fov, s) };
}
const pack = (k) => ({ pos: k.pos, look: k.look, fov: k.fov });
export function applyCamera(cam, c) {
  cam.position.set(...c.pos);
  cam.lookAt(...c.look);
  if (cam.fov !== c.fov) { cam.fov = c.fov; cam.updateProjectionMatrix(); }
}

// ---------- 캔버스 텍스처 ----------
export function canvasTex(w, h, draw, renderer) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (renderer) tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

// 종이 섬유 질감
export function paperGrain(g, w, h, base = '#f4efe4', seed = 7, amt = 0.05) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  const r = rng(seed);
  for (let i = 0; i < w * h * 0.004; i++) {
    const x = r() * w, y = r() * h, l = 2 + r() * 10, a = r() * Math.PI;
    g.strokeStyle = r() > 0.5 ? `rgba(120,100,70,${amt * r()})` : `rgba(255,255,255,${amt * 1.4 * r()})`;
    g.lineWidth = 0.6;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
}

// ---------- 평가계획서(재현·가상) ----------
// 문서는 6개 띠(band)로 나뉘며, 각 띠가 하나의 검사 항목 = 분해되는 데이터 조각
export const DOC_ROWS = [
  { k: '과목', v: '한국사 · 1학년', ok: true },
  { k: '성취기준', v: '[10한사01-02] 외 5개', ok: true },
  { k: '평가 방법', v: '지필 60% · 수행 40%', ok: true },
  { k: '수행평가 영역', v: '역사 탐구 보고서 · 토론', ok: true },
  { k: '채점 기준', v: '5개 급간 · 20 / 18 / 16 / 14 / 12', ok: true },
  { k: '반영 비율 합계', v: '95%', ok: false, note: '합계 100% 확인 필요' },
];
// 문서 텍스처: 위쪽 머리말(HEAD 비율) + 6개 띠
export const HEAD = 0.22;
export function drawDocument(g, w, h, opt = {}) {
  paperGrain(g, w, h, opt.paper || '#f6f1e6', 11, 0.06);
  const ink = opt.ink || '#1f2a3d';
  const serif = '"Noto Serif KR", serif', sans = 'Pretendard Variable, Pretendard, sans-serif';
  const m = w * 0.08;
  g.fillStyle = ink;
  g.font = `700 ${w * 0.052}px ${serif}`;
  g.textBaseline = 'middle';
  g.fillText('2026학년도 2학기 평가계획서', m, h * 0.075);
  g.font = `500 ${w * 0.026}px ${sans}`;
  g.globalAlpha = 0.55;
  g.fillText('재현 화면 · 가상 데이터', m, h * 0.13);
  g.globalAlpha = 1;
  g.fillRect(m, h * 0.17, w - 2 * m, Math.max(2, h * 0.003));
  const bh = (1 - HEAD) / DOC_ROWS.length;
  DOC_ROWS.forEach((r, i) => {
    const y0 = h * (HEAD + i * bh), y1 = y0 + h * bh;
    g.strokeStyle = 'rgba(31,42,61,0.25)'; g.lineWidth = 2;
    g.strokeRect(m, y0 + h * 0.008, w - 2 * m, h * bh - h * 0.016);
    g.fillStyle = 'rgba(31,42,61,0.06)';
    g.fillRect(m, y0 + h * 0.008, w * 0.28, h * bh - h * 0.016);
    g.fillStyle = ink;
    g.font = `600 ${w * 0.03}px ${sans}`;
    g.fillText(r.k, m + w * 0.03, (y0 + y1) / 2);
    g.font = `400 ${w * 0.032}px ${serif}`;
    g.fillText(r.v, m + w * 0.32, (y0 + y1) / 2);
  });
}

// 문서를 띠 메시들로 만든다 (UV를 띠 영역으로 잘라 같은 텍스처 공유)
export function makeDocStrips(tex, W, H, matFactory) {
  const head = bandMesh(tex, W, H, 1 - HEAD, 1, matFactory);
  head.userData.base = new THREE.Vector3(0, H / 2 - (H * HEAD) / 2, 0);
  const bh = (1 - HEAD) / DOC_ROWS.length;
  const strips = DOC_ROWS.map((r, i) => {
    const v1 = 1 - HEAD - i * bh, v0 = v1 - bh;
    const m = bandMesh(tex, W, H, v0, v1, matFactory);
    m.userData.base = new THREE.Vector3(0, -H / 2 + H * (v0 + v1) / 2, 0);
    m.userData.row = r; m.userData.i = i;
    return m;
  });
  return { head, strips };
}
function bandMesh(tex, W, H, v0, v1, matFactory) {
  const g = new THREE.BoxGeometry(W, H * (v1 - v0), 0.004);
  // 앞면(+z, group 4) UV를 띠 영역으로
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, v0 + uv.getY(i) * (v1 - v0));
  const front = matFactory(tex);
  const edge = matFactory(null);
  const mesh = new THREE.Mesh(g, [edge, edge, edge, edge, front, edge]);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}

// ---------- 시간 제어 ----------
// ?t=초 → 고정 렌더. window.__setTime(t) → 캡처용. 그 외 실시간 반복 재생.
export function runLoop(renderAt, dur = DUR) {
  const qs = new URLSearchParams(location.search);
  const fixed = qs.has('t') ? parseFloat(qs.get('t')) : null;
  window.__setTime = (t) => { renderAt(t); return true; };
  window.__ready = true;
  if (fixed !== null) { renderAt(fixed); return; }
  const t0 = performance.now();
  const tick = () => { renderAt(((performance.now() - t0) / 1000) % dur); requestAnimationFrame(tick); };
  tick();
}

export async function fontsReady() {
  await Promise.all([
    document.fonts.load('700 40px "Noto Serif KR"', '평가계획서 2026'),
    document.fonts.load('600 40px "Noto Serif KR"', '평가계획서 2026'),
    document.fonts.load('400 40px "Noto Serif KR"', '평가계획서 2026'),
    document.fonts.load('600 40px "Pretendard Variable"', '평가계획서 2026'),
  ]);
  await document.fonts.ready;
}

// 오버레이 텍스트 투명도/이동 적용
export function fade(el, a, dy = 0) {
  el.style.opacity = a.toFixed(3);
  el.style.transform = `translateY(${((1 - a) * dy).toFixed(2)}px)`;
}
