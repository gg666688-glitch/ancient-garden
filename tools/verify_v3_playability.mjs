import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire('D:/AI3D-Workstation/changan-integrated/package.json');
const { chromium } = require('playwright-core');

const HTML_URL = 'file:///D:/AI3D-Workstation/changan-integrated/%E9%95%BF%E5%AE%89%E4%B8%87%E5%AE%B6%E7%81%AF%E7%81%AB.html';
const OUT = 'D:/AI3D-Workstation/reports/v3_playability_shots';
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist', '--no-sandbox'],
});

const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });

await page.goto(HTML_URL, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.ready && window.__CHANGAN_API && window.__FOUR_HEROES, { timeout: 25000 });
await page.waitForTimeout(900);

// Enter roam mode
await page.evaluate(() => window.__CHANGAN_API.setMode(false));
await page.waitForTimeout(400);

// === 1. Six Diverse Tang Fireworks Variety ===
await page.evaluate(() => {
  Object.assign(window.__CHANGAN_API.player, { x: 0, z: 24, yaw: 0, pitch: 0.42 });
  window.__CHANGAN_API.launchFireworksShow();
});
await page.waitForTimeout(2300);
await page.screenshot({ path: path.join(OUT, '01_six_fireworks_variety.png') });

// === 2. Close-up of Rigged Running Child Hero (小团团) Mid-Stride! ===
const childInfo = await page.evaluate(() => {
  const heroes = window.__CHANGAN_API.getHeroes();
  const child = heroes.find((h) => h.spec.id === 'char_01_child_girl');
  if (!child) return null;
  const a = child.actor;
  const fwdX = Math.sin(a.yaw), fwdZ = Math.cos(a.yaw);
  // Stand 2.1m in front-right of her looking straight at her running stride!
  const cx = a.x + fwdX * 1.9 + fwdZ * 0.9;
  const cz = a.z + fwdZ * 1.9 - fwdX * 0.9;
  window.__CHANGAN_API.player.x = cx;
  window.__CHANGAN_API.player.z = cz;
  window.__CHANGAN_API.player.yaw = Math.atan2(cx - a.x, cz - a.z);
  window.__CHANGAN_API.player.pitch = -0.22;
  return { hasMixer: !!child.mixer, speed: +a.speed.toFixed(2), x: +a.x.toFixed(2), z: +a.z.toFixed(2) };
});
await page.waitForTimeout(180);
await page.screenshot({ path: path.join(OUT, '02_child_running_animated.png') });

// === 3. Mouse-Slash Iron Flower (Real 3D Molten Orb + Willow Paddle + Swipe Hit!) ===
await page.evaluate(() => window.__CHANGAN_API.enterIronMode());
await page.waitForTimeout(480);
await page.screenshot({ path: path.join(OUT, '03a_iron_flower_target_orb.png') });
// Sweep mouse cleanly across the screen center-upper zone to physically slash the airborne molten orb!
await page.mouse.move(380, 420);
await page.mouse.move(640, 320, { steps: 8 });
await page.mouse.move(900, 220, { steps: 8 });
await page.waitForTimeout(220);
// Also trigger a second slash / click to ensure dazzling mid-eruption capture
await page.mouse.click(640, 300);
await page.waitForTimeout(240);
await page.screenshot({ path: path.join(OUT, '03b_iron_flower_slashed.png') });
const ironTitle = await page.evaluate(() => document.getElementById('ironTitle')?.textContent);

// === 4. Direct 3D Clickable Counter Stall Game ===
await page.evaluate(() => window.__CHANGAN_API.enterStallMode());
await page.waitForTimeout(450);
// Click Station 1 (Tea Kettle) -> holds celadon tea cup & highlights matching customer cards!
await page.evaluate(() => window.__CHANGAN_API.pickStallStation(1));
await page.waitForTimeout(300);
await page.screenshot({ path: path.join(OUT, '04_stall_3d_interactive_counter.png') });
// Serve to verify flying copper coins & 3D dish delivery
await page.evaluate(() => {
  window.__CHANGAN_API.serveStall(1);
  window.__CHANGAN_API.serveStall(2);
  window.__CHANGAN_API.serveStall(3);
});
await page.waitForTimeout(280);

// === 5. Aerial Glide: Honest 3D Cloud-Ring Gate Collision Verification! ===
await page.evaluate(() => {
  window.__CHANGAN_API.exitMiniMode();
  window.__CHANGAN_API.toggleGlide(true);
});
await page.waitForTimeout(350);
await page.screenshot({ path: path.join(OUT, '05_glide_cloud_rings.png') });

// Test HONEST altitude check: place player 2.6m BELOW Ring #1 (at y=3.6 vs ring y=6.2) -> MUST NOT collect!
await page.evaluate(() => {
  Object.assign(window.__CHANGAN_API.player, { x: 0.0, y: 3.4, z: 19.5, yaw: 0, pitch: 0.25 });
});
await page.waitForTimeout(350);
const belowCheck = await page.evaluate(() => ({
  label: document.getElementById('label')?.textContent,
  compass: document.getElementById('glideCompass')?.textContent,
}));

// Now align cleanly at Ring #1's elevation & fly straight THROUGH the center -> MUST collect + trigger Wind Boost!
await page.evaluate(() => {
  Object.assign(window.__CHANGAN_API.player, { x: 0.0, y: 6.2, z: 19.6, yaw: 0, pitch: 0 });
});
await page.waitForTimeout(350);
const throughCheck = await page.evaluate(() => ({
  label: document.getElementById('label')?.textContent,
  compass: document.getElementById('glideCompass')?.textContent,
}));

// === 6. Verify Riddle Dialog Does NOT Pause/Kill BGM ===
await page.evaluate(() => {
  window.__CHANGAN_API.toggleGlide(false);
  // Step right in front of Riddle Stop #0 (茶寮)
  window.__CHANGAN_API.teleportTo(-4.1, 25.0, -4.1, 23.8, '茶寮方灯');
});
await page.waitForTimeout(300);
await page.keyboard.press('KeyE');
await page.waitForTimeout(250);
const riddleBgMusicAlive = await page.evaluate(() => ({
  riddleOrJournalOpen: !!document.getElementById('riddle')?.open || !!document.getElementById('journalDialog')?.open || !!document.getElementById('heroDialog')?.open,
  soundPressed: document.getElementById('sound')?.getAttribute('aria-pressed'),
}));

const htmlMb = +(fs.statSync('D:/AI3D-Workstation/changan-integrated/长安万家灯火.html').size / (1024 * 1024)).toFixed(2);
const report = { htmlMb, childInfo, ironTitle, belowCheck, throughCheck, riddleBgMusicAlive, errors };
console.log('V3_PLAYABILITY_REPORT:', JSON.stringify(report, null, 2));
fs.writeFileSync('D:/AI3D-Workstation/logs/v3_playability_report.json', JSON.stringify(report, null, 2));

await browser.close();
if (errors.length) process.exit(1);
