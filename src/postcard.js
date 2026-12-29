/**
 * 画境摄影 · 盛唐宣纸明信片留影 (Press P)
 * Captures the live Three.js WebGL canvas and frames it with a refined dark-ink & gold hairline
 * border, vertical calligraphy title, mood subtitle, and vermilion '上元' seal — saved as PNG.
 */
export function capturePostcard(canvas, moodName = '华灯初上', locationHint = '朱雀长街') {
  const cw = canvas.width || 1280;
  const ch = canvas.height || 800;
  const padX = Math.round(cw * 0.04);
  const padTop = Math.round(ch * 0.045);
  const padBot = Math.round(ch * 0.085);

  const out = document.createElement('canvas');
  out.width = cw + padX * 2;
  out.height = ch + padTop + padBot;
  const g = out.getContext('2d');

  // Deep ink-silk matte backdrop
  const bg = g.createLinearGradient(0, 0, out.width, out.height);
  bg.addColorStop(0, '#161114');
  bg.addColorStop(1, '#1e1514');
  g.fillStyle = bg;
  g.fillRect(0, 0, out.width, out.height);

  // Subtle gold double hairline frame
  g.strokeStyle = 'rgba(232, 194, 128, 0.45)';
  g.lineWidth = 2;
  g.strokeRect(padX - 10, padTop - 10, cw + 20, ch + 20);
  g.strokeStyle = 'rgba(232, 194, 128, 0.22)';
  g.lineWidth = 1;
  g.strokeRect(padX - 16, padTop - 16, cw + 32, ch + 32);

  // Draw live WebGL frame
  g.drawImage(canvas, padX, padTop, cw, ch);

  // Subtle bottom ink gradient inside frame for legibility
  const footGrad = g.createLinearGradient(0, padTop + ch - 90, 0, padTop + ch);
  footGrad.addColorStop(0, 'rgba(14,10,16,0)');
  footGrad.addColorStop(1, 'rgba(14,10,16,0.45)');
  g.fillStyle = footGrad;
  g.fillRect(padX, padTop + ch - 90, cw, 90);

  // Left footer calligraphy title
  const baseY = padTop + ch + Math.round(padBot * 0.62);
  g.fillStyle = '#fff3dc';
  g.font = `normal ${Math.max(24, Math.round(ch * 0.036))}px "STXingkai","KaiTi","Songti SC",serif`;
  g.fillText('长安 · 万家灯火', padX, baseY);

  // Vermilion seal next to title
  const sealX = padX + Math.round(ch * 0.30);
  const sealSize = Math.max(24, Math.round(ch * 0.034));
  g.fillStyle = '#af3122';
  g.fillRect(sealX, baseY - sealSize + 4, sealSize * 0.82, sealSize);
  g.strokeStyle = '#f8b982';
  g.lineWidth = 1;
  g.strokeRect(sealX + 1.5, baseY - sealSize + 5.5, sealSize * 0.82 - 3, sealSize - 3);
  g.fillStyle = '#ffe4b8';
  g.font = `normal ${Math.round(sealSize * 0.44)}px "KaiTi",serif`;
  g.textAlign = 'center';
  g.fillText('上', sealX + sealSize * 0.41, baseY - sealSize * 0.48 + 4);
  g.fillText('元', sealX + sealSize * 0.41, baseY - sealSize * 0.08 + 4);

  // Right footer poetic caption
  g.textAlign = 'right';
  g.fillStyle = '#e8c486';
  g.font = `normal ${Math.max(15, Math.round(ch * 0.020))}px "KaiTi","Songti SC",serif`;
  g.fillText(`岁次上元夜 · ${moodName} · ${locationHint}`, padX + cw, baseY - 2);

  const dataUrl = out.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `长安万家灯火_${moodName}_${Date.now().toString().slice(-4)}.png`;
  a.click();
  return dataUrl;
}
