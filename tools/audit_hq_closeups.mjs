import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire('D:/AI3D-Workstation/changan-integrated/package.json');
const { chromium } = require('playwright-core');

const ROOT = 'D:\\AI3D-Workstation\\changan-integrated';
const OUT_DIR = 'D:\\AI3D-Workstation\\reports\\hq_audit_shots';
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

const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.goto(base + '?capture=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.ready && window.__FOUR_HEROES, { timeout: 30000 });

const heroes = await page.evaluate(() => window.__FOUR_HEROES);
console.log('HEROES:', JSON.stringify(heroes));

// Take crisp close-up portrait of EACH of the 4 hero GLBs in the actual night market!
for (const h of heroes) {
  await page.evaluate((hero) => {
    // Place camera 1.75m in front of the hero's facing direction (yaw) looking at chest/face
    const dist = hero.height < 1.3 ? 1.55 : 1.95;
    const fx = Math.sin(hero.yaw), fz = Math.cos(hero.yaw);
    // Slight 3/4 angle so we see face + shoulder + robe cleanly
    const ang = hero.yaw + 0.35;
    const cx = hero.x + Math.sin(ang) * dist;
    const cz = hero.z + Math.cos(ang) * dist;
    const ty = hero.height * 0.56;
    window.shot(cx, ty + 0.12, cz, hero.x, ty, hero.z, 40, 2.2);
  }, h);
  await page.waitForTimeout(150);
  await page.screenshot({ path: path.join(OUT_DIR, `closeup_${h.id}.png`) });
}

// Also capture mid-stride procedural walkers up close to inspect knee/robe clipping!
await page.evaluate(() => {
  // Find a walking adult male actor near center street
  const actors = window.capture.world.life.actors;
  const walker = actors.find((a) => !a.replacedByGlb && a.role === 'walker' && a.z > 10 && a.z < 35);
  if (walker) {
    // Advance to mid-stride
    window.capture.frame(3.4);
    const fx = Math.sin(walker.yaw), fz = Math.cos(walker.yaw);
    window.shot(walker.x + fx * 2.2 + fz * 0.6, 1.05, walker.z + fz * 2.2 - fx * 0.6, walker.x, 0.72, walker.z, 42, 3.4);
  }
});
await page.waitForTimeout(150);
await page.screenshot({ path: path.join(OUT_DIR, 'closeup_procedural_walker.png') });

await browser.close();
server.close();
console.log('HQ_AUDIT_DONE');
