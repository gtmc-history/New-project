// SCENE 06 다시, 교사의 일 (3:05–3:40)
import { THREE, el, svgEl, show, draw, seg, pulse, lerp, clamp, easeOut, easeSine, makeScene, docMesh, canvasTex, setOpacity } from './core.js';
import { chap, overlay } from './kit.js';
import { grain, F, COL } from '../frames/docs2d.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { T } from './script.js';

const DOCS = ['평가계획서', '출제 협의록', '시험 원안지', '추정분할점수', '결과분석', '급간 대조', '분할점수 취합', '가정통신문', '결과분석 협의록'];
const css = `
.s6 .card { position: absolute; width: 52px; height: 72px; border: 1px solid rgba(29,30,33,.3); background: rgba(247,243,234,.0); transform-origin: 0 0; }
.s6 .card::after { content: ''; position: absolute; left: 9px; right: 18px; top: 14px; height: 2px; background: rgba(29,30,33,.25); box-shadow: 0 10px 0 rgba(29,30,33,.14), 0 20px 0 rgba(29,30,33,.14), 0 30px 0 rgba(29,30,33,.14); }
.s6 .card.dev { border-style: dashed; }
.s6 .card b { position: absolute; left: 0; right: 0; bottom: -20px; font: 600 9px/1 var(--sans); text-align: center; color: var(--ink2); white-space: nowrap; letter-spacing: -.02em; }
.s6 .gcap { position: absolute; right: var(--m); top: 214px; font: 500 13px/1 var(--sans); letter-spacing: .06em; color: var(--ink3); }
.s6 .from { position: absolute; left: var(--m); top: 300px; font: 500 17px/1.6 var(--sans); color: var(--ink2); }
.s6 .from b { color: var(--ink); font-weight: 600; }
.s6 .end { position: absolute; left: var(--m); top: 430px; }
.s6 .end .a { font: 300 58px/1.2 var(--sans); letter-spacing: -.04em; color: var(--ink3); }
.s6 .end .b { font: 700 84px/1.12 var(--sans); letter-spacing: -.05em; color: var(--ink); margin-top: 6px; }
.s6 .end .b span { color: var(--teal); }
.s6 .sig { position: absolute; left: var(--m); bottom: 96px; display: flex; gap: 22px; align-items: baseline; font: 500 18px/1 var(--sans); }
.s6 .sig small { font-weight: 400; color: var(--ink2); font-size: 16px; }
.s6 .sig::before { content: ''; position: absolute; left: 0; top: -30px; width: 36px; height: 2px; background: var(--ink); }
.s6 .who { position: absolute; top: 640px; font: 600 16px/1.4 var(--sans); text-align: center; width: 200px; }
.s6 .who small { display: block; font-weight: 400; font-size: 13px; color: var(--ink3); }
.s6 .man { position: absolute; width: 230px; height: 300px; background: #f7f3ea; border: 1px solid rgba(29,30,33,.25); box-shadow: 12px 16px 30px rgba(60,50,30,.16); padding: 22px 20px; }
.s6 .man .t { font: 700 21px/1.25 var(--serif); }
.s6 .man .tg { display: inline-block; margin-top: 10px; font: 600 11px/1 var(--sans); letter-spacing: .14em; color: var(--teal); border: 1.2px dashed var(--teal); padding: 5px 7px; }
.s6 .man ul { margin: 16px 0 0; padding: 0; list-style: none; font: 500 13.5px/1.9 var(--sans); color: var(--ink2); }
.s6 .man li::before { content: '— '; color: var(--ink3); }
.s6 .burst { position: absolute; inset: 0; z-index: 12; background: #efe9de; }
.s6 .burst .in { position: absolute; left: var(--m); top: 330px; }
.s6 .burst .a { font: 300 72px/1.2 var(--sans); letter-spacing: -.04em; color: var(--ink3); }
.s6 .burst .b { font: 800 190px/1.04 var(--sans); letter-spacing: -.06em; margin-top: 18px; white-space: nowrap; }
.s6 .burst .b span { color: var(--teal); }
.s6 .goal { position: absolute; left: 760px; top: 860px; width: 760px; text-align: center; font: 500 16px/1.5 var(--sans); color: var(--ink2); }
.s6 .goal b { color: var(--ink); }`;

export default {
  meta: { id: 's6', title: '다시, 교사의 일', start: T.s6[0], end: T.s6[1], bg: '#efe9de' },
  build(root) {
    root.classList.add('s6'); el('style', null, css, root);
    const S = makeScene({ fov: 22, pos: [3.0, 16.5, 9.2], look: [3.0, 0, 0.4], light: [-9, 11, -3], shadowSoft: 14, env: 0.45, shadowPlane: { opacity: 0.2, rot: [-Math.PI / 2, 0, 0] } });
    S.camera.setViewOffset(1920, 1080, -150, -85, 1920, 1080);
    const ov = overlay(root);
    const C = chap(root, 6, '다시, 교사의 일', '지속가능한 업무 시스템');
    // 아홉 업무 문서: 흩어져 있다가 한 줄로 정리
    const cards = DOCS.map((d, i) => el('div', 'card' + (i === 8 ? ' dev' : ''), `<b>${d}</b>`, root));
    const gcap = el('div', 'gcap', '평가업무 아홉 가지 · 정리되어 다음 담당자에게', root);
    const from = el('div', 'from', '개인 업무 자동화에서<br><b>학교 업무의 지속가능성으로.</b>', root);
    // 인수인계(만들고 있는 중)
    const whoA = el('div', 'who', '지금 담당자<small>한 사람에게 모인 업무 지식</small>', root); whoA.style.left = '700px';
    const whoB = el('div', 'who', '다음 담당자<small>이어받아 운영</small>', root); whoB.style.left = '1440px';
    const path = svgEl(ov, 'path', { d: 'M 800 620 C 960 470 1380 470 1540 620', fill: 'none', stroke: '#1f7c75', 'stroke-width': 1.8, 'stroke-dasharray': '7 7' });
    const man = el('div', 'man', '<div class="t">평가업무<br>인수인계 매뉴얼</div><span class="tg">작성 중</span><ul><li>프로그램 사용 방법</li><li>운영 계정과 접근 권한</li><li>API 키 관리</li><li>오류 시 수동 업무 전환</li><li>업무 절차 표준화</li></ul>', root);
    const goal = el('div', 'goal', '목표 — <b>특정 교사만 쓰는 프로그램이 아니라, 다른 교사도 이어받을 수 있는 업무 시스템</b> (진행 중)', root);
    const end = el('div', 'end', '<div class="a">반복은 시스템에게.</div><div class="b">판단은 <span>교사</span>에게.</div>', root);
    const burst = el('div', 'burst', '<div class="in"><div class="a">반복은 시스템에게.</div><div class="b">판단은 <span>교사</span>에게.</div></div>', root);
    const sig = el('div', 'sig', '2026년 복정고등학교<small>역사 교사 이명철</small>', root);

    // 3D: 활동지 · 교과서 · 연필
    const sheet = docMesh((g, w, h) => { grain(g, w, h, '#f8f5ee', 31, .03); g.textBaseline = 'middle'; const m = w * 0.09;
      g.fillStyle = COL.ink; g.font = `700 ${w * 0.05}px ${F.serif}`; g.fillText('역사 탐구 활동지', m, h * 0.07);
      g.font = `500 ${w * 0.026}px ${F.sans}`; g.fillStyle = COL.ink2; g.fillText('1학년 ___반 ___번   이름 ________', m, h * 0.115);
      g.fillStyle = COL.ink; g.fillRect(m, h * 0.145, w - 2 * m, 3); g.font = `600 ${w * 0.03}px ${F.sans}`; g.fillText('1. 오늘 수업에서 생긴 질문을 적어 봅시다.', m, h * 0.2);
      g.save(); g.translate(m + w * 0.02, h * 0.29); g.rotate(-0.025); g.fillStyle = 'rgba(48,50,56,.96)'; g.font = `600 ${w * 0.05}px ${F.serif}`;
      g.fillText('그때 사람들은 왜 그런 선택을', 0, 0); g.fillText('했을까요? 다른 길은 없었나요?', 0, h * 0.055); g.restore();
      g.strokeStyle = 'rgba(29,30,33,.14)'; g.lineWidth = 2; for (let y = h * 0.42; y < h * 0.62; y += h * 0.05) { g.beginPath(); g.moveTo(m, y); g.lineTo(w - m, y); g.stroke(); }
      g.font = `600 ${w * 0.03}px ${F.sans}`; g.fillStyle = COL.ink; g.fillText('2. 당시 사람들의 입장에서 선택지를 비교해 봅시다.', m, h * 0.68);
      g.strokeStyle = 'rgba(29,30,33,.3)'; g.strokeRect(m, h * 0.71, w - 2 * m, h * 0.2); g.beginPath(); g.moveTo(w / 2, h * 0.71); g.lineTo(w / 2, h * 0.91); g.stroke(); }, { w: 2.5, px: 1500 });
    sheet.rotation.set(-Math.PI / 2, 0, 0.12); sheet.userData.home = [2.05, 0.01, 0.75]; S.scene.add(sheet);
    const coverT = canvasTex(1100, 1500, (g, w, h) => { g.fillStyle = '#2f4250'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(236,230,218,.14)'; g.lineWidth = 2;
      for (let i = 0; i < 26; i++) { g.beginPath(); for (let x = 0; x <= w; x += 20) g.lineTo(x, h * 0.45 + i * 18 + Math.sin(x * 0.01 + i * 0.6) * 22); g.stroke(); }
      g.fillStyle = '#efe9de'; g.font = `700 ${w * 0.16}px ${F.serif}`; g.fillText('한국사', w * 0.1, h * 0.22); g.font = `500 ${w * 0.035}px ${F.sans}`; g.fillStyle = 'rgba(239,233,222,.7)'; g.fillText('고등학교', w * 0.1, h * 0.1); });
    const edgeT = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#f1ece1'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(120,105,80,${0.06 + ((y * 13) % 7) / 60})`; g.fillRect(0, y, w, 1); } });
    const coverM = new THREE.MeshStandardMaterial({ map: coverT.tex, roughness: 0.7 }), pageM = new THREE.MeshStandardMaterial({ map: edgeT.tex, roughness: 0.95 }), spineM = new THREE.MeshStandardMaterial({ color: '#2a3b48', roughness: 0.7 });
    const rb = (w, h, d, r, m) => { const x = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), m); x.castShadow = x.receiveShadow = true; return x; };
    const book = new THREE.Group();
    const pages = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.26, 3.3), pageM); pages.position.y = 0.15; pages.castShadow = true; book.add(pages);
    const top = rb(2.55, 0.035, 3.45, 0.012, [spineM, spineM, coverM, spineM, spineM, spineM]); top.position.y = 0.3; book.add(top);
    const bot = rb(2.55, 0.035, 3.45, 0.012, spineM); bot.position.y = 0.017; book.add(bot);
    const spine = rb(0.06, 0.32, 3.45, 0.025, spineM); spine.position.set(-1.27, 0.16, 0); book.add(spine);
    book.rotation.y = -0.28; book.userData.home = [4.45, 0, -0.35]; S.scene.add(book);
    const pencil = new THREE.Group(); const body = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.1, 6), new THREE.MeshStandardMaterial({ color: '#2f6f69', roughness: 0.5 }));
    body.rotation.z = Math.PI / 2; body.castShadow = true; pencil.add(body);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.25, 6), new THREE.MeshStandardMaterial({ color: '#dcc29a', roughness: 0.8 })); tip.rotation.z = -Math.PI / 2; tip.position.x = 1.17; tip.castShadow = true; pencil.add(tip);
    const lead = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.07, 6), new THREE.MeshStandardMaterial({ color: '#2a2a2a' })); lead.rotation.z = -Math.PI / 2; lead.position.x = 1.31; pencil.add(lead);
    pencil.rotation.y = 0.32; pencil.userData.home = [2.2, 0.06, 2.45]; S.scene.add(pencil);
    const objs = [[sheet, 13.6], [book, 14.3], [pencil, 15.0]];
    // 흩어진 자리(시작) → 정리된 자리(끝)
    const R0 = DOCS.map((_, i) => [760 + (i % 3) * 230 + (i * 37 % 40), 300 + Math.floor(i / 3) * 210 + (i * 23 % 30), (i % 2 ? -1 : 1) * (0.06 + (i % 3) * 0.03), 2.2]);
    const R1 = DOCS.map((_, i) => [1244 + i * 64, 128, 0, 1]);

    function update(lt) {
      C.update(lt);
      const tidy = seg(lt, 2.6, 6.0, easeSine);
      cards.forEach((c, i) => { const a = R0[i], b = R1[i]; const k = clamp(tidy * 1.15 - i * 0.015);
        const x = lerp(a[0], b[0], k), y = lerp(a[1], b[1], k), r = lerp(a[2], b[2], k), s = lerp(a[3], b[3], k);
        c.style.transform = `translate(${x}px, ${y}px) rotate(${r}rad) scale(${s})`; c.style.left = '0'; c.style.top = '0';
        c.style.opacity = seg(lt, 0.3 + i * 0.12, 0.9 + i * 0.12) * lerp(1, 0.5, k); c.style.background = `rgba(247,243,234,${(1 - k) * 0.9})`;
        c.querySelector('b').style.opacity = 1 - seg(k, 0, 0.3); });
      show(gcap, seg(lt, 5.6, 6.3), 6);
      show(from, seg(lt, 8.0, 8.8), 10);
      // 인수인계: 매뉴얼이 다음 담당자에게(점선 = 아직 만드는 중)
      const hand = 1 - seg(lt, 12.8, 13.6);
      show(whoA, seg(lt, 6.2, 6.8) * hand, 8); show(whoB, seg(lt, 6.6, 7.2) * hand, 8); draw(path, seg(lt, 7.0, 8.6, easeSine)); path.style.opacity = hand;
      const mp = seg(lt, 8.6, 11.8, easeSine); const mx = lerp(685, 1425, mp), my = lerp(300, 300, mp) - Math.sin(mp * Math.PI) * 70;
      man.style.left = mx + 'px'; man.style.top = my + 'px'; man.style.opacity = seg(lt, 6.4, 7.2) * hand; man.style.transform = `rotate(${lerp(-0.03, 0.025, mp)}rad)`;
      show(goal, seg(lt, 10.0, 10.8) * hand, 8);
      // 교과서와 학생의 질문만 남는다
      objs.forEach(([o, t0]) => { const p = seg(lt, t0, t0 + 1.2, easeOut); const h = o.userData.home; o.position.set(h[0], h[1] + (1 - p) * 3.0, h[2]); setOpacity(o, p); if (p < 0.95) o.traverse(x => x.castShadow = false); });
      S.plane.material.opacity = 0.2 * seg(lt, 14.0, 16.0);
      // 핵심 순간: 화면 전체를 비우고 크게 → 다시 교과서와 함께 정돈된 결말로
      const bu = pulse(lt, 20.6, 21.3, 25.0, 25.8); burst.style.opacity = bu; burst.style.visibility = bu < 0.01 ? 'hidden' : 'visible';
      show(burst.querySelector('.a'), seg(lt, 20.8, 21.6), 16); show(burst.querySelector('.b'), seg(lt, 22.2, 23.2, easeOut), 26);
      show(end.children[0], seg(lt, 25.0, 25.8), 0); show(end.children[1], seg(lt, 25.0, 25.8), 0);
      show(sig, seg(lt, 26.8, 27.8), 8);
    }
    return { scene: S.scene, camera: S.camera, update };
  },
};
