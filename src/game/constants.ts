/**
 * Oyun sabitleri - tüm sihirli sayılar burada toplanmıştır.
 * Oyun dengesini değiştirmek için bu dosyayı düzenleyin.
 */

/** Her bölüm için süre (saniye) */
export const GAME_DURATION = 60;

/** Kanca mekanik sabitleri */
export const HOOK = {
  /** Açısal salınım hızı (radyan/saniye) */
  ANGULAR_SPEED: 2.0,
  /** Minimum açı - soldan (dikeyden radyan) */
  MIN_ANGLE: -(Math.PI / 2) + 0.15,
  /** Maksimum açı - sağa (dikeyden radyan) */
  MAX_ANGLE: (Math.PI / 2) - 0.15,
  /** Kanca ilerleme hızı (piksel/saniye) */
  EXTENSION_SPEED: 400,
  /** Boş kanca geri çekilme hızı (piksel/saniye) */
  BASE_RETRACTION_SPEED: 350,
  /** Kanca ucunun çarpışma yarıçapı */
  TIP_RADIUS: 8,
  /** İpin maksimum uzunluğu - pivot altındaki alanın yüzdesi */
  MAX_LENGTH_RATIO: 0.9,
  /** Pivot noktasının canvas üstünden oranı */
  ORIGIN_Y_RATIO: 0.1,
} as const;

/** Nesne tanımları - her tür için özellikler */
export const OBJECT_DEFS: Record<string, {
  radius: number;
  score: number;
  weight: number;
  color: string;
  highlightColor: string;
}> = {
  smallGold: {
    radius: 15,
    score: 50,
    weight: 1,
    color: '#FFD700',
    highlightColor: '#FFF176',
  },
  mediumGold: {
    radius: 22,
    score: 100,
    weight: 2,
    color: '#FFC107',
    highlightColor: '#FFE082',
  },
  largeGold: {
    radius: 32,
    score: 200,
    weight: 4,
    color: '#FF9800',
    highlightColor: '#FFB74D',
  },
  stone: {
    radius: 20,
    score: 10,
    weight: 3,
    color: '#9E9E9E',
    highlightColor: '#BDBDBD',
  },
  chest: {
    radius: 28,
    score: 500,
    weight: 5,
    color: '#8D6E63',
    highlightColor: '#A1887F',
  },
};

/** Bölüm başına temel hedef skor ve nesne sayısı */
export const LEVEL_CONFIG = {
  /** Başlangıç hedef skoru */
  BASE_TARGET: 500,
  /** Her bölümde hedef ne kadar artar */
  TARGET_INCREMENT: 300,
  /** Başlangıç nesne sayısı */
  BASE_OBJECTS: 5,
  /** Her 2 bölümde bir eklenen nesne sayısı */
  OBJECTS_PER_TWO_LEVELS: 1,
  /** Bölüm başına maksimum ek altın */
  MAX_EXTRA_GOLD: 3,
} as const;

/** Animasyon ve görsel sabitler */
export const VISUALS = {
  /** İp kalınlığı */
  ROPE_WIDTH: 3,
  /** İp rengi */
  ROPE_COLOR: '#5D4037',
  /** Kanca rengi */
  HOOK_COLOR: '#90A4AE',
  /** Kanca koyu rengi */
  HOOK_DARK_COLOR: '#546E7A',
  /** Arka plan üst renk (yer üstü) */
  BG_TOP_COLOR: '#4E342E',
  /** Arka plan orta renk */
  BG_MID_COLOR: '#3E2723',
  /** Arka plan alt renk */
  BG_BOTTOM_COLOR: '#1B0F0A',
  /** Toprak çizgi rengi */
  DIRT_COLOR: '#5D4037',
  /** Pivot/vinç rengi */
  PIVOT_COLOR: '#78909C',
  /** Pivot koyu rengi */
  PIVOT_DARK_COLOR: '#546E7A',
  /** Sepet rengi */
  BASKET_COLOR: '#8D6E63',
} as const;
