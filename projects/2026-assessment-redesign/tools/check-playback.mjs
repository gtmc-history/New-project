// 재생 기능 점검: 낮은 프레임률 · 일시정지 중 장면 선택 · 시간 고정 모드 · 반복 이동 재현성 · 자막 겹침
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json' };
const srv = http.createServer((q, s) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); }).listen(0);
const base = `http://localhost:${srv.address().port}/app/index.html`;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const out = {}; const errs = [];
const open = async (q, vp = { width: 1920, height: 1080 }) => { const p = await b.newPage({ viewport: vp }); p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text())); await p.goto(base + q); await p.waitForFunction(() => window.__ready);
  p.wake = async () => { await p.mouse.move(5, 5); await p.mouse.move(40, 40); }; return p; };

// 1) 낮은 프레임률: 실제 3초 동안의 재생 진행(소프트웨어 렌더링이라 프레임률이 매우 낮음)
{ const p = await open(''); const r = await p.evaluate(() => new Promise(res => { const w0 = performance.now(), t0 = window.__player.t; let n = 0; const f = () => { n++; const w = performance.now() - w0; if (w > 4000) res({ wallSec: (w / 1000).toFixed(2), timelineSec: (window.__player.t - t0).toFixed(2), frames: n }); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
  out.lowFps = { ...r, measuredFps: (r.frames / +r.wallSec).toFixed(1) }; await p.close(); }
if (0) { const p = await open(''); const t0 = await p.evaluate(() => window.__player.t); const w0 = Date.now(); await p.waitForTimeout(3000);
  const t1 = await p.evaluate(() => window.__player.t); const fps = await p.evaluate(() => new Promise(r => { let n = 0; const s = performance.now(); const f = () => { n++; if (performance.now() - s > 1000) r(n); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
  out.lowFps = { wallSec: ((Date.now() - w0) / 1000).toFixed(2), timelineSec: (t1 - t0).toFixed(2), measuredFps: fps }; await p.close(); }

// 2) 일시정지 중 장면 선택: 빈 전환 프레임이 아닌가
{ const p = await open(''); await p.keyboard.press('Space'); const r = [];
  for (const i of [1, 2, 3, 4, 5]) { await p.wake(); await p.selectOption('#sel', String(i)); r.push(await p.evaluate((i) => { const s = window.__player.scenes[i]; return { scene: i + 1, t: +window.__player.t.toFixed(2), sceneOpacity: +s.root.style.opacity, playing: window.__player.playing }; }, i)); }
  await p.keyboard.press('ArrowRight'); r.push(await p.evaluate(() => ({ key: '→', t: +window.__player.t.toFixed(2), playing: window.__player.playing })));
  out.pausedSelect = r; await p.close(); }

// 3) 시간 고정 모드와 일반 모드 구분
{ const p = await open('?t=95'); await p.waitForTimeout(1500); const a = await p.evaluate(() => ({ t: window.__player.t, playing: window.__player.playing }));
  await p.keyboard.press('Space'); await p.waitForTimeout(1500); const c = await p.evaluate(() => ({ t: +window.__player.t.toFixed(2), playing: window.__player.playing }));
  const e = await open('?export=1'); await e.waitForTimeout(1000); const d = await e.evaluate(() => ({ t: window.__player.t, playing: window.__player.playing, ctlHidden: document.getElementById('ctl').classList.contains('hide') }));
  out.modes = { fixedAfter1_5s: a, fixedThenPlay: c, exportMode: d }; await p.close(); await e.close(); }

// 4) 반복 이동 재현성: 같은 시점은 같은 화면(픽셀 해시)
{ const p = await open('?export=1'); const H = async (t) => { await p.evaluate((t) => window.__setTime(t), t); return crypto.createHash('md5').update(await p.screenshot()).digest('hex'); };
  const pts = [12.3, 47.5, 87.2, 118.4, 166.1, 211.7]; const first = []; for (const t of pts) first.push(await H(t));
  for (const t of [200, 3, 140, 66, 99.9, 30.1, 185.2]) await H(t);
  const again = []; for (const t of [...pts].reverse()) again.unshift(await H(t));
  out.repeatable = pts.map((t, i) => ({ t, same: first[i] === again[i] })); await p.close(); }

// 5) 자막과 장면 문구의 겹침(자막이 떠 있는 모든 문장의 가운데 시점)
{ const p = await open('?export=1'); const lines = await p.evaluate(async () => (await import('./script.js')).SUBS.filter(l => !(l[3] && l[3].onScreen)));
  const hits = [];
  for (const [a, bb, txt] of lines) { const t = (a + bb) / 2; await p.evaluate((t) => window.__setTime(t), t);
    const h = await p.evaluate(() => { const cc = document.querySelector('.cc span').getBoundingClientRect(); const i = window.__player.sceneIndex(); const root = window.__player.scenes[i].root; const res = [];
      const vis = (n) => { for (let x = n; x && x !== document.body; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < 0.05) return false; } return true; };
      root.querySelectorAll('*').forEach(n => { if (n.children.length || !n.textContent.trim() || n.closest('svg')) return; if (!vis(n)) return; const r = n.getBoundingClientRect();
        if (r.width && r.right > cc.left && r.left < cc.right && r.bottom > cc.top && r.top < cc.bottom) res.push(n.textContent.trim().slice(0, 24)); });
      return res; });
    if (h.length) hits.push({ t: +t.toFixed(1), subtitle: txt.slice(0, 20), overlaps: h }); }
  out.subtitleOverlap = hits.length ? hits : 'none'; await p.close(); }

console.log(JSON.stringify(out, null, 1)); console.log('console errors:', errs.length ? errs : 'none');
await b.close(); srv.close();
