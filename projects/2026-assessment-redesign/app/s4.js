// SCENE 04 도구가 시스템이 되다 (1:40–2:25) — 영역별로 차례로 시선을 안내한다
import { THREE, el, svgEl, show, draw, seg, pulse, lerp, clamp, inv, easeOut, easeSine, makeScene, docMesh, setOpacity, toU, PX, countUp } from './core.js';
import { chap, overlay } from './kit.js';
import { planDoc, minutesDoc, examDoc, cutDoc, histDoc, gradeDoc, sumDoc, letterDoc, resultMinutesDoc } from '../frames/docs2d.js';
import { T } from './script.js';

const css = `
.s4 .box { position: absolute; border: 1.4px solid rgba(236,230,218,.75); }
.s4 .box.dash { border-style: dashed; border-color: rgba(236,230,218,.55); }
.s4 .box.portal { border-color: var(--tealL); }
.s4 .tag { position: absolute; font: 600 12px/1 var(--sans); letter-spacing: .14em; padding: 6px 8px 5px; background: var(--char); white-space: nowrap; color: rgba(236,230,218,.8); }
.s4 .tag.portal { color: var(--tealL); }
.s4 .nlab { position: absolute; width: 190px; text-align: center; font: 600 15px/1.3 var(--sans); color: #ece6da; letter-spacing: -.01em; }
.s4 .nlab small { display: block; font: 400 12.5px/1.4 var(--sans); color: rgba(236,230,218,.55); margin-top: 3px; }
.s4 .band { position: absolute; left: 112px; top: 548px; width: 968px; height: 44px; display: flex; align-items: center; justify-content: center; gap: 14px; font: 500 14px/1 var(--sans); color: rgba(236,230,218,.72); }
.s4 .band b { font-weight: 600; color: #ece6da; }
.s4 .nums { position: absolute; left: 1188px; top: 236px; width: 620px; }
.s4 .nums .k { font: 600 13px/1 var(--sans); letter-spacing: .2em; color: var(--tealL); }
.s4 .num { display: grid; grid-template-columns: auto 1fr; align-items: end; gap: 0 26px; padding: 14px 0 16px; border-bottom: 1px solid rgba(236,230,218,.28); }
.s4 .num .v { font: 800 150px/0.84 var(--sans); letter-spacing: -.055em; color: #f1ebdf; font-variant-numeric: tabular-nums; white-space: nowrap; }
.s4 .num .d { padding-bottom: 8px; font: 600 21px/1.3 var(--sans); letter-spacing: -.02em; color: #f1ebdf; }
.s4 .num .d small { display: block; font: 400 15px/1.45 var(--sans); color: rgba(236,230,218,.58); margin-top: 4px; }
.s4 .num .v .sl { color: rgba(236,230,218,.38); font-weight: 300; }
.s4 .num .v .p { position: relative; display: inline-block; }
.s4 .num .v .p i { position: absolute; left: 4px; top: 132px; font: 600 13px/1 var(--sans); font-style: normal; letter-spacing: .12em; color: var(--tealL); white-space: nowrap; }
.s4 .num .v .a1 { color: var(--tealL); }
.s4 .when { margin-top: 18px; font: 500 14px/1.5 var(--sans); color: rgba(236,230,218,.6); }
.s4 .when b { color: #f1ebdf; font-weight: 600; }
.s4 .fin { position: absolute; left: var(--m); bottom: 124px; font: 700 40px/1.3 var(--sans); letter-spacing: -.035em; color: #f1ebdf; }
.s4 .fin span { color: var(--tealL); }
.s4 .fin::before { content: ''; position: absolute; left: 0; top: -24px; width: 36px; height: 2px; background: currentColor; opacity: .5; }
.s4 .legend { position: absolute; right: var(--m); bottom: 134px; display: flex; gap: 26px; font: 500 13px/1 var(--sans); color: rgba(236,230,218,.7); }
.s4 .legend i { display: inline-block; width: 30px; vertical-align: middle; margin-right: 8px; border-top: 2px solid var(--tealL); }
.s4 .legend i.d { border-top: 2px dashed rgba(236,230,218,.75); }
.s4 .legend i.o { border-top: 1.6px solid rgba(236,230,218,.55); }
.s4 .legend .box { display: inline-block; width: 18px; height: 12px; border: 1.4px solid var(--tealL); vertical-align: middle; margin-right: 8px; }
.s4 .focus { position: absolute; font: 600 13px/1 var(--sans); letter-spacing: .2em; color: var(--tealL); }
.s4 .burst { position: absolute; inset: 0; z-index: 12; background: #1c1d20; }
.s4 .burst .in { position: absolute; left: var(--m); top: 220px; }
.s4 .burst .k { font: 600 15px/1 var(--sans); letter-spacing: .22em; color: var(--tealL); }
.s4 .burst .v { font: 800 560px/0.8 var(--sans); letter-spacing: -.07em; color: #f1ebdf; margin-top: 34px; font-variant-numeric: tabular-nums; }
.s4 .burst .d { position: absolute; left: 1290px; top: 560px; font: 700 44px/1.25 var(--sans); letter-spacing: -.035em; color: #f1ebdf; }
.s4 .burst .d small { display: block; font: 400 22px/1.5 var(--sans); color: rgba(236,230,218,.62); letter-spacing: 0; margin-top: 14px; }
.s4 .order { position: absolute; font: 500 12px/1 var(--sans); letter-spacing: .08em; color: rgba(236,230,218,.5); }
.s4 .foot2 { position: absolute; right: var(--m); top: 142px; font: 500 13px/1 var(--sans); letter-spacing: .12em; color: rgba(236,230,218,.45); }`;

export default {
  meta: { id: 's4', title: '도구가 시스템이 되다', start: T.s4[0], end: T.s4[1], bg: '#1c1d20', dark: true },
  build(root) {
    root.classList.add('s4'); el('style', null, css, root);
    const S = makeScene({ shadowPlane: { opacity: 0.32 }, light: [-4, 6, 16], shadowSoft: 12, env: 0.4 });
    const boxesL = el('div', null, null, root);
    const ov = overlay(root);
    const C = chap(root, 4, '도구가 시스템이 되다', '개별 프로그램의 연결');
    el('div', 'foot2', '재현 화면 · 운영 기록 외 가상 데이터', root);
    const box = (x, y, w, h, cls) => { const d = el('div', 'box ' + cls, null, boxesL); Object.assign(d.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); return d; };
    const tag = (x, y, t, cls = '') => { const d = el('div', 'tag ' + cls, t, root); d.style.left = x + 'px'; d.style.top = y + 'px'; return d; };
    const label = (cx, y, t, s) => { const d = el('div', 'nlab', `${t}<small>${s}</small>`, root); d.style.left = (cx - 95) + 'px'; d.style.top = y + 'px'; return d; };
    const node = (draw, cx, cy, wpx, opt = {}) => { const [x, y] = toU(cx, cy); const m = docMesh(draw, { w: wpx / PX, px: 900, transparent: !!opt.transparent, unlit: !!opt.transparent });
      m.position.set(x, y, 0.35); m.rotation.z = opt.rz || 0; m.userData.home = [x, y]; S.scene.add(m); return m; };
    // 영역 A: 평가관리 포털(운영)
    const PY = 372, PXs = [232, 470, 708, 946], W = 118;
    const A = { box: box(112, 252, 968, 268, 'portal'), tag: tag(128, 240, '평가관리 포털 · 운영 중', 'portal'), nodes: [], labels: [], lines: [], heads: [], chips: [] };
    [[(g, w, h) => planDoc(g, w, h, {}), '평가계획서 검사', '분할·취합 · 검사 · AI 검토 · 승인 현황'], [(g, w, h) => minutesDoc(g, w, h, { checks: 5 }), '출제 협의', '협의 · 협의록 생성'],
     [cutDoc, '정기시험 추정분할점수', '성취도 기준선'], [histDoc, '정기시험 결과분석', '통계 · 분포']].forEach(([d, t, s], i) => {
      A.nodes.push(node(d, PXs[i], PY, W, { rz: [0.02, -0.03, 0.025, -0.02][i] })); A.labels.push(label(PXs[i], PY + 92, t, s)); });
    for (let i = 0; i < 3; i++) { const x1 = PXs[i] + W / 2 + 14, x2 = PXs[i + 1] - W / 2 - 14;
      A.lines.push(svgEl(ov, 'line', { x1, y1: PY, x2, y2: PY, stroke: 'rgba(236,230,218,.55)', 'stroke-width': 1.6 }));
      A.heads.push(svgEl(ov, 'path', { d: `M ${x2 - 8} ${PY - 5} L ${x2} ${PY} L ${x2 - 8} ${PY + 5}`, fill: 'none', stroke: 'rgba(236,230,218,.55)', 'stroke-width': 1.6 })); }
    // 실제 데이터 연계가 확인된 연결만 청록 실선으로 그린다(현재 확인된 목록 없음 → 업무 순서만 표시)
    const CONFIRMED_LINKS = [];
    // 영역 D: 통합 예정(점선 띠)
    const D = { box: box(112, 548, 968, 44, 'dash'), band: el('div', 'band', '<b>통합 예정</b><span>공통 검사 엔진 · 공통 데이터와 업무 규칙 표준화 · 인수인계 체계</span>', root),
      up: svgEl(ov, 'line', { x1: 596, y1: 520, x2: 596, y2: 548, stroke: 'rgba(236,230,218,.6)', 'stroke-width': 1.6, 'stroke-dasharray': '6 6' }), downs: [] };
    // 영역 B·C: 별도 프로그램 / 독립 도구·관리자 배포
    const LY = 718, LX = [208, 398, 588, 778, 968], BW = 176;
    const lower = [[examDoc, '시험 인쇄 · 교차 검토', '인쇄 일정 · 원안지', '', '별도 프로그램 · 운영'], [sumDoc, '학기말 분할점수 취합', '학년별 일괄 취합', '', '별도 프로그램 · 운영'],
      [letterDoc, '성취도 안내 가정통신문', '학년별 자동 생성', '', '별도 프로그램 · 운영'], [gradeDoc, '수행평가 급간 검사', '허용점수 × 입력 점수', '', '독립 도구 · 개선 중'],
      [resultMinutesDoc, '학기말 결과분석 협의록', '11.27. 관리자 배포', 'dev', '관리자 배포 · 검증 중']];
    const L = lower.map(([d, t, s, cls, st], i) => { const x = LX[i] - BW / 2;
      const o = { box: box(x, 620, BW, 262, cls === 'dev' ? 'dash' : ''), tag: tag(x + 8, 608, st), node: node(d, LX[i], LY, 104, cls === 'dev' ? { transparent: true } : { rz: [0.03, -0.02, 0.02, -0.03, 0][i] }), lab: label(LX[i], LY + 84, t, s) };
      D.downs.push(svgEl(ov, 'line', { x1: LX[i], y1: 592, x2: LX[i], y2: 620, stroke: 'rgba(236,230,218,.6)', 'stroke-width': 1.6, 'stroke-dasharray': '6 6' })); return o; });
    // 영역 E: 운영 기록
    const nums = el('div', 'nums', `<div class="k">운영 기록</div>
      <div class="num" id="n1"><span class="v">642</span><span class="d">제출 전 검사 이력<small>건 · 검사일시가 기록된 행 수<br>(고유 문서 수가 아님)</small></span></div>
      <div class="num" id="n2"><span class="v">515</span><span class="d">AI 검토 기록<small>행 · 기록표의 행 수</small></span></div>
      <div class="num" id="n3"><span class="v"><span class="p a1">57<i>최종승인</i></span><span class="sl">/</span><span class="p a2">57<i>평가계획 대상</i></span></span><span class="d">최종승인 상태<small>평가계획 대상 57개<br>학년·과목 조합 모두</small></span></div>
      <div class="when"><b>2026. 11. 28.</b> 조회 기준 · 운영 MASTER 집계 · 조회 시점의 상태</div>`, root);
    const nk = nums.querySelector('.k'), n1 = nums.querySelector('#n1'), n2 = nums.querySelector('#n2'), n3 = nums.querySelector('#n3'), when = nums.querySelector('.when');
    const v1 = n1.querySelector('.v'), v2 = n2.querySelector('.v'), a1 = n3.querySelector('.a1'), a2 = n3.querySelector('.a2'), sl = n3.querySelector('.sl'), d3 = n3.querySelector('.d');
    const burst = el('div', 'burst', '<div class="in"><div class="k">운영 기록 · 2026. 11. 28. 조회 기준</div><div class="v">642</div></div><div class="d">제출 전 검사 이력<small>건 · 검사일시가 기록된 행 수<br>고유 문서 수가 아닙니다.</small></div>', root);
    const bv = burst.querySelector('.v');
    const fin = el('div', 'fin', '도구를 만드는 것에서, <span>업무를 설계하는 것으로.</span>', root);
    const legend = el('div', 'legend', '<span><i class="o"></i>업무 순서</span><span><i class="d"></i>구축 예정 연결</span><span><b class="box"></b>한 테두리 = 같은 포털 안의 기능</span>', root);
    // 영역별 강조 구간
    const Z = { A: [2.0, 9.6], B: [9.6, 12.6], C: [12.6, 15.0], D: [15.0, 17.0], E: [17.0, 30.0] };
    const nodeIn = (m, t0, lt, a) => { const p = seg(lt, t0, t0 + 0.8, easeOut); m.position.set(m.userData.home[0], m.userData.home[1] + (1 - p) * 0.35, 0.35 + (1 - p) * 4); setOpacity(m, p * a); if (p < 0.92) m.castShadow = false; return p; };
    const focusA = (lt, [a, b]) => { // 현재 영역은 밝게, 지난 영역은 낮게, 끝(30s~)에는 전체가 다시 밝게
      if (lt < a) return 0; const after = seg(lt, b, b + 0.6); const allBack = seg(lt, 30.0, 31.0); return lerp(1, 0.3, after * (1 - allBack)); };

    function update(lt) {
      C.update(lt);
      S.camera.position.set(lerp(0.8, 0, seg(lt, 0, 16, easeSine)), lerp(-0.3, 0, seg(lt, 0, 16, easeSine)), lerp(27.5, 30, seg(lt, 0, 16, easeSine))); S.camera.lookAt(lerp(-1.2, 0, seg(lt, 0, 16, easeSine)), 0, 0);
      // A 포털
      const aA = focusA(lt, Z.A);
      A.box.style.opacity = seg(lt, 2.0, 2.8) * aA; show(A.tag, seg(lt, 2.4, 3.0) * aA, 6);
      A.nodes.forEach((m, i) => { nodeIn(m, 2.6 + i * 1.4, lt, aA); show(A.labels[i], seg(lt, 3.0 + i * 1.4, 3.6 + i * 1.4) * aA, 8); });
      A.lines.forEach((l, i) => { const p = seg(lt, 3.6 + i * 1.4, 4.2 + i * 1.4); draw(l, p); l.style.opacity = aA; A.heads[i].style.opacity = (p > 0.95 ? 1 : 0) * aA; });
      // B 별도 프로그램, C 독립 도구·관리자 배포
      const aB = focusA(lt, Z.B), aC = focusA(lt, Z.C);
      L.forEach((o, i) => { const z = i < 3 ? Z.B : Z.C, a = i < 3 ? aB : aC, t0 = z[0] + (i < 3 ? i : i - 3) * 0.7;
        o.box.style.opacity = seg(lt, t0, t0 + 0.5) * a; show(o.tag, seg(lt, t0 + 0.2, t0 + 0.7) * a, 6); nodeIn(o.node, t0 + 0.1, lt, a * (i === 4 ? 0.85 : 1)); show(o.lab, seg(lt, t0 + 0.4, t0 + 1.0) * a, 8); });
      // D 통합 예정: 점선이 위아래로 이어진다
      const aD = focusA(lt, Z.D);
      D.box.style.opacity = seg(lt, 15.0, 15.6) * aD; show(D.band, seg(lt, 15.3, 15.9) * aD, 0);
      draw(D.up, seg(lt, 15.6, 16.2)); D.up.style.opacity = aD; D.downs.forEach((l, i) => { draw(l, seg(lt, 15.8 + i * 0.12, 16.3 + i * 0.12)); l.style.opacity = aD; });
      // E 운영 기록: 숫자가 차례로
      show(nk, seg(lt, 19.7, 20.2), 6);
      const bu = pulse(lt, 16.9, 17.4, 19.6, 20.2); burst.style.opacity = bu; burst.style.visibility = bu < 0.01 ? 'hidden' : 'visible';
      countUp(bv, 642, inv(17.3, 19.0, lt));
      show(n1, seg(lt, 19.8, 20.4), 14); v1.textContent = '642';
      show(n2, seg(lt, 20.4, 21.0), 14); countUp(v2, 515, inv(20.5, 22.3, lt));
      // 57/57: 먼저 대상 57 → 그다음 최종승인 57이 같은 수로 채워진다
      show(n3, seg(lt, 23.6, 24.3), 14);
      a2.style.opacity = seg(lt, 23.8, 24.4); sl.style.opacity = seg(lt, 25.2, 25.6); a1.style.opacity = seg(lt, 25.4, 26.0);
      countUp(a1.firstChild, 57, inv(25.4, 27.0, lt)); a1.querySelector('i').style.opacity = seg(lt, 26.4, 27.0); a2.querySelector('i').style.opacity = seg(lt, 24.2, 24.8);
      show(d3, seg(lt, 27.0, 27.6), 8); show(when, seg(lt, 27.6, 28.2), 6);
      const eDim = 1 - 0.5 * seg(lt, 30.0, 31.0); nums.style.opacity = eDim;
      S.plane.material.opacity = 0.32;
      // 마무리: 전체 체계가 다시 밝아지고 결론 문구
      show(fin, seg(lt, 30.4, 31.4, easeOut), 16); show(legend, seg(lt, 31.0, 31.6), 6);
    }
    return { scene: S.scene, camera: S.camera, update };
  },
};
