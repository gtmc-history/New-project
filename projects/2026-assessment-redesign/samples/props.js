// 교무실·문서·검사 구조 조형 (D-1, D-2 공용)
import { THREE, C, M, PAL, rbox, cyl, contactShadow, paperStack, textPlane, SERIF, SANS } from './studio.js';

// ---------- 평가계획서(재현·가상) — 학교 공문 양식: 결재란 + 표 ----------
export const ROWS = [
  { k: '과목 · 학년', v: '한국사 · 1학년' },
  { k: '성취기준', v: '[10한사01-02] 외 5개' },
  { k: '평가 방법', v: '지필 60%  ·  수행 40%' },
  { k: '수행평가 영역', v: '역사 탐구 보고서 · 토론' },
  { k: '채점 기준', v: '5개 급간 · 20/18/16/14/12' },
  { k: '반영 비율 합계', v: '95%', bad: true, fixed: '100%' },
];
export const HEAD = 0.27; // 머리말 비율
export function drawPlan(g, w, h, { emptyRows = false, fixed = false, rowOnly = -1 } = {}) {
  C.paperGrain(g, w, h, '#f6f1e5', 11, 0.05);
  const ink = '#23272e', m = w * 0.075;
  g.textBaseline = 'middle';
  if (rowOnly < 0) {
    g.fillStyle = ink; g.font = `700 ${w * 0.05}px ${SERIF}`;
    g.fillText('평가계획서', m, h * 0.075);
    g.font = `500 ${w * 0.024}px ${SANS}`; g.globalAlpha = .6;
    g.fillText('2026학년도 2학기 · 재현 화면 · 가상 데이터', m, h * 0.125); g.globalAlpha = 1;
    // 결재란
    const bx = w * 0.56, bw = (w - m - bx) / 4, by = h * 0.04, bh = h * 0.11;
    g.strokeStyle = 'rgba(35,39,46,.55)'; g.lineWidth = 2;
    ['담당', '부장', '교감', '교장'].forEach((s, i) => {
      g.strokeRect(bx + i * bw, by, bw, bh); g.beginPath(); g.moveTo(bx + i * bw, by + bh * 0.32); g.lineTo(bx + (i + 1) * bw, by + bh * 0.32); g.stroke();
      g.font = `500 ${w * 0.02}px ${SANS}`; g.fillStyle = ink; g.textAlign = 'center'; g.fillText(s, bx + (i + .5) * bw, by + bh * 0.17); g.textAlign = 'left';
    });
    g.fillStyle = ink; g.fillRect(m, h * 0.19, w - 2 * m, 3);
    g.font = `400 ${w * 0.019}px ${SANS}`; g.globalAlpha = .55;
    g.fillText('1. 평가 개요', m, h * 0.225); g.globalAlpha = 1;
  }
  const bh = (1 - HEAD) / ROWS.length;
  ROWS.forEach((r, i) => {
    if (rowOnly >= 0 && i !== rowOnly) return;
    const y0 = rowOnly >= 0 ? 0 : h * (HEAD + i * bh), hh = rowOnly >= 0 ? h : h * bh;
    const yc = y0 + hh / 2;
    if (emptyRows) { g.save(); g.setLineDash([10, 8]); g.strokeStyle = 'rgba(35,39,46,.28)'; g.lineWidth = 2;
      g.strokeRect(m, y0 + hh * 0.08, w - 2 * m, hh * 0.84); g.restore(); return; }
    g.strokeStyle = 'rgba(35,39,46,.35)'; g.lineWidth = 2;
    g.strokeRect(m, y0 + hh * 0.08, w - 2 * m, hh * 0.84);
    g.fillStyle = 'rgba(35,39,46,.06)'; g.fillRect(m, y0 + hh * 0.08, w * 0.29, hh * 0.84);
    g.fillStyle = ink; g.font = `600 ${(rowOnly >= 0 ? hh * 0.32 : w * 0.028)}px ${SANS}`;
    g.fillText(r.k, m + w * 0.025, yc);
    if (!emptyRows) {
      g.font = `400 ${(rowOnly >= 0 ? hh * 0.36 : w * 0.031)}px ${SERIF}`;
      g.fillText(fixed && r.bad ? r.fixed : r.v, m + w * 0.33, yc);
    }
  });
}

// ---------- 교무실 ----------
export function buildOffice(scene, { lowCost = false } = {}) {
  const O = { root: new THREE.Group(), bg: new THREE.Group() };
  scene.add(O.root); O.root.add(O.bg);
  const DESK = { w: 1.4, d: 0.8 };

  // 바닥·벽
  const floorT = C.canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#9a958c'; g.fillRect(0, 0, w, h); const r = C.rng(4);
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${r() > .5 ? '60,58,54' : '200,196,188'},${.05 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); }
    g.strokeStyle = 'rgba(50,48,44,.25)'; g.lineWidth = 2; for (let p = 0; p <= w; p += w / 4) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, h); g.stroke(); g.beginPath(); g.moveTo(0, p); g.lineTo(w, p); g.stroke(); } });
  floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping; floorT.repeat.set(6, 6);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ map: floorT, roughness: 0.5 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.72; floor.receiveShadow = true; O.root.add(floor);
  const plaster = new THREE.MeshStandardMaterial({ color: '#d9d2c4', roughness: 0.95 });
  // 왼쪽 창 벽(창 구멍을 남기고 네 조각)
  const wx = -1.25, win = { y0: 0.05, y1: 1.55, z0: -0.85, z1: 0.75 };
  const wallPiece = (y0, y1, z0, z1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, y1 - y0, z1 - z0), plaster); m.position.set(wx, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true; O.root.add(m); };
  wallPiece(-0.72, win.y0, -5, 3); wallPiece(win.y1, 2.6, -5, 3); wallPiece(win.y0, win.y1, -5, win.z0); wallPiece(win.y0, win.y1, win.z1, 3);
  // 창틀(알루미늄)·바깥 빛
  const frameM = M.steel('#c9cbc8', 0.4);
  [[win.y0, (win.z0 + win.z1) / 2, 0.04, win.z1 - win.z0], [win.y1, (win.z0 + win.z1) / 2, 0.04, win.z1 - win.z0]].forEach(([y, z, hh, dd]) => { const f = rbox(0.14, hh, dd, 0.008, frameM); f.position.set(wx + 0.02, y, z); O.root.add(f); });
  const mull = rbox(0.1, win.y1 - win.y0, 0.035, 0.008, frameM); mull.position.set(wx + 0.02, (win.y0 + win.y1) / 2, (win.z0 + win.z1) / 2); O.root.add(mull);
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(win.z1 - win.z0, win.y1 - win.y0), new THREE.MeshBasicMaterial({ color: '#fff1d6' }));
  outside.rotation.y = Math.PI / 2; outside.position.set(wx - 0.3, (win.y0 + win.y1) / 2, (win.z0 + win.z1) / 2); O.root.add(outside);
  // 블라인드 살(빛 줄무늬를 만든다)
  const nS = lowCost ? 30 : 56, slatGeo = new THREE.BoxGeometry(0.032, 0.0025, win.z1 - win.z0 - 0.04);
  const slats = new THREE.InstancedMesh(slatGeo, new THREE.MeshStandardMaterial({ color: '#e8e2d5', roughness: 0.6 }), nS);
  const mm = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < nS; i++) { e.set(0, 0, -0.55); q.setFromEuler(e); mm.compose(new THREE.Vector3(wx + 0.11, win.y0 + 0.03 + i * (win.y1 - win.y0 - 0.06) / nS, (win.z0 + win.z1) / 2), q, new THREE.Vector3(1, 1, 1)); slats.setMatrixAt(i, mm); }
  slats.castShadow = true; O.root.add(slats);
  // 뒤쪽 벽
  const back = new THREE.Mesh(new THREE.PlaneGeometry(10, 3.4), plaster); back.position.set(0, 0.98, -4.6); back.receiveShadow = true; O.root.add(back);

  // 햇빛(창으로 들어오는 방향광)과 주변광
  O.sun = new THREE.DirectionalLight('#ffd9a6', 3.4);
  O.sun.position.set(-3.6, 2.0, 0.55); O.sun.target.position.set(0, 0, 0);
  O.sun.castShadow = true; O.sun.shadow.mapSize.set(lowCost ? 1024 : 2048, lowCost ? 1024 : 2048);
  Object.assign(O.sun.shadow.camera, { left: -1.1, right: 1.1, top: 1.1, bottom: -1.1, near: 1.5, far: 6.5 });
  O.sun.shadow.bias = -0.0003; O.sun.shadow.normalBias = 0.01; O.sun.shadow.radius = 3;
  scene.add(O.sun, O.sun.target);
  O.hemi = new THREE.HemisphereLight('#c9d2dc', '#5a4a3a', 0.55); scene.add(O.hemi);
  O.fill = new THREE.PointLight('#a9c3e0', 0.35, 3, 2); O.fill.position.set(0.1, 0.45, -0.25); scene.add(O.fill); // 모니터 반사광

  // ---- 책상 ----
  const deskTop = rbox(DESK.w, 0.028, DESK.d, 0.006, M.wood([1.4, 1], 3, '#a77d4e')); deskTop.position.y = -0.014; O.root.add(deskTop);
  const frame = M.charcoal('#34363a', 0.45);
  for (const sx of [-1, 1]) { const leg = rbox(0.05, 0.69, DESK.d - 0.06, 0.01, frame); leg.position.set(sx * (DESK.w / 2 - 0.05), -0.375, 0); O.root.add(leg); }
  const modesty = rbox(DESK.w - 0.16, 0.36, 0.015, 0.004, frame); modesty.position.set(0, -0.22, -0.3); O.root.add(modesty);
  // 칸막이(패브릭 + 알루미늄 캡) — 한국 교무실 책상 칸막이
  const part = rbox(DESK.w + 0.02, 0.42, 0.03, 0.01, M.fabric('#9b968c')); part.position.set(0, 0.21, -DESK.d / 2 - 0.02); O.root.add(part);
  const cap = rbox(DESK.w + 0.04, 0.014, 0.036, 0.005, M.steel('#bfc2c2', 0.35)); cap.position.set(0, 0.425, -DESK.d / 2 - 0.02); O.root.add(cap);
  // 칸막이에 꽂힌 시간표·학사일정(가상)
  const pinned = (w, h, x, y, rz, draw) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M.paper(C.canvasTex(Math.round(w * 1600), Math.round(h * 1600), draw)));
    p.position.set(x, y, -DESK.d / 2 - 0.0035 + 0.0001); p.rotation.z = rz; p.castShadow = true; p.receiveShadow = true; O.root.add(p); return p; };
  pinned(0.21, 0.15, -0.46, 0.27, 0.02, (g, w, h) => { C.paperGrain(g, w, h, '#f3eee3', 2, .04); g.fillStyle = '#2b2f36'; g.font = `700 ${h * .09}px ${SANS}`; g.fillText('2학기 시간표', w * .06, h * .13);
    g.strokeStyle = 'rgba(40,44,52,.4)'; g.lineWidth = 1.5; for (let i = 0; i <= 5; i++) { g.beginPath(); g.moveTo(w * .06 + i * w * .176, h * .2); g.lineTo(w * .06 + i * w * .176, h * .93); g.stroke(); }
    for (let j = 0; j <= 7; j++) { g.beginPath(); g.moveTo(w * .06, h * .2 + j * h * .104); g.lineTo(w * .94, h * .2 + j * h * .104); g.stroke(); }
    const r = C.rng(6); g.fillStyle = 'rgba(42,143,135,.35)'; for (let k = 0; k < 11; k++) g.fillRect(w * .06 + Math.floor(r() * 5) * w * .176 + 3, h * .2 + Math.floor(r() * 7) * h * .104 + 3, w * .176 - 6, h * .104 - 6); });
  pinned(0.075, 0.075, -0.25, 0.3, -0.05, (g, w, h) => { g.fillStyle = '#efd77f'; g.fillRect(0, 0, w, h); g.fillStyle = '#4a3d14'; g.font = `600 ${h * .16}px ${SANS}`; g.fillText('11.28.', w * .1, h * .3); g.font = `400 ${h * .13}px ${SANS}`; g.fillText('승인 현황', w * .1, h * .55); g.fillText('확인', w * .1, h * .75); });
  pinned(0.16, 0.11, 0.5, 0.29, -0.015, (g, w, h) => { C.paperGrain(g, w, h, '#f3eee3', 3, .04); g.fillStyle = '#2b2f36'; g.font = `700 ${h * .12}px ${SANS}`; g.fillText('평가 일정', w * .07, h * .17);
    g.font = `400 ${h * .085}px ${SANS}`; ['9.4.–7.  평가계획', '9.16.  출제 협의', '11.13.  인쇄·교차 검토', '11.25.  인쇄·교차 검토'].forEach((s, i) => g.fillText(s, w * .07, h * (.36 + i * .16))); });

  // 모니터 두 대 (재현 화면)
  const screen1 = C.canvasTex(960, 560, (g, w, h) => { g.fillStyle = '#eef1f3'; g.fillRect(0, 0, w, h); g.fillStyle = '#39465a'; g.fillRect(0, 0, w, 34);
    g.fillStyle = '#fff'; g.font = `600 17px ${SANS}`; g.fillText('평가계획 제출 현황 (재현)', 14, 23);
    g.strokeStyle = 'rgba(40,55,75,.15)'; for (let x = 0; x < w; x += 96) { g.beginPath(); g.moveTo(x, 44); g.lineTo(x, h); g.stroke(); } for (let y = 44; y < h; y += 22) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    const r = C.rng(12); for (let y = 48; y < h - 10; y += 22) for (let x = 8; x < w; x += 96) { g.fillStyle = 'rgba(40,50,70,.45)'; if (r() > .25) g.fillRect(x, y + 7, 18 + r() * 48, 6); }
    for (let k = 0; k < 7; k++) { g.fillStyle = 'rgba(224,138,44,.35)'; g.fillRect(96 * 7 + 2, 48 + 22 * Math.floor(r() * 20), 92, 18); } });
  const screen2 = C.canvasTex(960, 560, (g, w, h) => { g.fillStyle = '#f4f4f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f3b4c'; g.fillRect(0, 0, 230, h);
    g.fillStyle = '#e9ecef'; g.font = `600 17px ${SANS}`; g.fillText('업무 메신저 (재현)', 18, 34);
    const r = C.rng(5); for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(14, 62 + i * 52, 200, 42); }
    const msgs = ['[제출] 평가계획서 첨부', '[수정 요청] 반영 비율 확인', '[재제출] 수정본입니다', '[제출] 평가계획서 첨부', '[문의] 성취기준 코드', '[재제출] 2차 수정본'];
    msgs.forEach((s, i) => { g.fillStyle = '#fff'; g.fillRect(250, 30 + i * 84, w - 270, 68); g.strokeStyle = 'rgba(0,0,0,.08)'; g.strokeRect(250, 30 + i * 84, w - 270, 68);
      g.fillStyle = '#2b2f36'; g.font = `600 19px ${SANS}`; g.fillText(s, 268, 60 + i * 84); g.fillStyle = 'rgba(43,47,54,.55)'; g.font = `400 15px ${SANS}`; g.fillText('첨부 1 · 가상 데이터', 268, 84 + i * 84); }); });
  const monitor = (tex, x, ry) => {
    const g = new THREE.Group(); const body = M.plastic('#2a2c30', 0.4);
    const bez = rbox(0.55, 0.33, 0.018, 0.006, body); g.add(bez);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.53, 0.305), new THREE.MeshStandardMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.5, roughness: 0.25 }));
    scr.position.z = 0.0095; g.add(scr);
    const back = rbox(0.3, 0.2, 0.04, 0.012, body); back.position.z = -0.025; g.add(back);
    const neck = rbox(0.045, 0.2, 0.02, 0.006, M.steel('#5a5d62', 0.4)); neck.position.set(0, -0.19, -0.04); g.add(neck);
    const foot = rbox(0.2, 0.012, 0.15, 0.006, M.steel('#5a5d62', 0.4)); foot.position.set(0, -0.284, -0.02); g.add(foot);
    const cs = contactShadow(0.3, 0.24, 0.5); cs.position.set(0, -0.2895, -0.02); g.add(cs);
    g.position.set(x, 0.29, -0.3); g.rotation.y = ry; O.root.add(g); return g;
  };
  O.mon1 = monitor(screen1, -0.37, 0.2); O.mon2 = monitor(screen2, 0.37, -0.2);
  // 키보드(옆으로 밀어 둠) + 마우스
  const kb = new THREE.Group(); const kbBase = rbox(0.43, 0.014, 0.135, 0.005, M.plastic('#2c2e32', 0.5)); kb.add(kbBase);
  const keys = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0225, 0.006, 0.0195), M.plastic('#3a3c40', 0.6), 15 * 5); let ki = 0;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 15; c++) { mm.makeTranslation(-0.193 + c * 0.0262 + (r % 2) * 0.005, 0.009, -0.052 + r * 0.0235); keys.setMatrixAt(ki++, mm); }
  keys.castShadow = true; kb.add(keys);
  const kcs = contactShadow(0.5, 0.18, 0.4); kcs.position.y = -0.0075; kb.add(kcs);
  kb.position.set(0.44, 0.008, 0.1); kb.rotation.y = -0.55; O.root.add(kb);
  const mouse = rbox(0.06, 0.03, 0.1, 0.014, M.plastic('#d8d5cf', 0.45)); mouse.position.set(0.6, 0.015, 0.3); mouse.rotation.y = -0.2; O.root.add(mouse);
  // 서류철(세워 둔 바인더) — 등 라벨
  const binderCols = ['#2f4560', '#6d5a45', '#3f5a52', '#2f4560', '#8a8579'];
  const binderLabels = ['2026 평가계획', '학업성적관리', '수행평가', '정기고사', '협의록'];
  binderCols.forEach((col, i) => {
    const b = new THREE.Group(); const body = rbox(0.045, 0.3, 0.24, 0.006, M.plastic(col, 0.6)); b.add(body);
    const lab = textPlane(0.032, 0.2, (g, w, h) => { g.fillStyle = '#f2ede2'; g.fillRect(0, 0, w, h); g.save(); g.translate(w * .62, h * .06); g.rotate(Math.PI / 2);
      g.fillStyle = '#23272e'; g.font = `600 ${w * .42}px ${SANS}`; g.fillText(binderLabels[i], 0, 0); g.restore(); }, 1600, { lit: true });
    lab.rotation.y = Math.PI / 2; lab.position.set(0.0232, 0.02, 0); b.add(lab);
    const ring = cyl(0.009, 0.009, 0.002, M.steel()); ring.rotation.z = Math.PI / 2; ring.position.set(0.0232, -0.1, 0); b.add(ring);
    b.position.set(-0.64 + i * 0.047, 0.15, -0.22); b.rotation.y = Math.PI / 2 - Math.PI / 2; b.rotation.z = i === 4 ? 0.12 : 0;
    b.rotation.y = Math.PI / 2; b.traverse(o => o.castShadow = true); O.root.add(b);
  });
  // 펜꽂이 + 펜
  const cup = cyl(0.036, 0.032, 0.1, M.steel('#7b7f84', 0.38), 40); cup.position.set(-0.36, 0.05, -0.16); O.root.add(cup);
  [['#23272e', 0.02, 0.01, 0.12], ['#2a8f87', -0.012, 0.014, -0.1], ['#d2cbbd', 0.006, -0.016, 0.06], ['#c08a3e', -0.018, -0.008, -0.15]].forEach(([c, dx, dz, tilt]) => {
    const p = cyl(0.0042, 0.0042, 0.15, M.plastic(c, 0.4), 12); p.position.set(-0.36 + dx, 0.11, -0.16 + dz); p.rotation.z = tilt; p.rotation.x = tilt * .6; O.root.add(p); });
  const ccs = contactShadow(0.12, 0.12, 0.5); ccs.position.set(-0.36, 0.0006, -0.16); O.root.add(ccs);
  // 머그(전경)
  const mug = new THREE.Group(); const mugBody = cyl(0.04, 0.037, 0.095, M.plastic('#e9e4da', 0.25), 48); mugBody.position.y = 0.0475; mug.add(mugBody);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0065, 12, 32, Math.PI), mugBody.material); handle.rotation.z = -Math.PI / 2; handle.position.set(0.04, 0.05, 0); handle.castShadow = true; mug.add(handle);
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.036, 40), new THREE.MeshStandardMaterial({ color: '#2a1a10', roughness: 0.12 })); coffee.rotation.x = -Math.PI / 2; coffee.position.y = 0.088; mug.add(coffee);
  const mcs = contactShadow(0.13, 0.13, 0.55); mcs.position.y = 0.0006; mug.add(mcs);
  mug.position.set(-0.52, 0, 0.2); O.root.add(mug);
  // 종이 묶음들
  const pTop = C.canvasTex(256, 360, (g, w, h) => { C.paperGrain(g, w, h, '#f2ecdf', 5, .04); const r = C.rng(2); g.fillStyle = 'rgba(35,40,48,.26)';
    g.fillRect(22, 26, w * .5, 7); for (let y = 52; y < h - 20; y += 13) g.fillRect(22, y, (w - 44) * (.45 + r() * .55), 3); });
  const s1 = paperStack(48, 0.21, 0.297, pTop, 3); s1.position.set(0.52, 0, -0.2); s1.rotation.y = 0.09; O.root.add(s1);
  const s2 = paperStack(22, 0.21, 0.297, pTop, 8); s2.position.set(0.5, s1.userData.height, -0.19); s2.rotation.y = -0.12; O.root.add(s2);
  // 탁상 달력 (2026.11)
  const cal = new THREE.Group(); const calT = C.canvasTex(420, 300, (g, w, h) => { C.paperGrain(g, w, h, '#f4efe4', 9, .03); g.fillStyle = '#23272e'; g.font = `700 ${h * .2}px ${SERIF}`; g.fillText('11', w * .07, h * .25);
    g.font = `500 ${h * .07}px ${SANS}`; g.fillText('2026 · NOVEMBER', w * .3, h * .2); g.font = `500 ${h * .065}px ${SANS}`;
    for (let d = 1; d <= 30; d++) { const c = (d + 6 - 1) % 7, r = Math.floor((d + 6 - 1) / 7); g.fillStyle = d === 28 ? '#2a8f87' : (c === 0 ? '#b0503a' : '#23272e'); g.fillText(String(d), w * (.08 + c * .125), h * (.42 + r * .11)); } });
  const calFace = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.1), M.paper(calT)); calFace.position.set(0, 0.052, 0.022); calFace.rotation.x = -0.32; calFace.castShadow = true; cal.add(calFace);
  const calBack = rbox(0.142, 0.105, 0.003, 0.001, M.charcoal('#3a3b3e')); calBack.position.set(0, 0.05, 0.005); calBack.rotation.x = 0.32; cal.add(calBack);
  cal.position.set(0.62, 0, 0.08); cal.rotation.y = -0.6; O.root.add(cal);
  O.mug = mug; O.cup = cup;

  // ---- 중경·후경: 다른 교사들의 책상 줄 ----
  const rowDesk = (x, z, ry = 0) => {
    const g = new THREE.Group();
    const top = rbox(1.4, 0.028, 0.8, 0.006, M.wood([1.4, 1], 5, '#9e774b')); top.position.y = -0.014; g.add(top);
    const pt = rbox(1.42, 0.42, 0.03, 0.01, M.fabric('#9b968c')); pt.position.set(0, 0.21, -0.42); g.add(pt);
    const mon = rbox(0.55, 0.33, 0.02, 0.006, M.plastic('#2a2c30')); mon.position.set(0.15, 0.3, -0.3); g.add(mon);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.3), new THREE.MeshBasicMaterial({ color: '#cdd8e3' })); glow.position.set(0.15, 0.3, -0.289); g.add(glow);
    const st = paperStack(30, 0.21, 0.297, pTop, x * 10 + z | 0); st.position.set(-0.4, 0, -0.1); g.add(st);
    for (const sx of [-1, 1]) { const leg = rbox(0.05, 0.69, 0.74, 0.01, frame); leg.position.set(sx * 0.65, -0.375, 0); g.add(leg); }
    g.position.set(x, 0, z); g.rotation.y = ry; O.bg.add(g);
  };
  rowDesk(1.5, 0); rowDesk(0, -1.3); rowDesk(1.5, -1.3); rowDesk(-1.5 + 0.4, -1.3); rowDesk(0, -2.6); rowDesk(1.5, -2.6); rowDesk(3.0, -1.3);
  // 천장 형광등(교무실)
  for (const z of [-0.6, -2.0, -3.4]) for (const x of [-0.6, 1.2, 3.0]) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.02, 0.18), new THREE.MeshBasicMaterial({ color: '#fbf7ee' })); l.position.set(x, 1.95, z); O.bg.add(l); }
  O.DESK = DESK;
  return O;
}

// ---------- 검사 구조(설치미술) ----------
// 문서가 놓인 자리(z0)에서 접수함(zEnd)으로 이어지는 정밀한 레일, 규칙 판(유리), AI 검토 판(반투명), 접수함
export function buildCheckRig({ z0 = 0.2, zRule = 0.02, zAI = -0.1, zTray = -0.22, laneW = 0.3, scale = 1 } = {}) {
  const R = { g: new THREE.Group() };
  const steel = M.steel('#c3c7cb', 0.28), dark = M.charcoal('#2c2e33', 0.4), brass = M.steel('#8d9399', 0.3); // 황동·주황은 오류 표시에만
  const len = z0 - zTray + 0.1, zc = (z0 + zTray) / 2;
  // 바닥판(얇은 차콜 금속판) + 레일 두 줄
  R.base = rbox(laneW + 0.05, 0.004, len, 0.002, dark); R.base.position.set(0, 0.002, zc); R.g.add(R.base);
  R.rails = [-1, 1].map(s => { const r = rbox(0.007, 0.006, len, 0.0025, steel); r.position.set(s * (laneW / 2 + 0.006), 0.007, zc); R.g.add(r); return r; });
  // 레일 눈금(정밀감)
  const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, 0.0008, 0.0012), brass, 60); const mm = new THREE.Matrix4(); let ti = 0;
  for (let i = 0; i < 30; i++) for (const s of [-1, 1]) { mm.makeTranslation(s * (laneW / 2 + 0.019), 0.0045, z0 + 0.03 - i * (len / 30)); ticks.setMatrixAt(ti++, mm); }
  R.g.add(ticks);
  // 판 지지대(금속 클램프 + 황동 볼트)
  const pane = (z, mat, title, lines, h = 0.15) => {
    const grp = new THREE.Group();
    const glass = rbox(laneW + 0.03, h, 0.006, 0.003, mat); glass.castShadow = false; glass.position.y = h / 2 + 0.032; grp.add(glass);
    const lip = rbox(laneW + 0.03, 0.004, 0.012, 0.0015, steel); lip.position.y = 0.03; grp.add(lip);
    for (const s of [-1, 1]) {
      const post = rbox(0.016, h + 0.02, 0.022, 0.004, steel); post.position.set(s * (laneW / 2 + 0.022), (h + 0.02) / 2 + 0.002, 0); grp.add(post);
      const bolt = cyl(0.0035, 0.0035, 0.004, brass, 16); bolt.rotation.x = Math.PI / 2; bolt.position.set(s * (laneW / 2 + 0.022), h * 0.8, 0.012); grp.add(bolt);
      const bolt2 = bolt.clone(); bolt2.position.y = h * 0.25; grp.add(bolt2);
    }
    // 새김 글자(유리 표면에 식각된 규칙)
    const etch = textPlane(laneW + 0.02, h - 0.012, (g, w, hh) => {
      g.fillStyle = 'rgba(255,255,255,.9)'; g.font = `600 ${hh * .12}px ${SANS}`; g.fillText(title, w * .04, hh * .16);
      g.font = `400 ${hh * .085}px ${SANS}`; g.fillStyle = 'rgba(255,255,255,.72)'; lines.forEach((s, i) => g.fillText(s, w * .04, hh * (.36 + i * .14)));
      g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(w * .04, hh * .24, w * .92, 1.5);
    }, 2200);
    etch.position.set(0, h / 2 + 0.032, 0.0036); grp.add(etch);
    const scan = new THREE.Mesh(new THREE.BoxGeometry(laneW + 0.02, 0.0016, 0.0016), new THREE.MeshBasicMaterial({ color: PAL.tealLight, toneMapped: false }));
    scan.position.set(0, 0.027, 0.008); grp.add(scan);
    grp.position.z = z; R.g.add(grp);
    grp.userData = { glass, etch, scan, h };
    return grp;
  };
  R.rule = pane(zRule, M.glass(0.2, '#d8ebe6'), '규칙 검사 · 코드', ['반영 비율 합계 = 100%', '급간 수 · 점수 범위', '성취기준 코드 형식'], 0.095);
  R.ai = pane(zAI, M.frosted(0.3, '#eef1ee'), 'AI 검토 · 보조', ['표현의 모호함', '평가 기준의 구체성', '최종 판단은 교사'], 0.095);
  // 경고 빛(오류 항목만 — 주황)
  R.warn = new THREE.PointLight(PAL.amber, 0, 0.35, 2); R.warn.position.set(0, 0.08, zRule + 0.05); R.g.add(R.warn);
  R.ruleLine = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.0025, 0.0016), new THREE.MeshBasicMaterial({ color: PAL.amber, transparent: true, opacity: 0, toneMapped: false }));
  R.ruleLine.position.set(-laneW / 2 + 0.095, 0.032 + 0.083 * (1 - 0.36) - 0.002, zRule + 0.0045); R.g.add(R.ruleLine);
  // 접수함(호두나무 서류함 + 황동 명판)
  const tray = new THREE.Group(); const walnut = M.wood([0.6, 0.3], 9, '#6b4a2f');
  const TD = 0.2; const tb = rbox(laneW + 0.03, 0.006, TD, 0.003, walnut); tb.position.y = 0.003; tray.add(tb);
  [[-1, 0], [1, 0]].forEach(([s]) => { const w = rbox(0.01, 0.035, TD, 0.003, walnut); w.position.set(s * (laneW / 2 + 0.01), 0.018, 0); tray.add(w); });
  const bw = rbox(laneW + 0.03, 0.035, 0.01, 0.003, walnut); bw.position.set(0, 0.018, -TD / 2 + 0.005); tray.add(bw);
  const plate = rbox(0.11, 0.022, 0.003, 0.0015, brass); plate.position.set(0, 0.02, TD / 2 + 0.003); tray.add(plate);
  const plateTxt = textPlane(0.1, 0.018, (g, w, h) => { g.fillStyle = '#3a2a12'; g.font = `700 ${h * .5}px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('접수 · 평가 담당', w / 2, h / 2 + 1); }, 3000, { lit: true });
  plateTxt.position.set(0, 0.02, TD / 2 + 0.0048); tray.add(plateTxt);
  tray.position.set(0, 0.0, zTray); R.tray = tray; R.g.add(tray);
  R.trayZ = zTray;
  const cs = contactShadow(laneW + 0.2, len + 0.3, 0.35); cs.position.set(0, 0.0005, zc - 0.05); R.g.add(cs);
  R.g.scale.setScalar(scale);
  return R;
}

// 문서 조각(띠): 같은 텍스처를 띠별 UV로 자른 얇은 종이
export function makeRowSlices(W, H, docTex, fixedTex) {
  const bh = (1 - HEAD) / ROWS.length;
  return ROWS.map((r, i) => {
    const v1 = 1 - HEAD - i * bh, v0 = v1 - bh;
    const geo = new THREE.BoxGeometry(W, 0.0012, H * bh);
    const uv = geo.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setY(k, v0 + uv.getY(k) * (v1 - v0));
    const edge = M.paper(null, '#e9e2d3');
    const top = M.paper(docTex);
    const mesh = new THREE.Mesh(geo, [edge, edge, top, edge, edge, edge]);
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.userData = { i, row: r, baseZ: -H / 2 + H * (1 - (v0 + v1) / 2), top, h: H * bh, w: W };
    if (r.bad && fixedTex) mesh.userData.fixedTex = fixedTex;
    return mesh;
  });
}
