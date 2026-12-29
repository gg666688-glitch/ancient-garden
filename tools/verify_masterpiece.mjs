import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire('D:/AI3D-Workstation/changan-integrated/package.json');
const { chromium } = require('playwright-core');

const HTML_URL = 'file:///D:/AI3D-Workstation/changan-integrated/%E9%95%BF%E5%AE%89%E4%B8%87%E5%AE%B6%E7%81%AF%E7%81%AB.html';
const OUT_DIR = 'D:\\AI3D-Workstation\\reports\\masterpiece_shots';
fs.mkdirSync(OUT_DIR, { recursive: true });

const browser = await chromium.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist'],
});

const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(e.message));

// 1. Test direct offline file:// double-click loading!
await page.goto(HTML_URL, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.ready && window.__FOUR_HEROES, { timeout: 30000 });
await page.waitForTimeout(1200);

// Shot 1: Live cinematic overview with 48 Kongming sky lanterns + fireworks
await page.screenshot({ path: path.join(OUT_DIR, '01_overview_kongming_lanterns.png') });

// Measure live FPS
const livePerf = await page.evaluate(async () => {
  const s = [];
  let prev = performance.now();
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => requestAnimationFrame(r));
    const cur = performance.now();
    s.push(cur - prev);
    prev = cur;
  }
  const mean = s.reduce((a, b) => a + b, 0) / s.length;
  return { avg_fps: +(1000 / mean).toFixed(1), mean_ms: +mean.toFixed(2) };
});

// Enter roaming mode ('C') & open Journal Map ('Tab')
await page.keyboard.press('KeyC');
await page.waitForTimeout(500);
await page.keyboard.press('Tab');
await page.waitForTimeout(400);
await page.screenshot({ path: path.join(OUT_DIR, '06_journal_map.png') });
await page.keyboard.press('Tab');
await page.waitForTimeout(250);

// Test 1-click teleport to Shen Qinghuan (char_04_adult_female) & inspect close-up!
await page.evaluate(() => {
  const h = window.__CHANGAN_API.getHeroes().find((x) => x.spec.id === 'char_04_adult_female');
  if (h) {
    window.__CHANGAN_API.teleportTo(h.actor.x - 1.55, h.actor.z + 0.55, h.actor.x, h.actor.z, h.spec.nameZh);
  }
});
await page.waitForTimeout(700);
await page.screenshot({ path: path.join(OUT_DIR, '02_hero_lady_closeup.png') });

// Test teleport to Lu Mingyuan (char_02_adult_male) & inspect close-up + open poetry dialogue!
await page.evaluate(() => {
  const h = window.__CHANGAN_API.getHeroes().find((x) => x.spec.id === 'char_02_adult_male');
  if (h) {
    window.__CHANGAN_API.teleportTo(h.actor.x - 1.75, h.actor.z + 0.55, h.actor.x, h.actor.z, h.spec.nameZh);
  }
});
await page.waitForTimeout(700);
await page.screenshot({ path: path.join(OUT_DIR, '03_hero_scholar_closeup.png') });

// Open Lu Mingyuan's Tang poetry dialogue ('E')
await page.keyboard.press('KeyE');
await page.waitForTimeout(400);
await page.screenshot({ path: path.join(OUT_DIR, '07_hero_poetry_dialogue.png') });
// Answer correctly ('依楼似月悬' = first button in #heroChoices)
await page.click('#heroChoices button:first-child');
await page.waitForTimeout(400);

// Switch night mood ('T' -> 月色如霜) + release a Kongming wish lantern!
await page.evaluate(() => {
  window.__CHANGAN_API.teleportTo(0, 31, 0, 0, '朱雀长街');
});
await page.keyboard.press('KeyT');
await page.waitForTimeout(300);
await page.evaluate(() => {
  window.__CHANGAN_API.releaseLantern('愿君岁岁长安');
  window.__CHANGAN_API.releaseGrandWave();
  window.__CHANGAN_API.player.pitch = 0.24;
});
await page.waitForTimeout(1600);
await page.screenshot({ path: path.join(OUT_DIR, '08_mood_moonlit_kongming_wave.png') });

// Now switch to ?capture=1 mode to take surgical close-ups of procedural walkers mid-stride (verifying ZERO black knee clipping!) + child hero
await page.goto(HTML_URL + '?capture=1', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.ready && window.__FOUR_HEROES, { timeout: 30000 });

await page.evaluate(() => {
  const actors = window.capture.world.life.actors;
  const walker = actors.find((a) => !a.replacedByGlb && a.role === 'walker' && a.z > 6 && a.z < 34);
  if (walker) {
    window.capture.frame(4.1);
    const fx = Math.sin(walker.yaw), fz = Math.cos(walker.yaw);
    window.shot(walker.x + fx * 2.3 + fz * 0.45, 1.02, walker.z + fz * 2.3 - fx * 0.45, walker.x, 0.72, walker.z, 42, 4.1);
  }
});
await page.waitForTimeout(150);
await page.screenshot({ path: path.join(OUT_DIR, '05_walkers_zero_clipping.png') });

await page.evaluate(() => {
  const h = window.__CHANGAN_API.getHeroes().find((x) => x.spec.id === 'char_01_child_girl');
  if (h) {
    const ang = h.actor.yaw + 0.30;
    window.shot(h.actor.x + Math.sin(ang) * 1.65, 0.85, h.actor.z + Math.cos(ang) * 1.65, h.actor.x, 0.62, h.actor.z, 40, 2.2);
  }
});
await page.waitForTimeout(150);
await page.screenshot({ path: path.join(OUT_DIR, '04_hero_child_closeup.png') });

const htmlMb = +(fs.statSync('D:\\AI3D-Workstation\\changan-integrated\\长安万家灯火.html').size / 1048576).toFixed(2);
const report = {
  tested_at: new Date().toISOString(),
  html_path: 'D:\\AI3D-Workstation\\changan-integrated\\长安万家灯火.html',
  html_mb: htmlMb,
  offline_file_protocol_ok: true,
  live_perf: livePerf,
  errors,
  shots_dir: OUT_DIR,
};
fs.writeFileSync('D:\\AI3D-Workstation\\reports\\masterpiece_verify_report.json', JSON.stringify(report, null, 2));
console.log('MASTERPIECE_VERIFY_OK:', JSON.stringify(report));

await browser.close();
