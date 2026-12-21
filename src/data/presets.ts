import {
  EnvironmentType,
  MissionConfig,
  RocketConfig,
  RocketStats,
  UpgradeKey,
  UpgradesState,
} from '../types/game';

export const ROCKET_COLOR_PRESETS: Array<{ name: string; hex: string; accent: string }> = [
  { name: 'Crimson Red', hex: '#dc2626', accent: '#ff8a00' },
  { name: 'Arctic Blue', hex: '#0ea5e9', accent: '#00f0ff' },
  { name: 'Solar Orange', hex: '#ea580c', accent: '#ffe0a0' },
  { name: 'Emerald Green', hex: '#10b981', accent: '#6ee7b7' },
  { name: 'Metallic Silver', hex: '#94a3b8', accent: '#38bdf8' },
  { name: 'Cosmic Purple', hex: '#7c3aed', accent: '#f472b6' },
  { name: 'Black', hex: '#1e293b', accent: '#a855f7' },
  { name: 'White', hex: '#e2e8f0', accent: '#00f0ff' },
  { name: 'Gold', hex: '#eab308', accent: '#fef08a' },
];

export const DEFAULT_CUSTOM_ROCKET: RocketConfig = {
  id: 'custom-draft',
  name: 'Nova Striker',
  bodyShape: 'sleek',
  bodyLength: 'standard',
  bodyMaterial: 'metallic',
  color: '#0ea5e9',
  accentColor: '#00f0ff',
  engineType: 'twin',
  wingType: 'aerodynamic',
  noseType: 'sharp',
  weaponType: 'laser',
  flameColor: 'blue',
  particleTrails: true,
  energyAura: false,
};

export const PRESET_ROCKETS: RocketConfig[] = [
  {
    id: 'vanguard-x1',
    name: 'Vanguard X-1',
    bodyShape: 'sleek',
    bodyLength: 'standard',
    bodyMaterial: 'metallic',
    color: '#0ea5e9',
    accentColor: '#00f0ff',
    engineType: 'twin',
    wingType: 'standard',
    noseType: 'sharp',
    weaponType: 'laser',
    flameColor: 'blue',
    particleTrails: true,
    energyAura: false,
    isPreset: true,
    unlockCost: 0,
    description: 'Balanced orbital interceptor built for precision flight and agile combat.',
  },
  {
    id: 'solaris-viper',
    name: 'Solaris Viper',
    bodyShape: 'military',
    bodyLength: 'short',
    bodyMaterial: 'matte',
    color: '#dc2626',
    accentColor: '#ff6b00',
    engineType: 'high_power',
    wingType: 'aerodynamic',
    noseType: 'aerodynamic',
    weaponType: 'dual_laser',
    flameColor: 'orange',
    particleTrails: true,
    energyAura: false,
    isPreset: true,
    unlockCost: 350,
    description: 'High-thrust tactical strike craft armed with twin wingtip laser cannons.',
  },
  {
    id: 'titan-dreadnought',
    name: 'Titan Dreadnought',
    bodyShape: 'heavy',
    bodyLength: 'long',
    bodyMaterial: 'chrome',
    color: '#94a3b8',
    accentColor: '#38bdf8',
    engineType: 'triple',
    wingType: 'wide',
    noseType: 'rounded',
    weaponType: 'plasma',
    flameColor: 'orange',
    particleTrails: true,
    energyAura: true,
    isPreset: true,
    unlockCost: 700,
    description: 'Heavy armored gunship equipped with plasma launchers and reinforced shields.',
  },
  {
    id: 'nebula-phantom',
    name: 'Nebula Phantom',
    bodyShape: 'futuristic',
    bodyLength: 'standard',
    bodyMaterial: 'carbon',
    color: '#7c3aed',
    accentColor: '#a855f7',
    engineType: 'futuristic',
    wingType: 'futuristic',
    noseType: 'aerodynamic',
    weaponType: 'energy_blaster',
    flameColor: 'purple',
    particleTrails: true,
    energyAura: true,
    isPreset: true,
    unlockCost: 1100,
    description: 'Experimental dark-matter starfighter with quad energy blasters and ion halo.',
  },
];

export const MISSIONS: MissionConfig[] = [
  {
    id: 'mission-1',
    level: 1,
    title: 'Space Training',
    subtitle: 'Orbital Proving Grounds',
    description:
      'Calibrate thrusters, master evasive flight, and eliminate scout drones and stray asteroids.',
    environment: 'deep_space',
    difficulty: 'Cadet',
    objectives: [
      'Fly through Deep Space sector',
      'Destroy training asteroids & scout fighters',
      'Collect energy cells and credits',
    ],
    waves: [
      {
        id: 'm1-w1',
        label: 'Wave 1: Target Calibration',
        enemies: [{ type: 'fighter', count: 4 }],
        obstacles: [{ type: 'asteroid', count: 6 }],
        spawnInterval: 1.5,
      },
      {
        id: 'm1-w2',
        label: 'Wave 2: Live Fire Drill',
        enemies: [
          { type: 'fighter', count: 6 },
          { type: 'interceptor', count: 2 },
        ],
        obstacles: [
          { type: 'asteroid', count: 5 },
          { type: 'debris', count: 3 },
        ],
        spawnInterval: 1.3,
      },
    ],
    rewardCoins: 250,
  },
  {
    id: 'mission-2',
    level: 2,
    title: 'Asteroid Attack',
    subtitle: 'Kepler Shatter Belt',
    description:
      'Navigate a dense asteroid storm filled with flaming meteorites, plasma barriers, and raiders.',
    environment: 'asteroid_belt',
    difficulty: 'Pilot',
    objectives: [
      'Shatter oncoming asteroid clusters',
      'Dodge meteorites and energy barriers',
      'Clear raider escorts',
    ],
    waves: [
      {
        id: 'm2-w1',
        label: 'Wave 1: Outer Debris Field',
        enemies: [{ type: 'fighter', count: 5 }],
        obstacles: [
          { type: 'asteroid', count: 10 },
          { type: 'meteorite', count: 3 },
        ],
        spawnInterval: 1.15,
      },
      {
        id: 'm2-w2',
        label: 'Wave 2: Meteor Shower',
        enemies: [
          { type: 'fighter', count: 4 },
          { type: 'interceptor', count: 4 },
        ],
        obstacles: [
          { type: 'asteroid', count: 8 },
          { type: 'meteorite', count: 5 },
          { type: 'barrier', count: 2 },
        ],
        spawnInterval: 1.05,
      },
    ],
    rewardCoins: 400,
    rewardUnlockRocketId: 'solaris-viper',
  },
  {
    id: 'mission-3',
    level: 3,
    title: 'Enemy Invasion',
    subtitle: 'Crimson Nebula Breach',
    description:
      'An armada of hostile fighters, flanking interceptors, and armored cruisers has entered the nebula.',
    environment: 'nebula_galaxy',
    difficulty: 'Veteran',
    objectives: [
      'Intercept enemy invasion squadrons',
      'Destroy heavy armored gunships',
      'Survive plasma barrier ambushes',
    ],
    waves: [
      {
        id: 'm3-w1',
        label: 'Wave 1: Vanguard Swarm',
        enemies: [
          { type: 'fighter', count: 7 },
          { type: 'interceptor', count: 4 },
        ],
        obstacles: [
          { type: 'debris', count: 4 },
          { type: 'barrier', count: 2 },
        ],
        spawnInterval: 1.1,
      },
      {
        id: 'm3-w2',
        label: 'Wave 2: Heavy Assault',
        enemies: [
          { type: 'interceptor', count: 5 },
          { type: 'heavy', count: 3 },
        ],
        obstacles: [
          { type: 'meteorite', count: 4 },
          { type: 'barrier', count: 2 },
        ],
        spawnInterval: 1.1,
      },
    ],
    rewardCoins: 600,
  },
  {
    id: 'mission-4',
    level: 4,
    title: 'Galaxy Defence',
    subtitle: 'Aegis Orbital Station',
    description:
      'Protect Aegis Station from relentless enemy waves trying to breach the orbital perimeter.',
    environment: 'space_station_zone',
    difficulty: 'Commander',
    defendStation: true,
    objectives: [
      'Defend Aegis Space Station integrity',
      'Eliminate heavy bombers before they breach',
      'Clear orbital debris hazards',
    ],
    waves: [
      {
        id: 'm4-w1',
        label: 'Wave 1: Perimeter Siege',
        enemies: [
          { type: 'fighter', count: 6 },
          { type: 'interceptor', count: 5 },
          { type: 'heavy', count: 2 },
        ],
        obstacles: [
          { type: 'debris', count: 5 },
          { type: 'meteorite', count: 3 },
        ],
        spawnInterval: 1.05,
      },
      {
        id: 'm4-w2',
        label: 'Wave 2: Armada Breakthrough',
        enemies: [
          { type: 'interceptor', count: 6 },
          { type: 'heavy', count: 4 },
        ],
        obstacles: [
          { type: 'asteroid', count: 5 },
          { type: 'barrier', count: 3 },
        ],
        spawnInterval: 1.0,
      },
    ],
    rewardCoins: 850,
    rewardUnlockRocketId: 'titan-dreadnought',
  },
  {
    id: 'mission-5',
    level: 5,
    title: 'Boss Battle',
    subtitle: 'Leviathan Dreadnought',
    description:
      'Confront the colossal Leviathan Flagship orbiting the alien world Xylar Prime.',
    environment: 'alien_planet',
    difficulty: 'Ace',
    hasBoss: true,
    objectives: [
      'Break through the flagship escort wing',
      'Evade Leviathan plasma barrages',
      'Destroy the Leviathan Dreadnought',
    ],
    waves: [
      {
        id: 'm5-w1',
        label: 'Wave 1: Royal Guard Escort',
        enemies: [
          { type: 'interceptor', count: 5 },
          { type: 'heavy', count: 2 },
        ],
        obstacles: [
          { type: 'meteorite', count: 4 },
          { type: 'barrier', count: 2 },
        ],
        spawnInterval: 1.05,
      },
      {
        id: 'm5-w2',
        label: 'FINAL BOSS: Leviathan Dreadnought',
        enemies: [{ type: 'boss', count: 1 }],
        obstacles: [{ type: 'asteroid', count: 4 }],
        spawnInterval: 2.0,
      },
    ],
    rewardCoins: 1500,
    rewardUnlockRocketId: 'nebula-phantom',
  },
];

export const ENVIRONMENT_META: Record<
  EnvironmentType,
  {
    name: string;
    skyTop: string;
    skyBottom: string;
    fogColor: string;
    nebulaPrimary: string;
    nebulaSecondary: string;
    sunColor: string;
    accentLight: string;
  }
> = {
  deep_space: {
    name: 'Deep Space',
    skyTop: '#100E09',
    skyBottom: '#1B150E',
    fogColor: '#120F0A',
    nebulaPrimary: '#332719',
    nebulaSecondary: '#9A6324',
    sunColor: '#FFE0A0',
    accentLight: '#E99B32',
  },
  planetary_orbit: {
    name: 'Planetary Orbit',
    skyTop: '#0E0D0A',
    skyBottom: '#261D13',
    fogColor: '#14100B',
    nebulaPrimary: '#4A3722',
    nebulaSecondary: '#332719',
    sunColor: '#FFE0A0',
    accentLight: '#E99B32',
  },
  asteroid_belt: {
    name: 'Asteroid Belt',
    skyTop: '#100E09',
    skyBottom: '#332719',
    fogColor: '#17120C',
    nebulaPrimary: '#E99B32',
    nebulaSecondary: '#332719',
    sunColor: '#FFE0A0',
    accentLight: '#E99B32',
  },
  nebula_galaxy: {
    name: 'Nebula Galaxy',
    skyTop: '#120D08',
    skyBottom: '#332719',
    fogColor: '#19130C',
    nebulaPrimary: '#E99B32',
    nebulaSecondary: '#7A491E',
    sunColor: '#FFE0A0',
    accentLight: '#FFE0A0',
  },
  alien_planet: {
    name: 'Alien Planet',
    skyTop: '#0D0F0B',
    skyBottom: '#282216',
    fogColor: '#13120C',
    nebulaPrimary: '#524024',
    nebulaSecondary: '#332719',
    sunColor: '#FFE0A0',
    accentLight: '#E99B32',
  },
  space_station_zone: {
    name: 'Space Station Zone',
    skyTop: '#100E09',
    skyBottom: '#231A11',
    fogColor: '#130F0A',
    nebulaPrimary: '#332719',
    nebulaSecondary: '#C27E2A',
    sunColor: '#FFE0A0',
    accentLight: '#FFE0A0',
  },
};

export const UPGRADE_DEFINITIONS: Array<{
  key: UpgradeKey;
  name: string;
  description: string;
  baseCost: number;
  maxLevel: number;
  unitLabel: string;
}> = [
  {
    key: 'speed',
    name: 'Rocket Speed',
    description: 'Increases lateral agility and forward thrust velocity.',
    baseCost: 120,
    maxLevel: 5,
    unitLabel: '+10% Velocity',
  },
  {
    key: 'enginePower',
    name: 'Engine Power',
    description: 'Improves afterburner boost speed and reduces energy drain.',
    baseCost: 130,
    maxLevel: 5,
    unitLabel: '+12% Boost Thrust',
  },
  {
    key: 'shieldStrength',
    name: 'Shield Strength',
    description: 'Expands maximum energy shield capacity and recharge rate.',
    baseCost: 140,
    maxLevel: 5,
    unitLabel: '+25 Shield HP',
  },
  {
    key: 'fireRate',
    name: 'Shooting Speed',
    description: 'Accelerates weapon cycling for higher rounds per second.',
    baseCost: 150,
    maxLevel: 5,
    unitLabel: '+12% Fire Rate',
  },
  {
    key: 'weaponDamage',
    name: 'Weapon Damage',
    description: 'Amplifies projectile energy output against hulls and shields.',
    baseCost: 160,
    maxLevel: 5,
    unitLabel: '+18% Damage',
  },
  {
    key: 'energyCapacity',
    name: 'Energy Capacity',
    description: 'Expands reactor reserve and accelerates energy regeneration.',
    baseCost: 125,
    maxLevel: 5,
    unitLabel: '+20 Max Energy',
  },
  {
    key: 'maxHealth',
    name: 'Rocket Health',
    description: 'Reinforces titanium fuselage plating for greater hull integrity.',
    baseCost: 140,
    maxLevel: 5,
    unitLabel: '+30 Hull HP',
  },
];

export const INITIAL_UPGRADES: UpgradesState = {
  speed: 0,
  enginePower: 0,
  shieldStrength: 0,
  fireRate: 0,
  weaponDamage: 0,
  energyCapacity: 0,
  maxHealth: 0,
};

export function getUpgradeCost(baseCost: number, currentLevel: number): number {
  return Math.round(baseCost * Math.pow(1.45, currentLevel));
}

export function computeRocketStats(config: RocketConfig): RocketStats {
  let speed = 62;
  let armor = 55;
  let firepower = 58;
  let handling = 64;

  // Body shape
  if (config.bodyShape === 'sleek') {
    speed += 12;
    handling += 10;
  } else if (config.bodyShape === 'military') {
    armor += 12;
    firepower += 8;
  } else if (config.bodyShape === 'futuristic') {
    speed += 10;
    firepower += 10;
    handling += 6;
  } else if (config.bodyShape === 'heavy') {
    armor += 25;
    firepower += 12;
    handling -= 8;
    speed -= 6;
  }

  // Length
  if (config.bodyLength === 'short') {
    handling += 14;
    speed += 6;
    armor -= 6;
  } else if (config.bodyLength === 'long') {
    armor += 12;
    speed += 4;
    handling -= 6;
  }

  // Engine
  if (config.engineType === 'single') handling += 6;
  if (config.engineType === 'twin') speed += 10;
  if (config.engineType === 'triple') {
    speed += 15;
    armor += 4;
  }
  if (config.engineType === 'high_power') {
    speed += 20;
    handling -= 4;
  }
  if (config.engineType === 'futuristic') {
    speed += 22;
    handling += 10;
  }

  // Wings
  if (config.wingType === 'wide') {
    armor += 8;
    handling += 10;
  } else if (config.wingType === 'aerodynamic') {
    speed += 8;
    handling += 12;
  } else if (config.wingType === 'futuristic') {
    handling += 15;
    firepower += 6;
  }

  // Weapons
  if (config.weaponType === 'laser') firepower += 8;
  if (config.weaponType === 'plasma') firepower += 20;
  if (config.weaponType === 'dual_laser') firepower += 16;
  if (config.weaponType === 'energy_blaster') firepower += 24;

  // Aura
  if (config.energyAura) armor += 8;

  const clamp = (v: number) => Math.max(25, Math.min(100, Math.round(v)));
  return {
    speed: clamp(speed),
    armor: clamp(armor),
    firepower: clamp(firepower),
    handling: clamp(handling),
  };
}
