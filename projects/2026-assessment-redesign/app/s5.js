// SCENE 05 숫자는 프로그램이, 의미는 교사가 (2:25–3:05)
import { THREE, el, svgEl, show, draw, seg, pulse, lerp, clamp, inv, easeOut, easeSine, makeScene, docMesh, canvasTex, screenOf, setOpacity, toU, PX } from './core.js';
import { chap, overlay } from './kit.js';
import { F, COL } from '../frames/docs2d.js';
import { T } from './script.js';

// 가상 데이터(재현)
const ROWS = [['1반', '68.4', 5, 7, 8, 4, 2], ['2반', '71.2', 6, 8, 7, 4, 1], ['3반', '65.9', 4, 6, 9, 5, 2], ['4반', '69.7', 5, 7, 8, 4, 2], ['전체', '68.8', 20, 28, 32, 17, 7]];
const RATIO = ['비율(%)', '', '19.2', '26.9', '30.8', '16.3', '6.7'];
const WRONG = ['2반', '6', '8', '7', '4', '1', '—']; // 머리글을 한 줄 더 읽어 한 칸씩 밀린 값
const css = `
.s5 .mm { position: absolute; left: 650px; top: 214px; width: 1158px; }
.s5 .mm .t { font: 700 30px/1.2 var(--sans); letter-spacing: -.03em; }
.s5 .mm .m { font: 500 14px/1 var(--sans); color: var(--ink3); margin-top: 10px; letter-spacing: .04em; }
.s5 table { border-collapse: collapse; width: 100%; margin-top: 22px; font: 500 22px/1 var(--sans); font-variant-numeric: tabular-nums; }
.s5 th { font: 600 14px/1 var(--sans); letter-spacing: .08em; color: var(--ink2); text-align: right; padding: 10px 14px; border-bottom: 2px solid var(--ink); }
.s5 th:first-child, .s5 td:first-child { text-align: left; }
.s5 td { padding: 0 14px; height: 44px; text-align: right; border-bottom: 1px solid rgba(29,30,33,.18); position: relative; }
.s5 td .c { display: inline-block; }
.s5 tr.sum td { font-weight: 700; border-bottom: 2px solid var(--ink); }
.s5 td.fill { background: rgba(31,124,117,.10); }
.s5 td.bad { color: var(--amber); background: rgba(217,128,42,.14); }
.s5 .stat { position: absolute; left: 650px; top: 297px; width: 1158px; height: 326px; border: 2px solid var(--teal); }
.s5 .stat i { position: absolute; right: -2px; top: -26px; font: 600 12px/1 var(--sans); font-style: normal; letter-spacing: .16em; color: #f4efe5; background: var(--teal); padding: 6px 8px; }
.s5 .an { position: absolute; left: 650px; top: 648px; width: 1158px; height: 150px; border: 1.4px dashed var(--ink2); padding: 16px 20px; }
.s5 .an .h { font: 600 15px/1 var(--sans); letter-spacing: .04em; }
.s5 .an .h small { font-weight: 400; color: var(--ink3); margin-left: 10px; }
.s5 .an .lines { position: absolute; left: 20px; right: 20px; top: 56px; height: 72px; background: repeating-linear-gradient(to bottom, transparent 0 23px, rgba(29,30,33,.13) 23px 24px); }
.s5 .an .cur { position: absolute; left: 22px; top: 60px; width: 2px; height: 20px; background: var(--ink); }
.s5 .an .who { position: absolute; right: 20px; top: 14px; font: 700 15px/1 var(--sans); color: var(--teal); letter-spacing: .02em; }
.s5 .phr { position: absolute; left: var(--m); top: 300px; z-index: 6; }
.s5 .phr .a { font: 300 64px/1.2 var(--sans); letter-spacing: -.04em; color: var(--ink3); }
.s5 .phr .b { font: 800 112px/1.08 var(--sans); letter-spacing: -.055em; margin-top: 10px; white-space: nowrap; }
.s5 .phr .b span { color: var(--teal); }
.s5 .steps { position: absolute; left: 650px; top: 826px; display: flex; gap: 0; align-items: center; }
.s5 .stp { font: 600 16px/1 var(--sans); padding: 12px 16px; border: 1.4px solid var(--ink3); color: var(--ink3); white-space: nowrap; display: flex; gap: 10px; align-items: center; }
.s5 .stp small { font-weight: 400; font-size: 13px; }
.s5 .stp.on { border-color: var(--ink); color: var(--ink); }
.s5 .stp.hot { border-color: var(--amber); color: var(--amber); }
.s5 .stp.cur { background: var(--ink); color: #f4efe5; border-color: var(--ink); }
.s5 .stp svg { width: 18px; height: 18px; }
.s5 .ar { width: 26px; height: 1.4px; background: var(--ink3); }
.s5 .why { position: absolute; font: 600 15px/1.4 var(--sans); color: var(--amber); white-space: nowrap; }
.s5 .why small { display: block; color: var(--ink2); font-weight: 400; font-size: 13px; }
.s5 .status { position: absolute; left: 650px; top: 902px; font: 500 14px/1.6 var(--sans); color: var(--ink2); }
.s5 .status b { color: var(--ink); font-weight: 700; }
.s5 .foot2 { position: absolute; right: var(--m); top: 142px; font: 500 13px/1 var(--sans); letter-spacing: .12em; color: var(--ink3); }`;

const HEADV = [0.2, 0.33]; // 성적집계표 머리글 2행의 세로 범위(정규화)
function sumSheet(g, w, h) { g.fillStyle = '#fbfaf7'; g.fillRect(0, 0, w, h); const A = {}; g.textBaseline = 'middle';
  g.fillStyle = '#2f5d4f'; g.fillRect(0, 0, w, h * 0.12); g.fillStyle = '#f2f6f3'; g.font = `600 ${h * 0.05}px ${F.sans}`; g.fillText('성적집계표.xlsx · 나이스 내려받기 (재현)', w * 0.04, h * 0.06);
  const cols = [0.04, 0.2, 0.36, 0.48, 0.6, 0.72, 0.84, 0.96];
  g.fillStyle = '#e6ebe7'; g.fillRect(w * 0.04, h * HEADV[0], w * 0.92, h * (HEADV[1] - HEADV[0]));
  g.fillStyle = '#2b3a33'; g.font = `600 ${h * 0.04}px ${F.sans}`; g.fillText('성취도별 인원', w * 0.52, h * 0.235); ['학급', '평균', 'A', 'B', 'C', 'D', 'E'].forEach((s, i) => g.fillText(s, w * (cols[i] + 0.02), h * 0.3));
  g.strokeStyle = 'rgba(40,60,50,.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(w * 0.36, h * 0.265); g.lineTo(w * 0.96, h * 0.265); g.stroke();
  ROWS.forEach((r, i) => { const y = h * (0.4 + i * 0.1); g.strokeStyle = 'rgba(40,60,50,.14)'; g.strokeRect(w * 0.04, y - h * 0.05, w * 0.92, h * 0.1);
    g.fillStyle = '#22302a'; g.font = `${i === 4 ? 700 : 400} ${h * 0.045}px ${F.sans}`; r.forEach((c, j) => g.fillText(String(c), w * (cols[j] + 0.02), y)); A['r' + i] = [0.9, y / h]; });
  return A; }
function freqSheet(g, w, h) { g.fillStyle = '#fbfaf7'; g.fillRect(0, 0, w, h); const A = {}; g.textBaseline = 'middle';
  g.fillStyle = '#2f5d4f'; g.fillRect(0, 0, w, h * 0.12); g.fillStyle = '#f2f6f3'; g.font = `600 ${h * 0.05}px ${F.sans}`; g.fillText('도수분포표.xlsx · 나이스 내려받기 (재현)', w * 0.04, h * 0.06);
  const bins = ['90–100', '80–89', '70–79', '60–69', '50–59', '0–49'], vals = [[3, 4, 2, 3], [5, 6, 4, 5], [7, 7, 8, 7], [6, 5, 6, 6], [3, 3, 4, 3], [2, 1, 2, 2]];
  g.fillStyle = '#e6ebe7'; g.fillRect(w * 0.04, h * 0.2, w * 0.92, h * 0.1); g.fillStyle = '#2b3a33'; g.font = `600 ${h * 0.042}px ${F.sans}`;
  ['구간', '1반', '2반', '3반', '4반'].forEach((s, i) => g.fillText(s, w * (0.06 + i * 0.19), h * 0.25));
  bins.forEach((b, i) => { const y = h * (0.36 + i * 0.1); g.strokeStyle = 'rgba(40,60,50,.14)'; g.lineWidth = 2; g.strokeRect(w * 0.04, y - h * 0.05, w * 0.92, h * 0.1);
    g.fillStyle = '#22302a'; g.font = `400 ${h * 0.042}px ${F.sans}`; g.fillText(b, w * 0.06, y); vals[i].forEach((v, j) => g.fillText(String(v), w * (0.25 + j * 0.19), y)); });
  A.mid = [0.9, 0.6]; return A; }

export default {
  meta: { id: 's5', title: '숫자는 프로그램이, 의미는 교사가', start: T.s5[0], end: T.s5[1], bg: '#ece6da' },
  build(root) {
    root.classList.add('s5'); el('style', null, css, root);
    const S = makeScene({ shadowPlane: { opacity: 0.14 }, light: [-6, 8, 16] });
    const ov = overlay(root);
    const C = chap(root, 5, '숫자는 프로그램이, 의미는 교사가', '개별 프로그램의 연결 · 검증');
    el('div', 'foot2', '재현 화면 · 가상 데이터', root);
    const sA = docMesh(sumSheet, { w: 4.0, ratio: 0.62, px: 1400 }), sB = docMesh(freqSheet, { w: 3.6, ratio: 0.66, px: 1300 });
    S.scene.add(sA, sB);
    const hA = toU(340, 450), hB = toU(390, 740); sA.userData.home = [...hA, 1.2, 0.02]; sB.userData.home = [...hB, 0.7, -0.03];
    // 머리글 2행 강조(오류 원인)
    const { tex: hlTex } = canvasTex(800, 120, (g, w, h) => { g.fillStyle = 'rgba(217,128,42,.28)'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d9802a'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); });
    const hl = new THREE.Mesh(new THREE.PlaneGeometry(4.0 * 0.92, 4.0 * 0.62 * (HEADV[1] - HEADV[0])), new THREE.MeshBasicMaterial({ map: hlTex, transparent: true, toneMapped: false, depthWrite: false }));
    hl.position.set(0, (0.5 - (HEADV[0] + HEADV[1]) / 2) * 4.0 * 0.62, 0.008); sA.add(hl);
    // 협의록
    const mm = el('div', 'mm', `<div class="t">학기말 결과분석 협의록</div><div class="m">한국사 · 1학년 · 재현 화면 · 가상 데이터</div>
      <table><thead><tr><th>학급</th><th>평균</th><th>A</th><th>B</th><th>C</th><th>D</th><th>E</th></tr></thead><tbody>
      ${ROWS.map((r, i) => `<tr class="${i === 4 ? 'sum' : ''}">${r.map((c, j) => `<td><span class="c">${j ? '' : c}</span></td>`).join('')}</tr>`).join('')}
      <tr>${RATIO.map((c, j) => `<td><span class="c">${j ? '' : c}</span></td>`).join('')}</tr></tbody></table>`, root);
    const trs = [...mm.querySelectorAll('tbody tr')];
    const stat = el('div', 'stat', '<i>프로그램이 정리</i>', root);
    const an = el('div', 'an', '<div class="h">분석 · 원인 · 개선방안<small>왜 이런 결과가 나왔는가 · 다음 수업에서 무엇을 바꿀 것인가</small></div><div class="who">교사 작성</div><div class="lines"></div><div class="cur"></div>', root);
    const cur = an.querySelector('.cur');
    const phr = el('div', 'phr', '<div class="a">숫자는 프로그램이.</div><div class="b">숫자의 의미는 <span>교사</span>가.</div>', root);
    const chips = ROWS.concat([RATIO]).map(() => el('div', null, null, root));
    chips.forEach(c => Object.assign(c.style, { position: 'absolute', width: '58px', height: '14px', background: '#1f7c75', marginLeft: '-29px', marginTop: '-7px' }));
    const steps = el('div', 'steps', `<span class="stp" data-i="0">① 발견<small>값이 한 칸씩 밀림</small></span><i class="ar"></i><span class="stp" data-i="1">② 원인 확인<small>표 머리글 2행 중복 판독</small></span><i class="ar"></i>
      <span class="stp" data-i="2">③ 수정</span><i class="ar"></i><span class="stp" data-i="3"><svg viewBox="0 0 18 18"><circle cx="9" cy="9" r="7" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="30 14"/></svg>④ 재검증 중</span>`, root);
    const st = [...steps.querySelectorAll('.stp')], spin = steps.querySelector('svg');
    const why = el('div', 'why', '머리글이 두 줄<small>첫 줄을 제목으로, 둘째 줄을 데이터로 읽음</small>', root);
    const whyLine = svgEl(ov, 'path', { fill: 'none', stroke: '#d9802a', 'stroke-width': 1.6 });
    const status = el('div', 'status', '<b>2026. 11. 27.</b> v78 관리자 전용 배포 · 개발·검증 단계 &nbsp;/&nbsp; <b>11. 30.</b> 실제 엑셀 머리글 중복 판독 문제 발견 · 검토 중', root);
    const RT = (i) => 3.4 + i * 1.3; // 행 채우기 시각
    const ROWDATA = ROWS.map(r => r.map(String)).concat([RATIO]);

    function update(lt) {
      C.update(lt);
      S.camera.position.set(lerp(-0.5, 0, seg(lt, 0, 12, easeSine)), 0, lerp(29, 30, seg(lt, 0, 12, easeSine))); S.camera.lookAt(0, 0, 0);
      // 엑셀 두 장: 등장 → (12s) 옆으로 물러나며 흐려짐 → (20s) 오류 확인을 위해 다시 앞으로
      const back = seg(lt, 11.8, 12.8) * (1 - seg(lt, 19.8, 20.8));
      [sA, sB].forEach((s, i) => { const h = s.userData.home, p = seg(lt, 0.4 + i * 0.5, 1.5 + i * 0.5, easeOut);
        s.position.set(h[0] - back * 1.4, h[1], h[2] + (1 - p) * 5); s.rotation.z = h[3]; setOpacity(s, p * (1 - 0.82 * back)); if (p < 0.92) s.castShadow = false; });
      hl.material.opacity = seg(lt, 22.8, 23.4) * (1 - seg(lt, 33.5, 34.5));
      show(mm.children[0], seg(lt, 1.0, 1.6), 8); show(mm.children[1], seg(lt, 1.2, 1.8), 8); mm.querySelector('table').style.opacity = seg(lt, 1.6, 2.4);
      // 숫자가 엑셀에서 협의록 칸으로
      const fixed = lt > 25.6, broken = lt > 20.6 && !fixed;
      trs.forEach((tr, i) => { const tds = [...tr.children]; const t0 = RT(i); const p = seg(lt, t0, t0 + 0.7, easeSine);
        const src = screenOf(i < 5 ? sA : sB, i < 5 ? sA.userData.anchors['r' + i] : sB.userData.anchors.mid, S.camera); const r = tds[3].getBoundingClientRect();
        const dst = [650 + 1158 * 0.55, 297 + 44 + i * 44 + 22 + 8];
        const c = chips[i]; c.style.left = lerp(src[0], dst[0], p) + 'px'; c.style.top = lerp(src[1], dst[1], p) - Math.sin(p * Math.PI) * 50 + 'px'; c.style.opacity = (p > 0 && p < 1) ? 1 : 0;
        tds.forEach((td, j) => { if (!j) return; const f = seg(lt, t0 + 0.55 + j * 0.06, t0 + 0.75 + j * 0.06);
          const val = broken && i === 1 ? WRONG[j] : ROWDATA[i][j]; td.firstChild.textContent = f > 0.5 ? val : ''; td.firstChild.style.opacity = f;
          td.classList.toggle('fill', pulse(lt, t0 + 0.6, t0 + 0.8, t0 + 1.4, t0 + 2.0) > 0.3); td.classList.toggle('bad', broken && i === 1); }); });
      // 핵심 순간: 채워진 통계는 물러나고 빈 분석 칸과 문구만 남는다
      const focus = seg(lt, 12.4, 13.2) * (1 - seg(lt, 19.4, 20.2));
      mm.style.opacity = (1 - 0.9 * focus).toFixed(3);
      show(stat, seg(lt, 11.0, 11.6) * (1 - seg(lt, 12.2, 12.8)), 0);
      show(an, seg(lt, 11.6, 12.4), 10); an.style.borderColor = lt > 12.6 && lt < 19.6 ? 'var(--teal)' : ''; an.style.borderStyle = lt > 12.6 && lt < 19.6 ? 'solid' : 'dashed'; an.style.borderWidth = lt > 12.6 && lt < 19.6 ? '2px' : '1.4px';
      cur.style.opacity = Math.floor(lt * 1.6) % 2 === 0 ? 1 : 0.05;
      show(phr.children[0], seg(lt, 12.6, 13.4) * (1 - seg(lt, 19.6, 20.2)), 14); show(phr.children[1], seg(lt, 13.6, 14.6, easeOut) * (1 - seg(lt, 19.6, 20.2)), 18);
      // 오류 → 원인 → 수정 → 재검증 중 (완료로 표시하지 않는다)
      show(steps, seg(lt, 20.4, 21.0), 8);
      const stage = lt < 22.8 ? 0 : lt < 25.4 ? 1 : lt < 27.4 ? 2 : 3;
      st.forEach((n, i) => { n.classList.toggle('on', lt > 20.6 && i < stage); n.classList.toggle('hot', lt > 20.6 && i === stage && i < 2); n.classList.toggle('cur', lt > 20.6 && i === stage && i >= 2); n.style.opacity = lt > 20.6 + i * 0.25 ? 1 : 0.35; });
      spin.style.transform = `rotate(${(lt * 220) % 360}deg)`;
      const w0 = screenOf(sA, [0.96, (HEADV[0] + HEADV[1]) / 2], S.camera);
      why.style.display = 'none';
      whyLine.style.opacity = 0;
      show(status, seg(lt, 29.0, 29.8), 8);
    }
    return { scene: S.scene, camera: S.camera, update };
  },
};
