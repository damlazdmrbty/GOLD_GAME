/**
 * Oyun durumları
 */
export enum GameState {
  Idle = 'idle',                 // Başlangıç ekranı
  Playing = 'playing',           // Kanca salınıyor, dokunma bekleniyor
  Extending = 'extending',       // Kanca ileri gidiyor
  Retracting = 'retracting',     // Kanca geri dönüyor
  LevelComplete = 'levelComplete', // Bölüm tamamlandı
  GameOver = 'gameOver',         // Süre bitti
}

/**
 * Kancanın hareket fazı
 */
export enum HookPhase {
  Swinging = 'swinging',
  Extending = 'extending',
  Retracting = 'retracting',
}

/**
 * Oyundaki nesne türleri
 */
export enum ObjectType {
  SmallGold = 'smallGold',
  MediumGold = 'mediumGold',
  LargeGold = 'largeGold',
  Stone = 'stone',
  Chest = 'chest',
}

/**
 * Oyun nesnesi
 */
export interface GameObject {
  id: number;
  type: ObjectType;
  x: number;          // Piksel konumu (canvas koordinatları)
  y: number;
  radius: number;     // Çarpışma dairesi yarıçapı
  score: number;      // Toplandığında verilen puan
  weight: number;     // Ağırlık (geri çekilme hızını etkiler)
  color: string;      // Çizim rengi
  highlightColor: string; // Parlaklık rengi
  rotation: number;   // Görsel rotasyon (çeşitlilik için)
}

/**
 * Kanca durumu
 */
export interface HookInfo {
  angle: number;          // Radyan cinsinden açı (0 = düz aşağı)
  length: number;         // Mevcut ip uzunluğu (piksel)
  phase: HookPhase;
  attachedObject: GameObject | null;
}

/**
 * UI durumu - React state güncellemeleri için
 */
export interface UIState {
  score: number;
  timeLeft: number;
  level: number;
  targetScore: number;
  gameState: GameState;
  comboText: string | null;  // "+100" gibi anlık puan göstergesi
}

/**
 * 2B vektör
 */
export interface Vec2 {
  x: number;
  y: number;
}
