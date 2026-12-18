import { GameModeConfig, GameModeId } from '../types/game';

export const GAME_MODES: GameModeConfig[] = [
  {
    id: 'galaxy_war',
    title: 'GALAXY WAR',
    subtitle: 'Fleet Combat Operations',
    description:
      'Engage hostile alien squadrons across deep space waves using rapid-fire laser and plasma weaponry.',
    difficulty: 'Veteran',
    environment: 'deep_space',
    accentColor: '#00f0ff',
    secondaryColor: '#3b82f6',
    rewardCoins: 450,
    goalSummary: 'Clear 3 Escalating Enemy Fleet Waves',
    controlsHint: 'WASD/Arrows: Maneuver • SPACE: Fire Weapons • SHIFT: Boost',
    objectives: [
      'Intercept scout fighters and flanking interceptors',
      'Destroy armored heavy cruisers in Wave 3',
      'Collect overdrive cores and combat credits',
    ],
    waves: [
      {
        id: 'gw-w1',
        label: 'Wave 1: Forward Scout Wing',
        enemies: [{ type: 'fighter', count: 6 }],
        obstacles: [{ type: 'debris', count: 3 }],
        spawnInterval: 1.35,
      },
      {
        id: 'gw-w2',
        label: 'Wave 2: Interceptor Strike',
        enemies: [
          { type: 'fighter', count: 5 },
          { type: 'interceptor', count: 5 },
        ],
        obstacles: [{ type: 'asteroid', count: 4 }],
        spawnInterval: 1.15,
      },
      {
        id: 'gw-w3',
        label: 'Wave 3: Heavy Armada',
        enemies: [
          { type: 'interceptor', count: 4 },
          { type: 'heavy', count: 3 },
        ],
        obstacles: [{ type: 'barrier', count: 2 }],
        spawnInterval: 1.1,
      },
    ],
  },
  {
    id: 'asteroid_survival',
    title: 'ASTEROID SURVIVAL',
    subtitle: 'Kepler Impact Storm',
    description:
      'Endure an intense meteor and asteroid storm. Dodge lethal debris fields and blast rocks for survival bonuses.',
    difficulty: 'Pilot',
    environment: 'asteroid_belt',
    accentColor: '#ff6b00',
    secondaryColor: '#ef4444',
    rewardCoins: 400,
    goalSummary: 'Survive 45 Seconds in the Asteroid Storm',
    controlsHint: 'WASD/Arrows: Evade • SPACE: Shatter Rocks • SHIFT: Emergency Boost',
    objectives: [
      'Survive 45 seconds of continuous asteroid showers',
      'Avoid flaming meteorites and plasma barriers',
      'Shatter asteroids to harvest credits & hull repairs',
    ],
    waves: [
      {
        id: 'as-w1',
        label: 'Storm Intensity: Rising',
        enemies: [],
        obstacles: [
          { type: 'asteroid', count: 16 },
          { type: 'meteorite', count: 6 },
          { type: 'debris', count: 4 },
        ],
        spawnInterval: 0.65,
      },
    ],
  },
  {
    id: 'planet_explorer',
    title: 'PLANET EXPLORER',
    subtitle: 'Xylar Prime Expedition',
    description:
      'Chart an uncharted alien world. Fly through orbital warp beacons to discover locations and mine resource crystals.',
    difficulty: 'Cadet',
    environment: 'alien_planet',
    accentColor: '#10b981',
    secondaryColor: '#06b6d4',
    rewardCoins: 420,
    goalSummary: 'Discover 3 Locations & Collect 8 Crystals',
    controlsHint: 'Fly through Glowing Warp Rings to chart locations & collect Crystals',
    objectives: [
      'Discover 3 orbital anomalies around Xylar Prime',
      'Collect 8 rare planetary resource crystals',
      'Fend off automated planetary defense drones',
    ],
    waves: [
      {
        id: 'pe-w1',
        label: 'Orbital Survey Active',
        enemies: [{ type: 'fighter', count: 4 }],
        obstacles: [{ type: 'asteroid', count: 6 }],
        spawnInterval: 1.7,
      },
    ],
  },
  {
    id: 'nebula_adventure',
    title: 'NEBULA ADVENTURE',
    subtitle: 'Ionized Violet Drift',
    description:
      'Traverse hazardous crimson-violet nebula clouds, evade plasma barriers, and harvest 10 cosmic energy cores.',
    difficulty: 'Pilot',
    environment: 'nebula_galaxy',
    accentColor: '#a855f7',
    secondaryColor: '#ec4899',
    rewardCoins: 480,
    goalSummary: 'Harvest 10 Nebula Energy Cores',
    controlsHint: 'Collect Glowing Energy Cores • Evade Plasma Barriers & Raiders',
    objectives: [
      'Harvest 10 Nebula Energy Cores to charge warp drive',
      'Navigate through ionized plasma barriers',
      'Eliminate nebula ambush interceptors',
    ],
    waves: [
      {
        id: 'na-w1',
        label: 'Nebula Storm Corridor',
        enemies: [
          { type: 'fighter', count: 4 },
          { type: 'interceptor', count: 3 },
        ],
        obstacles: [
          { type: 'barrier', count: 5 },
          { type: 'meteorite', count: 4 },
        ],
        spawnInterval: 1.25,
      },
    ],
  },
  {
    id: 'boss_battle',
    title: 'BOSS BATTLE',
    subtitle: 'Leviathan Dreadnought',
    description:
      'Confront the colossal 3-phase Leviathan Flagship in planetary orbit. Evade devastating barrages and shatter its core.',
    difficulty: 'Ace',
    environment: 'planetary_orbit',
    accentColor: '#ef4444',
    secondaryColor: '#f59e0b',
    rewardCoins: 1200,
    hasBoss: true,
    goalSummary: 'Defeat All 3 Phases of the Leviathan Boss',
    controlsHint: 'Strafe & Boost to evade Phase Barrages • Focus fire on Boss Hull',
    objectives: [
      'Phase 1: Break through dreadnought fan barrages',
      'Phase 2: Survive escort interceptors & twin cannons',
      'Phase 3: Destroy the enraged Leviathan core',
    ],
    waves: [
      {
        id: 'bb-w1',
        label: 'FINAL BOSS: Leviathan Dreadnought',
        enemies: [{ type: 'boss', count: 1 }],
        obstacles: [{ type: 'asteroid', count: 4 }],
        spawnInterval: 2.2,
      },
    ],
  },
  {
    id: 'space_station_defence',
    title: 'SPACE STATION DEFENCE',
    subtitle: 'Aegis Orbital Bastion',
    description:
      'Hold the perimeter around Aegis Space Station. Intercept incoming squadrons before they breach station shields.',
    difficulty: 'Commander',
    environment: 'space_station_zone',
    accentColor: '#38bdf8',
    secondaryColor: '#6366f1',
    rewardCoins: 750,
    defendStation: true,
    goalSummary: 'Defend Aegis Station Across 2 Siege Waves',
    controlsHint: 'Destroy enemies before they pass behind you into Aegis Station',
    objectives: [
      'Keep Aegis Station Integrity above 0%',
      'Stop fast interceptors & heavy siege gunships',
      'Clear orbital wreckage hazards',
    ],
    waves: [
      {
        id: 'ssd-w1',
        label: 'Wave 1: Perimeter Breach',
        enemies: [
          { type: 'fighter', count: 6 },
          { type: 'interceptor', count: 4 },
        ],
        obstacles: [{ type: 'debris', count: 4 }],
        spawnInterval: 1.15,
      },
      {
        id: 'ssd-w2',
        label: 'Wave 2: Heavy Siege Fleet',
        enemies: [
          { type: 'interceptor', count: 5 },
          { type: 'heavy', count: 3 },
        ],
        obstacles: [
          { type: 'meteorite', count: 3 },
          { type: 'barrier', count: 2 },
        ],
        spawnInterval: 1.05,
      },
    ],
  },
  {
    id: 'cockpit_simulator',
    title: 'COCKPIT SIMULATOR',
    subtitle: 'First-Person Tactical Flight',
    description:
      'Step inside your rocket cockpit with live tactical radar, speedometer, attitude HUD, and target lock visor.',
    difficulty: 'Veteran',
    environment: 'planetary_orbit',
    accentColor: '#22d3ee',
    secondaryColor: '#a855f7',
    rewardCoins: 600,
    firstPerson: true,
    goalSummary: 'Neutralize 12 Hostiles from First-Person Cockpit',
    controlsHint: 'Use Tactical Radar & Reticle • WASD: Pitch/Bank • SPACE: Fire',
    objectives: [
      'Track incoming bogeys on your cockpit radar',
      'Destroy 12 enemy spacecraft & meteor threats',
      'Maintain hull integrity in first-person combat',
    ],
    waves: [
      {
        id: 'cs-w1',
        label: 'Cockpit Combat: Sector Sweep',
        enemies: [
          { type: 'fighter', count: 6 },
          { type: 'interceptor', count: 4 },
          { type: 'heavy', count: 2 },
        ],
        obstacles: [
          { type: 'asteroid', count: 6 },
          { type: 'meteorite', count: 3 },
        ],
        spawnInterval: 1.2,
      },
    ],
  },
  {
    id: 'space_racing',
    title: 'SPACE RACING',
    subtitle: 'Hyper-Orbital Grand Prix',
    description:
      'Outrun 3 AI rival racers through 12 holographic warp checkpoints. Hit speed gates and manage boost energy to win 1st place.',
    difficulty: 'Pilot',
    environment: 'nebula_galaxy',
    accentColor: '#facc15',
    secondaryColor: '#00f0ff',
    rewardCoins: 650,
    goalSummary: 'Clear All 12 Checkpoints & Beat Rival Racers',
    controlsHint: 'A/D: Steer through Gates • W/SHIFT: Thrust & Afterburner Boost',
    objectives: [
      'Fly through 12 holographic orbital checkpoint gates',
      'Overtake 3 rival AI starfighters',
      'Use afterburner boost on straightaways',
    ],
    waves: [
      {
        id: 'sr-w1',
        label: 'Orbital Grand Prix: 12 Checkpoints',
        enemies: [],
        obstacles: [{ type: 'debris', count: 4 }],
        spawnInterval: 2.0,
      },
    ],
  },
];

export function getGameModeById(id: GameModeId): GameModeConfig {
  return GAME_MODES.find((m) => m.id === id) || GAME_MODES[0];
}
