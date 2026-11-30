// SCENE 01 교무실의 반복되는 일 (0:00–0:30)
import { THREE, el, svgEl, show, draw, seg, pulse, lerp, clamp, easeOut, easeSine, makeScene, docMesh, screenOf, setOpacity } from './core.js';
import { chap, overlay, mark } from './kit.js';
import { planDoc, sheetDoc, msgDoc, folderDoc, letterDoc } from '../frames/docs2d.js';
import { T } from './script.js';

const css = `
.s1 .verbs { position: absolute; left: var(--m); top: 300px; font: 700 58px/1.16 var(--sans); letter-spacing: -.035em; }
.s1 .verbs div { display: flex; align-items: baseline; gap: 22px; }
.s1 .verbs i { font: 300 15px/1 var(--sans); font-style: normal; letter-spacing: .1em; color: var(--ink3); width: 26px; }
.s1 .verbs .ghost { color: transparent; -webkit-text-stroke: 1.2px rgba(29,30,33,.28); }
.s1 .verbs .last { color: var(--teal); }
.s1 .loopnote { position: absolute; left: var(--m); top: 806px; font: 500 15px/1.5 var(--sans); color: var(--ink2); }
.s1 .loopnote b { font-weight: 700; color: var(--ink); }
.s1 .cap { position: absolute; left: 560px; font: 700 24px/1.3 var(--sans); color: var(--teal); letter-spacing: -.02em; }
.s1 .cap small { display: block; color: var(--ink2); font: 400 14px/1.6 var(--sans); margin-top: 6px; }
.s1 .cap small b { display: inline-block; margin-top: 6px; font: 600 12px/1 var(--sans); letter-spacing: .12em; color: var(--ink3); border: 1px solid var(--ink3); padding: 4px 6px; }
.s1 .q { position: absolute; left: var(--m); bottom: 92px; font: 600 38px/1.4 var(--sans); letter-spacing: -.03em; }
.s1 .q::before { content: ''; position: absolute; left: 0; top: -24px; width: 36px; height: 2px; background: var(--ink); opacity: .5; }
.s1 .title { position: absolute; left: var(--m); top: 330px; }
.s1 .title .y { font: 300 30px/1 var(--sans); letter-spacing: -.02em; color: var(--ink2); }
.s1 .title .h { font: 800 96px/1.08 var(--sans); letter-spacing: -.055em; margin-top: 18px; }
.s1 .title .h span { color: var(--teal); }
.s1 .title .s { font: 400 24px/1.5 var(--serif); color: var(--ink2); margin-top: 30px; }
.s1 .title .line { width: 64px; height: 3px; background: var(--ink); margin-top: 34px; }`;

export default {
  meta: { id: 's1', title: '교무실의 반복되는 일', start: T.s1[0], end: T.s1[1], bg: '#ece6da' },
  build(root) {
    root.classList.add('s1'); el('style', null, css, root);
    const S = makeScene({ shadowPlane: { opacity: 0.13 }, light: [-7, 9, 16], shadowSoft: 10 });
    const ov = overlay(root);
    const C = chap(root, 1, '교무실의 반복되는 일', '문제 발견');
    const verbs = el('div', 'verbs', null, root);
    const words = ['파일 저장.', '이름 변경.', '제출 확인.', '검토.', '수정.', '다시 제출.'];
    const vn = words.map((w, i) => el('div', i === 5 ? 'last' : '', `<i>0${i + 1}</i>${w}`, verbs));
    const ghost = el('div', 'ghost', '<i></i>파일 저장.', verbs); ghost.style.marginTop = '6px';
    const loopA = svgEl(ov, 'path', { d: 'M 92 318 C 64 318 64 318 64 360 L 64 690 C 64 718 72 724 96 724', fill: 'none', stroke: '#1d1e21', 'stroke-width': 1.6 });
    const loopH = svgEl(ov, 'path', { d: 'M 84 330 L 96 318 L 84 306', fill: 'none', stroke: '#1d1e21', 'stroke-width': 1.6 });
    const note = el('div', 'loopnote', '평가계획 대상 <b>57개</b> 학년·과목 조합마다,<br>제출과 수정이 오갈 때마다 다시.', root);
    const q = el('div', 'q', '이미 있는 정보를 왜 사람이 계속 다시 입력해야 할까?', root);
    const cap = el('div', 'cap', '같은 정보,<br>여섯 번 입력<small>한국사 · 1학년 (과목·학년)<br>원본 → 수정 → 최종, 엑셀, 통신문, 메신저<br><b>설명을 위한 재현 사례</b></small>', root);
    const title = el('div', 'title', '<div class="y">2026,</div><div class="h">교사가 학교의 일을<br><span>다시 설계하다</span></div><div class="s">한 역사 교사의 바이브코딩과 학교 업무 혁신 기록</div><div class="line"></div>', root);
    const foot = mark(root);

    // 문서 콜라주(최종 자리) + 등장 순서
    const add = (m, x, y, z, rz, at) => { m.userData.home = { x, y, z, rz }; m.userData.at = at; S.scene.add(m); return m; };
    const orig   = add(docMesh((g, w, h) => planDoc(g, w, h, { hl: [0], state: 'error' }), { w: 2.6 }), 0.4, -1.2, 2.05, 0.03, 1.6);
    const edit   = add(docMesh((g, w, h) => planDoc(g, w, h, { hl: [0, 2], version: '수정', seed: 5 }), { w: 2.6 }), 2.2, -0.88, 1.6, -0.045, 2.5);
    const finalP = add(docMesh((g, w, h) => planDoc(g, w, h, { hl: [0, 2], version: '최종', seed: 7 }), { w: 2.6 }), 3.95, -0.5, 1.15, 0.07, 3.4);
    const sheet  = add(docMesh(sheetDoc, { w: 4.0, ratio: 0.64 }), 0.55, 2.05, 0.7, 0.025, 4.3);
    const folder = add(docMesh(folderDoc, { w: 3.7, ratio: 0.6 }), 4.05, 2.35, 0.3, -0.035, 5.0);
    const msg    = add(docMesh(msgDoc, { w: 2.6, ratio: 1.05 }), 5.75, -1.45, 1.85, 0.045, 5.8);
    const letter = add(docMesh(letterDoc, { w: 2.0, ratio: 1.414 }), 6.55, 1.5, 1.0, -0.06, 6.6);
    const docs = [orig, edit, finalP, sheet, folder, msg, letter];
    // 번호 1–6: 같은 정보가 다시 입력된 자리
    const seq = [[orig, 'rowL0', -22, 0], [edit, 'rowL0', -22, 0], [finalP, 'rowL0', -22, 0], [sheet, 'ratio', 0, -26], [letter, 'subj', 0, -24], [msg, 'subj', 0, -30]];
    const segs = seq.slice(1).map(() => svgEl(ov, 'line', { stroke: '#1f7c75', 'stroke-width': 2.2 }));
    const rings = seq.map(() => svgEl(ov, 'circle', { r: 15, fill: 'none', stroke: '#1f7c75', 'stroke-width': 2 }));
    const dots = seq.map((_, i) => { const g = svgEl(ov, 'g', {}); svgEl(g, 'circle', { r: 15, fill: '#1f7c75', stroke: '#ece6da', 'stroke-width': 3 });
      const t = svgEl(g, 'text', { y: 5.5, 'text-anchor': 'middle', fill: '#f4efe5', 'font-family': 'Pretendard Variable', 'font-weight': 700, 'font-size': 15 }); t.textContent = i + 1; return g; });
    const capLine = svgEl(ov, 'line', { stroke: '#1f7c75', 'stroke-width': 1.4 });
    const MK = (k) => 9.4 + k * 1.05; // 번호가 켜지는 시각

    function update(lt) {
      C.update(lt);
      // 동사: 한 줄씩, 마지막 줄 뒤 다시 처음으로
      vn.forEach((n, i) => show(n, seg(lt, 1.0 + i * 0.62, 1.6 + i * 0.62, easeOut), 18));
      show(ghost, seg(lt, 5.0, 5.7) * 1, 18); draw(loopA, seg(lt, 5.4, 6.8)); loopH.style.opacity = seg(lt, 6.6, 6.9);
      show(note, seg(lt, 6.8, 7.6), 8);
      // 문서가 깊이에서 날아와 쌓인다 → 카메라는 천천히 다가간다
      const dim = 1 - 0.62 * seg(lt, 19.6, 20.6);
      const out = seg(lt, 25.6, 27.2);
      docs.forEach((d) => { const h = d.userData.home, p = seg(lt, d.userData.at, d.userData.at + 1.1, easeOut);
        let x = h.x, y = h.y + (1 - p) * 0.5, z = h.z + (1 - p) * 7, rz = h.rz + (1 - p) * 0.12;
        let a = p * dim * (d === orig ? 1 : 1 - out);
        if (d === orig) { // 제목 장면: 원본 평가계획서만 남아 오른쪽 정면으로
          const k = seg(lt, 25.8, 28.4); x = lerp(x, 4.75, k); y = lerp(y, -0.15, k); z = lerp(z, 2.6, k); rz = lerp(rz, -0.035, k);
          a = p * lerp(dim, 1, k); d.scale.setScalar(lerp(1, 1.22, k)); }
        d.position.set(x, y, z); d.rotation.set(0, 0, rz); setOpacity(d, a); if (p < 0.92) d.castShadow = false; });
      S.plane.material.opacity = 0.13 * dim * (1 - out * 0.6);
      // 번호가 순서대로 켜질 때 해당 문서가 살짝 들린다
      seq.forEach(([d], k) => { const lift = pulse(lt, MK(k) - 0.1, MK(k) + 0.25, MK(k) + 0.8, MK(k) + 1.3); d.position.z += lift * 0.35; });
      const cam = S.camera; cam.position.set(lerp(-0.25, 0, seg(lt, 0, 14)), 0, lerp(31.8, 30, seg(lt, 0, 14, easeSine))); cam.lookAt(0, 0, 0);
      // 번호와 연결선(화면 투영)
      const pts = seq.map(([d, k, dx, dy]) => { const p = screenOf(d, d.userData.anchors[k], cam); return [p[0] + dx, p[1] + dy]; });
      const mAlpha = 1 - seg(lt, 19.6, 20.6) * 0.75 - seg(lt, 25.0, 25.8) * 0.25;
      pts.forEach(([x, y], k) => { const a = seg(lt, MK(k), MK(k) + 0.35, easeOut) * mAlpha; dots[k].setAttribute('transform', `translate(${x} ${y}) scale(${(0.6 + 0.4 * seg(lt, MK(k), MK(k) + 0.35, easeOut)).toFixed(3)})`); dots[k].style.opacity = a;
        const rp = clamp((lt - MK(k)) / 0.9); rings[k].setAttribute('cx', x); rings[k].setAttribute('cy', y); rings[k].setAttribute('r', 15 + rp * 26); rings[k].style.opacity = (rp > 0 && rp < 1 ? (1 - rp) : 0) * mAlpha; });
      segs.forEach((s, k) => { const [a, b] = [pts[k], pts[k + 1]]; const p = seg(lt, MK(k + 1) - 0.55, MK(k + 1), easeSine);
        s.setAttribute('x1', a[0]); s.setAttribute('y1', a[1]); s.setAttribute('x2', lerp(a[0], b[0], p)); s.setAttribute('y2', lerp(a[1], b[1], p)); s.style.opacity = (p > 0 ? 1 : 0) * mAlpha; });
      const ca = seg(lt, 15.6, 16.4) * mAlpha; show(cap, ca, 10); cap.style.top = (pts[0][1] - 34) + 'px';
      capLine.setAttribute('x1', 735); capLine.setAttribute('y1', pts[0][1]); capLine.setAttribute('x2', lerp(735, pts[0][0] - 18, seg(lt, 15.8, 16.6))); capLine.setAttribute('y2', pts[0][1]); capLine.style.opacity = ca;
      // 질문 → 제목
      const left = 1 - seg(lt, 25.4, 26.2);
      [verbs, note].forEach(n => n.style.opacity = (n === verbs ? 1 : +n.style.opacity) * left);
      ov.style.opacity = left; C.node.style.opacity = +C.node.style.opacity * left;
      show(q, seg(lt, 19.8, 20.6) * left, 14);
      show(title.children[0], seg(lt, 26.4, 27.0), 10); show(title.children[1], seg(lt, 26.7, 27.6, easeOut), 22);
      show(title.children[2], seg(lt, 27.6, 28.3), 10); show(title.children[3], seg(lt, 27.8, 28.4), 0, -30);
      foot.style.opacity = 1 - seg(lt, 25.4, 26.2);
    }
    return { scene: S.scene, camera: S.camera, update };
  },
};
