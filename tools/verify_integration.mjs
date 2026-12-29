import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire('D:/AI3D-Workstation/changan-integrated/package.json');
const { chromium } = require('playwright-core');

const ROOT = 'D:\\AI3D-Workstation\\changan-integrated';
const OUT_DIR = 'D:\\AI3D-Workstation\\reports\\integration_shots';
fs.mkdirSync(OUT_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  if (urlPath === '/favicon.ico') { res.writeHead(204); res.end(); return; }
  const rel = (urlPath === '/' ? '长安万家灯火.html' : urlPath.replace(/^\/+/, ''));
  const filePath = path.join(ROOT, rel);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404); res.end('404 ' + rel); return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const base = `http://127.0.0.1:${port}/`;

const browser = await chromium.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist'],
});

async function runMode(query, label, waitCC0) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto(base + query, { waitUntil: 'domcontentloaded' });
  if (waitCC0) {
    await page.waitForFunction(() => window.__CC0_CROWD_READY || window.__CC0_CROWD_FALLBACK, { timeout: 30000 });
  } else {
    await page.waitForTimeout(2200);
  }
  await page.waitForTimeout(800);

  // Measure FPS inside full Chang'an night market scene
  const perf = await page.evaluate(async () => {
    const samples = [];
    let prev = performance.now();
    for (let i = 0; i < 60; i++) {
      await new Promise((r) => requestAnimationFrame(r));
      const cur = performance.now();
      samples.push(cur - prev);
      prev = cur;
    }
    const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
    const sorted = [...samples].sort((a, b) => a - b);
    const p95 = sorted[Math.floor(sorted.length * 0.95)];
    return {
      avg_fps: +(1000 / mean).toFixed(1),
      mean_ms: +mean.toFixed(2),
      p95_ms: +p95.toFixed(2),
      cc0_ready: window.__CC0_CROWD_READY || null,
      cc0_fallback: window.__CC0_CROWD_FALLBACK || null,
      has_canvas: !!document.querySelector('canvas'),
      has_hud_mode: !!document.getElementById('mode'),
      has_riddle_dialog: !!document.getElementById('riddle'),
    };
  });

  const shotPath = path.join(OUT_DIR, `${label}_street.png`);
  await page.screenshot({ path: shotPath });

  // Regression check: press 'C' to enter interactive roaming walk mode & take street-level close-up
  await page.keyboard.press('KeyC');
  await page.waitForTimeout(900);
  const walkShot = path.join(OUT_DIR, `${label}_roam_closeup.png`);
  await page.screenshot({ path: walkShot });
  const inWalkMode = await page.evaluate(() => document.body.classList.contains('walk'));

  await page.close();
  return { label, errors, perf, inWalkMode, shots: [shotPath, walkShot] };
}

const beforeRes = await runMode('?legacyCrowd=1', 'before_legacy', false);
const afterRes = await runMode('', 'after_cc0_40npcs', true);

const report = {
  tested_at: new Date().toISOString(),
  project_copy: ROOT,
  before: beforeRes,
  after: afterRes,
};
fs.writeFileSync('D:\\AI3D-Workstation\\reports\\integration_regression_report.json', JSON.stringify(report, null, 2));
console.log('INTEGRATION_VERIFY_OK:', JSON.stringify({
  before_fps: beforeRes.perf.avg_fps,
  after_fps: afterRes.perf.avg_fps,
  after_cc0: afterRes.perf.cc0_ready,
  walk_mode_ok: afterRes.inWalkMode,
  errors: afterRes.errors.length,
}));

await browser.close();
server.close();
