import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire('D:/AI3D-Workstation/changan-integrated/package.json');
const { chromium } = require('playwright-core');

const ROOT = 'D:\\AI3D-Workstation\\changan-integrated';
const OUT_DIR = 'D:\\AI3D-Workstation\\reports\\four_heroes_shots';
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
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(e.message));

await page.goto(base, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__FOUR_HEROES || window.__FOUR_HEROES_ERROR, { timeout: 25000 });
await page.waitForTimeout(800);

const heroes = await page.evaluate(() => window.__FOUR_HEROES || null);
const heroErr = await page.evaluate(() => window.__FOUR_HEROES_ERROR || null);
if (heroErr) throw new Error(heroErr);

await page.screenshot({ path: path.join(OUT_DIR, '01_street_overview.png') });

// Enter roaming mode ('C') — camera starts at (0, 1.65, 32.5) looking straight down the street!
await page.keyboard.press('KeyC');
await page.waitForTimeout(800);
await page.screenshot({ path: path.join(OUT_DIR, '02_roam_start_front.png') });

// Walk forward a few steps ('W') to get closer to the front tea stall & 4 heroes
await page.keyboard.down('KeyW');
await page.waitForTimeout(1600);
await page.keyboard.up('KeyW');
await page.waitForTimeout(400);
await page.screenshot({ path: path.join(OUT_DIR, '03_roam_closer_left_right.png') });

// Turn right slightly to look directly at the right-side tea stall (vendor + lady + scholar)
await page.keyboard.down('ArrowRight');
await page.waitForTimeout(450);
await page.keyboard.up('ArrowRight');
await page.waitForTimeout(400);
await page.screenshot({ path: path.join(OUT_DIR, '04_roam_stall_closeup.png') });

console.log('FOUR_HEROES_OK:', JSON.stringify({ heroes, errors: errors.length }, null, 2));
await browser.close();
server.close();
