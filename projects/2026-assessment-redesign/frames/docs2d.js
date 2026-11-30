// 업무 문서 그리기(캔버스) — 모든 데이터는 재현·가상. 각 함수는 지시선용 기준점(정규화 u,v)을 돌려준다.
export const F = { sans: `'Pretendard Variable', sans-serif`, serif: `'Noto Serif KR', serif` };
export const COL = { ink: '#1d1e21', ink2: '#55524b', ink3: '#8d877c', paper: '#f7f3ea', teal: '#1f7c75', tealBg: 'rgba(92,192,181,.32)', amber: '#d9802a', amberBg: 'rgba(217,128,42,.22)' };

function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let r = Math.imul(seed ^ (seed >>> 15), 1 | seed); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
export function grain(g, w, h, base = COL.paper, seed = 3, a = 0.035) {
  g.fillStyle = base; g.fillRect(0, 0, w, h); const r = rng(seed);
  for (let i = 0; i < w * h * 0.0025; i++) { const x = r() * w, y = r() * h, l = 2 + r() * 8, an = r() * 3.14;
    g.strokeStyle = r() > .5 ? `rgba(120,100,70,${a * r()})` : `rgba(255,255,255,${a * 1.5 * r()})`; g.lineWidth = .6;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); g.stroke(); }
}
const mark = (g, x, y, w, h, bg) => { g.fillStyle = bg; g.fillRect(x - 6, y - h * 0.62, w + 12, h * 1.2); };
const txt = (g, s, x, y, size, weight = 400, fam = F.sans, color = COL.ink) => { g.font = `${weight} ${size}px ${fam}`; g.fillStyle = color; g.fillText(s, x, y); return g.measureText(s).width; };

// 같은 정보(반복 입력의 대상)
export const SAME = { subj: '한국사 · 1학년', ratio: '지필 60% · 수행 40%' };
// 가상 데이터의 두 상태: 제출 전 오류(수행 35% → 합계 95%) / 작성자 수정 후(수행 40% → 합계 100%)
export const RATIO = { error: '지필 60% · 수행 35%', fixed: SAME.ratio };
export const planRows = (state = 'fixed') => [
  ['과목 · 학년', SAME.subj], ['성취기준', '[10한사01-02] 외 5개'], ['평가 방법', state === 'error' ? RATIO.error : RATIO.fixed],
  ['수행평가 영역', '역사 탐구 보고서 · 토론'], ['채점 기준', '5개 급간 · 20/18/16/14/12'], ['반영 비율 합계', state === 'error' ? '95%' : '100%'],
];
export const PLAN_ROWS = planRows('fixed');

// 평가계획서(학교 공문 양식: 결재란 + 표)
export function planDoc(g, w, h, o = {}) {
  grain(g, w, h, o.paper || COL.paper, o.seed || 3);
  const A = {}; const m = w * 0.08; g.textBaseline = 'middle';
  txt(g, '평가계획서', m, h * 0.07, w * 0.052, 700, F.serif);
  txt(g, o.meta || '2026학년도 2학기 · 재현 · 가상 데이터', m, h * 0.115, w * 0.022, 500, F.sans, COL.ink2);
  if (o.version) { g.font = `700 ${w * 0.026}px ${F.sans}`; const vw = g.measureText(o.version).width; g.fillStyle = o.versionColor || COL.ink; g.fillRect(w - m - vw - 24, h * 0.155, vw + 24, h * 0.034);
    g.fillStyle = '#f7f3ea'; g.fillText(o.version, w - m - vw - 12, h * 0.173); }
  const bx = w * 0.56, bw = (w - m - bx) / 4, by = h * 0.035, bh = h * 0.09;
  g.strokeStyle = 'rgba(29,30,33,.55)'; g.lineWidth = 2;
  ['담당', '부장', '교감', '교장'].forEach((s, i) => { g.strokeRect(bx + i * bw, by, bw, bh); g.beginPath(); g.moveTo(bx + i * bw, by + bh * .33); g.lineTo(bx + (i + 1) * bw, by + bh * .33); g.stroke();
    g.textAlign = 'center'; txt(g, s, bx + (i + .5) * bw, by + bh * .17, w * 0.018, 500); g.textAlign = 'left'; });
  g.fillStyle = COL.ink; g.fillRect(m, h * 0.2, w - 2 * m, 3);
  txt(g, '1. 평가 개요', m, h * 0.235, w * 0.02, 600, F.sans, COL.ink2);
  const top = h * 0.265, rh = (h * 0.62) / PLAN_ROWS.length;
  planRows(o.state).forEach(([k, v], i) => {
    const y = top + i * rh, yc = y + rh / 2;
    g.strokeStyle = 'rgba(29,30,33,.32)'; g.lineWidth = 2; g.strokeRect(m, y, w - 2 * m, rh);
    g.fillStyle = 'rgba(29,30,33,.055)'; g.fillRect(m, y, w * 0.27, rh);
    txt(g, k, m + w * 0.025, yc, w * 0.026, 600);
    const vx = m + w * 0.31; g.font = `400 ${w * 0.03}px ${F.serif}`; const vw = g.measureText(v).width;
    const hl = (o.hl || []).includes(i) ? COL.tealBg : (o.err === i ? COL.amberBg : null);
    if (hl) mark(g, vx, yc, vw, w * 0.03, hl);
    txt(g, v, vx, yc, w * 0.03, 400, F.serif, o.err === i ? '#8a4a10' : COL.ink);
    A['row' + i] = [(vx + vw + 10) / w, yc / h]; A['rowL' + i] = [(vx - 10) / w, yc / h]; A['rowMid' + i] = [(vx + vw / 2) / w, yc / h];
  });
  g.fillStyle = 'rgba(29,30,33,.18)'; for (let y = h * 0.91; y < h * 0.97; y += h * 0.022) g.fillRect(m, y, (w - 2 * m) * (y > h * .95 ? .5 : 1), 4);
  return A;
}

// 엑셀: 제출 현황
export function sheetDoc(g, w, h, o = {}) {
  g.fillStyle = '#fbfaf7'; g.fillRect(0, 0, w, h); const A = {};
  g.fillStyle = '#2f5d4f'; g.fillRect(0, 0, w, h * 0.075); g.textBaseline = 'middle';
  txt(g, '제출현황_2학기.xlsx', w * 0.03, h * 0.0375, h * 0.032, 600, F.sans, '#f2f6f3');
  const cols = ['학년', '과목', '평가 비율', '제출', '검토', '수정 요청', '재제출'], cw = [0.09, 0.15, 0.25, 0.1, 0.1, 0.14, 0.12];
  const rows = [['1', '국어', '지필 70% · 수행 30%', '○', '○', '', ''], ['1', '수학', '지필 70% · 수행 30%', '○', '○', '1', '○'], ['1', '영어', '지필 60% · 수행 40%', '○', '', '', ''],
    ['1', '한국사', SAME.ratio, '○', '○', '2', '○'], ['1', '통합사회', '지필 50% · 수행 50%', '○', '', '', ''], ['1', '통합과학', '지필 60% · 수행 40%', '', '', '', ''],
    ['2', '세계사', '지필 60% · 수행 40%', '○', '○', '1', ''], ['2', '동아시아사', '지필 60% · 수행 40%', '○', '', '', ''], ['2', '문학', '지필 70% · 수행 30%', '○', '○', '', ''],
    ['2', '확률과 통계', '지필 80% · 수행 20%', '', '', '', ''], ['3', '한국지리', '지필 60% · 수행 40%', '○', '○', '1', '○'], ['3', '생활과 윤리', '지필 60% · 수행 40%', '○', '', '', '']];
  const x0 = w * 0.03, y0 = h * 0.1, rh = h * 0.066;
  let x = x0; cols.forEach((c, j) => { g.fillStyle = '#e6ebe7'; g.fillRect(x, y0, w * cw[j], rh); txt(g, c, x + 10, y0 + rh / 2, h * 0.026, 600, F.sans, '#2b3a33'); x += w * cw[j]; });
  rows.forEach((r, i) => { let x = x0; const y = y0 + (i + 1) * rh;
    r.forEach((c, j) => { g.strokeStyle = 'rgba(40,60,50,.14)'; g.lineWidth = 1.5; g.strokeRect(x, y, w * cw[j], rh);
      if (r[1] === '한국사' && (j === 0 || j === 1)) { g.font = `400 ${h * .026}px ${F.sans}`; mark(g, x + 10, y + rh / 2, g.measureText(c).width, h * 0.026, COL.tealBg); } // 같은 정보: 학년·과목
      if (j === 5 && c) { g.fillStyle = 'rgba(217,128,42,.18)'; g.fillRect(x + 1, y + 1, w * cw[j] - 2, rh - 2); }
      txt(g, c, x + 10, y + rh / 2, h * 0.026, 400, F.sans, '#22302a');
      if (r[1] === '한국사' && j === 2) { g.font = `400 ${h * .026}px ${F.sans}`; A.ratio = [(x + 10 + g.measureText(c).width / 2) / w, (y + rh / 2) / h]; }
      if (r[1] === '한국사' && j === 1) { g.font = `400 ${h * .026}px ${F.sans}`; A.subj = [(x + 10 + g.measureText(c).width / 2) / w, (y + rh / 2) / h]; }
      x += w * cw[j]; }); });
  return A;
}

// 메신저
export function msgDoc(g, w, h) {
  g.fillStyle = '#f3f2ee'; g.fillRect(0, 0, w, h); const A = {}; g.textBaseline = 'middle';
  g.fillStyle = '#2c3440'; g.fillRect(0, 0, w, h * 0.1); txt(g, '업무 메신저 · 받은 쪽지 (재현)', w * 0.05, h * 0.05, h * 0.036, 600, F.sans, '#eef0f3');
  const items = [['교무부', '[제출] ' + SAME.subj + ' 평가계획서', '첨부 1 · 09:12'], ['평가 담당', '[수정 요청] 반영 비율 합계 확인 바랍니다', '10:40'],
    ['교무부', '[재제출] ' + SAME.subj + ' 수정본', '첨부 1 · 14:05'], ['평가 담당', '[수정 요청] 성취기준 코드 확인', '15:22'], ['교무부', '[재제출] 수정본(2)', '첨부 1 · 16:48']];
  items.forEach(([from, t, time], i) => { const y = h * (0.15 + i * 0.165);
    g.fillStyle = '#fff'; g.fillRect(w * 0.05, y, w * 0.9, h * 0.14); g.strokeStyle = 'rgba(0,0,0,.08)'; g.lineWidth = 2; g.strokeRect(w * 0.05, y, w * 0.9, h * 0.14);
    txt(g, from, w * 0.09, y + h * 0.04, h * 0.028, 600, F.sans, COL.ink2);
    g.font = `600 ${h * 0.036}px ${F.sans}`; const tw = g.measureText(t).width;
    if (t.includes(SAME.subj)) { const pre = t.slice(0, t.indexOf(SAME.subj)); const px = w * 0.09 + g.measureText(pre).width; mark(g, px, y + h * 0.09, g.measureText(SAME.subj).width, h * 0.036, COL.tealBg); if (!A.subj) A.subj = [(px + g.measureText(SAME.subj).width / 2) / w, (y + h * 0.09) / h]; }
    txt(g, t, w * 0.09, y + h * 0.09, h * 0.036, 600, F.sans, t.includes('수정 요청') ? '#8a4a10' : COL.ink);
    txt(g, time, w * 0.9 - 4 - g.measureText(time).width * 0.75, y + h * 0.04, h * 0.024, 400, F.sans, COL.ink3); });
  return A;
}

// 폴더(파일 목록) — 같은 문서의 판이 계속 늘어난다
export function folderDoc(g, w, h) {
  g.fillStyle = '#f8f7f3'; g.fillRect(0, 0, w, h); const A = {}; g.textBaseline = 'middle';
  g.fillStyle = '#d9d4c8'; g.fillRect(0, 0, w, h * 0.12); txt(g, '평가계획서 › 2학기 › 1학년', w * 0.05, h * 0.06, h * 0.04, 600);
  const files = ['한국사_1학년_평가계획서.hwp', '한국사_1학년_평가계획서_수정.hwp', '한국사_1학년_평가계획서_수정(2).hwp', '한국사_1학년_평가계획서_최종.hwp', '한국사_1학년_평가계획서_최종_수정.hwp', '한국사_1학년_평가계획서_진짜최종.hwp'];
  files.forEach((f, i) => { const y = h * (0.2 + i * 0.13);
    g.fillStyle = '#3f6fa8'; g.fillRect(w * 0.05, y - h * 0.035, h * 0.055, h * 0.07); g.fillStyle = '#fff'; g.fillRect(w * 0.05 + h * 0.012, y - h * 0.01, h * 0.03, 3);
    txt(g, f, w * 0.05 + h * 0.09, y, h * 0.04, i === files.length - 1 ? 700 : 400, F.sans, COL.ink);
    txt(g, `11.${String(3 + i * 2).padStart(2, '0')}. 오후`, w * 0.78, y, h * 0.032, 400, F.sans, COL.ink3); });
  return A;
}

// 가정통신문
export function letterDoc(g, w, h) {
  grain(g, w, h, '#f8f4ea', 9); const A = {}; const m = w * 0.1; g.textBaseline = 'middle';
  txt(g, '가정통신문', m, h * 0.08, w * 0.06, 700, F.serif); txt(g, '학기말 성취도 안내 · 재현', m, h * 0.13, w * 0.026, 500, F.sans, COL.ink2);
  g.fillStyle = COL.ink; g.fillRect(m, h * 0.165, w - 2 * m, 2);
  const lines = [['과목', SAME.subj], ['평가 비율', SAME.ratio], ['성취도', 'A · B · C · D · E']];
  lines.forEach(([k, v], i) => { const y = h * (0.24 + i * 0.075); txt(g, k, m, y, w * 0.03, 600); g.font = `400 ${w * 0.032}px ${F.serif}`;
    const vx = m + w * 0.25, vw = g.measureText(v).width; if (i === 0) mark(g, vx, y, vw, w * 0.032, COL.tealBg); txt(g, v, vx, y, w * 0.032, 400, F.serif);
    if (i === 0) A.subj = [(vx + vw / 2) / w, y / h]; if (i === 1) A.ratio = [(vx + vw / 2) / w, y / h]; });
  g.fillStyle = 'rgba(29,30,33,.16)'; for (let y = h * 0.5; y < h * 0.9; y += h * 0.035) g.fillRect(m, y, (w - 2 * m) * (0.6 + ((y * 7) % 40) / 100), 5);
  return A;
}

// 협의록
export function minutesDoc(g, w, h, o = {}) {
  grain(g, w, h, '#f7f3ea', 21); const m = w * 0.09; g.textBaseline = 'middle'; const A = {};
  txt(g, o.title || '출제 협의록', m, h * 0.08, w * 0.058, 700, F.serif); txt(g, '재현 · 가상', m, h * 0.13, w * 0.026, 500, F.sans, COL.ink2);
  g.fillStyle = COL.ink; g.fillRect(m, h * 0.165, w - 2 * m, 2);
  if (o.subj) { txt(g, '과목', m, h * 0.22, w * 0.03, 600); g.font = `400 ${w * 0.032}px ${F.serif}`; const vw = g.measureText(SAME.subj).width; mark(g, m + w * .2, h * .22, vw, w * .032, COL.tealBg); txt(g, SAME.subj, m + w * 0.2, h * 0.22, w * 0.032, 400, F.serif); A.subj = [(m + w * .2 + vw / 2) / w, .22]; }
  for (let i = 0; i < 7; i++) { const y = h * (0.3 + i * 0.085); g.fillStyle = 'rgba(29,30,33,.18)'; g.fillRect(m, y, (w - 2 * m) * 0.7, 6); g.fillRect(m, y + h * .025, (w - 2 * m) * 0.5, 6);
    if (o.checks && i < o.checks) { g.strokeStyle = COL.teal; g.lineWidth = w * 0.009; g.lineCap = 'round'; g.beginPath(); g.moveTo(w * .82, y + 4); g.lineTo(w * .85, y + h * .025); g.lineTo(w * .9, y - h * .02); g.stroke(); } }
  return A;
}

// ---- SCENE 04 업무별 핵심 문서(썸네일) ----
const head = (g, w, h, t, sub = '재현 · 가상') => { grain(g, w, h, COL.paper, t.length * 7); g.textBaseline = 'middle';
  txt(g, t, w * 0.09, h * 0.075, w * 0.075, 700, F.serif); txt(g, sub, w * 0.09, h * 0.13, w * 0.04, 500, F.sans, COL.ink2);
  g.fillStyle = COL.ink; g.fillRect(w * 0.09, h * 0.165, w * 0.82, 3); };
const lines = (g, w, h, y0, n, step = 0.06) => { g.fillStyle = 'rgba(29,30,33,.2)'; for (let i = 0; i < n; i++) g.fillRect(w * 0.09, h * (y0 + i * step), w * (0.5 + ((i * 37) % 30) / 100), h * 0.012); };
export function examDoc(g, w, h) { head(g, w, h, '시험 원안지', '교차 검토 · 재현');
  for (let i = 0; i < 5; i++) { const y = h * (0.22 + i * 0.15); txt(g, `${i + 1}.`, w * 0.09, y, w * 0.05, 700); lines(g, w, h, (y / h) - 0.01 + 0.03, 2, 0.04);
    if (i < 4) { g.strokeStyle = COL.teal; g.lineWidth = w * 0.018; g.lineCap = 'round'; g.beginPath(); g.moveTo(w * .78, y); g.lineTo(w * .82, y + h * .02); g.lineTo(w * .9, y - h * .025); g.stroke(); } } }
export function cutDoc(g, w, h) { head(g, w, h, '추정분할점수', '정기시험 · 재현');
  [['A', '90'], ['B', '80'], ['C', '70'], ['D', '60'], ['E', '—']].forEach(([a, v], i) => { const y = h * (0.26 + i * 0.13);
    g.strokeStyle = 'rgba(29,30,33,.4)'; g.lineWidth = 3; g.beginPath(); g.moveTo(w * .09, y + h * .05); g.lineTo(w * .91, y + h * .05); g.stroke();
    txt(g, a, w * 0.12, y, w * 0.08, 700, F.serif); txt(g, v, w * 0.62, y, w * 0.08, 400, F.serif); }); }
export function histDoc(g, w, h) { head(g, w, h, '결과분석', '정기시험 · 재현');
  const hs = [.12, .25, .45, .7, .9, .78, .52, .3, .14]; hs.forEach((v, i) => { g.fillStyle = i === 4 ? COL.teal : 'rgba(29,30,33,.55)'; const bw = w * 0.07; g.fillRect(w * 0.1 + i * w * 0.088, h * 0.9 - v * h * 0.55, bw, v * h * 0.55); });
  g.fillStyle = COL.ink; g.fillRect(w * .09, h * .9, w * .82, 3); }
export function gradeDoc(g, w, h) { head(g, w, h, '급간 대조', '수행평가 · 재현');
  txt(g, '허용', w * 0.09, h * 0.23, w * 0.05, 600, F.sans, COL.ink2); txt(g, '20 · 18 · 16 · 14 · 12', w * 0.3, h * 0.23, w * 0.06, 600);
  [20, 18, 17, 16, 20, 14, 18].forEach((v, i) => { const y = h * (0.33 + i * 0.085); txt(g, `학생 ${String.fromCharCode(65 + i)}`, w * 0.09, y, w * 0.05, 400, F.sans, COL.ink2);
    if (v === 17) { g.fillStyle = COL.amberBg; g.fillRect(w * 0.55, y - h * 0.035, w * 0.25, h * 0.07); }
    txt(g, String(v), w * 0.6, y, w * 0.065, 700, F.sans, v === 17 ? COL.amber : COL.ink); }); }
export function sumDoc(g, w, h) { head(g, w, h, '분할점수 취합', '학기말 · 재현');
  ['1학년', '2학년', '3학년'].forEach((s, i) => { const y = h * (0.27 + i * 0.2); g.strokeStyle = 'rgba(29,30,33,.35)'; g.lineWidth = 3; g.strokeRect(w * .09, y - h * .07, w * .82, h * .16);
    txt(g, s, w * 0.13, y, w * 0.06, 700); g.fillStyle = 'rgba(29,30,33,.2)'; for (let k = 0; k < 4; k++) g.fillRect(w * (.42 + k * .12), y - h * .01, w * .08, h * .02); }); }
export function resultMinutesDoc(g, w, h) { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(247,243,234,.92)'; g.fillRect(0, 0, w, h * 0.58);
  g.textBaseline = 'middle'; txt(g, '결과분석 협의록', w * 0.09, h * 0.075, w * 0.07, 700, F.serif); txt(g, '학기말 · 재현', w * 0.09, h * 0.13, w * 0.04, 500, F.sans, COL.ink2);
  g.strokeStyle = 'rgba(29,30,33,.45)'; g.lineWidth = 2; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) g.strokeRect(w * (.09 + j * .205), h * (.2 + i * .085), w * .205, h * .085);
  g.setLineDash([14, 10]); g.strokeStyle = 'rgba(236,230,218,.85)'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8); g.setLineDash([]);
  txt(g, '분석 · 개선방안 — 교사 작성', w * 0.09, h * 0.7, w * 0.045, 500, F.sans, 'rgba(236,230,218,.85)'); }
