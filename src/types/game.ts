export type BodyShape = 'sleek' | 'military' | 'futuristic' | 'heavy';
export type BodyLength = 'short' | 'standard' | 'long';
export type BodyMaterial = 'metallic' | 'matte' | 'chrome' | 'carbon';
export type EngineType = 'single' | 'twin' | 'triple' | 'high_power' | 'futuristic';
export type WingType = 'standard' | 'wide' | 'aerodynamic' | 'futuristic';
export type NoseType = 'sharp' | 'rounded' | 'aerodynamic';
export type WeaponType = 'laser' | 'plasma' | 'dual_laser' | 'energy_blaster';
export type FlameColor = 'blue' | 'orange' | 'purple';

export interface RocketConfig {
  id: string;
  name: string;
  bodyShape: BodyShape;
  bodyLength: BodyLength;
  bodyMaterial: BodyMaterial;
  color: string;
  accentColor: string;
  engineType: EngineType;
  wingType: WingType;
  noseType: NoseType;
  weaponType: WeaponType;
  flameColor: FlameColor;
  particleTrails: boolean;
  energyAura: boolean;
  isPreset?: boolean;
  unlockCost?: number;
  description?: string;
}

export type UpgradeKey =
  | 'speed'
  | 'enginePower'
  | 'shieldStrength'
  | 'fireRate'
  | 'weaponDamage'
  | 'energyCapacity'
  | 'maxHealth';

export type UpgradesState = Record<UpgradeKey, number>;

export type EnvironmentType =
  | 'deep_space'
  | 'planetary_orbit'
  | 'asteroid_belt'
  | 'nebula_galaxy'
  | 'alien_planet'
  | 'space_station_zone';

export type EnemyType = 'fighter' | 'interceptor' | 'heavy' | 'boss';
export type ObstacleType = 'asteroid' | 'debris' | 'meteorite' | 'barrier';
export type CollectibleType = 'coin' | 'energy' | 'health' | 'shield' | 'overdrive';

export interface MissionWave {
  id: string;
  label: string;
  enemies: Array<{ type: EnemyType; count: number }>;
  obstacles: Array<{ type: ObstacleType; count: number }>;
  spawnInterval: number;
}

export interface MissionConfig {
  id: string;
  level: number;
  title: string;
  subtitle: string;
  description: string;
  environment: EnvironmentType;
  difficulty: 'Cadet' | 'Pilot' | 'Veteran' | 'Commander' | 'Ace';
  objectives: string[];
  waves: MissionWave[];
  rewardCoins: number;
  rewardUnlockRocketId?: string;
  defendStation?: boolean;
  hasBoss?: boolean;
}

export type GameModeId =
  | 'galaxy_war'
  | 'asteroid_survival'
  | 'planet_explorer'
  | 'nebula_adventure'
  | 'boss_battle'
  | 'space_station_defence'
  | 'cockpit_simulator'
  | 'space_racing';

export interface GameModeConfig {
  id: GameModeId;
  title: string;
  subtitle: string;
  description: string;
  difficulty: 'Cadet' | 'Pilot' | 'Veteran' | 'Commander' | 'Ace';
  environment: EnvironmentType;
  accentColor: string;
  secondaryColor: string;
  rewardCoins: number;
  objectives: string[];
  goalSummary: string;
  controlsHint: string;
  defendStation?: boolean;
  hasBoss?: boolean;
  firstPerson?: boolean;
  waves: MissionWave[];
}

export type GraphicsQuality = 'low' | 'medium' | 'high';

export interface GameSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  cameraShake: boolean;
  graphicsQuality: GraphicsQuality;
  autoPerformance: boolean;
}

export type ScreenView =
  | 'menu'
  | 'playing'
  | 'multiplayer'
  | 'lobby'
  | 'lab'
  | 'garage'
  | 'upgrades'
  | 'missions'
  | 'templates'
  | 'settings';

export type CosmicTemplateId =
  | 'celestial_swallows'
  | 'celestial_emblem'
  | 'ancient_cosmos'
  | 'solar_ornament'
  | 'galactic_monochrome'
  | 'cosmic_engraving'
  | 'modern_celestial';

export type CosmicTemplateCategory =
  | 'Vintage Astronomical'
  | 'Solar & Geometric'
  | 'Minimal Monochrome';

export type PlayPhase = 'briefing' | 'active' | 'paused' | 'victory' | 'gameover';

export interface RadarBlip {
  x: number;
  z: number;
  kind: 'enemy' | 'obstacle' | 'pickup' | 'gate';
}

export interface LiveHudState {
  modeId: GameModeId;
  health: number;
  maxHealth: number;
  shield: number;
  maxShield: number;
  energy: number;
  maxEnergy: number;
  score: number;
  sessionCoins: number;
  enemiesDestroyed: number;
  obstaclesDestroyed: number;
  waveIndex: number;
  totalWaves: number;
  waveLabel: string;
  stationHealth: number;
  stationMaxHealth: number;
  bossName: string | null;
  bossHealth: number;
  bossMaxHealth: number;
  bossPhase: number;
  overdriveTime: number;
  boosting: boolean;
  bannerText: string | null;
  // Mode-specific telemetry
  objectiveLabel: string;
  objectiveProgress: number;
  objectiveTarget: number;
  locationsDiscovered: number;
  locationsTotal: number;
  speedKms: number;
  rollDeg: number;
  pitchDeg: number;
  racePosition: number;
  raceTotalRacers: number;
  raceTime: number;
  radarBlips: RadarBlip[];
}

export interface RocketStats {
  speed: number;
  armor: number;
  firepower: number;
  handling: number;
}
