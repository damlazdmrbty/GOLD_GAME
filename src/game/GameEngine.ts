/**
 * GameEngine - Altın Madencisi oyununun çekirdek mantığı.
 * Tüm oyun durumu, fizik ve çarpışma kontrolleri bu sınıfta yönetilir.
 * Canvas veya React'tan bağımsızdır - sadece oyun mantığını içerir.
 */

import {
  GameState,
  HookPhase,
  ObjectType,
  GameObject,
  HookInfo,
  UIState,
} from './types';
import {
  GAME_DURATION,
  HOOK,
  OBJECT_DEFS,
  LEVEL_CONFIG,
} from './constants';

let nextObjectId = 1;

export class GameEngine {
  // --- Oyun durumu ---
  gameState: GameState = GameState.Idle;
  score: number = 0;
  timeLeft: number = GAME_DURATION;
  level: number = 1;
  targetScore: number = LEVEL_CONFIG.BASE_TARGET;

  // --- Kanca durumu ---
  hookAngle: number = 0;           // Radyan (0 = düz aşağı)
  hookLength: number = 0;          // Piksel
  hookPhase: HookPhase = HookPhase.Swinging;
  angularDirection: number = 1;    // 1 = sağa dönüyor, -1 = sola dönüyor
  attachedObject: GameObject | null = null;

  // --- Nesneler ---
  objects: GameObject[] = [];

  // --- Canvas boyutları (resize ile güncellenir) ---
  canvasWidth: number = 360;
  canvasHeight: number = 640;

  // --- Anlık puan göstergesi ---
  comboTimer: number = 0;
  comboText: string | null = null;
  comboTarget: { x: number; y: number } | null = null;

  // --- Ses placeholder'ları (ileride gerçek ses dosyaları eklenecek) ---
  private onCollectGold: ((score: number) => void) | null = null;
  private onCollectStone: (() => void) | null = null;
  private onGameOver: (() => void) | null = null;
  private onLevelComplete: (() => void) | null = null;
  private onHookExtend: (() => void) | null = null;
  private onHookRetract: (() => void) | null = null;

  // --- Hesaplanan özellikler ---
  get pivotX(): number {
    return this.canvasWidth / 2;
  }

  get pivotY(): number {
    return this.canvasHeight * HOOK.ORIGIN_Y_RATIO + 30; // HUD'dan sonra
  }

  get maxHookLength(): number {
    return (this.canvasHeight - this.pivotY) * HOOK.MAX_LENGTH_RATIO;
  }

  get hookTipX(): number {
    return this.pivotX + this.hookLength * Math.sin(this.hookAngle);
  }

  get hookTipY(): number {
    return this.pivotY + this.hookLength * Math.cos(this.hookAngle);
  }

  /** Kancanın şu anki durum bilgisi (salt okunur) */
  get hookInfo(): HookInfo {
    return {
      angle: this.hookAngle,
      length: this.hookLength,
      phase: this.hookPhase,
      attachedObject: this.attachedObject,
    };
  }

  /** UI için gerekli durum bilgisi */
  get uiState(): UIState {
    return {
      score: this.score,
      timeLeft: Math.ceil(this.timeLeft),
      level: this.level,
      targetScore: this.targetScore,
      gameState: this.gameState,
      comboText: this.comboText,
    };
  }

  // ============================================================
  // SES GERİ ÇAĞIRMALARI (ileride gerçek ses dosyaları eklenecek)
  // ============================================================

  /** Altın toplandığında çağrılacak fonksiyonu ayarla */
  setOnCollectGold(cb: (score: number) => void): void {
    this.onCollectGold = cb;
  }

  /** Taş toplandığında çağrılacak fonksiyonu ayarla */
  setOnCollectStone(cb: () => void): void {
    this.onCollectStone = cb;
  }

  /** Oyun bittiğinde çağrılacak fonksiyonu ayarla */
  setOnGameOver(cb: () => void): void {
    this.onGameOver = cb;
  }

  /** Bölüm tamamlandığında çağrılacak fonksiyonu ayarla */
  setOnLevelComplete(cb: () => void): void {
    this.onLevelComplete = cb;
  }

  /** Kanca uzatıldığında çağrılacak fonksiyonu ayarla */
  setOnHookExtend(cb: () => void): void {
    this.onHookExtend = cb;
  }

  /** Kanca geri çekildiğinde çağrılacak fonksiyonu ayarla */
  setOnHookRetract(cb: () => void): void {
    this.onHookRetract = cb;
  }

  // ============================================================
  // OYUN BAŞLATMA / BÖLÜM YÖNETİMİ
  // ============================================================

  /** Oyunu ilk defa başlat */
  startGame(): void {
    this.score = 0;
    this.level = 1;
    this.targetScore = LEVEL_CONFIG.BASE_TARGET;
    this.startLevel();
  }

  /** Yeni bir bölüm başlat */
  startLevel(): void {
    this.timeLeft = GAME_DURATION;
    this.hookAngle = 0;
    this.hookLength = 0;
    this.hookPhase = HookPhase.Swinging;
    this.angularDirection = 1;
    this.attachedObject = null;
    this.comboText = null;
    this.comboTimer = 0;
    this.objects = this.generateLevel(this.level);
    this.gameState = GameState.Playing;
  }

  /** Bir sonraki bölüme geç */
  nextLevel(): void {
    this.level += 1;
    this.targetScore = LEVEL_CONFIG.BASE_TARGET + (this.level - 1) * LEVEL_CONFIG.TARGET_INCREMENT;
    this.startLevel();
  }

  /** Oyunu sıfırla ve başa dön */
  resetGame(): void {
    this.gameState = GameState.Idle;
    this.score = 0;
    this.level = 1;
    this.targetScore = LEVEL_CONFIG.BASE_TARGET;
    this.hookAngle = 0;
    this.hookLength = 0;
    this.hookPhase = HookPhase.Swinging;
    this.attachedObject = null;
    this.objects = [];
    this.comboText = null;
    this.comboTimer = 0;
  }

  // ============================================================
  // BÖLÜM NESNE ÜRETİMİ
  // ============================================================

  /**
   * Bölüm seviyesine göre rastgele oyun nesneleri oluşturur.
   * Nesneler birbiriyle çakışmayacak şekilde yerleştirilir.
   */
  private generateLevel(level: number): GameObject[] {
    const objects: GameObject[] = [];
    const extra = Math.min(Math.floor((level - 1) / 2), LEVEL_CONFIG.MAX_EXTRA_GOLD);
    const totalObjects = LEVEL_CONFIG.BASE_OBJECTS + extra;

    // Pivot altındaki oyun alanı
    const playAreaTop = this.pivotY + 60;
    const playAreaBottom = this.canvasHeight - 30;
    const playAreaLeft = 30;
    const playAreaRight = this.canvasWidth - 30;

    // Bölümün nesne dağılımını belirle
    const distribution = this.getObjectDistribution(level, totalObjects);
    let attempts = 0;
    const maxAttempts = 500;

    for (const objType of distribution) {
      const def = OBJECT_DEFS[objType];
      let placed = false;

      while (!placed && attempts < maxAttempts) {
        attempts++;
        const x = playAreaLeft + Math.random() * (playAreaRight - playAreaLeft);
        const y = playAreaTop + Math.random() * (playAreaBottom - playAreaTop);

        // Diğer nesnelerle çakışma kontrolü
        const overlaps = objects.some(
          (o) => Math.hypot(o.x - x, o.y - y) < o.radius + def.radius + 10
        );

        if (!overlaps) {
          objects.push({
            id: nextObjectId++,
            type: objType as ObjectType,
            x,
            y,
            radius: def.radius,
            score: def.score,
            weight: def.weight,
            color: def.color,
            highlightColor: def.highlightColor,
            rotation: Math.random() * Math.PI * 2,
          });
          placed = true;
        }
      }

      if (!placed) {
        // Çakışmasız yer bulunamazsa orta alana zorla yerleştir
        objects.push({
          id: nextObjectId++,
          type: objType as ObjectType,
          x: this.canvasWidth / 2 + (Math.random() - 0.5) * 100,
          y: playAreaTop + 100 + Math.random() * 150,
          radius: def.radius,
          score: def.score,
          weight: def.weight,
          color: def.color,
          highlightColor: def.highlightColor,
          rotation: Math.random() * Math.PI * 2,
        });
      }
    }

    return objects;
  }

  /**
   * Bölüme göre hangi nesnelerden kaçar tane olacağını belirler.
   * Yüksek bölümlerde daha çok taş ve büyük altın olur.
   */
  private getObjectDistribution(level: number, total: number): string[] {
    const dist: string[] = [];

    // Temel: 2 küçük altın, 1 orta altın, 1 taş, 0-1 büyük altın
    dist.push('smallGold', 'smallGold', 'mediumGold', 'stone');

    if (level >= 2) dist.push('smallGold');
    if (level >= 3) dist.push('stone');
    if (level >= 4) dist.push('largeGold');
    if (level >= 5) dist.push('chest');
    if (level >= 6) dist.push('stone');
    if (level >= 7) dist.push('mediumGold');
    if (level >= 8) dist.push('largeGold');

    // İstenen toplam sayıya tamamla
    while (dist.length < total) {
      const r = Math.random();
      if (r < 0.3) dist.push('smallGold');
      else if (r < 0.55) dist.push('mediumGold');
      else if (r < 0.75) dist.push('stone');
      else if (r < 0.9) dist.push('largeGold');
      else dist.push('chest');
    }

    // İstenen sayıdan fazlaysa rastgele kısalt
    while (dist.length > total) {
      const idx = Math.floor(Math.random() * dist.length);
      dist.splice(idx, 1);
    }

    return dist;
  }

  // ============================================================
  // DOKUNMA / TIKLAMA İŞLEMİ
  // ============================================================

  /**
   * Kullanıcı ekrana dokunduğunda çağrılır.
   * Sadece kanca salınırken tepki verir.
   */
  onTap(): void {
    if (this.gameState !== GameState.Playing) return;
    if (this.hookPhase !== HookPhase.Swinging) return;

    // Kancayı mevcut açıda ileri gönder
    this.hookPhase = HookPhase.Extending;
    this.gameState = GameState.Extending;

    // Ses placeholder - ileride hookExtend sesi çalınacak
    this.onHookExtend?.();
  }

  // ============================================================
  // ANA GÜNCELLEME DÖNGÜSÜ
  // ============================================================

  /**
   * Her karede çağrılır. Oyun mantığını deltaTime kadar ilerletir.
   * @param dt Saniye cinsinden delta time (max 0.05 ile sınırlı)
   */
  update(dt: number): void {
    // Oyun aktif değilse güncelleme yapma
    if (
      this.gameState === GameState.Idle ||
      this.gameState === GameState.GameOver ||
      this.gameState === GameState.LevelComplete
    ) {
      return;
    }

    // Süreyi güncelle
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.gameState = GameState.GameOver;
      this.onGameOver?.();
      return;
    }

    // Combo yazısı zamanlayıcısı
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.comboText = null;
        this.comboTarget = null;
      }
    }

    // Kanca fazına göre güncelle
    switch (this.hookPhase) {
      case HookPhase.Swinging:
        this.updateSwinging(dt);
        break;
      case HookPhase.Extending:
        this.updateExtending(dt);
        break;
      case HookPhase.Retracting:
        this.updateRetracting(dt);
        break;
    }
  }

  /** Kanca salınım hareketini güncelle */
  private updateSwinging(dt: number): void {
    this.hookAngle += HOOK.ANGULAR_SPEED * dt * this.angularDirection;

    // Sınırlara ulaşınca yön değiştir
    if (this.hookAngle >= HOOK.MAX_ANGLE) {
      this.hookAngle = HOOK.MAX_ANGLE;
      this.angularDirection = -1;
    } else if (this.hookAngle <= HOOK.MIN_ANGLE) {
      this.hookAngle = HOOK.MIN_ANGLE;
      this.angularDirection = 1;
    }
  }

  /** Kanca ilerleme hareketini güncelle */
  private updateExtending(dt: number): void {
    this.hookLength += HOOK.EXTENSION_SPEED * dt;

    // Çarpışma kontrolü
    const collided = this.checkCollision();
    if (collided) {
      this.attachedObject = collided;
      this.hookPhase = HookPhase.Retracting;
      this.gameState = GameState.Retracting;
      return;
    }

    // Maksimum uzunluğa ulaştı mı?
    if (this.hookLength >= this.maxHookLength) {
      this.hookLength = this.maxHookLength;
      this.hookPhase = HookPhase.Retracting;
      this.gameState = GameState.Retracting;
    }
  }

  /** Kanca geri çekilme hareketini güncelle */
  private updateRetracting(dt: number): void {
    // Geri çekilme hızı: taşınan nesne varsa ağırlığa göre yavaşla
    const speed = this.attachedObject
      ? HOOK.BASE_RETRACTION_SPEED / this.attachedObject.weight
      : HOOK.BASE_RETRACTION_SPEED;

    this.hookLength -= speed * dt;

    // Nesne taşınıyorsa konumunu kanca ucuna güncelle
    if (this.attachedObject) {
      this.attachedObject.x = this.hookTipX;
      this.attachedObject.y = this.hookTipY;
    }

    // Kanca tamamen geri döndü mü?
    if (this.hookLength <= 0) {
      this.hookLength = 0;
      this.onRetractionComplete();
    }
  }

  /** Kanca geri dönüşü tamamlandığında çağrılır */
  private onRetractionComplete(): void {
    if (this.attachedObject) {
      // Nesne toplandı
      const obj = this.attachedObject;

      // Nesneyi listeden çıkar
      this.objects = this.objects.filter((o) => o.id !== obj.id);

      // Skoru ekle
      this.score += obj.score;

      // Combo göstergesi
      this.comboText = `+${obj.score}`;
      this.comboTimer = 1.0;
      this.comboTarget = { x: obj.x, y: obj.y };

      // Ses placeholder
      if (obj.type === ObjectType.Stone) {
        this.onCollectStone?.();
      } else {
        this.onCollectGold?.(obj.score);
      }

      this.attachedObject = null;
    }

    // Bölüm tamamlanma kontrolü
    if (this.score >= this.targetScore) {
      this.gameState = GameState.LevelComplete;
      this.onLevelComplete?.();
      return;
    }

    // Tüm nesneler toplandıysa yeni bölüme geç
    if (this.objects.length === 0) {
      // Az nesne kaldıysa hedef skora bakmadan geç
      if (this.score >= this.targetScore) {
        this.gameState = GameState.LevelComplete;
        this.onLevelComplete?.();
        return;
      }
      // Hedefe ulaşılamadıysa yeni nesneler ekle
      this.objects = this.generateLevel(this.level);
    }

    // Salınıma geri dön
    this.hookPhase = HookPhase.Swinging;
    this.gameState = GameState.Playing;
  }

  // ============================================================
  // ÇARPIŞMA KONTROLÜ
  // ============================================================

  /**
   * Kanca ucunun herhangi bir nesneye çarpıp çarpmadığını kontrol eder.
   * Daire tabanlı çarpışma kullanır.
   * @returns Çarpışan nesne veya null
   */
  private checkCollision(): GameObject | null {
    const tipX = this.hookTipX;
    const tipY = this.hookTipY;

    for (const obj of this.objects) {
      const dist = Math.hypot(tipX - obj.x, tipY - obj.y);
      // Kanca ucu yarıçapı + nesne yarıçapı = çarpışma mesafesi
      const collisionDist = HOOK.TIP_RADIUS + obj.radius;

      if (dist <= collisionDist) {
        return obj;
      }
    }

    return null;
  }

  // ============================================================
  // CANVAS YENIDEN BOYUTLANDIRMA
  // ============================================================

  /**
   * Canvas boyutlarını günceller.
   * Ekran döndüğünde veya yeniden boyutlandığında çağrılmalıdır.
   */
  resize(width: number, height: number): void {
    this.canvasWidth = width;
    this.canvasHeight = height;

    // Nesneler yeni alanın dışında kaldıysa yeniden oluştur
    // (sadece oyun başlamadıysa veya idle durumdaysa)
    if (this.gameState === GameState.Idle) {
      // Başlangıçta bir şey yapmaya gerek yok
    }
  }
}
