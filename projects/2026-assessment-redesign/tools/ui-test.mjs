// 조작부 동작 점검: 자동 재생, 다음/이전, 장면 선택, 자막 토글, 키보드
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json' };
const srv = http.createServer((q, s) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); }).listen(0);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
await p.goto(`http://localhost:${srv.address().port}/app/index.html`); await p.waitForFunction(() => window.__ready);
const time = () => p.textContent('#time');
const r = {}; r.start = await time(); await p.waitForTimeout(3000); r.after3s = await time();
await p.click('#bPlay'); r.paused = await p.textContent('#bPlay');
await p.click('#bNext'); r.next = await time(); await p.click('#bNext'); r.next2 = await time(); await p.click('#bPrev'); r.prev = await time();
await p.selectOption('#sel', '4'); r.sel5 = await time();
await p.click('#bCC'); r.ccOff = await p.getAttribute('#bCC', 'aria-pressed');
await p.keyboard.press('ArrowRight'); r.keyRight = await time();
r.progN = await p.textContent('#progN');
console.log(JSON.stringify(r, null, 1)); console.log('errors:', errs.length ? errs : 'none');
await b.close(); srv.close();
