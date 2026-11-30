// Cinematic Editorial Documentary — 공용 렌더·재질·조형 모듈 (D-1, D-2, 이후 본편 공용)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as C from './common.js';

export const PAL = {
  ivory: '#efe8da', paper: '#f5efe2', charcoal: '#25272b', ink: '#22262d', wood: '#9c7448',
  teal: '#2a8f87', tealLight: '#5cc6bc', brass: '#c08a3e', amber: '#e08a2c', steel: '#9aa0a6',
};

// ---------- 렌더 파이프라인 ----------
export function createStudio({ bg = '#1d1e21', exposure = 1.0, dof = true, bloom = true, fov = 30 } = {}) {
  const W = innerWidth, H = innerHeight;
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(W, H);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  document.getElementById('stage').appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bg);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;
  const camera = new THREE.PerspectiveCamera(fov, W / H, 0.02, 120);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  let bokeh = null;
  if (dof) {
    bokeh = new BokehPass(scene, camera, { focus: 1.0, aperture: 0.0015, maxblur: 0.006 });
    composer.addPass(bokeh);
  }
  let bloomPass = null;
  if (bloom) {
    bloomPass = new UnrealBloomPass(new THREE.Vector2(W, H), 0.14, 0.5, 0.92);
    composer.addPass(bloomPass);
  }
  const grade = new ShaderPass(GradeShader);
  composer.addPass(grade);
  composer.addPass(new OutputPass());

  const focusV = new THREE.Vector3();
  return {
    renderer, scene, camera, composer, bokeh, bloomPass, grade,
    render(t, { focusAt, aperture, vignette = 0.32, warmth = 0.0 } = {}) {
      if (bokeh && focusAt) {
        focusV.set(...focusAt);
        bokeh.uniforms.focus.value = camera.position.distanceTo(focusV);
        if (aperture !== undefined) bokeh.uniforms.aperture.value = aperture;
      }
      grade.uniforms.uTime.value = t;
      grade.uniforms.uVignette.value = vignette;
      grade.uniforms.uWarm.value = warmth;
      composer.render();
    },
  };
}

// 비네팅·미세 색보정·필름 그레인(시간 고정에 결정적)
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVignette: { value: 0.32 }, uWarm: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uTime; uniform float uVignette; uniform float uWarm; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      vec2 d = vUv - 0.5; d.x *= 1.6;
      float v = smoothstep(0.95, 0.25, length(d));
      c.rgb *= mix(1.0 - uVignette, 1.0, v);
      c.rgb = mix(c.rgb, c.rgb * vec3(1.05, 1.0, 0.92), uWarm);
      float lum = dot(c.rgb, vec3(0.299,0.587,0.114));
      c.rgb = mix(vec3(lum), c.rgb, 0.94);            // 채도를 아주 조금 눌러 차분하게
      float g = h(vUv * vec2(1920.0,1080.0) + floor(uTime * 30.0)) - 0.5;
      c.rgb += g * 0.018;
      gl_FragColor = c;
    }`,
};

// ---------- 재질 ----------
const texCache = {};
export function woodTex(seed = 3, base = '#a37a4c', w = 1024, h = 512) {
  const k = 'wood' + seed + base;
  if (texCache[k]) return texCache[k];
  const t = C.canvasTex(w, h, (g) => {
    const r = C.rng(seed);
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 520; i++) {
      const y = r() * h, a = 0.03 + r() * 0.08;
      g.strokeStyle = r() > .55 ? `rgba(60,36,18,${a})` : `rgba(235,200,150,${a * .8})`;
      g.lineWidth = 0.4 + r() * 2.4; g.beginPath(); g.moveTo(0, y);
      const f = 0.002 + r() * 0.006, ph = r() * 9, amp = 2 + r() * 7;
      for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * f + ph) * amp);
      g.stroke();
    }
    for (let i = 0; i < 6; i++) { // 옹이 대신 은은한 결 뭉침
      const x = r() * w, y = r() * h; const gr = g.createRadialGradient(x, y, 1, x, y, 40 + r() * 60);
      gr.addColorStop(0, 'rgba(80,50,25,.10)'); gr.addColorStop(1, 'rgba(80,50,25,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return (texCache[k] = t);
}
export function roughTex(seed = 5, lo = 0.45, hi = 0.75, streak = false) {
  const k = 'r' + seed + lo + hi + streak; if (texCache[k]) return texCache[k];
  const t = C.canvasTex(256, 256, (g, w, h) => {
    const r = C.rng(seed); const v = (x) => Math.round(255 * x);
    g.fillStyle = `rgb(${v(lo)},${v(lo)},${v(lo)})`; g.fillRect(0, 0, w, h);
    for (let i = 0; i < (streak ? 900 : 2500); i++) {
      const c = v(lo + (hi - lo) * r()); g.fillStyle = `rgba(${c},${c},${c},.35)`;
      if (streak) g.fillRect(0, r() * h, w, 0.6 + r()); else g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3);
    }
  });
  t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return (texCache[k] = t);
}
export const M = {
  wood: (rep = [1, 1], seed = 3, base) => { const m = woodTex(seed, base).clone(); m.needsUpdate = true; m.repeat.set(...rep);
    return new THREE.MeshStandardMaterial({ map: m, roughness: 0.62, roughnessMap: roughTex(11, 0.5, 0.75), metalness: 0 }); },
  paper: (map = null, color = '#f4eee2') => new THREE.MeshStandardMaterial({ color: map ? '#ffffff' : color, map, roughness: 0.93, metalness: 0 }),
  charcoal: (c = '#2b2d31', r = 0.55) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0.05 }),
  plastic: (c, r = 0.45) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0 }),
  steel: (c = '#b9bec4', r = 0.32) => new THREE.MeshStandardMaterial({ color: c, roughness: r, roughnessMap: roughTex(7, r * 0.8, r * 1.3, true), metalness: 1 }),
  brass: (r = 0.3) => new THREE.MeshStandardMaterial({ color: '#c99a52', roughness: r, metalness: 1 }),
  glass: (opacity = 0.16, tint = '#dfeee9') => new THREE.MeshPhysicalMaterial({ color: tint, roughness: 0.04, metalness: 0, transparent: true, opacity,
    clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 2.2, depthWrite: false, side: THREE.DoubleSide }),
  frosted: (opacity = 0.42, tint = '#eef2ef') => new THREE.MeshPhysicalMaterial({ color: tint, roughness: 0.55, metalness: 0, transparent: true, opacity,
    envMapIntensity: 1.0, depthWrite: false, side: THREE.DoubleSide }),
  fabric: (c = '#8d8a83') => new THREE.MeshStandardMaterial({ color: c, roughness: 1, roughnessMap: roughTex(19, 0.85, 1.0), metalness: 0 }),
};

// ---------- 조형 도우미 ----------
export function rbox(w, h, d, r, mat, seg = 3) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2, h / 2, d / 2) * 0.999), mat);
  m.castShadow = true; m.receiveShadow = true; return m;
}
export function cyl(rt, rb, h, mat, seg = 32) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.castShadow = m.receiveShadow = true; return m;
}
// 부드러운 접촉 그림자(바닥에 깔리는 방사형 그늘)
let shadowTex = null;
export function contactShadow(w, d, opacity = 0.45) {
  if (!shadowTex) shadowTex = C.canvasTex(256, 256, (g, cw, ch) => {
    const gr = g.createRadialGradient(cw / 2, ch / 2, 0, cw / 2, ch / 2, cw / 2);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.45, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity, depthWrite: false, color: '#000' }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 1; return m;
}
// 종이 묶음: 하나의 둥근 상자 + 옆면에 낱장 결 + 윗면 인쇄면 + 위에 흐트러진 낱장
export function paperStack(n, w, d, topTex, seed = 1, tint = '#f3ede0') {
  const g = new THREE.Group(); const sheet = 0.0011, h = n * sheet;
  const edge = C.canvasTex(64, 256, (c, cw, ch) => { c.fillStyle = tint; c.fillRect(0, 0, cw, ch); const r = C.rng(seed);
    for (let y = 0; y < ch; y += 2 + Math.floor(r() * 2)) { c.fillStyle = `rgba(110,95,70,${0.08 + r() * 0.16})`; c.fillRect(0, y, cw, 1); } });
  edge.wrapS = edge.wrapT = THREE.RepeatWrapping; edge.repeat.set(4, Math.max(1, n / 60));
  const side = new THREE.MeshStandardMaterial({ color: '#fff', map: edge, roughness: 0.95 });
  const top = M.paper(topTex, tint);
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, top, side, side, side]);
  body.position.y = h / 2; body.castShadow = body.receiveShadow = true; g.add(body);
  const r = C.rng(seed + 9);
  for (let i = 0; i < 3; i++) { // 위에 살짝 어긋난 낱장
    const s = new THREE.Mesh(new THREE.BoxGeometry(w, sheet, d), [side, side, top, side, side, side]);
    s.position.set((r() - .5) * 0.012, h + sheet * (i + .5), (r() - .5) * 0.012); s.rotation.y = (r() - .5) * 0.07;
    s.castShadow = s.receiveShadow = true; g.add(s);
  }
  const cs = contactShadow(w * 1.25, d * 1.25, 0.35); cs.position.y = 0.0006; g.add(cs);
  g.userData.height = h + sheet * 3; return g;
}

// 캔버스 글자판(평면) — 타이포 판, 라벨
export function textPlane(w, h, draw, pxPerM = 1400, opt = {}) {
  const cw = Math.round(w * pxPerM), ch = Math.round(h * pxPerM);
  const tex = C.canvasTex(cw, ch, (g) => draw(g, cw, ch));
  const mat = opt.lit ? new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.9, depthWrite: false })
    : new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.renderOrder = 2; return m;
}
export const SERIF = `'Noto Serif KR', serif`, SANS = `'Pretendard Variable', Pretendard, sans-serif`;

// 점선(바닥 상감) — 실선/점선 연결
export function pathLine(points, { dashed = false, color = PAL.brass, width = 0.01, y = 0.002, dash = 0.06, gap = 0.05 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(p[0], y, p[1])));
  const len = curve.getLength();
  const grp = new THREE.Group(); const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1, toneMapped: false });
  const segs = [];
  if (!dashed) { segs.push([0, 1]); }
  else { for (let s = 0; s < len; s += dash + gap) segs.push([s / len, Math.min(1, (s + dash) / len)]); }
  segs.forEach(([a, b]) => {
    const pts = []; const n = Math.max(2, Math.ceil((b - a) * len / 0.03));
    for (let i = 0; i <= n; i++) pts.push(curve.getPointAt(a + (b - a) * i / n));
    const sub = new THREE.CatmullRomCurve3(pts);
    const m = new THREE.Mesh(new THREE.TubeGeometry(sub, Math.max(2, n), width / 2, 6, false), mat);
    m.userData.u = a; grp.add(m);
  });
  grp.userData = { curve, mat, len, segs: grp.children };
  // 그리기 진행도(0~1): 해당 구간까지만 보인다
  grp.userData.draw = (p) => grp.children.forEach(c => { c.visible = c.userData.u <= p; });
  return grp;
}

export { THREE, C };
