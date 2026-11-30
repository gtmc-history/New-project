// SCENE 02 검토에서 예방으로 (0:30–1:10)
import { THREE, el, svgEl, show, draw, seg, pulse, lerp, clamp, inv, easeOut, easeSine, makeScene, docMesh, canvasTex, screenOf, setOpacity } from './core.js';
import { chap, overlay, mark } from './kit.js';
import { planDoc, PLAN_ROWS, F, COL } from '../frames/docs2d.js';
import { T } from './script.js';

const css = `
.s2 .hero { position: absolute; left: 1296px; top: 250px; width: 520px; }
.s2 .hero .k { font: 600 13px/1 var(--sans); letter-spacing: .2em; color: var(--amber); height: 13px; position: relative; }
.s2 .hero .k span { position: absolute; left: 0; top: 0; white-space: nowrap; }
.s2 .hero .k .ok { color: var(--teal); }
.s2 .hero .field { font: 600 30px/1.2 var(--sans); letter-spacing: -.02em; margin-top: 22px; }
.s2 .hero .field .calc { display: block; font: 500 17px/1.4 var(--sans); color: var(--ink2); margin-top: 6px; letter-spacing: 0; }
.s2 .hero .field .calc b { color: var(--amber); font-weight: 700; }
.s2 .burst .f small { font: 400 28px/1 var(--sans); color: var(--ink2); margin-left: 14px; }
.s2 .hero .val { position: relative; height: 160px; margin-top: 4px; white-space: nowrap; }
.s2 .hero .val .big { position: absolute; left: 0; bottom: 0; font: 800 168px/0.92 var(--sans); letter-spacing: -.06em; font-variant-numeric: tabular-nums; transform-origin: 0 100%; }
.s2 .hero .val .bad { color: var(--amber); } .s2 .hero .val .good { color: var(--teal); }
.s2 .hero .val .rule { position: absolute; left: 392px; bottom: 26px; font: 300 40px/1 var(--sans); color: var(--ink2); letter-spacing: -.03em; }
.s2 .hero .val .rule b { font-weight: 700; color: var(--ink); }
.s2 .hero .line { height: 1px; background: var(--ink); margin: 26px 0 18px; transform-origin: 0 0; }
.s2 .hero .who { display: grid; grid-template-columns: 120px 1fr; gap: 10px 0; font: 400 17px/1.5 var(--sans); color: var(--ink2); }
.s2 .hero .who b { font-weight: 600; color: var(--ink); }
.s2 .hero .back { margin-top: 26px; font: 700 26px/1.35 var(--sans); letter-spacing: -.02em; }
.s2 .hero .back span { color: var(--teal); }
.s2 .head { position: absolute; left: 1296px; top: 330px; width: 520px; }
.s2 .head .a { font: 300 44px/1.25 var(--sans); letter-spacing: -.035em; color: var(--ink3); }
.s2 .head .b { font: 800 64px/1.14 var(--sans); letter-spacing: -.05em; margin-top: 8px; }
.s2 .head .b span { color: var(--teal); }
.s2 .flows { position: absolute; left: var(--m); right: var(--m); top: 820px; display: grid; gap: 18px; }
.s2 .flowhead { font: 600 12px/1 var(--sans); letter-spacing: .2em; color: var(--ink3); margin-bottom: 4px; }
.s2 .flow { display: grid; grid-template-columns: 250px 1fr; align-items: center; }
.s2 .flow .nm { font: 600 15px/1.35 var(--sans); }
.s2 .flow .nm small { display: block; font: 400 13px/1.4 var(--sans); color: var(--ink3); }
.s2 .steps { display: flex; align-items: center; }
.s2 .st { font: 500 17px/1 var(--sans); padding: 13px 16px; border: 1.4px solid currentColor; white-space: nowrap; transition: none; }
.s2 .ar { width: 34px; height: 1.4px; background: currentColor; position: relative; display: block; }
.s2 .ar::after { content: ''; position: absolute; right: -1px; top: -4px; border: 4.5px solid transparent; border-left: 7px solid currentColor; border-right: 0; }
.s2 .old { color: var(--ink3); } .s2 .old .hot { color: var(--amber); }
.s2 .new { color: var(--ink); } .s2 .new .self { background: var(--teal); color: #f4efe5; border-color: var(--teal); }
.s2 .new .on { background: var(--ink); color: #f4efe5; border-color: var(--ink); }
.s2 .loopnote { font: 500 13px/1.3 var(--sans); margin-left: 18px; white-space: nowrap; }
.s2 .foot2 { position: absolute; right: var(--m); top: 142px; font: 500 13px/1 var(--sans); letter-spacing: .12em; color: var(--ink3); }
.s2 .vb { position: absolute; left: var(--m); top: 270px; width: 980px; }
.s2 .vb .eb { font: 600 13px/1.5 var(--sans); letter-spacing: .16em; color: var(--teal); }
.s2 .vb .eb small { display: block; letter-spacing: 0; font: 400 15px/1.5 var(--sans); color: var(--ink2); margin-top: 4px; }
.s2 .vb ol { list-style: none; margin: 26px 0 0; padding: 0; display: grid; gap: 24px; }
.s2 .vb li { display: grid; grid-template-columns: 46px 220px 1fr; align-items: baseline; }
.s2 .vb li .i { font: 300 15px/1 var(--sans); letter-spacing: .1em; color: var(--ink3); }
.s2 .vb li .h { font: 700 23px/1.3 var(--sans); letter-spacing: -.025em; }
.s2 .vb li .d { font: 400 17px/1.5 var(--sans); color: var(--ink2); }
.s2 .vb .prompt { font: 600 27px/1.4 var(--sans); letter-spacing: -.025em; color: var(--ink); background: #f7f3ea; border: 1.4px solid var(--ink); padding: 14px 18px; position: relative; }
.s2 .vb .prompt::before { content: '교사 → AI'; position: absolute; left: -1px; top: -22px; font: 600 11px/1 var(--sans); letter-spacing: .16em; color: #f4efe5; background: var(--ink); padding: 5px 7px; }
.s2 .vb .prompt em { position: absolute; right: 10px; top: -20px; font: 500 12px/1 var(--sans); font-style: normal; color: var(--ink3); }
.s2 .vb .code { font: 500 15px/1.65 'Pretendard Variable', monospace; color: var(--ink); background: rgba(29,30,33,.06); padding: 8px 14px; font-variant-numeric: tabular-nums; }
.s2 .vb .code b { color: var(--teal); font-weight: 600; } .s2 .vb .code i { font-style: normal; color: var(--amber); }
.s2 .burst { position: absolute; inset: 0; z-index: 12; background: #ece6da; }
.s2 .burst .in { position: absolute; left: var(--m); top: 250px; }
.s2 .burst .k { font: 600 15px/1 var(--sans); letter-spacing: .22em; color: var(--amber); }
.s2 .burst .f { font: 600 40px/1.2 var(--sans); letter-spacing: -.03em; margin-top: 26px; }
.s2 .burst .v { display: flex; align-items: baseline; gap: 40px; margin-top: 10px; white-space: nowrap; }
.s2 .burst .v .n { font: 800 430px/0.82 var(--sans); letter-spacing: -.07em; color: var(--amber); font-variant-numeric: tabular-nums; }
.s2 .burst .v .r { font: 300 120px/1 var(--sans); letter-spacing: -.05em; color: var(--ink2); } .s2 .burst .v .r b { font-weight: 700; color: var(--ink); }
.s2 .burst .w { font: 500 22px/1.5 var(--sans); color: var(--ink2); margin-top: 34px; }`;

const W = 1500, H = Math.round(1500 * 1.414), TOP = H * 0.265, RH = (H * 0.62) / PLAN_ROWS.length, M = W * 0.08;
const rowY = (i) => TOP + i * RH + RH / 2;
const sheet = (g, w, h, a = 0) => { g.clearRect(0, 0, w, h); g.fillStyle = `rgba(250,248,242,${a})`; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(29,30,33,.55)'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4); };
const L2f = (fixed) => (g, w, h) => { sheet(g, w, h, 0.18); g.textBaseline = 'middle';
  const f = [['과목', '한국사'], ['학년', '1'], ['성취기준', '6개'], ['지필', '60'], ['수행', fixed ? '40' : '35'], ['영역', '2개'], ['급간', '5'], ['합계', fixed ? '100' : '95']]; const map = [0, 0, 1, 2, 2, 3, 4, 5];
  f.forEach(([k, v], i) => { const r = map[i]; const n = map.slice(0, i).filter(x => x === r).length; const x = M + n * w * 0.38, y = rowY(r);
    g.fillStyle = r === 5 && !fixed ? 'rgba(217,128,42,.9)' : 'rgba(31,124,117,.9)'; g.fillRect(x, y - RH * 0.3, w * 0.34, RH * 0.6);
    g.fillStyle = '#f4efe5'; g.font = `500 ${w * 0.028}px ${F.sans}`; g.fillText(k, x + w * 0.025, y); g.font = `700 ${w * 0.036}px ${F.sans}`; g.fillText(v, x + w * 0.2, y); }); };
const L3 = (g, w, h) => { sheet(g, w, h, 0.12); g.textBaseline = 'middle';
  ['과목·학년 기재', '성취기준 코드 형식', '평가 방법 비율 기재', '영역별 배점', '급간 수 · 점수 범위', '합계 = 100%'].forEach((s, i) => { const y = rowY(i), bad = i === 5;
    g.strokeStyle = 'rgba(29,30,33,.7)'; g.lineWidth = 3; g.strokeRect(M, y - RH * 0.36, w - 2 * M, RH * 0.72);
    g.fillStyle = COL.ink; g.font = `600 ${w * 0.034}px ${F.sans}`; g.fillText(s, M + w * 0.04, y);
    if (!bad) { g.lineWidth = w * 0.011; g.lineCap = 'round'; g.strokeStyle = COL.teal; g.beginPath(); const cx = w - M - w * 0.09; g.moveTo(cx - 24, y); g.lineTo(cx - 6, y + 18); g.lineTo(cx + 26, y - 20); g.stroke(); } }); };
const L2 = L2f(false);
const L4 = (g, w, h) => { sheet(g, w, h, 0.08); g.textBaseline = 'middle'; const y = rowY(3);
  g.strokeStyle = COL.teal; g.lineWidth = 5; g.setLineDash([18, 12]); g.strokeRect(M, y - RH * 0.4, w - 2 * M, RH * 0.8); g.setLineDash([]);
  g.fillStyle = 'rgba(31,124,117,.12)'; g.fillRect(M, rowY(1) - RH * 0.38, w * 0.5, RH * 0.76);
  g.fillStyle = COL.teal; g.font = `600 ${w * 0.032}px ${F.sans}`; g.fillText('제안 · 채점 기준 표현을 구체적으로', M + w * 0.03, y);
  g.fillStyle = 'rgba(31,124,117,.9)'; g.font = `500 ${w * 0.03}px ${F.sans}`; g.fillText('제안 · 성취기준 서술 확인', M + w * 0.03, rowY(1)); };
// 합계 행 표시(주황 ✕ → 청록 ✓)
const rowMark = (bad) => (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = bad ? 'rgba(217,128,42,.32)' : 'rgba(31,124,117,.18)'; g.fillRect(0, 0, w, h);
  g.strokeStyle = bad ? COL.amber : COL.teal; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); g.lineCap = 'round'; g.lineWidth = 12; g.beginPath(); const cx = w * 0.9, cy = h / 2;
  if (bad) { g.moveTo(cx - 26, cy - 26); g.lineTo(cx + 26, cy + 26); g.moveTo(cx + 26, cy - 26); g.lineTo(cx - 26, cy + 26); } else { g.moveTo(cx - 28, cy); g.lineTo(cx - 8, cy + 20); g.lineTo(cx + 30, cy - 24); } g.stroke(); };

const SHIFT = 3.0; // 앞 3초 + 전환 동안 바이브코딩 과정을 먼저 보여 준다

export default {
  meta: { id: 's2', title: '검토에서 예방으로', start: T.s2[0], end: T.s2[1], bg: '#ece6da' },
  build(root) {
    root.classList.add('s2'); el('style', null, css, root);
    const S = makeScene({ fov: 18, light: [-6, 18, 8], shadowSoft: 12, env: 0.5, shadowPlane: { opacity: 0.12, rot: [-Math.PI / 2, 0, 0], pos: [0, -0.02, 0] } });
    const ov = overlay(root);
    const C = chap(root, 2, '검토에서 예방으로', '업무 절차 개선');
    el('div', 'foot2', '재현 화면 · 가상 데이터', root);
    // 분해되는 문서: 바닥에 눕힌 레이어 4장(그룹 회전으로 처음엔 정면)
    const stack = new THREE.Group(); S.scene.add(stack);
    const LW = 3.0, GAP = 1.15;
    const mk = (draw, transparent) => { const d = docMesh(draw, { w: LW, px: 1500, transparent, unlit: transparent }); d.rotation.x = -Math.PI / 2; if (transparent) d.renderOrder = 2; stack.add(d); return d; };
    const L = [mk((g, w, h) => planDoc(g, w, h, { hl: [0], state: 'error' }), false), mk(L2, true), mk(L3, true), mk(L4, true)];
    // 작성자가 고친 뒤의 같은 문서(수행 40% · 합계 100%)
    const fixTex = [canvasTex(1500, Math.round(1500 * 1.414), (g, w, h) => planDoc(g, w, h, { hl: [0, 2] })).tex, canvasTex(1500, Math.round(1500 * 1.414), L2f(true)).tex];
    const errTex = [L[0].material[4].map, L[1].material.map];
    const swap = (fixed) => { const m0 = L[0].material[4], m1 = L[1].material, a = fixed ? fixTex : errTex; if (m0.map !== a[0]) { m0.map = a[0]; m0.needsUpdate = true; } if (m1.map !== a[1]) { m1.map = a[1]; m1.needsUpdate = true; } };
    const rowPlane = (bad) => { const { tex } = canvasTex(1300, 160, rowMark(bad)); const p = new THREE.Mesh(new THREE.PlaneGeometry(LW * (W - 2 * M) / W, LW * 1.414 * RH * 0.72 / H), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
      p.position.set(0, (0.5 - rowY(5) / H) * LW * 1.414, 0.004); p.renderOrder = 3; L[2].add(p); return p; };
    const badRow = rowPlane(true), okRow = rowPlane(false);
    const scan = new THREE.Mesh(new THREE.PlaneGeometry(LW * 0.9, 0.025), new THREE.MeshBasicMaterial({ color: '#1f7c75', transparent: true, toneMapped: false, depthWrite: false })); scan.renderOrder = 4; L[2].add(scan);
    // 라벨(좌측) · 분해도 안내선
    const names = [['01', '원본 문서', '평가계획서'], ['02', '정보 추출', '문서 → 데이터'], ['03', '규칙 검사', '코드 · 명확한 규칙'], ['04', 'AI 검토', '보조 · 표현의 모호함']];
    const labs = names.map(([k, a, b]) => el('div', 'lab', `<span class="k">${k}</span>${a}<small>${b}</small>`, root));
    const lead = names.map(() => svgEl(ov, 'line', { stroke: '#1d1e21', 'stroke-width': 1 })), leadDot = names.map(() => svgEl(ov, 'circle', { r: 3.5, fill: '#1d1e21' }));
    const guides = [0, 1, 2, 3].map(() => svgEl(ov, 'line', { stroke: '#1d1e21', 'stroke-width': 1, 'stroke-dasharray': '3 5' }));
    const errPath = svgEl(ov, 'path', { fill: 'none', stroke: '#d9802a', 'stroke-width': 2.2 }); const errDot = svgEl(ov, 'circle', { r: 6, fill: '#d9802a' });
    // 주인공: 오류 항목
    const hero = el('div', 'hero', `<div class="k"><span class="bad">확인 필요 · 규칙 검사에서 발견</span><span class="ok">작성자가 고침 · 수행 35% → 40% · 다시 점검 통과</span></div><div class="field">반영 비율 합계 <small class="calc">지필 60% + 수행 <b>35%</b></small></div>
      <div class="val"><span class="big bad">95%</span><span class="big good">100%</span><span class="rule">≠ <b>100%</b></span></div><div class="line"></div>
      <div class="who"><b>찾은 것</b><span>코드 — 합계 규칙은 명확하므로</span><b>도운 것</b><span>AI — 표현의 모호함은 제안만</span><b>판단</b><span>교사 — 최종 승인 권한</span></div>
      <div class="back">제출하기 전에,<br><span>작성자에게 먼저</span> 보입니다.</div>`, root);
    const H$ = (s) => hero.querySelector(s);
    // 바이브코딩: 문제 정의 → 자연어 요구 → 코드 생성 → 현장 적용 → 문제 발견·수정
    const vb = el('div', 'vb', `<div class="eb">바이브코딩 · 교사가 만든 과정<small>문제는 교사가 정의하고, 구현은 AI와 함께, 검증은 실제 업무에서.</small></div><ol>
      <li><span class="i">01</span><span class="h">문제 발견</span><span class="d">제출이 끝난 뒤에야 오류가 보인다.</span></li>
      <li><span class="i">02</span><span class="h">자연어로 요구</span><span class="prompt">“평가계획서를 제출하기 전에<br>오류를 확인할 수 없을까?”<em>예시 재현 · 실제 대화 원문 아님</em></span></li>
      <li><span class="i">03</span><span class="h">코드 · 프로그램</span><span class="code">합계 = 지필 + 수행<br><b>if</b> (합계 ≠ 100) → <i>"확인 필요"</i> 표시<br>→ 제출 전 검사 화면</span></li>
      <li><span class="i">04</span><span class="h">실제 업무에 적용</span><span class="d">2학기 평가계획서 제출 전 검사</span></li>
      <li><span class="i">05</span><span class="h">문제 발견 · 수정</span><span class="d">실제 문서의 예외 → 규칙 수정 → 다시 적용</span></li></ol>`, root);
    const vbItems = [...vb.querySelectorAll('li')];
    const vbLoop = svgEl(ov, 'path', { fill: 'none', stroke: '#1f7c75', 'stroke-width': 1.6 }), vbHead = svgEl(ov, 'path', { fill: 'none', stroke: '#1f7c75', 'stroke-width': 1.6 });
    function vibe(t) {
      const out = 1 - seg(t, 5.9, 6.5);
      show(vb.children[0], seg(t, 0.4, 0.9) * out, 8);
      vbItems.forEach((n, i) => show(n, seg(t, 0.8 + i * 0.95, 1.3 + i * 0.95, easeOut) * out, 12));
      // ⑤에서 ②로 되돌아가는 고리(고치고 다시 묻는다)
      const a = vbItems[4].getBoundingClientRect(), b = vbItems[1].getBoundingClientRect(), r = document.querySelector('.ab').getBoundingClientRect(), sc = r.width / 1920;
      const y5 = (a.top - r.top) / sc + 14, y2 = (b.top - r.top) / sc + 14, x = 84;
      vbLoop.setAttribute('d', `M 104 ${y5} L ${x + 8} ${y5} Q ${x} ${y5} ${x} ${y5 - 8} L ${x} ${y2 + 8} Q ${x} ${y2} ${x + 8} ${y2} L 104 ${y2}`);
      vbHead.setAttribute('d', `M 97 ${y2 - 5} L 104 ${y2} L 97 ${y2 + 5}`);
      draw(vbLoop, seg(t, 5.0, 5.7) * (out > 0.01 ? 1 : 0)); vbLoop.style.opacity = out; vbHead.style.opacity = seg(t, 5.6, 5.8) * out;
    }
    const burst = el('div', 'burst', '<div class="in"><div class="k">확인 필요 · 규칙 검사가 찾음</div><div class="f">반영 비율 합계 <small>= 지필 60% + 수행 35%</small></div><div class="v"><span class="n">95%</span><span class="r">≠ <b>100%</b></span></div><div class="w">제출 버튼을 누르기 전, 작성자의 화면에 먼저 보입니다.</div></div>', root);
    const head = el('div', 'head', '<div class="a">제출 후 검토에서,</div><div class="b">제출 <span>전</span> 자가 점검으로.</div>', root);
    // 업무 순서 비교
    const flows = el('div', 'flows', `<div class="flowhead">업무 순서의 변화</div>
      <div class="flow old"><div class="nm">이전<small>제출 후 검토</small></div><div class="steps">${['작성', '제출', '담당자 검토', '오류 발견', '수정 요청', '재제출', '재검토'].map((s, i) => `${i ? '<i class="ar"></i>' : ''}<span class="st${i === 3 ? ' hot' : ''}">${s}</span>`).join('')}<span class="loopnote">↺ 오류마다 반복</span></div></div>
      <div class="flow new"><div class="nm">지금<small>제출 전 자가 점검</small></div><div class="steps"><span class="st">작성</span><i class="ar"></i><span class="st self">자가 점검 · 규칙 + AI</span><span class="loopnote" style="color:var(--teal);margin:0 14px">↺ 수정</span><i class="ar"></i><span class="st" data-k="s">제출</span><i class="ar"></i><span class="st" data-k="a">교사 승인</span></div></div>`, root);
    const oldItems = [...flows.querySelectorAll('.old .steps > *')], newItems = [...flows.querySelectorAll('.new .steps > *')];
    const flowNames = [...flows.querySelectorAll('.nm')], flowHead = flows.querySelector('.flowhead');
    const iso = { pos: new THREE.Vector3(-13.5, 19, 21), look: new THREE.Vector3(0, 1.75, 0), fov: 17.5, ox: 105, oy: 62 };
    const front = { pos: new THREE.Vector3(0, 0, 30), look: new THREE.Vector3(0, 0, 0), fov: 18, ox: 0, oy: 0 };
    const cp = new THREE.Vector3(), cl = new THREE.Vector3();

    function update(L0) {
      C.update(L0);
      vibe(L0);
      const lt = L0 - SHIFT;
      // 1) S1의 마지막 자세(오른쪽 정면)에서 → 바닥에 눕히며 등각 시점으로
      const k = seg(lt, 3.0, 7.2, easeSine);
      stack.rotation.x = lerp(Math.PI / 2, 0, k); stack.position.set(lerp(4.75, 0, k), lerp(-0.15, 0, k), lerp(2.6, 0, k)); stack.scale.setScalar(lerp(1.22 * 2.6 / LW, 1, k));
      const cam = S.camera; cp.lerpVectors(front.pos, iso.pos, k); cl.lerpVectors(front.look, iso.look, k); cam.position.copy(cp); cam.fov = lerp(front.fov, iso.fov, k);
      cam.setViewOffset(1920, 1080, lerp(front.ox, iso.ox, k), lerp(front.oy, iso.oy, k), 1920, 1080); cam.updateProjectionMatrix(); cam.lookAt(cl);
      // 2) 분해: 층이 위로 벌어진다
      const ex = seg(lt, 6.4, 8.6, easeOut);
      L.forEach((d, i) => { d.position.y = i * GAP * ex; });
      // 3) 층별 등장: 추출 → 규칙 → AI
      const errOn = seg(lt, 15.2, 16.0), dimOthers = 1 - 0.65 * errOn * (1 - seg(lt, 32.5, 33.5));
      const la = [1, seg(lt, 8.8, 9.8), seg(lt, 11.0, 11.8), seg(lt, 13.8, 14.6)];
      L.forEach((d, i) => setOpacity(d, la[i] * (i === 2 ? 1 : dimOthers) * (i === 0 ? 1 : ex > 0.05 ? 1 : 0)));
      const sp = inv(11.4, 14.4, lt); scan.position.set(0, lerp(0.5 - rowY(0) / H, 0.5 - rowY(5) / H, sp) * LW * 1.414, 0.006); scan.material.opacity = (sp > 0 && sp < 1) ? 0.9 : 0;
      const fix = seg(lt, 30.0, 30.6); swap(fix > 0.5);
      badRow.material.opacity = seg(lt, 14.2, 14.6) * (1 - fix) * (0.75 + 0.25 * Math.sin(lt * 6) * (1 - seg(lt, 17, 18))); okRow.material.opacity = fix;
      S.plane.material.opacity = 0.12 * (0.4 + 0.6 * ex);
      // 안내선·라벨
      const lab = (i) => seg(lt, [7.6, 9.0, 11.2, 14.0][i], [8.3, 9.7, 11.9, 14.7][i]);
      [[0, 0], [1, 0], [1, 1], [0, 1]].forEach((c, j) => { const a = screenOf(L[0], c, cam), b = screenOf(L[3], c, cam); const g = guides[j];
        g.setAttribute('x1', a[0]); g.setAttribute('y1', a[1]); g.setAttribute('x2', b[0]); g.setAttribute('y2', b[1]); g.style.opacity = 0.55 * seg(lt, 7.0, 8.4) * dimOthers; });
      L.forEach((d, i) => { const p = screenOf(d, [0, 0.5], cam); const a = lab(i) * (i === 2 ? 1 : dimOthers);
        lead[i].setAttribute('x1', 300); lead[i].setAttribute('y1', p[1]); lead[i].setAttribute('x2', lerp(300, p[0] - 10, lab(i))); lead[i].setAttribute('y2', p[1]); lead[i].style.opacity = a;
        leadDot[i].setAttribute('cx', p[0] - 10); leadDot[i].setAttribute('cy', p[1]); leadDot[i].style.opacity = a;
        labs[i].style.left = '112px'; labs[i].style.top = (p[1] - 26) + 'px'; show(labs[i], a, 6); });
      // 4) 오류 발견: 합계 행 → 큰 수치로 이어짐(이 순간 나머지는 물러남)
      const e = screenOf(L[2], [0.92, rowY(5) / H], cam);
      errPath.setAttribute('d', `M ${e[0] + 8} ${e[1]} C ${e[0] + 120} ${e[1]} 1200 430 1286 430`); draw(errPath, seg(lt, 15.6, 16.6, easeSine) * (1 - seg(lt, 32.6, 33.4)));
      errDot.setAttribute('cx', e[0] + 4); errDot.setAttribute('cy', e[1]); errDot.style.opacity = errOn * (1 - fix) * (1 - seg(lt, 32.6, 33.4));
      const hOut = 1 - seg(lt, 32.6, 33.4);
      const bu = pulse(lt, 15.8, 16.3, 18.3, 18.9); burst.style.opacity = bu; burst.style.visibility = bu < 0.01 ? 'hidden' : 'visible';
      burst.querySelector('.n').style.transform = `scale(${lerp(0.82, 1, seg(lt, 15.8, 16.8, easeOut))})`; burst.querySelector('.n').style.transformOrigin = '0 100%';
      show(hero, seg(lt, 16.2, 16.8) * hOut, 0);
      const pop = seg(lt, 16.4, 17.4, easeOut);
      H$('.val .bad').style.transform = `scale(${lerp(0.55, 1, pop)})`; H$('.val .bad').style.opacity = pop * (1 - fix);
      H$('.val .good').style.opacity = fix; H$('.val .good').style.transform = `translateY(${(1 - fix) * 30}px)`;
      H$('.val .rule').style.opacity = seg(lt, 17.4, 18.0) * (1 - fix);
      H$('.k .bad').style.opacity = 1 - fix; H$('.k .ok').style.opacity = fix;
      const cb = H$('.calc b'); const want = fix > 0.5 ? '40%' : '35%'; if (cb.textContent !== want) cb.textContent = want; cb.style.color = fix > 0.5 ? 'var(--teal)' : '';
      show(H$('.field'), seg(lt, 16.6, 17.2), 8);
      H$('.line').style.transform = `scaleX(${seg(lt, 18.0, 18.8)})`;
      show(H$('.who'), seg(lt, 18.6, 19.6), 10); show(H$('.back'), seg(lt, 22.0, 23.0), 12);
      // 5) 업무 순서: 이전(길게 반복) → 지금(짧은 자가 점검 고리) → 제출 → 승인
      show(flowHead, seg(lt, 24.6, 25.2), 6); show(flowNames[0], seg(lt, 24.8, 25.4), 6); show(flowNames[1], seg(lt, 27.8, 28.4), 6);
      oldItems.forEach((n, i) => show(n, seg(lt, 25.0 + i * 0.28, 25.4 + i * 0.28), 0, -10));
      newItems.forEach((n, i) => show(n, seg(lt, 28.0 + i * 0.32, 28.4 + i * 0.32), 0, -10));
      const sub = newItems.find(n => n.dataset.k === 's'), apv = newItems.find(n => n.dataset.k === 'a');
      sub.classList.toggle('on', lt > 31.2); apv.classList.toggle('on', lt > 32.0);
      flows.style.opacity = 1;
      // 6) 결론 문구
      show(head.children[0], seg(lt, 33.4, 34.2), 14); show(head.children[1], seg(lt, 34.0, 35.0, easeOut), 20);
    }
    return { scene: S.scene, camera: S.camera, update };
  },
};
