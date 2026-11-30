// 본편 재생 엔진: 하나의 타임라인(3:40)을 웹 재생과 영상 추출이 함께 쓴다.
// ?t=초 → 그 시점 고정 렌더 / ?export=1 → 조작부 숨김·자동재생 끔 / window.__setTime(t) → 캡처용
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
export { THREE };

// ---------- 수학 ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const inv = (a, b, x) => clamp((x - a) / (b - a));
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);
export const easeSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
export const seg = (t, a, b, fn = ease) => fn(inv(a, b, t));
export const pulse = (t, a, b, c, d) => seg(t, a, b, easeSine) * (1 - seg(t, c, d, easeSine));

// ---------- DOM 도우미 ----------
export function el(tag, cls, html, parent) { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; if (parent) parent.appendChild(n); return n; }
export function svgEl(parent, tag, attrs = {}) { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) n.setAttribute(k, attrs[k]); parent.appendChild(n); return n; }
// 등장: 투명도 + 아래에서 위로(px)
export function show(n, a, dy = 12, dx = 0) { n.style.opacity = a.toFixed(3); n.style.transform = `translate(${((1 - a) * dx).toFixed(1)}px, ${((1 - a) * dy).toFixed(1)}px)`; n.style.visibility = a <= 0.001 ? 'hidden' : 'visible'; }
// 선 그리기(SVG path/line/polyline): 0~1
export function draw(n, p) { const d = n.getAttribute('d') || n.getAttribute('x2') + n.getAttribute('y2'); if (n._d !== d) { n._d = d; n._len = Math.max(1, n.getTotalLength ? n.getTotalLength() : 1000); n.style.strokeDasharray = `${n._len} ${n._len}`; }
  n.style.strokeDashoffset = (n._len * (1 - clamp(p))).toFixed(1); n.style.visibility = p <= 0.001 ? 'hidden' : 'visible'; }
export function countUp(n, v, p, fmt = (x) => Math.round(x).toString()) { n.textContent = fmt(v * easeOut(clamp(p))); }

// ---------- 화질 등급 ----------
// high: 데스크톱·영상 추출 / low: 휴대폰·태블릿(거친 포인터 또는 짧은 변 900px 미만). ?q=low|high 로 강제.
const _qs = new URLSearchParams(location.search);
const _mobile = _qs.get('q') === 'low' || (_qs.get('q') !== 'high' && !_qs.has('export') && (matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 900));
export const Q = _mobile
  ? { name: 'low', tex: 0.5, maxDpr: 1.0, shadowMap: 1024, shadowType: 'pcf', blur: 8, keep: 1 }
  : { name: 'high', tex: 1.0, maxDpr: 2.0, shadowMap: 2048, shadowType: 'vsm', blur: 20, keep: 2 };
export const NOGL = _qs.has('nogl');

// ---------- 3D 무대(렌더러 하나를 장면들이 나눠 씀) ----------
export const PX = 113.73; // fov 18°, 거리 30에서 z=0 평면의 1단위 = 113.73px
let renderer = null;
export function getRenderer() { return renderer; }
export function initRenderer(host) {
  if (NOGL) return null;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: Q.name === 'low' ? 'low-power' : 'default' });
  } catch (e) { renderer = null; return null; } // WebGL 미지원 → 2D 대체 화면
  renderer.setPixelRatio(1); renderer.setSize(1920, 1080, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = Q.shadowType === 'vsm' ? THREE.VSMShadowMap : THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.domElement.className = 'gl'; host.appendChild(renderer.domElement);
  return renderer;
}
// 실제 화면에 보이는 크기에 맞춘 그리기 해상도(1920×1080 아트보드 × 화면 배율 × 기기 픽셀 비율, 등급별 상한)
export function setRenderScale(scale) {
  if (!renderer) return; const exportMode = _qs.has('export');
  const pr = exportMode ? 1 : Math.max(0.5, Math.min(Q.maxDpr, scale * (devicePixelRatio || 1)));
  if (Math.abs(renderer.getPixelRatio() - pr) > 0.01) { renderer.setPixelRatio(pr); renderer.setSize(1920, 1080, false); }
}
// 장면 하나의 GPU 자원 해제(기하·재질·텍스처)
export function disposeScene(scene) {
  scene.traverse(o => { o.geometry && o.geometry.dispose();
    (Array.isArray(o.material) ? o.material : o.material ? [o.material] : []).forEach(m => { for (const k in m) { const v = m[k]; if (v && v.isTexture) v.dispose(); } m.dispose(); });
    if (o.isLight && o.shadow && o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; } });
}
let envTex = null;
export function makeScene({ fov = 18, pos = [0, 0, 30], look = [0, 0, 0], light = [-7, 9, 16], shadowPlane = { opacity: 0.14 }, shadowSoft = 10, env = 0.4, hemi = 1.1, key = 2.2 } = {}) {
  const scene = new THREE.Scene();
  if (!envTex && renderer) envTex = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex; scene.environmentIntensity = env;
  const camera = new THREE.PerspectiveCamera(fov, 1920 / 1080, 0.1, 200); camera.position.set(...pos); camera.lookAt(...look);
  scene.add(new THREE.HemisphereLight('#ffffff', '#c9c0b0', hemi));
  const k = new THREE.DirectionalLight('#fff6ea', key); k.position.set(...light); k.castShadow = true;
  k.shadow.mapSize.set(Q.shadowMap, Q.shadowMap); k.shadow.radius = Q.name === 'low' ? Math.min(shadowSoft, 4) : shadowSoft; k.shadow.blurSamples = Q.blur; k.shadow.bias = -0.0004;
  Object.assign(k.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 0.5, far: 70 }); scene.add(k);
  let plane = null;
  if (shadowPlane) { plane = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.ShadowMaterial({ opacity: shadowPlane.opacity ?? 0.14, depthWrite: false }));
    plane.receiveShadow = true; plane.position.set(...(shadowPlane.pos || [0, 0, 0])); if (shadowPlane.rot) plane.rotation.set(...shadowPlane.rot); scene.add(plane); }
  return { scene, camera, key: k, plane };
}
export const toU = (px, py) => [(px - 960) / PX, (540 - py) / PX];
const _v = new THREE.Vector3();
export function screenOf(mesh, uv, camera, dz = 0.01) { camera.updateMatrixWorld(); const { w, h } = mesh.userData; _v.set((uv[0] - 0.5) * w, (0.5 - uv[1]) * h, dz); mesh.updateWorldMatrix(true, false); _v.applyMatrix4(mesh.matrixWorld); _v.project(camera); return [(_v.x + 1) / 2 * 1920, (1 - _v.y) / 2 * 1080]; }
// 메시와 그 자식의 투명도
export function setOpacity(obj, a) { obj.traverse(o => { if (!o.material) return; (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
  if (m.userData.baseOpacity === undefined) m.userData.baseOpacity = m.opacity; m.transparent = true; m.opacity = m.userData.baseOpacity * a; m.depthWrite = a > 0.98 && m.userData.baseOpacity >= 1; });
  if (o.userData.cs0 === undefined) o.userData.cs0 = o.castShadow; o.castShadow = o.userData.cs0 && a > 0.9; o.visible = a > 0.002 || o.isLight; }); }

// ---------- 문서 판 ----------
export function canvasTex(wpx, hpx, drawFn) {
  wpx = Math.round(wpx * Q.tex); hpx = Math.round(hpx * Q.tex);
  const c = document.createElement('canvas'); c.width = wpx; c.height = hpx; const g = c.getContext('2d');
  const anchors = drawFn(g, wpx, hpx) || {};
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer ? Math.min(Q.name === 'low' ? 4 : 16, renderer.capabilities.getMaxAnisotropy()) : 1;
  return { tex: t, anchors, canvas: c };
}
export function docMesh(drawFn, { w = 2, ratio = 1.414, px = 1200, thick = 0.012, transparent = false, unlit = false, edge = '#e4ddcf' } = {}) {
  const h = w * ratio; const { tex, anchors, canvas } = canvasTex(px, Math.round(px * ratio), drawFn);
  const front = unlit ? new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, side: THREE.DoubleSide, depthWrite: false })
    : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92 });
  let mesh;
  if (transparent) mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), front);
  else { const side = new THREE.MeshStandardMaterial({ color: edge, roughness: 0.95 }); mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, thick), [side, side, side, side, front, side]); }
  mesh.castShadow = !transparent; mesh.userData = { w, h, anchors, tex, canvas };
  return mesh;
}

// ---------- 타임라인 ----------
export function createPlayer(opts) {
  const { scenes, subtitles, onScene, ab } = opts;
  const TOTAL = scenes[scenes.length - 1].end;
  const qs = new URLSearchParams(location.search);
  const exportMode = qs.has('export');
  const fixed = qs.has('t') ? parseFloat(qs.get('t')) : null;
  let t = fixed ?? 0, playing = !exportMode && fixed === null, last = performance.now(), cur = -1;
  const FADE = 0.7;
  function renderAt(time) {
    t = clamp(time, 0, TOTAL - 0.0001);
    let i = scenes.findIndex(s => t >= s.start && t < s.end); if (i < 0) i = scenes.length - 1;
    const s = scenes[i], lt = t - s.start, dur = s.end - s.start;
    if (!s.update) opts.ensure && opts.ensure(i);
    if (i !== cur) { opts.ensure && opts.ensure(i); scenes.forEach((x, k) => { x.root.style.display = k === i ? 'block' : 'none'; }); cur = i; onScene && onScene(i); opts.manage && opts.manage(i); }
    // 장면 사이: 종이 위로 잠깐 비우고 다시 채우는 편집 컷
    const a = (i === 0 ? 1 : seg(lt, 0, FADE, easeSine)) * (i === scenes.length - 1 ? 1 : 1 - seg(lt, dur - FADE, dur, easeSine));
    s.root.style.opacity = a.toFixed(3); if (renderer) renderer.domElement.style.opacity = a.toFixed(3);
    // 바탕색: 앞 장면 바탕에서 이 장면 바탕으로(시간 고정에 결정적)
    const prevBg = i > 0 ? scenes[i - 1].bg : s.bg; const k = i > 0 ? seg(lt, 0, FADE * 1.2, easeSine) : 1;
    ab.style.background = mixHex(prevBg, s.bg, k);
    s.update(lt, t);
    if (renderer && !lost) renderer.render(s.scene, s.camera);
    subtitles.update(t);
    window.dispatchEvent(new CustomEvent('timeupdate', { detail: { t, total: TOTAL, scene: i } }));
  }
  // 재생 시계: 벽시계 기준(프레임률이 낮아도 실제 재생 시간은 늘어나지 않고 프레임만 건너뜀).
  // 내레이션 음성이 있으면 음성의 currentTime이 기준 시계가 된다.
  let wall0 = 0, t0 = 0;
  const A = () => (opts.audio && opts.audio.dataset.ok === '1' && !exportMode && fixed === null) ? opts.audio : null; // 녹음 파일이 실제로 있을 때만
  const rebase = () => { wall0 = performance.now(); t0 = t; };
  let lost = false;
  if (renderer) {
    renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; playing = false; window.dispatchEvent(new CustomEvent('glstate', { detail: 'lost' })); window.dispatchEvent(new Event('playstate')); });
    renderer.domElement.addEventListener('webglcontextrestored', () => { lost = false; renderAt(t); window.dispatchEvent(new CustomEvent('glstate', { detail: 'restored' })); });
  }
  function loop(now) {
    if (document.hidden) { requestAnimationFrame(loop); return; }
    if (playing) {
      const audio = A(); let nt = audio && !audio.paused && audio.readyState >= 2 ? audio.currentTime : t0 + (now - wall0) / 1000;
      if (nt >= TOTAL) { playing = false; audio && audio.pause(); renderAt(TOTAL - 0.0001); } else renderAt(nt);
    }
    requestAnimationFrame(loop);
  }
  const syncAudio = () => { const audio = A(); if (!audio) return; if (Math.abs(audio.currentTime - t) > 0.05) audio.currentTime = t; if (playing) audio.play().catch(() => {}); else audio.pause(); };
  // 탭이 가려지면 멈춘다(돌아왔을 때 장면을 건너뛰지 않도록)
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) { playing = false; syncAudio(); window.dispatchEvent(new Event('playstate')); } });
  window.__setTime = (x) => { playing = false; syncAudio(); renderAt(x); return true; };
  // 일시정지 상태에서 장면으로 이동하면 빈 전환 프레임이 아니라 내용이 보이는 지점(시작 + 2초)에 선다
  const landing = (i) => scenes[i].start + (playing ? 0.0001 : Math.min(2.0, (scenes[i].end - scenes[i].start) / 4));
  return {
    TOTAL, exportMode, fixed, get t() { return t; }, get playing() { return playing; }, redraw() { renderAt(t); },
    start() { renderAt(t); rebase(); if (playing) syncAudio(); requestAnimationFrame(loop); window.__ready = true; },
    play() { if (t >= TOTAL - 0.05) renderAt(0); playing = true; rebase(); syncAudio(); },
    pause() { playing = false; syncAudio(); },
    toggle() { playing ? this.pause() : this.play(); },
    seek(x) { renderAt(x); rebase(); syncAudio(); }, scenes,
    sceneIndex() { return cur; },
    goScene(i) { this.seek(landing(i)); },
    next() { this.goScene(Math.min(scenes.length - 1, cur + 1)); },
    prev() { const s = scenes[cur]; const i = t - s.start > 2.5 ? cur : Math.max(0, cur - 1); this.goScene(i); },
  };
}

// ---------- 자막 ----------
export function createSubtitles(host, lines) { // lines: [start, end, text] (전역 초)
  const box = el('div', 'cc', '<span></span>', host); const span = box.firstChild; let on = true, lastTxt = null;
  return { set(v) { on = v; box.style.display = v ? '' : 'none'; }, get on() { return on; },
    update(t) { const L = lines.find(([a, b, , o]) => !(o && o.onScreen) && t >= a - 0.25 && t <= b + 0.25);
      const txt = L ? L[2] : ''; if (txt !== lastTxt) { span.textContent = txt; lastTxt = txt; }
      const a = L ? pulse(t, L[0] - 0.25, L[0] + 0.05, L[1] - 0.05, L[1] + 0.25) : 0; box.style.opacity = a.toFixed(3); } };
}

export function mixHex(a, b, k) { const p = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(lerp(v, B[i], k)).toString(16).padStart(2, '0')).join(''); }
