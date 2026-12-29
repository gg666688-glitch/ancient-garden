import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire('D:/AI3D-Workstation/changan-integrated/package.json');
const { chromium } = require('playwright-core');

const ROOT = 'D:/AI3D-Workstation/changan-integrated';
const HTML_PATH = path.join(ROOT, '长安万家灯火.html');
const OUT = 'D:/AI3D-Workstation/reports/masterpiece_v2_shots';
fs.mkdirSync(OUT, { recursive: true });

const fileUrl = 'file:///D:/AI3D-Workstation/changan-integrated/%E9%95%BF%E5%AE%89%E4%B8%87%E5%AE%B6%E7%81%AF%E7%81%AB.html';
const chromePath = 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const browser = await chromium.launch({
  executablePath: chromePath,
  headless: true,
  args: [
    '--use-gl=angle',
    '--use-angle=d3d11',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--no-sandbox',
    '--allow-file-access-from-files',
  ],
});

const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push('CONSOLE: ' + m.text());
});

await page.goto(fileUrl, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.ready && window.__CHANGAN_API && window.__FOUR_HEROES, { timeout: 25000 });
await page.waitForTimeout(1000);

// Enter roam mode
await page.evaluate(() => window.__CHANGAN_API.setMode(false));
await page.waitForTimeout(450);

// 1. Iron Flower Mode — Blender forge + 2,200 velocity-stretched golden willow streaks!
await page.evaluate(() => {
  window.__CHANGAN_API.enterIronMode();
  window.__CHANGAN_API.triggerIronStrike();
});
await page.waitForTimeout(520);
await page.evaluate(() => window.__CHANGAN_API.triggerIronStrike());
await page.waitForTimeout(420);
await page.screenshot({ path: path.join(OUT, '01_iron_flower_streaks.png') });

// 2. Night-Sky Drawing Pad (with custom text box & presets)
await page.evaluate(() => window.__CHANGAN_API.openSkyDraw());
await page.waitForTimeout(350);
await page.screenshot({ path: path.join(OUT, '02_sky_draw_pad_v2.png') });
await page.keyboard.press('Escape');
await page.waitForTimeout(200);

// 3. Crisp 220-Lantern Formation 「长安」 (check crispness + zero UI overlap!)
const formCount = await page.evaluate(() => {
  document.getElementById('skyDrawDialog')?.close();
  window.__CHANGAN_API.exitMiniMode();
  return window.__CHANGAN_API.launchFormationText('长安');
});
await page.waitForTimeout(3900);
await page.screenshot({ path: path.join(OUT, '03_sky_formation_crisp_changan.png') });

// 4. Blender Bronze Touhu Pot + Silky Golden Aim Arc + Poised Bamboo Arrow + Thrown Arrow!
await page.evaluate(() => {
  window.__CHANGAN_API.enterTouhuMode();
});
await page.waitForTimeout(450);
await page.evaluate(() => window.__CHANGAN_API.throwTouhu(0.56));
await page.waitForTimeout(220);
await page.screenshot({ path: path.join(OUT, '04_touhu_bronze_pot_aim.png') });

// 5. First-Person Sculpted Hexagonal Palace Lantern during Night Walk (verifies graceful right placement!)
await page.evaluate(() => {
  window.__CHANGAN_API.exitMiniMode();
  Object.assign(window.__CHANGAN_API.player, { x: 0.4, z: 29.5, yaw: 0.08, pitch: 0.04 });
  window.__CHANGAN_API.toggleHandLantern(true);
});
await page.waitForTimeout(450);
await page.screenshot({ path: path.join(OUT, '05_hand_lantern_roam.png') });

// 6. Stall Rush + 3D Counter Serving + Unlocked 华灯连廊 & 5m 旋转走马灯楼!
await page.evaluate(() => {
  window.__CHANGAN_API.enterStallMode();
  window.__CHANGAN_API.serveStall(1);
  window.__CHANGAN_API.serveStall(2);
  window.__CHANGAN_API.serveStall(3);
  // Give test coins to trigger both visible 3D street upgrades and verify them in-world!
  for (let i = 0; i < 6; i++) {
    window.__CHANGAN_API.serveStall(1);
    window.__CHANGAN_API.serveStall(2);
    window.__CHANGAN_API.serveStall(3);
  }
  window.__CHANGAN_API.buyStallUpgrade('canopy');
  window.__CHANGAN_API.buyStallUpgrade('skyFormation');
});
await page.waitForTimeout(350);
await page.screenshot({ path: path.join(OUT, '06_stall_rush_and_3d_upgrades.png') });

// Also step back slightly to view the newly erected 5m rotating 走马灯楼 + 双层华灯连廊!
await page.evaluate(() => {
  window.__CHANGAN_API.setMode(false);
  Object.assign(window.__CHANGAN_API.player, { x: 0.0, z: 33.0, yaw: -0.18, pitch: 0.14 });
});
await page.waitForTimeout(450);
await page.screenshot({ path: path.join(OUT, '06b_upgraded_street_zoetrope.png') });

// 7. Aerial Glide over Rooftops showing Blender Golden Lotus Spirit Lanterns + Beacon Spires + Compass HUD!
await page.evaluate(() => {
  window.__CHANGAN_API.toggleHandLantern(false);
  Object.assign(window.__CHANGAN_API.player, { x: 0.0, z: 31.0, yaw: 0.0, pitch: -0.02 });
  window.__CHANGAN_API.toggleGlide(true);
});
await page.waitForTimeout(750);
await page.screenshot({ path: path.join(OUT, '07_aerial_glide_spirits.png') });

// Verify Auto-Cruise actually collects Spirit #1 smoothly!
await page.evaluate(() => window.__CHANGAN_API.toggleAutoCruise(true));
await page.waitForTimeout(1900);
const glideStateAfterCruise = await page.evaluate(() => ({
  compass: document.getElementById('glideCompass')?.textContent,
  label: document.getElementById('label')?.textContent,
}));

// 8. Verify E key interaction directly on Hero NPC + check Hero & Walkers close-up
await page.evaluate(() => {
  window.__CHANGAN_API.toggleGlide(false);
  const h = window.__CHANGAN_API.getHeroes()[0]; // 胡记老掌柜
  window.__CHANGAN_API.teleportTo(h.actor.x + 2.0, h.actor.z + 1.2, h.actor.x, h.actor.z, h.spec.nameZh);
});
await page.waitForTimeout(350);
await page.keyboard.press('KeyE');
await page.waitForTimeout(300);
const eDialogOpen = await page.evaluate(() => ({
  heroOpen: !!document.getElementById('heroDialog')?.open,
  heroName: document.getElementById('heroName')?.textContent,
}));
await page.screenshot({ path: path.join(OUT, '08_hero_e_interaction.png') });
await page.keyboard.press('Escape');
await page.waitForTimeout(200);

// 9. Quick Play Map (Tang Gold-Ink Architectural Map + Dark Scrollbar)
await page.evaluate(() => window.__CHANGAN_API.openJournal());
await page.waitForTimeout(350);
await page.screenshot({ path: path.join(OUT, '09_quick_play_map_v2.png') });
await page.keyboard.press('Escape');

// Measure real live FPS over 60 frames in roam mode
const fps = await page.evaluate(async () => {
  let frames = 0;
  const t0 = performance.now();
  await new Promise((res) => {
    function step() {
      frames++;
      if (frames >= 60) res();
      else requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  });
  return +(frames / ((performance.now() - t0) / 1000)).toFixed(1);
});

const htmlMb = +(fs.statSync(HTML_PATH).size / (1024 * 1024)).toFixed(2);
const report = {
  htmlMb,
  formCount,
  glideStateAfterCruise,
  eDialogOpen,
  fps,
  heroesLoaded: await page.evaluate(() => window.__FOUR_HEROES?.length || 0),
  errors,
};
console.log('MASTERPIECE_V2_VERIFY:', JSON.stringify(report, null, 2));
fs.writeFileSync('D:/AI3D-Workstation/logs/masterpiece_v2_verify.json', JSON.stringify(report, null, 2));

await browser.close();
if (errors.length) process.exit(1);
