// 장면 공용 조각: 장 표지, 오버레이 SVG
import { el, svgEl, show, seg } from './core.js';
export function chap(root, n, title, step) {
  const c = el('div', 'chap', `<div class="n">SCENE 0${n}</div><div class="t">${title}</div><div class="step">${step}</div>`, root);
  return { node: c, update(lt) { show(c, seg(lt, 0.2, 1.1), 10); } };
}
export function overlay(root) { const s = svgEl(root, 'svg', { class: 'ov', viewBox: '0 0 1920 1080' }); return s; }
export function mark(root, text = '재현 화면 · 가상 데이터', style = '') { return el('div', 'foot', text, root); }
