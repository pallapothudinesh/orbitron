import type {
  CollectibleType,
  EnemyType,
  ObstacleType,
  RocketConfig,
  UpgradesState,
  WeaponType,
} from '../src/types/game.ts';
import type {
  LobbyPlayer,
  MultiplayerDifficulty,
  MultiplayerGameModeId,
  NetCollectibleState,
  NetEnemyState,
  NetExplosionEvent,
  NetGateState,
  NetObstacleState,
  NetPlayerState,
  NetProjectileState,
  PlayerInputPayload,
  RoomConfig,
  WorldSnapshot,
} from '../src/types/multiplayer.ts';

const SIM_TICK_HZ = 30;
const FIXED_DT = 1 / SIM_TICK_HZ;
const SNAPSHOT_INTERVAL_MS = 50; // 20Hz

const MAX_PROJECTILES = 220;
const MAX_ENEMIES = 48;
const MAX_OBSTACLES = 48;
const MAX_COLLECTIBLES = 48;
const MAX_GATES = 12;

const RACE_CHECKPOINTS = 12;
const SURVIVAL_TARGET_SEC = 45;
const EXPLORER_BEACONS_TARGET = 3;
const EXPLORER_CRYSTALS_TARGET = 8;

const COLOR_LASER = '#00f0ff';
const COLOR_DUAL_LASER = '#38bdf8';
const COLOR_PLASMA = '#4ade80';
const COLOR_BLASTER_CENTER = '#c084fc';
const COLOR_BLASTER_SIDE = '#a855f7';
const COLOR_ENEMY_BOLT = '#ff4d4d';
const COLOR_INTERCEPTOR_BOLT = '#c084fc';
const COLOR_BOSS_ORB_RED = '#ff3b00';
const COLOR_BOSS_ORB_PURPLE = '#a855f7';
const COLOR_BOSS_ORB_GOLD = '#facc15';
const COLOR_GATE_RACE = '#facc15';
const COLOR_GATE_SURVEY = '#10b981';

interface WaveSpec {
  label: string;
  enemies: Array<{ type: EnemyType; count: number }>;
  obstacles: Array<{ type: ObstacleType; count: number }>;
  spawnInterval: number;
}

interface SpawnItem {
  kind: 'enemy' | 'obstacle';
  subType: EnemyType | ObstacleType;
}

interface InternalPlayer extends NetPlayerState {
  upgrades: UpgradesState;
  speedBonus: number;
  armorScale: number;
  firepowerScale: number;
  fireCooldown: number;
  shieldRegenDelay: number;
  spawnIndex: number;
  input: PlayerInputPayload;
  raceBurstTimer: number;
}

interface InternalEnemy extends NetEnemyState {
  radius: number;
  fireTimer: number;
  phaseOffset: number;
  bossPattern: number;
}

interface InternalObstacle extends NetObstacleState {
  radius: number;
  halfWidth: number;
}

interface InternalCollectible extends NetCollectibleState {
  vz: number;
}

interface InternalGate extends NetGateState {
  vz: number;
}

const MODE_WAVES: Record<MultiplayerGameModeId, WaveSpec[]> = {
  galaxy_war: [
    {
      label: 'Wave 1: Forward Scout Wing',
      enemies: [{ type: 'fighter', count: 7 }],
      obstacles: [{ type: 'debris', count: 4 }],
      spawnInterval: 1.25,
    },
    {
      label: 'Wave 2: Interceptor Strike',
      enemies: [
        { type: 'fighter', count: 6 },
        { type: 'interceptor', count: 6 },
      ],
      obstacles: [{ type: 'asteroid', count: 5 }],
      spawnInterval: 1.05,
    },
    {
      label: 'Wave 3: Heavy Armada',
      enemies: [
        { type: 'interceptor', count: 5 },
        { type: 'heavy', count: 4 },
      ],
      obstacles: [{ type: 'barrier', count: 3 }],
      spawnInterval: 1.0,
    },
  ],
  asteroid_survival: [
    {
      label: 'Storm Intensity: Rising',
      enemies: [],
      obstacles: [
        { type: 'asteroid', count: 16 },
        { type: 'meteorite', count: 6 },
        { type: 'debris', count: 4 },
      ],
      spawnInterval: 0.6,
    },
  ],
  boss_battle: [
    {
      label: 'FINAL BOSS: Leviathan Dreadnought',
      enemies: [{ type: 'boss', count: 1 }],
      obstacles: [{ type: 'asteroid', count: 4 }],
      spawnInterval: 2.0,
    },
  ],
  space_station_defence: [
    {
      label: 'Wave 1: Perimeter Breach',
      enemies: [
        { type: 'fighter', count: 7 },
        { type: 'interceptor', count: 5 },
      ],
      obstacles: [{ type: 'debris', count: 4 }],
      spawnInterval: 1.1,
    },
    {
      label: 'Wave 2: Heavy Siege Fleet',
      enemies: [
        { type: 'interceptor', count: 6 },
        { type: 'heavy', count: 4 },
      ],
      obstacles: [
        { type: 'meteorite', count: 4 },
        { type: 'barrier', count: 2 },
      ],
      spawnInterval: 1.0,
    },
  ],
  space_racing: [
    {
      label: 'Hyper-Orbital Grand Prix',
      enemies: [],
      obstacles: [{ type: 'debris', count: 4 }],
      spawnInterval: 2.1,
    },
  ],
  planet_explorer: [
    {
      label: 'Orbital Survey Active',
      enemies: [{ type: 'fighter', count: 5 }],
      obstacles: [{ type: 'asteroid', count: 6 }],
      spawnInterval: 1.6,
    },
  ],
};

const MODE_TITLES: Record<MultiplayerGameModeId, string> = {
  galaxy_war: 'GALAXY WAR',
  asteroid_survival: 'ASTEROID SURVIVAL',
  boss_battle: 'BOSS BATTLE',
  space_station_defence: 'SPACE STATION DEFENCE',
  space_racing: 'SPACE RACING',
  planet_explorer: 'PLANET EXPLORER',
};

const DIFFICULTY_MULT: Record<MultiplayerDifficulty, number> = {
  Cadet: 0.8,
  Pilot: 1.0,
  Veteran: 1.18,
  Commander: 1.35,
  Ace: 1.55,
};

const EXPLORER_LOCATIONS = [
  'XYLAR RING RIFT',
  'CRYO MOON SPIRE',
  'BIOLUME TRENCH',
];

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function computeServerRocketBonuses(config: RocketConfig): {
  speed: number;
  armor: number;
  firepower: number;
} {
  let speed = 62;
  let armor = 55;
  let firepower = 58;

  if (config.bodyShape === 'sleek') speed += 12;
  else if (config.bodyShape === 'military') {
    armor += 12;
    firepower += 8;
  } else if (config.bodyShape === 'futuristic') {
    speed += 10;
    firepower += 10;
  } else if (config.bodyShape === 'heavy') {
    armor += 25;
    firepower += 12;
    speed -= 6;
  }

  if (config.bodyLength === 'short') speed += 6;
  else if (config.bodyLength === 'long') {
    armor += 12;
    speed += 4;
  }

  if (config.engineType === 'twin') speed += 10;
  else if (config.engineType === 'triple') {
    speed += 15;
    armor += 4;
  } else if (config.engineType === 'high_power') speed += 20;
  else if (config.engineType === 'futuristic') speed += 22;

  if (config.wingType === 'wide') armor += 8;
  else if (config.wingType === 'aerodynamic') speed += 8;
  else if (config.wingType === 'futuristic') firepower += 6;

  if (config.weaponType === 'laser') firepower += 8;
  else if (config.weaponType === 'plasma') firepower += 20;
  else if (config.weaponType === 'dual_laser') firepower += 16;
  else if (config.weaponType === 'energy_blaster') firepower += 24;

  if (config.energyAura) armor += 8;

  return {
    speed: clamp(speed, 25, 100),
    armor: clamp(armor, 25, 100),
    firepower: clamp(firepower, 25, 100),
  };
}

function defaultUpgrades(): UpgradesState {
  return {
    speed: 0,
    enginePower: 0,
    shieldStrength: 0,
    fireRate: 0,
    weaponDamage: 0,
    energyCapacity: 0,
    maxHealth: 0,
  };
}

function buildSpawnQueue(wave: WaveSpec): SpawnItem[] {
  const q: SpawnItem[] = [];
  for (const e of wave.enemies) {
    for (let i = 0; i < e.count; i++) {
      q.push({ kind: 'enemy', subType: e.type });
    }
  }
  for (const o of wave.obstacles) {
    for (let i = 0; i < o.count; i++) {
      q.push({ kind: 'obstacle', subType: o.type });
    }
  }
  for (let i = q.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = q[i];
    q[i] = q[j];
    q[j] = tmp;
  }
  return q;
}

export interface SimulationCallbacks {
  onSnapshot: (snapshot: WorldSnapshot) => void;
  onMatchFinished: (outcome: 'victory' | 'defeat', finalSnapshot: WorldSnapshot) => void;
}

export class GameSimulation {
  private readonly config: RoomConfig;
  private readonly callbacks: SimulationCallbacks;
  private readonly players: Map<string, InternalPlayer> = new Map();
  private readonly projectiles: NetProjectileState[] = [];
  private readonly enemies: InternalEnemy[] = [];
  private readonly obstacles: InternalObstacle[] = [];
  private readonly collectibles: InternalCollectible[] = [];
  private readonly gates: InternalGate[] = [];
  private pendingExplosions: NetExplosionEvent[] = [];

  private physicsTimer: NodeJS.Timeout | null = null;
  private snapshotTimer: NodeJS.Timeout | null = null;
  private stopped = false;

  private tick = 0;
  private nextEntityId = 1;
  private elapsedSec = 0;
  private phase: 'playing' | 'victory' | 'gameover' = 'playing';

  private readonly waves: WaveSpec[];
  private waveIndex = 0;
  private spawnQueue: SpawnItem[] = [];
  private spawnQueueIdx = 0;
  private spawnTimer = 0.8;
  private waveClearDelay = 0;

  private stationHealth = 100;
  private readonly stationMaxHealth = 100;

  private bossName: string | null = null;
  private bossHealth = 0;
  private bossMaxHealth = 0;
  private bossPhase = 1;

  private bannerText: string | null;
  private bannerTimer = 2.6;

  private locationsDiscovered = 0;
  private crystalsCollected = 0;
  private gateSpawnTimer = 2.8;
  private crystalSpawnTimer = 1.2;

  private raceGatesSpawned = 0;
  private raceFinishTimer: number | null = null;

  private readonly difficultyMult: number;
  private readonly playerScaleMult: number;

  constructor(
    config: RoomConfig,
    lobbyPlayers: LobbyPlayer[],
    playerUpgrades: Map<string, UpgradesState>,
    callbacks: SimulationCallbacks
  ) {
    this.config = config;
    this.callbacks = callbacks;
    this.waves = MODE_WAVES[config.modeId] || MODE_WAVES.galaxy_war;
    this.difficultyMult = DIFFICULTY_MULT[config.difficulty] ?? 1.0;
    this.playerScaleMult = 1 + Math.max(0, lobbyPlayers.length - 1) * 0.45;
    this.bannerText = MODE_TITLES[config.modeId] || 'MULTIPLAYER MISSION';

    if (config.modeId === 'boss_battle') {
      this.bossName = 'LEVIATHAN DREADNOUGHT';
    }

    const total = lobbyPlayers.length;
    lobbyPlayers.forEach((lp, idx) => {
      const upgrades = playerUpgrades.get(lp.playerId) || defaultUpgrades();
      const bonuses = computeServerRocketBonuses(lp.rocketConfig);
      const maxHealth = Math.round((110 + upgrades.maxHealth * 18) * (0.85 + bonuses.armor * 0.004));
      const maxShield = Math.round(55 + upgrades.shieldStrength * 14 + (lp.rocketConfig.energyAura ? 15 : 0));
      const maxEnergy = Math.round(100 + upgrades.energyCapacity * 15);
      const spawnX = total <= 1 ? 0 : (idx - (total - 1) / 2) * 5.2;

      this.players.set(lp.playerId, {
        playerId: lp.playerId,
        username: lp.username,
        team: lp.team,
        rocketConfig: lp.rocketConfig,
        x: clamp(spawnX, -15, 15),
        y: 0,
        z: 2.5,
        vx: 0,
        vy: 0,
        vz: 0,
        pitch: 0,
        yaw: 0,
        roll: 0,
        health: maxHealth,
        maxHealth,
        shield: maxShield,
        maxShield,
        energy: maxEnergy,
        maxEnergy,
        score: 0,
        kills: 0,
        deaths: 0,
        boosting: false,
        shooting: false,
        alive: true,
        respawnTimer: 0,
        overdriveTime: 0,
        invulnTime: 1.5,
        connected: lp.connected,
        lastProcessedInputSeq: 0,
        raceProgress: config.modeId === 'space_racing' ? 0 : undefined,
        lap: config.modeId === 'space_racing' ? 1 : undefined,
        checkpointIndex: config.modeId === 'space_racing' ? 0 : undefined,
        upgrades,
        speedBonus: 1 + upgrades.speed * 0.08 + (bonuses.speed - 60) * 0.005,
        armorScale: 0.85 + bonuses.armor * 0.003,
        firepowerScale: (1 + upgrades.weaponDamage * 0.14) * (0.85 + bonuses.firepower * 0.004),
        fireCooldown: 0,
        shieldRegenDelay: 0,
        spawnIndex: idx,
        input: {
          seq: 0,
          dt: FIXED_DT,
          forward: false,
          backward: false,
          left: false,
          right: false,
          shoot: false,
          boost: false,
        },
        raceBurstTimer: 0,
      });
    });

    this.initWave(0);
    if (this.config.modeId === 'space_racing') {
      this.spawnRaceGate();
      this.spawnRaceGate();
      this.gateSpawnTimer = 2.1;
    }
  }

  start(): void {
    if (this.stopped) return;
    // Emit initial snapshot immediately so clients render right away
    this.callbacks.onSnapshot(this.buildSnapshot());

    this.physicsTimer = setInterval(() => {
      if (this.stopped) return;
      this.step(FIXED_DT);
    }, Math.round(1000 / SIM_TICK_HZ));

    this.snapshotTimer = setInterval(() => {
      if (this.stopped) return;
      this.callbacks.onSnapshot(this.buildSnapshot());
    }, SNAPSHOT_INTERVAL_MS);
  }

  stop(): void {
    if (this.stopped) return;
    this.stopped = true;
    if (this.physicsTimer) {
      clearInterval(this.physicsTimer);
      this.physicsTimer = null;
    }
    if (this.snapshotTimer) {
      clearInterval(this.snapshotTimer);
      this.snapshotTimer = null;
    }
  }

  setPlayerInput(playerId: string, payload: PlayerInputPayload): void {
    const player = this.players.get(playerId);
    if (!player) return;
    if (typeof payload.seq === 'number' && payload.seq >= player.lastProcessedInputSeq) {
      player.input = {
        seq: payload.seq,
        dt: typeof payload.dt === 'number' ? clamp(payload.dt, 0.005, 0.1) : FIXED_DT,
        forward: Boolean(payload.forward),
        backward: Boolean(payload.backward),
        left: Boolean(payload.left),
        right: Boolean(payload.right),
        shoot: Boolean(payload.shoot),
        boost: Boolean(payload.boost),
        yaw: typeof payload.yaw === 'number' ? clamp(payload.yaw, -1, 1) : undefined,
        pitch: typeof payload.pitch === 'number' ? clamp(payload.pitch, -1, 1) : undefined,
      };
      player.lastProcessedInputSeq = payload.seq;
    }
  }

  setPlayerConnected(playerId: string, connected: boolean): void {
    const player = this.players.get(playerId);
    if (!player) return;
    player.connected = connected;
    if (!connected) {
      player.input.forward = false;
      player.input.backward = false;
      player.input.left = false;
      player.input.right = false;
      player.input.shoot = false;
      player.input.boost = false;
    }
  }

  removePlayer(playerId: string): void {
    this.players.delete(playerId);
  }

  private initWave(index: number): void {
    this.waveIndex = index;
    const wave = this.waves[index];
    if (!wave) {
      this.spawnQueue = [];
      this.spawnQueueIdx = 0;
      return;
    }
    this.spawnQueue = buildSpawnQueue(wave);
    this.spawnQueueIdx = 0;
    this.spawnTimer = 0.7;
    if (index > 0) {
      this.bannerText = wave.label.toUpperCase();
      this.bannerTimer = 2.6;
    }
  }

  private emitExplosion(
    x: number,
    y: number,
    z: number,
    color: string,
    scale: number,
    kind: NetExplosionEvent['kind']
  ): void {
    if (this.pendingExplosions.length >= 32) return;
    this.pendingExplosions.push({
      id: this.nextEntityId++,
      x,
      y,
      z,
      color,
      scale,
      kind,
    });
  }

  private spawnEnemy(type: EnemyType, overrideX?: number, overrideZ?: number): void {
    if (this.enemies.length >= MAX_ENEMIES) return;
    const x = overrideX !== undefined ? overrideX : (Math.random() - 0.5) * 30;
    const z = overrideZ !== undefined ? overrideZ : type === 'boss' ? -88 : -94;

    const baseHp =
      type === 'boss' ? 1900 : type === 'heavy' ? 145 : type === 'interceptor' ? 58 : 38;
    const maxHp = Math.round(baseHp * this.difficultyMult * (type === 'boss' ? this.playerScaleMult : 1 + (this.playerScaleMult - 1) * 0.45));
    const speedZ =
      type === 'boss'
        ? 11
        : type === 'heavy'
        ? 10
        : type === 'interceptor'
        ? 21
        : 15.5;
    const radius = type === 'boss' ? 5.6 : type === 'heavy' ? 2.4 : 1.45;

    const enemy: InternalEnemy = {
      id: this.nextEntityId++,
      type,
      x,
      y: 0,
      z,
      vx: type === 'boss' ? 8.5 : 0,
      vy: 0,
      vz: speedZ * (0.9 + this.difficultyMult * 0.1),
      yaw: 0,
      health: maxHp,
      maxHealth: maxHp,
      hitFlash: 0,
      phase: type === 'boss' ? 1 : undefined,
      radius,
      fireTimer: type === 'boss' ? 1.0 : 0.9 + Math.random() * 1.1,
      phaseOffset: Math.random() * Math.PI * 2,
      bossPattern: 0,
    };
    this.enemies.push(enemy);

    if (type === 'boss') {
      this.bossName = 'LEVIATHAN DREADNOUGHT';
      this.bossHealth = maxHp;
      this.bossMaxHealth = maxHp;
      this.bossPhase = 1;
    }
  }

  private spawnObstacle(type: ObstacleType): void {
    if (this.obstacles.length >= MAX_OBSTACLES) return;
    const stormBoost =
      this.config.modeId === 'asteroid_survival' ? 1 + this.elapsedSec * 0.012 : 1;
    const maxHp = type === 'barrier' ? 95 : type === 'meteorite' ? 48 : type === 'asteroid' ? 40 : 35;
    this.obstacles.push({
      id: this.nextEntityId++,
      type,
      x: (Math.random() - 0.5) * 30,
      y: 0,
      z: -95,
      vx: type === 'meteorite' ? (Math.random() - 0.5) * 10 : 0,
      vy: 0,
      vz: (type === 'meteorite' ? 24 : type === 'barrier' ? 13 : 15 + Math.random() * 5) * stormBoost,
      rx: Math.random() * 3,
      ry: Math.random() * 3,
      rz: 0,
      scale: type === 'barrier' ? 1.3 : 1.15,
      health: maxHp,
      maxHealth: maxHp,
      radius: type === 'barrier' ? 1.4 : 1.45,
      halfWidth: type === 'barrier' ? 3.2 : 1.45,
    });
  }

  private spawnDrop(x: number, z: number, guaranteedCoin = false, forceCrystal = false): void {
    if (this.collectibles.length >= MAX_COLLECTIBLES) return;
    let type: CollectibleType | 'crystal' = 'coin';
    if (forceCrystal) {
      type = 'crystal';
    } else if (!guaranteedCoin) {
      const r = Math.random();
      if (r < 0.44) type = 'coin';
      else if (r < 0.63) type = 'energy';
      else if (r < 0.78) type = 'health';
      else if (r < 0.91) type = 'shield';
      else type = 'overdrive';
    }

    this.collectibles.push({
      id: this.nextEntityId++,
      type,
      x,
      y: 0,
      z,
      value: type === 'crystal' ? 120 : type === 'coin' ? 35 : 25,
      vz: 12,
    });
  }

  private spawnProjectile(
    ownerId: string,
    fromEnemy: boolean,
    kind: WeaponType | 'enemy_bolt' | 'boss_orb',
    x: number,
    y: number,
    z: number,
    vx: number,
    vz: number,
    damage: number,
    radius: number,
    color: string
  ): void {
    if (this.projectiles.length >= MAX_PROJECTILES) return;
    this.projectiles.push({
      id: this.nextEntityId++,
      ownerId,
      fromEnemy,
      kind,
      x,
      y,
      z,
      vx,
      vy: 0,
      vz,
      color,
      radius,
      damage,
    });
  }

  private spawnRaceGate(): void {
    if (this.gates.length >= MAX_GATES || this.raceGatesSpawned >= RACE_CHECKPOINTS) return;
    this.raceGatesSpawned++;
    const idx = this.raceGatesSpawned;
    this.gates.push({
      id: this.nextEntityId++,
      kind: 'race_gate',
      index: idx,
      x: Math.sin(idx * 1.15) * 11,
      y: 0,
      z: -94,
      radius: 4.4,
      color: COLOR_GATE_RACE,
      clearedByPlayerIds: [],
      vz: 40,
    });
  }

  private spawnSurveyBeacon(): void {
    if (this.gates.length >= MAX_GATES) return;
    this.gates.push({
      id: this.nextEntityId++,
      kind: 'warp_beacon',
      index: this.locationsDiscovered + 1,
      x: (Math.random() - 0.5) * 20,
      y: 0,
      z: -92,
      radius: 4.0,
      color: COLOR_GATE_SURVEY,
      clearedByPlayerIds: [],
      vz: 15,
    });
  }

  private finishMatch(outcome: 'victory' | 'defeat'): void {
    if (this.phase !== 'playing') return;
    this.phase = outcome === 'victory' ? 'victory' : 'gameover';
    this.bannerText = outcome === 'victory' ? 'MISSION ACCOMPLISHED' : 'MISSION FAILED';
    this.bannerTimer = 5;
    const finalSnap = this.buildSnapshot();
    this.stop();
    this.callbacks.onMatchFinished(outcome, finalSnap);
  }

  private damagePlayer(target: InternalPlayer, amount: number, attackerId?: string): void {
    if (!target.alive || target.invulnTime > 0 || this.phase !== 'playing') return;
    target.shieldRegenDelay = 3.2;

    if (target.shield > 0) {
      const absorbed = Math.min(target.shield, amount);
      target.shield -= absorbed;
      const rem = amount - absorbed;
      target.health = Math.max(0, target.health - rem);
    } else {
      target.health = Math.max(0, target.health - amount);
    }

    this.emitExplosion(target.x, target.y, target.z, '#ff6b00', 0.65, 'hit');

    if (target.health <= 0) {
      target.alive = false;
      target.deaths += 1;
      target.respawnTimer = 4.0;
      target.shooting = false;
      target.boosting = false;
      this.emitExplosion(target.x, target.y, target.z, '#ff3b00', 2.2, 'kill');

      if (attackerId && attackerId !== target.playerId) {
        const attacker = this.players.get(attackerId);
        if (attacker) {
          attacker.kills += 1;
          attacker.score += 250;
        }
      }
    }
  }

  private destroyEnemy(idx: number, killerId?: string): void {
    const e = this.enemies[idx];
    const exColor =
      e.type === 'boss' ? '#ff3b00' : e.type === 'interceptor' ? '#a855f7' : '#ff6b00';
    const exScale = e.type === 'boss' ? 4.5 : e.type === 'heavy' ? 1.8 : 1.15;
    this.emitExplosion(
      e.x,
      e.y,
      e.z,
      exColor,
      exScale,
      e.type === 'boss' ? 'boss' : 'kill'
    );

    const pts = e.type === 'boss' ? 2500 : e.type === 'heavy' ? 320 : e.type === 'interceptor' ? 180 : 110;
    if (killerId) {
      const killer = this.players.get(killerId);
      if (killer) {
        killer.kills += 1;
        killer.score += pts;
      }
    }

    this.spawnDrop(e.x, e.z, e.type !== 'fighter', false);
    this.enemies.splice(idx, 1);

    if (e.type === 'boss') {
      this.bossHealth = 0;
      if (this.config.modeId === 'boss_battle') {
        this.finishMatch('victory');
      }
    }
  }

  private findTargetPlayer(x: number, z: number): InternalPlayer | null {
    let best: InternalPlayer | null = null;
    let bestDistSq = Infinity;
    for (const p of this.players.values()) {
      if (!p.alive) continue;
      const dx = p.x - x;
      const dz = p.z - z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        best = p;
      }
    }
    return best;
  }

  private step(dt: number): void {
    if (this.phase !== 'playing') return;
    this.tick += 1;
    this.elapsedSec += dt;

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerText = null;
    }

    const moveAlpha = 1 - Math.exp(-10 * dt);

    // 1. Update players (movement, boost, shields, respawn, firing)
    let connectedCount = 0;
    let aliveConnectedCount = 0;

    for (const p of this.players.values()) {
      if (p.connected) connectedCount++;

      if (!p.alive) {
        p.respawnTimer -= dt;
        if (p.respawnTimer <= 0 && p.connected) {
          p.alive = true;
          p.health = p.maxHealth;
          p.shield = p.maxShield;
          p.energy = p.maxEnergy;
          p.invulnTime = 2.5;
          const total = Math.max(1, this.players.size);
          p.x = clamp((p.spawnIndex - (total - 1) / 2) * 5.2, -15, 15);
          p.z = 3.0;
          p.vx = 0;
          p.vz = 0;
        }
        continue;
      }

      if (p.connected) aliveConnectedCount++;
      if (p.invulnTime > 0) p.invulnTime = Math.max(0, p.invulnTime - dt);
      if (p.overdriveTime > 0) p.overdriveTime = Math.max(0, p.overdriveTime - dt);
      if (p.raceBurstTimer > 0) p.raceBurstTimer = Math.max(0, p.raceBurstTimer - dt);

      const wantsBoost = p.input.boost && p.energy > 4;
      p.boosting = wantsBoost;
      const boostDrain = Math.max(12, 22 - p.upgrades.enginePower * 2);
      if (p.boosting) {
        p.energy = Math.max(0, p.energy - boostDrain * dt);
      } else {
        const regen = 12 + p.upgrades.energyCapacity * 2.5;
        p.energy = Math.min(p.maxEnergy, p.energy + regen * dt);
      }

      if (p.shieldRegenDelay > 0) {
        p.shieldRegenDelay -= dt;
      } else if (p.shield < p.maxShield) {
        p.shield = Math.min(
          p.maxShield,
          p.shield + (5 + p.upgrades.shieldStrength * 1.8) * dt
        );
      }

      const boostMult = p.boosting ? 1.55 + p.upgrades.enginePower * 0.08 : 1.0;
      const maxLatSpeed = 19.5 * p.speedBonus * boostMult;
      const maxFwdSpeed = 15.0 * p.speedBonus * boostMult;

      const targetVx = (p.input.right ? 1 : 0) - (p.input.left ? 1 : 0);
      const targetVz = (p.input.backward ? 1 : 0) - (p.input.forward ? 1 : 0);

      p.vx = lerp(p.vx, targetVx * maxLatSpeed, moveAlpha);
      p.vz = lerp(p.vz, targetVz * maxFwdSpeed, moveAlpha);
      p.x = clamp(p.x + p.vx * dt, -17.5, 17.5);
      p.z = clamp(p.z + p.vz * dt, -11, 7.5);
      p.y = Math.sin(this.elapsedSec * 3 + p.spawnIndex) * 0.16;

      p.roll = lerp(p.roll, -p.vx * 0.032, moveAlpha);
      p.pitch = lerp(p.pitch, -p.vz * 0.014, moveAlpha);
      p.yaw = p.input.yaw ? clamp(p.input.yaw * 0.2, -0.35, 0.35) : 0;

      if (this.config.modeId === 'space_racing') {
        const raceBase = 72 * p.speedBonus * (p.input.forward ? 1.15 : p.input.backward ? 0.85 : 1.0);
        const raceMult = (p.boosting ? 1.38 : 1.0) + (p.raceBurstTimer > 0 ? 0.35 : 0);
        const advance = raceBase * raceMult * dt;
        p.raceProgress = (p.raceProgress ?? 0) + advance;
        p.score += Math.round(advance * 0.25);
      }

      // Firing
      p.fireCooldown = Math.max(0, p.fireCooldown - dt);
      p.shooting = p.input.shoot;
      if (p.input.shoot && p.fireCooldown <= 0 && this.config.modeId !== 'space_racing') {
        const weapon = p.rocketConfig.weaponType;
        const rateScale = (1 + p.upgrades.fireRate * 0.12) * (p.overdriveTime > 0 ? 1.75 : 1);
        const dmgScale = p.firepowerScale;

        if (weapon === 'laser') {
          p.fireCooldown = 0.16 / rateScale;
          this.spawnProjectile(p.playerId, false, weapon, p.x, p.y, p.z - 2.0, 0, -72, 22 * dmgScale, 0.34, COLOR_LASER);
        } else if (weapon === 'dual_laser') {
          p.fireCooldown = 0.17 / rateScale;
          this.spawnProjectile(p.playerId, false, weapon, p.x - 1.1, p.y, p.z - 2.0, 0, -72, 15 * dmgScale, 0.3, COLOR_DUAL_LASER);
          this.spawnProjectile(p.playerId, false, weapon, p.x + 1.1, p.y, p.z - 2.0, 0, -72, 15 * dmgScale, 0.3, COLOR_DUAL_LASER);
        } else if (weapon === 'plasma') {
          p.fireCooldown = 0.29 / rateScale;
          this.spawnProjectile(p.playerId, false, weapon, p.x - 0.55, p.y, p.z - 2.0, 0, -56, 34 * dmgScale, 0.54, COLOR_PLASMA);
          this.spawnProjectile(p.playerId, false, weapon, p.x + 0.55, p.y, p.z - 2.0, 0, -56, 34 * dmgScale, 0.54, COLOR_PLASMA);
        } else {
          p.fireCooldown = 0.21 / rateScale;
          this.spawnProjectile(p.playerId, false, weapon, p.x, p.y, p.z - 2.0, 0, -66, 21 * dmgScale, 0.38, COLOR_BLASTER_CENTER);
          this.spawnProjectile(p.playerId, false, weapon, p.x - 0.6, p.y, p.z - 2.0, -7.5, -65, 17 * dmgScale, 0.34, COLOR_BLASTER_SIDE);
          this.spawnProjectile(p.playerId, false, weapon, p.x + 0.6, p.y, p.z - 2.0, 7.5, -65, 17 * dmgScale, 0.34, COLOR_BLASTER_SIDE);
        }
      }
    }

    // Check total squad wipe (except space_racing where players auto-respawn)
    if (connectedCount > 0 && aliveConnectedCount === 0 && this.config.modeId !== 'space_racing') {
      // Check if all connected players are currently dead simultaneously -> gameover
      this.finishMatch('defeat');
      return;
    }

    // 2. Mode-specific directors
    if (this.config.modeId === 'asteroid_survival') {
      for (const p of this.players.values()) {
        if (p.alive) p.score += Math.round(dt * 45);
      }
      if (this.elapsedSec >= SURVIVAL_TARGET_SEC) {
        this.finishMatch('victory');
        return;
      }
      if (this.spawnQueueIdx >= this.spawnQueue.length) {
        this.spawnQueueIdx = 0;
      }
    } else if (this.config.modeId === 'planet_explorer') {
      this.gateSpawnTimer -= dt;
      if (
        this.gateSpawnTimer <= 0 &&
        this.locationsDiscovered < EXPLORER_BEACONS_TARGET &&
        this.gates.length < 2
      ) {
        this.gateSpawnTimer = 6.2;
        this.spawnSurveyBeacon();
      }
      this.crystalSpawnTimer -= dt;
      if (this.crystalSpawnTimer <= 0) {
        this.crystalSpawnTimer = 1.6;
        this.spawnDrop((Math.random() - 0.5) * 26, -90, false, true);
      }
      if (this.spawnQueueIdx >= this.spawnQueue.length) {
        this.spawnQueueIdx = 0;
      }
    } else if (this.config.modeId === 'space_racing') {
      this.gateSpawnTimer -= dt;
      if (this.gateSpawnTimer <= 0 && this.raceGatesSpawned < RACE_CHECKPOINTS) {
        this.gateSpawnTimer = 2.05;
        this.spawnRaceGate();
      }
      if (this.raceFinishTimer !== null) {
        this.raceFinishTimer -= dt;
        if (this.raceFinishTimer <= 0) {
          this.finishMatch('victory');
          return;
        }
      }
    }

    // Wave spawner
    const currentWave = this.waves[this.waveIndex];
    if (this.spawnQueueIdx < this.spawnQueue.length) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const nextItem = this.spawnQueue[this.spawnQueueIdx++];
        this.spawnTimer = currentWave ? currentWave.spawnInterval : 1.2;
        if (nextItem.kind === 'enemy') {
          this.spawnEnemy(nextItem.subType as EnemyType);
        } else {
          this.spawnObstacle(nextItem.subType as ObstacleType);
        }
      }
    } else if (
      (this.config.modeId === 'galaxy_war' ||
        this.config.modeId === 'space_station_defence' ||
        this.config.modeId === 'boss_battle') &&
      this.enemies.length === 0
    ) {
      if (this.waveIndex + 1 < this.waves.length) {
        this.waveClearDelay += dt;
        if (this.waveClearDelay > 1.8) {
          this.waveClearDelay = 0;
          this.initWave(this.waveIndex + 1);
        }
      } else {
        this.finishMatch('victory');
        return;
      }
    }

    // 3. Update Gates (space_racing & planet_explorer)
    for (let i = this.gates.length - 1; i >= 0; i--) {
      const g = this.gates[i];
      g.z += g.vz * dt;

      for (const p of this.players.values()) {
        if (!p.alive) continue;
        if (g.clearedByPlayerIds.includes(p.playerId)) continue;
        if (Math.abs(g.z - p.z) < 3.0 && Math.abs(g.x - p.x) < g.radius) {
          g.clearedByPlayerIds.push(p.playerId);

          if (g.kind === 'race_gate') {
            p.checkpointIndex = Math.max(p.checkpointIndex ?? 0, g.index);
            p.raceProgress = (p.raceProgress ?? 0) + 120;
            p.raceBurstTimer = 1.4;
            p.energy = Math.min(p.maxEnergy, p.energy + 22);
            p.score += 240;

            if (g.index >= RACE_CHECKPOINTS && this.raceFinishTimer === null) {
              this.raceFinishTimer = 1.8;
              this.bannerText = `${p.username.toUpperCase()} CROSSED FINISH!`;
              this.bannerTimer = 2.0;
            }
          } else if (g.kind === 'warp_beacon') {
            const locName =
              EXPLORER_LOCATIONS[this.locationsDiscovered % EXPLORER_LOCATIONS.length];
            this.locationsDiscovered++;
            p.score += 250;
            this.bannerText = `DISCOVERED: ${locName}!`;
            this.bannerTimer = 2.2;
            this.gates.splice(i, 1);
            if (
              this.locationsDiscovered >= EXPLORER_BEACONS_TARGET &&
              this.crystalsCollected >= EXPLORER_CRYSTALS_TARGET
            ) {
              this.finishMatch('victory');
              return;
            }
            break;
          }
        }
      }

      if (i < this.gates.length && g.z > 16) {
        const isLastRaceGate = g.kind === 'race_gate' && g.index >= RACE_CHECKPOINTS;
        this.gates.splice(i, 1);
        if (isLastRaceGate && this.raceFinishTimer === null) {
          this.finishMatch('victory');
          return;
        }
      }
    }

    // 4. Update Collectibles
    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      const c = this.collectibles[i];
      c.z += c.vz * dt;
      let picked = false;

      for (const p of this.players.values()) {
        if (!p.alive) continue;
        const dx = c.x - p.x;
        const dz = c.z - p.z;
        if (dx * dx + dz * dz < 5.5) {
          if (c.type === 'coin') {
            p.score += 80;
          } else if (c.type === 'energy') {
            p.energy = Math.min(p.maxEnergy, p.energy + 45);
            p.score += 50;
          } else if (c.type === 'health') {
            p.health = Math.min(p.maxHealth, p.health + 35);
            p.score += 50;
          } else if (c.type === 'shield') {
            p.shield = Math.min(p.maxShield, p.shield + 35);
            p.score += 50;
          } else if (c.type === 'overdrive') {
            p.overdriveTime = 8.0;
            p.score += 100;
          } else if (c.type === 'crystal') {
            this.crystalsCollected++;
            p.score += 120;
            p.energy = Math.min(p.maxEnergy, p.energy + 20);
            if (
              this.config.modeId === 'planet_explorer' &&
              this.locationsDiscovered >= EXPLORER_BEACONS_TARGET &&
              this.crystalsCollected >= EXPLORER_CRYSTALS_TARGET
            ) {
              this.collectibles.splice(i, 1);
              this.finishMatch('victory');
              return;
            }
          }
          picked = true;
          break;
        }
      }

      if (picked || c.z > 16) {
        this.collectibles.splice(i, 1);
      }
    }

    // 5. Update Projectiles & Friendly Fire
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.x += pr.vx * dt;
      pr.z += pr.vz * dt;

      if (pr.z < -105 || pr.z > 22 || Math.abs(pr.x) > 36) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (pr.fromEnemy) {
        let hit = false;
        for (const p of this.players.values()) {
          if (!p.alive) continue;
          const dist = 1.25 + pr.radius;
          const dx = pr.x - p.x;
          const dz = pr.z - p.z;
          if (dx * dx + dz * dz < dist * dist) {
            this.damagePlayer(p, pr.damage);
            hit = true;
            break;
          }
        }
        if (hit) {
          this.projectiles.splice(i, 1);
          continue;
        }
      } else if (this.config.friendlyFire) {
        let hit = false;
        for (const p of this.players.values()) {
          if (!p.alive || p.playerId === pr.ownerId) continue;
          const dist = 1.25 + pr.radius;
          const dx = pr.x - p.x;
          const dz = pr.z - p.z;
          if (dx * dx + dz * dz < dist * dist) {
            this.damagePlayer(p, pr.damage * 0.55, pr.ownerId);
            hit = true;
            break;
          }
        }
        if (hit) {
          this.projectiles.splice(i, 1);
          continue;
        }
      }
    }

    // 6. Update Enemies & Combat Collisions
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);

      const target = this.findTargetPlayer(e.x, e.z);

      if (e.type === 'boss') {
        const hpRatio = e.health / e.maxHealth;
        const nextPhase = hpRatio <= 0.33 ? 3 : hpRatio <= 0.66 ? 2 : 1;
        if (nextPhase > this.bossPhase) {
          this.bossPhase = nextPhase;
          e.phase = nextPhase;
          this.bannerText =
            nextPhase === 2
              ? 'BOSS PHASE 2: ESCORT WING DEPLOYED!'
              : 'BOSS PHASE 3: CORE OVERLOAD!';
          this.bannerTimer = 2.6;
          if (nextPhase === 2) {
            this.spawnEnemy('interceptor', -10, -78);
            this.spawnEnemy('interceptor', 10, -78);
          } else {
            this.spawnObstacle('meteorite');
            this.spawnObstacle('meteorite');
          }
        }
        this.bossHealth = Math.max(0, Math.round(e.health));

        if (e.z < -34) {
          e.z += e.vz * dt;
        } else {
          const phaseSpeed = this.bossPhase === 3 ? 1.55 : this.bossPhase === 2 ? 1.25 : 1.0;
          e.x += e.vx * phaseSpeed * dt;
          if (e.x > 11 || e.x < -11) e.vx *= -1;
        }
      } else if (e.type === 'heavy') {
        if (e.z < -26) e.z += e.vz * dt;
        else {
          e.z += e.vz * 0.35 * dt;
          e.x += Math.sin(this.elapsedSec * 1.4 + e.phaseOffset) * 5.5 * dt;
        }
      } else if (e.type === 'interceptor') {
        e.z += e.vz * dt;
        if (target) {
          e.x += clamp(target.x - e.x, -7, 7) * 0.7 * dt;
        }
      } else {
        e.z += e.vz * dt;
        e.x += Math.sin(this.elapsedSec * 2.5 + e.phaseOffset) * 7.5 * dt;
      }
      e.x = clamp(e.x, -18, 18);

      // Enemy firing
      e.fireTimer -= dt;
      if (e.fireTimer <= 0 && target && e.z > -75 && e.z < target.z - 6) {
        if (e.type === 'boss') {
          e.fireTimer = this.bossPhase === 3 ? 0.78 : this.bossPhase === 2 ? 0.92 : 1.1;
          e.bossPattern = (e.bossPattern + 1) % 3;
          if (e.bossPattern === 0) {
            for (const fanVx of [-10, -5, 0, 5, 10]) {
              this.spawnProjectile('boss', true, 'boss_orb', e.x, 0, e.z + 4, fanVx, 27, 16 * this.difficultyMult, 0.55, COLOR_BOSS_ORB_RED);
            }
          } else if (e.bossPattern === 1) {
            const dx = target.x - e.x;
            const dz = Math.max(8, target.z - e.z);
            const vx = (dx / dz) * 32;
            for (const ox of [-3.8, 3.8]) {
              this.spawnProjectile('boss', true, 'boss_orb', e.x + ox, 0, e.z + 3, vx, 32, 18 * this.difficultyMult, 0.55, COLOR_BOSS_ORB_PURPLE);
            }
          } else {
            this.spawnProjectile('boss', true, 'boss_orb', e.x, 0, e.z + 4.5, 0, 35, 20 * this.difficultyMult, 0.7, COLOR_BOSS_ORB_GOLD);
            if (this.bossPhase >= 2) {
              this.spawnProjectile('boss', true, 'boss_orb', e.x - 4, 0, e.z + 4, -8, 30, 15 * this.difficultyMult, 0.5, COLOR_BOSS_ORB_RED);
              this.spawnProjectile('boss', true, 'boss_orb', e.x + 4, 0, e.z + 4, 8, 30, 15 * this.difficultyMult, 0.5, COLOR_BOSS_ORB_RED);
            }
          }
        } else {
          e.fireTimer = e.type === 'heavy' ? 1.55 : e.type === 'interceptor' ? 1.4 : 1.9;
          const dx = target.x - e.x;
          const dz = Math.max(8, target.z - e.z);
          const vx = (dx / dz) * 26;
          this.spawnProjectile(
            `enemy_${e.id}`,
            true,
            'enemy_bolt',
            e.x,
            0,
            e.z + 1.5,
            e.type === 'fighter' ? vx * 0.45 : vx,
            e.type === 'interceptor' ? 32 : 26,
            (e.type === 'heavy' ? 16 : 11) * this.difficultyMult,
            0.36,
            e.type === 'interceptor' ? COLOR_INTERCEPTOR_BOLT : COLOR_ENEMY_BOLT
          );
        }
      }

      // Player projectiles hitting enemy
      let destroyed = false;
      for (let j = this.projectiles.length - 1; j >= 0; j--) {
        const pr = this.projectiles[j];
        if (pr.fromEnemy) continue;
        const hitDist = e.radius + pr.radius;
        const dx = pr.x - e.x;
        const dz = pr.z - e.z;
        if (dx * dx + dz * dz < hitDist * hitDist) {
          e.health -= pr.damage;
          e.hitFlash = 0.08;

          if (pr.kind === 'plasma') {
            this.emitExplosion(pr.x, pr.y, pr.z, '#4ade80', 0.9, 'hit');
            for (const other of this.enemies) {
              if (other.id !== e.id) {
                const sdx = other.x - pr.x;
                const sdz = other.z - pr.z;
                if (sdx * sdx + sdz * sdz < 18) {
                  other.health -= pr.damage * 0.5;
                  other.hitFlash = 0.08;
                }
              }
            }
          }

          const ownerId = pr.ownerId;
          this.projectiles.splice(j, 1);

          if (e.health <= 0) {
            destroyed = true;
            this.destroyEnemy(i, ownerId);
            if (this.phase !== 'playing') return;
            break;
          }
        }
      }
      if (destroyed) continue;

      // Enemy-Player collision
      let collidedPlayer = false;
      for (const p of this.players.values()) {
        if (!p.alive) continue;
        const colDist = e.radius + 1.1;
        const dx = e.x - p.x;
        const dz = e.z - p.z;
        if (dx * dx + dz * dz < colDist * colDist) {
          this.damagePlayer(p, e.type === 'boss' ? 40 : 24);
          if (e.type !== 'boss') {
            this.emitExplosion(e.x, e.y, e.z, '#ff6b00', 1.2, 'kill');
            this.enemies.splice(i, 1);
            collidedPlayer = true;
          }
          break;
        }
      }
      if (collidedPlayer) continue;

      // Enemy passed behind
      if (e.z > 13) {
        if (this.config.modeId === 'space_station_defence') {
          this.stationHealth = Math.max(0, this.stationHealth - (e.type === 'heavy' ? 22 : 12));
          this.emitExplosion(e.x, 2.5, 11, '#ef4444', 1.6, 'station');
          if (this.stationHealth <= 0) {
            this.enemies.splice(i, 1);
            this.finishMatch('defeat');
            return;
          }
        }
        this.enemies.splice(i, 1);
      }
    }

    // 7. Update Obstacles
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const o = this.obstacles[i];
      o.x += o.vx * dt;
      o.z += o.vz * dt;
      o.rx += dt * 0.9;
      o.ry += dt * 1.2;

      let broken = false;
      for (let j = this.projectiles.length - 1; j >= 0; j--) {
        const pr = this.projectiles[j];
        if (pr.fromEnemy) continue;
        const dz = Math.abs(pr.z - o.z);
        const dx = Math.abs(pr.x - o.x);
        if (dz < o.radius + pr.radius && dx < o.halfWidth + pr.radius) {
          o.health -= pr.damage;
          const ownerId = pr.ownerId;
          this.projectiles.splice(j, 1);
          if (o.health <= 0) {
            this.emitExplosion(o.x, o.y, o.z, '#fb923c', 1.1, 'kill');
            const owner = this.players.get(ownerId);
            if (owner) owner.score += 65;
            if (Math.random() < 0.35) this.spawnDrop(o.x, o.z, false, false);
            this.obstacles.splice(i, 1);
            broken = true;
            break;
          }
        }
      }
      if (broken) continue;

      let hitPlayer = false;
      for (const p of this.players.values()) {
        if (!p.alive) continue;
        const dz = Math.abs(o.z - p.z);
        const dx = Math.abs(o.x - p.x);
        if (dz < o.radius + 1.0 && dx < o.halfWidth + 1.0) {
          this.damagePlayer(p, o.type === 'barrier' ? 24 : 18);
          this.emitExplosion(o.x, o.y, o.z, '#fb923c', 1.1, 'hit');
          this.obstacles.splice(i, 1);
          hitPlayer = true;
          break;
        }
      }
      if (hitPlayer) continue;

      if (o.z > 16) {
        this.obstacles.splice(i, 1);
      }
    }
  }

  private getObjectiveState(): {
    label: string;
    progress: number;
    target: number;
    timeRemainingSec: number | null;
  } {
    switch (this.config.modeId) {
      case 'asteroid_survival': {
        const rem = Math.max(0, SURVIVAL_TARGET_SEC - this.elapsedSec);
        return {
          label: 'Survive Asteroid Storm',
          progress: Math.min(SURVIVAL_TARGET_SEC, Math.floor(this.elapsedSec)),
          target: SURVIVAL_TARGET_SEC,
          timeRemainingSec: Number(rem.toFixed(1)),
        };
      }
      case 'boss_battle': {
        const dmgPct =
          this.bossMaxHealth > 0
            ? Math.round(((this.bossMaxHealth - this.bossHealth) / this.bossMaxHealth) * 100)
            : 0;
        return {
          label: `Defeat Leviathan (Phase ${this.bossPhase}/3)`,
          progress: dmgPct,
          target: 100,
          timeRemainingSec: null,
        };
      }
      case 'space_station_defence':
        return {
          label: 'Defend Aegis Station',
          progress: Math.round(this.stationHealth),
          target: this.stationMaxHealth,
          timeRemainingSec: null,
        };
      case 'space_racing': {
        let maxCp = 0;
        for (const p of this.players.values()) {
          maxCp = Math.max(maxCp, p.checkpointIndex ?? 0);
        }
        return {
          label: 'Clear Orbital Checkpoints',
          progress: maxCp,
          target: RACE_CHECKPOINTS,
          timeRemainingSec: null,
        };
      }
      case 'planet_explorer':
        return {
          label: `Beacons (${this.locationsDiscovered}/${EXPLORER_BEACONS_TARGET}) & Crystals (${this.crystalsCollected}/${EXPLORER_CRYSTALS_TARGET})`,
          progress:
            Math.min(EXPLORER_BEACONS_TARGET, this.locationsDiscovered) +
            Math.min(EXPLORER_CRYSTALS_TARGET, this.crystalsCollected),
          target: EXPLORER_BEACONS_TARGET + EXPLORER_CRYSTALS_TARGET,
          timeRemainingSec: null,
        };
      case 'galaxy_war':
      default:
        return {
          label: 'Clear Alien Fleet Waves',
          progress: Math.min(this.waves.length, this.waveIndex + (this.phase === 'victory' ? 1 : 0)),
          target: this.waves.length,
          timeRemainingSec: null,
        };
    }
  }

  buildSnapshot(): WorldSnapshot {
    const obj = this.getObjectiveState();
    const wave = this.waves[this.waveIndex];
    const explosions = this.pendingExplosions;
    this.pendingExplosions = [];

    const players: NetPlayerState[] = [];
    for (const p of this.players.values()) {
      players.push({
        playerId: p.playerId,
        username: p.username,
        team: p.team,
        rocketConfig: p.rocketConfig,
        x: p.x,
        y: p.y,
        z: p.z,
        vx: p.vx,
        vy: p.vy,
        vz: p.vz,
        pitch: p.pitch,
        yaw: p.yaw,
        roll: p.roll,
        health: Math.round(p.health),
        maxHealth: p.maxHealth,
        shield: Math.round(p.shield),
        maxShield: p.maxShield,
        energy: Math.round(p.energy),
        maxEnergy: p.maxEnergy,
        score: Math.round(p.score),
        kills: p.kills,
        deaths: p.deaths,
        boosting: p.boosting,
        shooting: p.shooting,
        alive: p.alive,
        respawnTimer: Number(p.respawnTimer.toFixed(1)),
        overdriveTime: Number(p.overdriveTime.toFixed(1)),
        invulnTime: Number(p.invulnTime.toFixed(1)),
        connected: p.connected,
        lastProcessedInputSeq: p.lastProcessedInputSeq,
        raceProgress: p.raceProgress !== undefined ? Math.round(p.raceProgress) : undefined,
        lap: p.lap,
        checkpointIndex: p.checkpointIndex,
      });
    }

    return {
      tick: this.tick,
      serverTime: Date.now(),
      modeId: this.config.modeId,
      environment: this.config.environment,
      phase: this.phase,
      elapsedSec: Number(this.elapsedSec.toFixed(2)),
      timeRemainingSec: obj.timeRemainingSec,
      waveIndex: this.waveIndex,
      totalWaves: this.waves.length,
      waveLabel: wave ? wave.label : 'Mission Active',
      objectiveLabel: obj.label,
      objectiveProgress: obj.progress,
      objectiveTarget: obj.target,
      stationHealth: Math.round(this.stationHealth),
      stationMaxHealth: this.stationMaxHealth,
      bossName: this.bossName,
      bossHealth: this.bossHealth,
      bossMaxHealth: this.bossMaxHealth,
      bossPhase: this.bossPhase,
      bannerText: this.bannerText,
      players,
      projectiles: this.projectiles.map((pr) => ({ ...pr })),
      enemies: this.enemies.map((e) => ({
        id: e.id,
        type: e.type,
        x: e.x,
        y: e.y,
        z: e.z,
        vx: e.vx,
        vy: e.vy,
        vz: e.vz,
        yaw: e.yaw,
        health: Math.max(0, Math.round(e.health)),
        maxHealth: e.maxHealth,
        hitFlash: e.hitFlash,
        phase: e.phase,
      })),
      obstacles: this.obstacles.map((o) => ({
        id: o.id,
        type: o.type,
        x: o.x,
        y: o.y,
        z: o.z,
        vx: o.vx,
        vy: o.vy,
        vz: o.vz,
        rx: o.rx,
        ry: o.ry,
        rz: o.rz,
        scale: o.scale,
        health: Math.max(0, Math.round(o.health)),
        maxHealth: o.maxHealth,
      })),
      collectibles: this.collectibles.map((c) => ({
        id: c.id,
        type: c.type,
        x: c.x,
        y: c.y,
        z: c.z,
        value: c.value,
      })),
      gates: this.gates.map((g) => ({
        id: g.id,
        kind: g.kind,
        index: g.index,
        x: g.x,
        y: g.y,
        z: g.z,
        radius: g.radius,
        color: g.color,
        clearedByPlayerIds: [...g.clearedByPlayerIds],
      })),
      explosions,
    };
  }
}
