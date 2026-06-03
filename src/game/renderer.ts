/**
 * renderer.ts - Canvas üzerine oyunun tüm görsel çizimlerini yapar.
 * GameEngine'dan bağımsızdır, sadece durum verilerini alıp çizer.
 */

import { GameEngine } from './GameEngine';
import { GameState, HookPhase, ObjectType } from './types';
import { VISUALS } from './constants';

/**
 * Oyunun bir karesini canvas'a çizer.
 * Her requestAnimationFrame çağrısında çalıştırılır.
 */
export function renderGame(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  const w = engine.canvasWidth;
  const h = engine.canvasHeight;

  ctx.clearRect(0, 0, w, h);

  drawBackground(ctx, w, h);
  drawGround(ctx, w, h, engine.pivotY);

  // Nesneleri çiz (kanca ucuna takılı olan hariç)
  for (const obj of engine.objects) {
    if (obj === engine.attachedObject) continue;
    drawObject(ctx, obj);
  }

  // Kanca ipini ve kancayı çiz
  drawHookSystem(ctx, engine);

  // Combo yazısı
  if (engine.comboText && engine.comboTarget) {
    drawComboText(ctx, engine);
  }

  // Şu anki duruma özel overlay'ler
  if (engine.gameState === GameState.Idle) {
    drawIdleOverlay(ctx, w, h);
  }
}

/** Maden/yer altı arka planı */
function drawBackground(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  // Dikey gradient: yukarısı açık kahve, aşağısı koyu
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, VISUALS.BG_TOP_COLOR);
  grad.addColorStop(0.4, VISUALS.BG_MID_COLOR);
  grad.addColorStop(1, VISUALS.BG_BOTTOM_COLOR);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Yer altı dokusu: rastgele noktalar / taş parçacıkları
  ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
  // Sabit tohumlu rastgele desen (her karede aynı görünsün diye)
  const seed = 42;
  for (let i = 0; i < 30; i++) {
    const x = ((i * 137 + seed) % w);
    const y = ((i * 251 + seed * 3) % h) + 20;
    const r = 1.5 + ((i * 73) % 3);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Üstteki toprak katmanı ve sepet alanı */
function drawGround(ctx: CanvasRenderingContext2D, w: number, h: number, pivotY: number): void {
  // Üst platform / vinç alanı
  ctx.fillStyle = '#5D4037';
  ctx.fillRect(0, 0, w, pivotY + 5);

  // Toprak dokusu çizgisi
  ctx.strokeStyle = VISUALS.DIRT_COLOR;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, pivotY + 5);
  ctx.lineTo(w, pivotY + 5);
  ctx.stroke();

  // Alt kenar dalgalı toprak görünümü
  ctx.fillStyle = '#4E342E';
  ctx.beginPath();
  ctx.moveTo(0, pivotY + 5);
  for (let x = 0; x <= w; x += 20) {
    ctx.lineTo(x, pivotY + 5 + Math.sin(x * 0.3) * 4 + Math.sin(x * 0.1) * 3);
  }
  ctx.lineTo(w, pivotY + 18);
  ctx.lineTo(0, pivotY + 18);
  ctx.closePath();
  ctx.fill();

  // Vinç / pivot mekanizması
  drawPivot(ctx, w / 2, pivotY);

  // Sepet (sol üst köşede)
  drawBasket(ctx, 20, pivotY - 8);
}

/** Pivot / vinç mekanizması çizimi */
function drawPivot(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  const pw = 36;
  const ph = 20;

  // Gövde
  ctx.fillStyle = VISUALS.PIVOT_COLOR;
  ctx.fillRect(x - pw / 2, y - ph, pw, ph);

  // Koyu kenar
  ctx.fillStyle = VISUALS.PIVOT_DARK_COLOR;
  ctx.fillRect(x - pw / 2, y - ph, pw, 4);

  // Makara
  ctx.fillStyle = '#455A64';
  ctx.beginPath();
  ctx.arc(x, y - 4, 8, 0, Math.PI * 2);
  ctx.fill();

  // Makara merkezi
  ctx.fillStyle = '#263238';
  ctx.beginPath();
  ctx.arc(x, y - 4, 3, 0, Math.PI * 2);
  ctx.fill();
}

/** Sepet çizimi */
function drawBasket(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  const bw = 50;
  const bh = 30;

  ctx.fillStyle = VISUALS.BASKET_COLOR;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + bw, y);
  ctx.lineTo(x + bw - 8, y + bh);
  ctx.lineTo(x + 8, y + bh);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#5D4037';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Sepet çizgileri
  ctx.strokeStyle = '#6D4C41';
  ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) {
    const ly = y + 8 + i * 8;
    ctx.beginPath();
    ctx.moveTo(x + 4, ly);
    ctx.lineTo(x + bw - 4, ly);
    ctx.stroke();
  }
}

/** Oyun nesnesini çiz */
function drawObject(ctx: CanvasRenderingContext2D, obj: { type: ObjectType; x: number; y: number; radius: number; color: string; highlightColor: string; rotation: number; score: number }): void {
  const { x, y, radius, color, highlightColor, type } = obj;

  ctx.save();
  ctx.translate(x, y);

  // Ana daire (gölge)
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.arc(2, 2, radius, 0, Math.PI * 2);
  ctx.fill();

  // Ana gövde
  const grad = ctx.createRadialGradient(-radius * 0.3, -radius * 0.3, radius * 0.1, 0, 0, radius);
  grad.addColorStop(0, highlightColor);
  grad.addColorStop(0.7, color);
  grad.addColorStop(1, 'rgba(0,0,0,0.3)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  // Nesne türüne özel çizimler
  if (type === ObjectType.Chest) {
    drawChestDetails(ctx, radius);
  } else if (type === ObjectType.Stone) {
    drawStoneDetails(ctx, radius);
  } else {
    // Altınlar için parıltı efekti
    drawGoldShine(ctx, radius);
  }

  ctx.restore();
}

/** Sandık detayları (çizgiler, kilit) */
function drawChestDetails(ctx: CanvasRenderingContext2D, r: number): void {
  ctx.strokeStyle = '#5D4037';
  ctx.lineWidth = 2;
  // Yatay çizgi
  ctx.beginPath();
  ctx.moveTo(-r * 0.8, -r * 0.2);
  ctx.lineTo(r * 0.8, -r * 0.2);
  ctx.stroke();
  // Dikey çizgi
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.2);
  ctx.lineTo(0, -r * 0.7);
  ctx.stroke();
  // Kilit
  ctx.fillStyle = '#FFD700';
  ctx.fillRect(-4, -r * 0.2 - 2, 8, 6);
}

/** Taş detayları (çatlaklar) */
function drawStoneDetails(ctx: CanvasRenderingContext2D, r: number): void {
  ctx.strokeStyle = '#757575';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-r * 0.3, -r * 0.4);
  ctx.lineTo(r * 0.1, r * 0.2);
  ctx.moveTo(r * 0.2, -r * 0.5);
  ctx.lineTo(-r * 0.1, r * 0.1);
  ctx.stroke();
}

/** Altın parıltı efekti */
function drawGoldShine(ctx: CanvasRenderingContext2D, r: number): void {
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.beginPath();
  ctx.arc(-r * 0.25, -r * 0.25, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
}

/** Kanca sistemi (ip + kanca ucu + taşınan nesne) */
function drawHookSystem(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  const px = engine.pivotX;
  const py = engine.pivotY + 5; // makaranın altından başlasın
  const tx = engine.hookTipX;
  const ty = engine.hookTipY;

  // İp
  ctx.strokeStyle = VISUALS.ROPE_COLOR;
  ctx.lineWidth = VISUALS.ROPE_WIDTH;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(tx, ty);
  ctx.stroke();

  // Kanca ucu (V şeklinde çengel)
  const hookSize = 12;
  const angle = engine.hookAngle;

  // Kanca kolunun ucu
  const armX = tx - Math.sin(angle) * hookSize * 0.5;
  const armY = ty - Math.cos(angle) * hookSize * 0.5;

  // Kanca kolu
  ctx.strokeStyle = VISUALS.HOOK_COLOR;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(tx, ty);
  // Kolun devamı
  ctx.moveTo(tx, ty);
  ctx.lineTo(armX, armY);
  ctx.stroke();

  // Çengel ucu
  const hookAngle1 = angle + Math.PI / 4;
  const hookAngle2 = angle - Math.PI / 4;
  const hookLen = 8;

  ctx.fillStyle = VISUALS.HOOK_COLOR;
  ctx.beginPath();
  ctx.moveTo(armX, armY);
  ctx.lineTo(
    armX - Math.sin(hookAngle1) * hookLen,
    armY - Math.cos(hookAngle1) * hookLen
  );
  ctx.lineTo(
    armX - Math.sin(hookAngle2) * hookLen,
    armY - Math.cos(hookAngle2) * hookLen
  );
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = VISUALS.HOOK_DARK_COLOR;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(armX, armY);
  ctx.lineTo(
    armX - Math.sin(hookAngle1) * hookLen,
    armY - Math.cos(hookAngle1) * hookLen
  );
  ctx.moveTo(armX, armY);
  ctx.lineTo(
    armX - Math.sin(hookAngle2) * hookLen,
    armY - Math.cos(hookAngle2) * hookLen
  );
  ctx.stroke();

  // Taşınan nesneyi çiz
  if (engine.attachedObject) {
    drawObject(ctx, engine.attachedObject);
  }
}

/** Combo / puan yazısı */
function drawComboText(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  if (!engine.comboText || !engine.comboTarget) return;

  const alpha = Math.min(1, engine.comboTimer);
  const target = engine.comboTarget;

  // Yukarı doğru yükselme efekti
  const y = target.y - 30 * (1 - engine.comboTimer);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#FFD700';
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 3;
  ctx.strokeText(engine.comboText, target.x, y);
  ctx.fillText(engine.comboText, target.x, y);
  ctx.restore();
}

/** Başlangıç ekranı overlay'i */
function drawIdleOverlay(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  // Yarı saydam koyu arka plan
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.fillRect(0, 0, w, h);

  // Başlık
  ctx.fillStyle = '#FFD700';
  ctx.font = 'bold 28px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⛏️ ALTIN MADENCİSİ ⛏️', w / 2, h / 2 - 30);

  ctx.fillStyle = '#FFF';
  ctx.font = '16px Arial, sans-serif';
  ctx.fillText('Başlamak için dokun', w / 2, h / 2 + 15);
}
