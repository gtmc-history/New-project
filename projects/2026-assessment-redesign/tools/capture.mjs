// 시간 고정 프레임 촬영
// 사용: node tools/capture.mjs <html경로(프로젝트 기준)> <출력폴더> <t1,t2,...|seq:fps:dur> [width] [height]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [page_, outDir, times, w = '1600', h = '900'] = process.argv.slice(2);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.json': 'application/json' };
const server = http.createServer((q, s) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(s);
}).listen(0);
const port = server.address().port;

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
const errs = [];
pg.on('pageerror', (e) => errs.push(String(e)));
pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await pg.goto(`http://localhost:${port}/${page_}${page_.includes("?") ? "&" : "?"}t=0`);
await pg.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
fs.mkdirSync(outDir, { recursive: true });
let list;
if (times.startsWith('seq:')) {
  const [, fps, dur] = times.split(':').map(Number);
  list = Array.from({ length: Math.round(fps * dur) }, (_, i) => i / fps);
} else list = times.split(',').map(Number);
let i = 0;
for (const t of list) {
  await pg.evaluate((t) => window.__setTime(t), t);
  const name = times.startsWith('seq:') ? `f${String(i).padStart(5, '0')}.png` : `t${t.toFixed(1).padStart(4, '0')}.png`;
  await pg.screenshot({ path: path.join(outDir, name) });
  i++;
}
if (errs.length) console.log('ERRORS:\n' + errs.join('\n'));
console.log(`captured ${list.length} frames → ${outDir}`);
await browser.close(); server.close();
