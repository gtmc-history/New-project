// 4단계 모바일 점검(Playwright 에뮬레이션 — 실제 기기 검증이 아님)
// 사용: node tools/check-mobile.mjs <출력폴더>
import { createRequire } from 'node:module'; const { chromium, devices } = createRequire(import.meta.url)('playwright');
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = process.argv[2] || '/tmp/mobile'; fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png' };
const srv = http.createServer((q, s) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); }).listen(0);
const base = `http://localhost:${srv.address().port}/app/index.html`;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--js-flags=--expose-gc'] });
const report = { devices: {}, errors: [] };

// 페이지 안에서 GPU 자원 추정(코드 기준 추정: 텍스처 픽셀 × 4바이트 × 밉맵 1.33, 그림자 지도, 그리기 버퍼)
const probe = () => {
  const p = window.__player, r = window.__gl;
  const tex = new Set(); let shadows = 0; const per = [];
  p.scenes.forEach((s, i) => { if (!s.scene) { per.push(null); return; } let bytes = 0; const seen = new Set();
    s.scene.traverse(o => { (Array.isArray(o.material) ? o.material : o.material ? [o.material] : []).forEach(m => { for (const k in m) { const v = m[k]; if (v && v.isTexture && v.image && v.image.width && !seen.has(v)) { seen.add(v); tex.add(v); bytes += v.image.width * v.image.height * 4 * 1.333; } } });
      if (o.isLight && o.castShadow) { const sz = o.shadow.mapSize.x * o.shadow.mapSize.y; shadows += sz * (r && r.shadowMap.type === 3 ? 8 * 2 : 4); } }); // VSM: RGBA16F 2장 / PCF: 깊이 4바이트
    per.push(+(bytes / 1048576).toFixed(1)); });
  let texMB = 0; tex.forEach(v => texMB += v.image.width * v.image.height * 4 * 1.333 / 1048576);
  const pr = r ? r.getPixelRatio() : 0, buf = r ? 1920 * pr * 1080 * pr * 4 * 3 / 1048576 : 0; // 색·깊이·(preserveDrawingBuffer) 추정
  return { quality: document.documentElement.classList.contains('q-low') ? 'low' : 'high', pixelRatio: +pr.toFixed(2), drawBuffer: r ? `${Math.round(1920 * pr)}×${Math.round(1080 * pr)}` : '-',
    builtScenes: p.scenes.map((s, i) => s.scene ? i + 1 : null).filter(Boolean), perSceneTexMB: per, totalTexMB: +texMB.toFixed(1), shadowMB: +(shadows / 1048576).toFixed(1), bufferMB: +buf.toFixed(1),
    estGpuMB: +(texMB + shadows / 1048576 + buf + 2).toFixed(1), three: r ? { textures: r.info.memory.textures, geometries: r.info.memory.geometries } : null,
    heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null };
};
const layout = () => { const ab = document.getElementById('ab').getBoundingClientRect(), ctl = document.getElementById('ctl').getBoundingClientRect(), cc = document.querySelector('.cc span').getBoundingClientRect(), out = document.getElementById('ccOut').getBoundingClientRect();
  const btn = [...document.querySelectorAll('#ctl button, #ctl select')].filter(n => n.offsetParent).map(n => { const r = n.getBoundingClientRect(); return Math.min(r.width, r.height); });
  return { portrait: document.documentElement.classList.contains('portrait'), artboard: `${Math.round(ab.width)}×${Math.round(ab.height)} @${Math.round(ab.left)},${Math.round(ab.top)}`,
    noHScroll: document.documentElement.scrollWidth <= innerWidth + 1, artboardInView: ab.left >= -1 && ab.right <= innerWidth + 1 && ab.top >= -1, ccFontPx: +(parseFloat(getComputedStyle(document.querySelector('.cc span')).fontSize) * ab.width / 1920).toFixed(1),
    ccOutVisible: getComputedStyle(document.getElementById('ccOut')).display !== 'none', minTouchPx: Math.round(Math.min(...btn)), ctlOverlapsArtboard: ctl.top < ab.bottom - 1 && !document.getElementById('ctl').classList.contains('hide') };
};

const DEV = {
  'desktop-1920x1080': { viewport: { width: 1920, height: 1080 } },
  'android-portrait (Pixel 7)': { ...devices['Pixel 7'] },
  'android-landscape (Pixel 7)': { ...devices['Pixel 7 landscape'] },
  'iphone-portrait (iPhone 14)': { ...devices['iPhone 14'], defaultBrowserType: undefined },
  'iphone-landscape (iPhone 14)': { ...devices['iPhone 14 landscape'], defaultBrowserType: undefined },
};
for (const [name, opt] of Object.entries(DEV)) {
  const { defaultBrowserType, ...o } = opt; const ctx = await b.newContext(o); const p = await ctx.newPage();
  p.on('pageerror', e => report.errors.push(name + ': ' + e)); p.on('console', m => m.type() === 'error' && report.errors.push(name + ': ' + m.text()));
  await p.goto(base + '?t=49.6'); await p.waitForFunction(() => window.__ready);
  const key = name.split(' ')[0];
  for (const t of [16.5, 49.6, 87.5, 118.5, 160, 212]) { await p.evaluate((t) => window.__setTime(t), t); await p.waitForTimeout(80); if ([49.6, 118.5, 212].includes(t)) await p.screenshot({ path: `${OUT}/${key}-t${t}.png` }); }
  const d = { layout: await p.evaluate(layout), gpu: await p.evaluate(probe) };
  // 터치 조작(모바일만): 재생 → 일시정지 → 다음 → 진행 막대 가운데 → 자막 끄기·켜기 → 장면 선택
  if (o.hasTouch) {
    // 실제 사용처럼: 화면을 한 번 눌러 조작부를 깨운 뒤 버튼을 누른다(좌표 터치)
    const tap = async (sel) => { const ab = await p.locator('.abwrap').boundingBox(); await p.touchscreen.tap(ab.x + ab.width / 2, ab.y + Math.min(ab.height / 2, 120));
      const r = await p.locator(sel).boundingBox(); await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); await p.waitForTimeout(150); };
    const st = () => p.evaluate(() => ({ t: +window.__player.t.toFixed(1), playing: window.__player.playing }));
    { const ab = await p.locator('.abwrap').boundingBox(); await p.evaluate(() => window.__setTime(118.5)); await p.touchscreen.tap(ab.x + ab.width / 2, ab.y + 100); await p.waitForTimeout(500); await p.screenshot({ path: `${OUT}/${key}-controls.png` }); }
    const r = {}; await tap('#bPlay'); r.play = await st(); await tap('#bPlay'); r.pause = await st();
    await tap('#bNext'); r.next = await st(); await tap('#bPrev'); r.prev = await st();
    const bb = await p.locator('#bar').boundingBox(); const ab0 = await p.locator('.abwrap').boundingBox(); await p.touchscreen.tap(ab0.x + ab0.width / 2, ab0.y + 100); await p.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2); r.barMiddle = await st();
    await tap('#bCC'); r.ccOff = await p.evaluate(() => document.getElementById('bCC').getAttribute('aria-pressed')); await tap('#bCC');
    await p.selectOption('#sel', '3'); r.select4 = await st();
    d.touch = r;
    // 회전: 세로 ↔ 가로
    const vp = p.viewportSize(); await p.setViewportSize({ width: vp.height, height: vp.width }); await p.waitForTimeout(300); d.rotated = await p.evaluate(layout);
    await p.screenshot({ path: `${OUT}/${key}-rotated.png` });
    await p.setViewportSize(vp); await p.waitForTimeout(300); d.rotatedBack = await p.evaluate(layout);
  }
  report.devices[name] = d; await ctx.close();
}

// 반복 장면 이동에 따른 메모리(휴대폰 등급, 6장면 × 4바퀴)
{ const ctx = await b.newContext({ ...devices['Pixel 7 landscape'] }); const p = await ctx.newPage(); await p.goto(base + '?t=1'); await p.waitForFunction(() => window.__ready);
  const rows = []; for (let loop = 0; loop < 4; loop++) { for (let i = 0; i < 6; i++) { await p.evaluate((i) => { window.__player.goScene(i); }, i); await p.waitForTimeout(60); }
    await p.evaluate(() => window.gc && window.gc()); rows.push(await p.evaluate(probe)); }
  report.memoryLoops = rows.map((r, k) => ({ loop: k + 1, builtScenes: r.builtScenes.join(','), totalTexMB: r.totalTexMB, three: r.three, heapMB: r.heapMB })); await ctx.close(); }

// WebGL 컨텍스트 손실 → 복구
{ const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); await p.goto(base + '?t=118.5'); await p.waitForFunction(() => window.__ready);
  const r = await p.evaluate(async () => { const ext = window.__gl.getContext().getExtension('WEBGL_lose_context'); ext.loseContext(); await new Promise(r => setTimeout(r, 300));
    const lostMsg = !document.getElementById('nogl').hidden; ext.restoreContext(); await new Promise(r => setTimeout(r, 800)); window.__player.seek(118.5);
    return { lostNoticeShown: lostMsg, noticeHiddenAfterRestore: document.getElementById('nogl').hidden, contextLost: window.__gl.getContext().isContextLost() }; });
  await p.screenshot({ path: `${OUT}/context-restored.png` }); report.contextLoss = r; await p.close(); }

// WebGL 미지원(2D 대체 화면)
{ const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', e => report.errors.push('nogl: ' + e));
  await p.goto(base + '?nogl=1&t=118.5'); await p.waitForFunction(() => window.__ready); await p.evaluate(() => window.__setTime(118.5)); await p.screenshot({ path: `${OUT}/nogl-t118.5.png` });
  await p.evaluate(() => window.__setTime(49.6)); await p.screenshot({ path: `${OUT}/nogl-t49.6.png` });
  report.noWebGL = await p.evaluate(() => ({ noticeShown: !document.getElementById('nogl').hidden, canvas: !!document.querySelector('canvas.gl') })); await p.close(); }

fs.writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 1)); console.log(JSON.stringify(report, null, 1));
await b.close(); srv.close();
