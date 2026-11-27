export type GameStatus = 'menu' | 'playing' | 'paused' | 'gameover';

export type GameMode = 'classic' | 'lives';

export type BiomeId =
  | 'railway'
  | 'city'
  | 'fishMarket'
  | 'tunnel'
  | 'rooftop'
  | 'neonCity'
  | 'crazyStreets';

export type PowerUpType =
  | 'magnet'
  | 'rocket'
  | 'flying'
  | 'superJump'
  | 'shield';

export type ObstacleKind =
  | 'train'
  | 'trainRamp'
  | 'lowBarrier'
  | 'highBarrier'
  | 'woodenBox'
  | 'trafficCone'
  | 'fishCart'
  | 'streetLamp'
  | 'waterPuddle'
  | 'rollingBarrel'
  | 'roboDog';

export interface BiomeConfig {
  id: BiomeId;
  name: string;
  subtitle: string;
  skyColor: number;
  fogColor: number;
  fogNear: number;
  fogFar: number;
  keyLightColor: number;
  keyLightIntensity: number;
  hemiSkyColor: number;
  hemiGroundColor: number;
  hemiIntensity: number;
  accentHex: string;
}

export const BIOMES: BiomeConfig[] = [
  {
    id: 'railway',
    name: 'Metro Rail Yard',
    subtitle: 'Busy Railway Tracks',
    skyColor: 0x6ec6ff,
    fogColor: 0x9cd8ff,
    fogNear: 38,
    fogFar: 138,
    keyLightColor: 0xfff3d6,
    keyLightIntensity: 2.1,
    hemiSkyColor: 0x9be2ff,
    hemiGroundColor: 0x6b5b4d,
    hemiIntensity: 1.05,
    accentHex: '#F59E0B',
  },
  {
    id: 'city',
    name: 'Pawville Boulevard',
    subtitle: 'Colorful City Streets',
    skyColor: 0x5bc0f8,
    fogColor: 0x9de0ff,
    fogNear: 40,
    fogFar: 142,
    keyLightColor: 0xfff6df,
    keyLightIntensity: 2.2,
    hemiSkyColor: 0xa7e8ff,
    hemiGroundColor: 0x706c7a,
    hemiIntensity: 1.1,
    accentHex: '#FB7185',
  },
  {
    id: 'fishMarket',
    name: 'Whisker Pier',
    subtitle: 'Bustling Fish Market',
    skyColor: 0xffb36b,
    fogColor: 0xffcf96,
    fogNear: 36,
    fogFar: 135,
    keyLightColor: 0xffd28a,
    keyLightIntensity: 2.3,
    hemiSkyColor: 0xffd6a5,
    hemiGroundColor: 0x456075,
    hemiIntensity: 1.05,
    accentHex: '#0EA5E9',
  },
  {
    id: 'tunnel',
    name: 'Subway Deep Tube',
    subtitle: 'Underground Tunnels',
    skyColor: 0x101828,
    fogColor: 0x162238,
    fogNear: 26,
    fogFar: 105,
    keyLightColor: 0x8be9fd,
    keyLightIntensity: 1.45,
    hemiSkyColor: 0x56cfe1,
    hemiGroundColor: 0x1f263b,
    hemiIntensity: 1.2,
    accentHex: '#22D3EE',
  },
  {
    id: 'rooftop',
    name: 'Skyline Rooftops',
    subtitle: 'High-Altitude Sprint',
    skyColor: 0xff7b6b,
    fogColor: 0xff9f80,
    fogNear: 42,
    fogFar: 148,
    keyLightColor: 0xffc785,
    keyLightIntensity: 2.25,
    hemiSkyColor: 0xffa894,
    hemiGroundColor: 0x4c4063,
    hemiIntensity: 1.1,
    accentHex: '#F97316',
  },
  {
    id: 'neonCity',
    name: 'Meow-Tokyo 2099',
    subtitle: 'Neon Futuristic City',
    skyColor: 0x11102a,
    fogColor: 0x1b1544,
    fogNear: 34,
    fogFar: 130,
    keyLightColor: 0xe0c3fc,
    keyLightIntensity: 1.65,
    hemiSkyColor: 0x38bdf8,
    hemiGroundColor: 0x311042,
    hemiIntensity: 1.15,
    accentHex: '#E879F9',
  },
  {
    id: 'crazyStreets',
    name: 'Carnival Chaos',
    subtitle: 'Crazy Obstacle Streets',
    skyColor: 0x3b2d7a,
    fogColor: 0x5c3e9e,
    fogNear: 38,
    fogFar: 138,
    keyLightColor: 0xffe082,
    keyLightIntensity: 2.0,
    hemiSkyColor: 0xc084fc,
    hemiGroundColor: 0x452c63,
    hemiIntensity: 1.15,
    accentHex: '#FACC15',
  },
];

export interface CatCharacterSkin {
  id: string;
  name: string;
  title: string;
  cost: number;
  furColor: number;
  furStripeColor: number;
  bellyColor: number;
  hoodieColor: number;
  hoodieAccentColor: number;
  sneakerColor: number;
  eyeColor: number;
  noseColor: number;
  badgeHex: string;
}

export const CHARACTER_SKINS: CatCharacterSkin[] = [
  {
    id: 'max',
    name: 'Max',
    title: 'Mischievous Tabby',
    cost: 0,
    furColor: 0xff8c2b,
    furStripeColor: 0xd95d0b,
    bellyColor: 0xfff8ee,
    hoodieColor: 0x2563eb,
    hoodieAccentColor: 0x60a5fa,
    sneakerColor: 0xef233c,
    eyeColor: 0x22c55e,
    noseColor: 0xff7aa2,
    badgeHex: '#FF8C2B',
  },
  {
    id: 'mochi',
    name: 'Mochi',
    title: 'Cream Puff Dasher',
    cost: 0,
    furColor: 0xfde2c4,
    furStripeColor: 0xd49a6a,
    bellyColor: 0xffffff,
    hoodieColor: 0xf43f5e,
    hoodieAccentColor: 0xfda4af,
    sneakerColor: 0x14b8a6,
    eyeColor: 0xf59e0b,
    noseColor: 0xfb7185,
    badgeHex: '#F43F5E',
  },
  {
    id: 'shadow',
    name: 'Shadow',
    title: 'Neon Alley Ninja',
    cost: 120,
    furColor: 0x262b40,
    furStripeColor: 0x141726,
    bellyColor: 0xe2e8f0,
    hoodieColor: 0xeab308,
    hoodieAccentColor: 0xfef08a,
    sneakerColor: 0x06b6d4,
    eyeColor: 0x84cc16,
    noseColor: 0xf472b6,
    badgeHex: '#06B6D4',
  },
  {
    id: 'captain',
    name: 'Capt. Whiskers',
    title: 'Golden Pier Legend',
    cost: 280,
    furColor: 0xe66a1f,
    furStripeColor: 0x9c3d08,
    bellyColor: 0xfffbeb,
    hoodieColor: 0x0d9488,
    hoodieAccentColor: 0xfbbf24,
    sneakerColor: 0xdc2626,
    eyeColor: 0x38bdf8,
    noseColor: 0xff8fab,
    badgeHex: '#0D9488',
  },
];

export interface PowerUpMeta {
  type: PowerUpType;
  label: string;
  duration: number;
  color: number;
  hex: string;
}

export const POWERUP_META: Record<PowerUpType, PowerUpMeta> = {
  magnet: {
    type: 'magnet',
    label: 'Fish Magnet',
    duration: 10,
    color: 0xec4899,
    hex: '#EC4899',
  },
  rocket: {
    type: 'rocket',
    label: 'Rocket Paws',
    duration: 6.5,
    color: 0xf97316,
    hex: '#F97316',
  },
  flying: {
    type: 'flying',
    label: 'Flying Cat',
    duration: 8.5,
    color: 0x38bdf8,
    hex: '#38BDF8',
  },
  superJump: {
    type: 'superJump',
    label: 'Super Jump',
    duration: 11,
    color: 0x84cc16,
    hex: '#84CC16',
  },
  shield: {
    type: 'shield',
    label: 'Fish Shield',
    duration: 16,
    color: 0xfacc15,
    hex: '#FACC15',
  },
};

export interface ActivePowerUpHud {
  type: PowerUpType;
  label: string;
  hex: string;
  remaining: number;
  duration: number;
}

export interface ToastNotice {
  id: number;
  title: string;
  subtitle: string;
  accentHex: string;
}

export interface GameHudSnapshot {
  status: GameStatus;
  mode: GameMode;
  score: number;
  highScore: number;
  isNewHighScore: boolean;
  runFish: number;
  bankFish: number;
  distance: number;
  bestDistance: number;
  speedKmh: number;
  multiplier: number;
  lives: number;
  maxLives: number;
  biome: BiomeConfig;
  activePowerUps: ActivePowerUpHud[];
  selectedSkinId: string;
  unlockedSkins: string[];
  muted: boolean;
  toast: ToastNotice | null;
  hitFlash: number;
  crashReason: string;
}

export interface SaveData {
  highScore: number;
  bestDistance: number;
  bankFish: number;
  selectedSkinId: string;
  unlockedSkins: string[];
  muted: boolean;
}

const SAVE_KEY = 'cat_dash_crazy_paws_v1';

export function loadSaveData(): SaveData {
  const fallback: SaveData = {
    highScore: 0,
    bestDistance: 0,
    bankFish: 0,
    selectedSkinId: 'max',
    unlockedSkins: ['max', 'mochi'],
    muted: false,
  };
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const unlocked = Array.isArray(parsed.unlockedSkins)
      ? Array.from(new Set(['max', 'mochi', ...parsed.unlockedSkins]))
      : ['max', 'mochi'];
    return {
      highScore: typeof parsed.highScore === 'number' ? Math.max(0, Math.floor(parsed.highScore)) : 0,
      bestDistance: typeof parsed.bestDistance === 'number' ? Math.max(0, Math.floor(parsed.bestDistance)) : 0,
      bankFish: typeof parsed.bankFish === 'number' ? Math.max(0, Math.floor(parsed.bankFish)) : 0,
      selectedSkinId:
        typeof parsed.selectedSkinId === 'string' && unlocked.includes(parsed.selectedSkinId)
          ? parsed.selectedSkinId
          : 'max',
      unlockedSkins: unlocked,
      muted: Boolean(parsed.muted),
    };
  } catch {
    return fallback;
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

export const LANE_POSITIONS = [-2.55, 0, 2.55] as const;
export const LANE_WIDTH = 2.55;
export const CHUNK_LENGTH = 24;
export const ACTIVE_CHUNKS = 10;
