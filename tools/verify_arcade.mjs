import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire('D:/AI3D-Workstation/changan-integrated/package.json');
const { chromium } = require('playwright-core');

const HTML_URL = 'file:///D:/AI3D-Workstation/changan-integrated/%E9%95%BF%E5%AE%89%E4%B8%87%E5%AE%B6%E7%81%AF%E7%81%AB.html';
const OUT_DIR = 'D:\\AI3D-Workstation\\reports\\arcade_shots';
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

await page.goto(HTML_URL, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.ready && window.__FOUR_HEROES && window.__CHANGAN_API, { timeout: 30000 });
await page.waitForTimeout(600);

// 1. Test E-key responsiveness right from movie mode!
await page.keyboard.press('KeyE');
await page.waitForTimeout(500);
const eOpenedSomething = await page.evaluate(() => !!(document.querySelector('dialog[open]') || !document.body.classList.contains('movie')));
if (await page.evaluate(() => !!document.querySelector('dialog[open]'))) {
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
}
await page.waitForTimeout(250);

// 2. Test 方向 1A: 打铁花 (B key + Strike!)
await page.evaluate(() => window.__CHANGAN_API.enterIronMode());
await page.waitForTimeout(300);
await page.evaluate(() => {
  window.__CHANGAN_API.triggerIronStrike();
  setTimeout(() => window.__CHANGAN_API.triggerIronStrike(), 220);
});
await page.waitForTimeout(650);
await page.screenshot({ path: path.join(OUT_DIR, '01_iron_flower_eruption.png') });

// 3. Test 方向 1B: 夜空手绘 · 千灯成阵 (220 lanterns spelling '长安' in 3D night sky!)
await page.evaluate(() => {
  window.__CHANGAN_API.openSkyDraw();
});
await page.waitForTimeout(350);
await page.screenshot({ path: path.join(OUT_DIR, '02_sky_draw_pad.png') });
await page.click('#launchSkyBtn');
await page.waitForTimeout(3200); // Let 220 lanterns rise & form '长安' in the night sky!
await page.screenshot({ path: path.join(OUT_DIR, '03_sky_formation_changan.png') });

// 4. Test 方向 3: 3D 物理投壶 + 第一人称手持发光花灯 (G + J!)
await page.evaluate(() => {
  window.__CHANGAN_API.toggleHandLantern();
  window.__CHANGAN_API.enterTouhuMode();
});
await page.waitForTimeout(450);
await page.evaluate(() => window.__CHANGAN_API.throwTouhu(0.55));
await page.waitForTimeout(350);
await page.screenshot({ path: path.join(OUT_DIR, '04_touhu_and_hand_lantern.png') });

// 5. Test 方向 5: 胡记夜市掌柜经营 (K key)
await page.evaluate(() => window.__CHANGAN_API.enterStallMode());
await page.waitForTimeout(500);
await page.screenshot({ path: path.join(OUT_DIR, '05_stall_business_rush.png') });

// 6. Test 方向 4: 长安御风飞檐集灵 (V key -> soar above rooftops!)
await page.evaluate(() => {
  window.__CHANGAN_API.toggleHandLantern(); // hide hand lantern for clean aerial vista
  window.__CHANGAN_API.toggleGlide(true);
  window.__CHANGAN_API.player.x = 0;
  window.__CHANGAN_API.player.y = 9.5;
  window.__CHANGAN_API.player.z = 22.0;
  window.__CHANGAN_API.player.pitch = -0.18;
});
await page.waitForTimeout(700);
await page.screenshot({ path: path.join(OUT_DIR, '06_aerial_glide_rooftops.png') });

// 7. Test 玩法速达图 (Tab)
await page.keyboard.press('Tab');
await page.waitForTimeout(400);
await page.screenshot({ path: path.join(OUT_DIR, '07_quick_play_map.png') });

const htmlMb = +(fs.statSync('D:\\AI3D-Workstation\\changan-integrated\\长安万家灯火.html').size / 1048576).toFixed(2);
console.log('ARCADE_VERIFY_OK:', JSON.stringify({ htmlMb, eOpenedSomething, errors }));

await browser.close();
