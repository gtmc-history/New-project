// 전체 타임라인 실시간 재생(3:40) · 전체화면 · 자막 숨김 점검 (데스크톱 1280×720, 소프트웨어 렌더링)
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json' };
const srv = http.createServer((q, s) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); }).listen(0);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--js-flags=--expose-gc'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
await p.goto(`http://localhost:${srv.address().port}/app/index.html`); await p.waitForFunction(() => window.__ready);
const out = {};
await p.mouse.move(10, 10); await p.click('#bFull'); await p.waitForTimeout(400); out.fullscreenOn = await p.evaluate(() => !!document.fullscreenElement);
await p.keyboard.press('f'); await p.waitForTimeout(400); out.fullscreenOffByKey = await p.evaluate(() => !document.fullscreenElement);
await p.keyboard.press('c'); out.ccHidden = await p.evaluate(() => getComputedStyle(document.querySelector('.cc')).display === 'none'); await p.keyboard.press('c');
// 처음부터 끝까지 실시간 재생
await p.evaluate(() => { window.__player.seek(0); window.__player.play(); });
const w0 = Date.now(); const samples = [];
while (true) { await p.waitForTimeout(10000); const s = await p.evaluate(() => ({ t: window.__player.t, playing: window.__player.playing, scene: window.__player.sceneIndex() + 1, tex: window.__gl.info.memory.textures, heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null }));
  samples.push({ wall: Math.round((Date.now() - w0) / 1000), ...s, t: +s.t.toFixed(1) }); if (!s.playing || Date.now() - w0 > 300000) break; }
out.fullRun = { wallSec: Math.round((Date.now() - w0) / 1000), endT: samples[samples.length - 1].t, endedPlaying: samples[samples.length - 1].playing, samples };
console.log(JSON.stringify(out, null, 1)); console.log('errors:', errs.length ? errs : 'none'); await b.close(); srv.close();
