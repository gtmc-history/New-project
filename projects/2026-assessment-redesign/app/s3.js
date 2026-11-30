// SCENE 03 점수에도 규칙이 있었다 (1:10–1:40)
import { THREE, el, svgEl, show, draw, seg, pulse, lerp, clamp, inv, easeOut, easeSine, makeScene, docMesh, screenOf, setOpacity, toU } from './core.js';
import { chap, overlay } from './kit.js';
import { grain, F, COL } from '../frames/docs2d.js';
import { T } from './script.js';

const ALLOW = [20, 18, 16, 14, 12];
const ENTER = [20, 18, 16, 18, 20, 17, 14, 16, 18, 20, 12, 16]; // 가상 데이터
const BAD = 5;
const css = `
.s3 .hd { position: absolute; left: 620px; top: 214px; font: 700 40px/1.2 var(--sans); letter-spacing: -.035em; }
.s3 .hd span { color: var(--ink3); font-weight: 300; margin: 0 .25em; }
.s3 .eb { position: absolute; font: 600 13px/1 var(--sans); letter-spacing: .2em; color: var(--ink3); }
.s3 .slot { position: absolute; top: 320px; width: 170px; height: 170px; border: 1.6px solid var(--ink); display: flex; align-items: center; justify-content: center;
  font: 800 92px/1 var(--sans); letter-spacing: -.05em; font-variant-numeric: tabular-nums; }
.s3 .slot .tally { position: absolute; left: 0; right: 0; top: 182px; text-align: center; font: 600 16px/1 var(--sans); color: var(--teal); font-variant-numeric: tabular-nums; }
.s3 .slot .flash { position: absolute; inset: -1.6px; background: var(--teal); opacity: 0; }
.s3 .fly { position: absolute; font: 800 92px/1 var(--sans); letter-spacing: -.05em; color: var(--ink); width: 170px; text-align: center; margin-top: -46px; font-variant-numeric: tabular-nums; }
.s3 .ent { position: absolute; width: 76px; height: 76px; margin: -38px 0 0 -38px; border: 1.3px solid var(--ink2); background: #f4efe5; display: flex; align-items: center; justify-content: center;
  font: 700 38px/1 var(--sans); letter-spacing: -.03em; font-variant-numeric: tabular-nums; }
.s3 .ent.bad { border-color: var(--amber); color: var(--amber); }
.s3 .hero { position: absolute; left: 1320px; top: 560px; }
.s3 .hero .k { font: 600 13px/1 var(--sans); letter-spacing: .2em; color: var(--amber); }
.s3 .hero .v { font: 800 230px/0.9 var(--sans); letter-spacing: -.06em; color: var(--amber); margin-top: 14px; font-variant-numeric: tabular-nums; }
.s3 .hero .d { font: 500 18px/1.5 var(--sans); color: var(--ink2); margin-top: 18px; }
.s3 .hero .d b { color: var(--ink); font-weight: 600; }
.s3 .only { position: absolute; left: 620px; top: 640px; font: 800 64px/1.15 var(--sans); letter-spacing: -.05em; }
.s3 .only span { color: var(--amber); }
.s3 .note { position: absolute; left: 620px; top: 846px; width: 640px; padding: 14px 18px; border-left: 3px solid var(--teal); font: 500 17px/1.55 var(--sans); color: var(--ink2); background: rgba(31,124,117,.06); }
.s3 .note b { color: var(--ink); font-weight: 700; }
.s3 .burst { position: absolute; inset: 0; z-index: 12; background: #ece6da; }
.s3 .burst .in { position: absolute; left: var(--m); top: 236px; }
.s3 .burst .k { font: 600 15px/1 var(--sans); letter-spacing: .22em; color: var(--amber); }
.s3 .burst .v { font: 800 600px/0.8 var(--sans); letter-spacing: -.07em; color: var(--amber); margin-top: 30px; font-variant-numeric: tabular-nums; transform-origin: 0 100%; }
.s3 .burst .row { position: absolute; left: 930px; top: 500px; width: 880px; }
.s3 .burst .row .a { font: 300 64px/1 var(--sans); letter-spacing: -.04em; color: var(--ink3); font-variant-numeric: tabular-nums; }
.s3 .burst .row .a s { text-decoration-thickness: 3px; }
.s3 .burst .row .b { font: 600 30px/1.4 var(--sans); letter-spacing: -.02em; margin-top: 26px; }
.s3 .foot2 { position: absolute; right: var(--m); top: 142px; font: 500 13px/1 var(--sans); letter-spacing: .12em; color: var(--ink3); }`;

function rubricDoc(g, w, h) {
  grain(g, w, h, COL.paper, 41); const A = {}; const m = w * 0.08; g.textBaseline = 'middle';
  const t = (s, x, y, sz, wt = 400, fam = F.sans, c = COL.ink) => { g.font = `${wt} ${sz}px ${fam}`; g.fillStyle = c; g.fillText(s, x, y); };
  t('수행평가 채점 기준표', m, h * 0.07, w * 0.055, 700, F.serif); t('역사 탐구 보고서 · 평가계획서 부록 · 재현', m, h * 0.115, w * 0.024, 500, F.sans, COL.ink2);
  g.fillStyle = COL.ink; g.fillRect(m, h * 0.15, w - 2 * m, 3);
  t('수준', m + w * 0.02, h * 0.19, w * 0.026, 600, F.sans, COL.ink2); t('채점 기준', m + w * 0.25, h * 0.19, w * 0.026, 600, F.sans, COL.ink2); t('점수', w - m - w * 0.14, h * 0.19, w * 0.026, 600, F.sans, COL.ink2);
  const lv = ['매우 우수', '우수', '보통', '미흡', '매우 미흡'];
  ALLOW.forEach((v, i) => { const y0 = h * (0.22 + i * 0.13), yc = y0 + h * 0.065;
    g.strokeStyle = 'rgba(29,30,33,.32)'; g.lineWidth = 2; g.strokeRect(m, y0, w - 2 * m, h * 0.13);
    t(lv[i], m + w * 0.02, yc, w * 0.03, 600);
    g.fillStyle = 'rgba(29,30,33,.18)'; g.fillRect(m + w * 0.25, yc - h * 0.02, w * 0.42, h * 0.011); g.fillRect(m + w * 0.25, yc + h * 0.012, w * 0.3, h * 0.011);
    g.fillStyle = 'rgba(31,124,117,.16)'; g.fillRect(w - m - w * 0.16, y0 + h * 0.02, w * 0.14, h * 0.09);
    t(String(v), w - m - w * 0.14, yc, w * 0.05, 700, F.sans, COL.ink); A['v' + i] = [(w - m - w * 0.09) / w, yc / h]; });
  t('※ 위 점수 외의 점수는 부여하지 않는다.', m, h * 0.9, w * 0.026, 500, F.sans, COL.ink2);
  return A;
}

export default {
  meta: { id: 's3', title: '점수에도 규칙이 있었다', start: T.s3[0], end: T.s3[1], bg: '#ece6da' },
  build(root) {
    root.classList.add('s3'); el('style', null, css, root);
    const S = makeScene({ shadowPlane: { opacity: 0.14 }, light: [-6, 8, 16] });
    const ov = overlay(root);
    const C = chap(root, 3, '점수에도 규칙이 있었다', '업무 자동화의 확장');
    el('div', 'foot2', '재현 화면 · 가상 데이터', root);
    const doc = docMesh(rubricDoc, { w: 3.25 }); S.scene.add(doc);
    const [dx, dy] = toU(300, 610); doc.position.set(dx, dy, 0.9); doc.rotation.z = 0.025;
    const hd = el('div', 'hd', '평가 기준<span>×</span>실제 입력 점수', root);
    const ebA = el('div', 'eb', '교사가 정한 허용점수 · 채점 기준표', root); Object.assign(ebA.style, { left: '620px', top: '292px' });
    const ebB = el('div', 'eb', '나이스 수행평가 일람표 · 입력된 점수 (재현)', root); Object.assign(ebB.style, { left: '620px', top: '650px' });
    const SX = (i) => 620 + i * 200;
    const slots = ALLOW.map((v, i) => { const n = el('div', 'slot', `<div class="flash"></div><span class="num" style="position:relative">${v}</span><div class="tally"></div>`, root); n.style.left = SX(i) + 'px'; return n; });
    const flys = ALLOW.map((v) => el('div', 'fly', String(v), root));
    const EX = (i) => 658 + i * 92, EY = 730;
    const ents = ENTER.map((v, i) => { const n = el('div', 'ent' + (i === BAD ? ' bad' : ''), String(v), root); return n; });
    const links = ENTER.map(() => svgEl(ov, 'path', { fill: 'none', stroke: '#1f7c75', 'stroke-width': 1.4, 'stroke-dasharray': '4 5' }));
    const hero = el('div', 'hero', '<div class="k">확인 필요 · 허용점수에 없는 점수</div><div class="v">17</div><div class="d">허용점수 <b>20 · 18 · 16 · 14 · 12</b> 중 어디에도 없습니다.<br>입력 실수인지, 교사가 확인합니다.</div>', root);
    const only = el('div', 'only', '확인해야 할 것만<br><span>남기다.</span>', root);
    const note = el('div', 'note', '<b>AI가 학생을 다시 채점하지 않습니다.</b><br>교사가 정한 기준과 입력된 점수가 같은지 대조할 뿐입니다.', root);
    const burst = el('div', 'burst', '<div class="in"><div class="k">확인 필요 · 허용점수에 없는 점수</div><div class="v">17</div></div><div class="row"><div class="a">20 · 18 · <s>17</s> · 16 · 14 · 12</div><div class="b">교사가 정한 기준에 없는 점수만<br>화면에 남깁니다.</div></div>', root);
    const AT = (i) => 8.0 + i * 0.62; // 입력 점수 i가 대조되는 시각

    function update(lt) {
      C.update(lt);
      // 카메라: 채점 기준표에 머물다 살짝 물러남
      S.camera.position.set(lerp(-0.6, 0, seg(lt, 0, 10)), 0, lerp(28.5, 30, seg(lt, 0, 10, easeSine))); S.camera.lookAt(0, 0, 0);
      const docIn = seg(lt, 0.4, 1.6, easeOut); doc.position.z = 0.9 + (1 - docIn) * 5; setOpacity(doc, docIn * (1 - 0.55 * seg(lt, 19.5, 20.5))); if (docIn < 0.9) doc.castShadow = false;
      show(hd, seg(lt, 3.2, 4.0), 12); show(ebA, seg(lt, 2.4, 3.0), 6);
      // 1) 허용점수가 기준표에서 떠올라 홈(틀)이 된다
      ALLOW.forEach((v, i) => { const p = seg(lt, 2.6 + i * 0.18, 3.8 + i * 0.18, easeSine); const a = screenOf(doc, doc.userData.anchors['v' + i], S.camera);
        const x = lerp(a[0] - 85, SX(i), p), y = lerp(a[1], 405, p); const f = flys[i];
        f.style.left = x + 'px'; f.style.top = y + 'px'; f.style.fontSize = lerp(30, 92, p) + 'px'; f.style.opacity = (p > 0 && p < 1) ? 1 : 0;
        slots[i].style.opacity = seg(lt, 3.6 + i * 0.18, 3.9 + i * 0.18); });
      // 2) 입력 점수 줄
      show(ebB, seg(lt, 5.0, 5.6), 6);
      const tally = [0, 0, 0, 0, 0];
      ENTER.forEach((v, i) => { const n = ents[i]; const appear = seg(lt, 5.2 + i * 0.07, 5.7 + i * 0.07, easeOut); const p = seg(lt, AT(i), AT(i) + 0.55, easeSine);
        let x = EX(i), y = EY, s = 1, a = appear;
        const si = ALLOW.indexOf(v);
        if (si >= 0) { x = lerp(EX(i), SX(si) + 85, p); y = lerp(EY, 405, p) - Math.sin(p * Math.PI) * 60; s = lerp(1, 0.6, p); a = appear * (1 - seg(lt, AT(i) + 0.45, AT(i) + 0.6));
          if (lt > AT(i) + 0.5) tally[si]++; }
        else { // 17: 맞는 홈이 없어 위로 가다 멈추고, 떨어져 나와 주인공이 된다
          const up = seg(lt, AT(i), AT(i) + 0.5, easeSine), drop = seg(lt, AT(i) + 0.7, AT(i) + 1.5, easeSine);
          const midX = (SX(1) + SX(2)) / 2 + 85; x = lerp(lerp(EX(i), midX, up), 1460, drop); y = lerp(lerp(EY, 540, up), 690, drop) + Math.sin(lt * 40) * 3 * pulse(lt, AT(i) + 0.45, AT(i) + 0.5, AT(i) + 0.65, AT(i) + 0.7);
          a = appear * (1 - seg(lt, 16.2, 16.6)); s = lerp(1, 1.4, drop); }
        n.style.left = x + 'px'; n.style.top = y + 'px'; n.style.transform = `scale(${s})`; n.style.opacity = a; n.style.visibility = a < 0.01 ? 'hidden' : 'visible'; });
      slots.forEach((n, i) => { n.querySelector('.tally').textContent = tally[i] ? `× ${tally[i]}` : '';
        const hits = ENTER.map((v, k) => [v, k]).filter(([v]) => v === ALLOW[i]).map(([, k]) => AT(k) + 0.5);
        const fl = Math.max(0, ...hits.map(h => pulse(lt, h - 0.02, h + 0.05, h + 0.2, h + 0.6))); n.querySelector('.flash').style.opacity = fl * 0.9; n.querySelector('.num').style.color = fl > 0.5 ? '#f4efe5' : '';
        n.style.opacity = seg(lt, 3.6 + i * 0.18, 3.9 + i * 0.18) * (1 - 0.72 * seg(lt, 19.6, 20.6)); });
      links.forEach((l) => l.style.opacity = 0);
      // 3) 17만 남는다
      const bu = pulse(lt, 16.0, 16.5, 18.5, 19.1); burst.style.opacity = bu; burst.style.visibility = bu < 0.01 ? 'hidden' : 'visible';
      burst.querySelector('.v').style.transform = `scale(${lerp(0.7, 1, seg(lt, 16.0, 17.0, easeOut))})`;
      show(hero, seg(lt, 16.3, 17.1, easeOut), 0, 30);
      hero.querySelector('.v').style.transform = `scale(${lerp(0.7, 1, seg(lt, 16.3, 17.3, easeOut))})`; hero.querySelector('.v').style.transformOrigin = '0 100%';
      show(note, seg(lt, 14.6, 15.4), 10);
      show(only, seg(lt, 20.0, 21.0, easeOut), 20);
      [hd, ebA, ebB].forEach(n => n.style.opacity = +n.style.opacity * (1 - 0.6 * seg(lt, 19.6, 20.6)));
    }
    return { scene: S.scene, camera: S.camera, update };
  },
};
