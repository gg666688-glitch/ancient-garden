export const length = 35;
export const clockStart = 1.91;
export const cuts = [0, 3.7, 8.6, 13.85, 18.15, 22.65, 26.9, length];

// This function is serialized into Chromium with Playwright.
export function directPreview(camera, t) {
  const game = window.capture;
  const s = t - 1.91;
  const smooth = (x) => {
    const v = Math.min(1, Math.max(0, x));
    return v * v * (3 - 2 * v);
  };
  const aim = (x, y, z, tx, ty, tz, fov) => {
    camera.position.set(x, y, z);
    camera.lookAt(tx, ty, tz);
    camera.fov = fov;
  };
  if (s < 3.7) {
    const u = smooth(s / 3.7);
    aim(1.8 - u * 1.6, 10.8 - 2.7 * u, 43 - 5 * u, -.2, 10.1 + .7 * u, -54, 47);
  } else if (s < 8.6) {
    const u = smooth((s - 3.7) / 4.9);
    const kids = game.world.life.actors.filter(a => a.role === 'child');
    const x = kids.reduce((sum, a) => sum + a.x, 0) / kids.length;
    const z = kids.reduce((sum, a) => sum + a.z, 0) / kids.length;
    const angle = .37 + 1.12 * u;
    aim(x + 3.05 * Math.sin(angle), 1.73 + u * .58, z + 4.95 * Math.cos(angle), x, .94, z, 57);
  } else if (s < 13.85) {
    const u = smooth((s - 8.6) / 5.25);
    aim(-1.42 - .84 * u, 1.78 + .16 * u, 22.9 - 1.9 * u, -5.37, 1.38, 19.95, 54);
  } else if (s < 18.15) {
    const u = smooth((s - 13.85) / 4.3);
    aim(.94 + .34 * u, 1.75, 31.5 - 2.3 * u, 4.17, 1.39, 30.57, 61);
  } else if (s < 22.65) {
    const u = smooth((s - 18.15) / 4.5);
    aim(7.09 + 2.4 * u, 1.91 + .88 * u, -8.98 - .55 * u, 13.27, 3.28, -6.67, 61);
  } else if (s < 26.9) {
    const u = smooth((s - 22.65) / 4.25);
    aim(-1.95 + 1.42 * u, 1.8 + .69 * u, 14.26 - 2.82 * u, 1.76, 1.72, 8.65, 64);
  } else {
    const u = smooth((s - 26.9) / 8.1);
    aim(-1.34 + 2.45 * u, 4.35 + 8.15 * u, -24.4 + 24 * u, 3.33 * u, 13.35 + 2.4 * u, -55.8, 64 - 9 * u);
  }
}
