// 자막 없는 영상 원본 프레임 렌더링(시간 고정, 1920×1080, 30fps)
// 사용: node tools/render-master.mjs <출력폴더> <시작프레임> <끝프레임(미포함)>
// 이미 있는 프레임은 건너뛰므로 중단 후 다시 실행해도 이어서 렌더링한다.
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [OUT, A = '0', B = '6600'] = process.argv.slice(2); const FPS = 30;
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json' };
const srv = http.createServer((q, s) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); }).listen(0);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
// export=1: 데스크톱 화질 등급 · 조작부 없음 · 자동 재생 없음 / cc=0: 자막은 나중에 SRT로 입힌다(원본은 자막 없음)
await p.goto(`http://localhost:${srv.address().port}/app/index.html?export=1&cc=0&t=${(+A / FPS).toFixed(4)}`);
await p.waitForFunction(() => window.__ready);
await p.addStyleTag({ content: '*{cursor:none!important}' });
const t0 = Date.now(); let n = 0;
for (let i = +A; i < +B; i++) {
  const f = path.join(OUT, `f${String(i).padStart(5, '0')}.png`); if (fs.existsSync(f) && fs.statSync(f).size > 10000) continue;
  await p.evaluate((t) => window.__setTime(t), i / FPS);
  await p.screenshot({ path: f + '.tmp.png' }); fs.renameSync(f + '.tmp.png', f); n++;
  if (n % 100 === 0) console.log(`frame ${i} · ${((Date.now() - t0) / n / 1000).toFixed(2)} s/frame`);
}
console.log(`done ${A}–${B}: ${n} frames, ${((Date.now() - t0) / 1000).toFixed(0)} s`); if (errs.length) console.log('ERRORS', errs);
await b.close(); srv.close();
