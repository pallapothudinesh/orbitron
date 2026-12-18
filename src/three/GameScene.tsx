import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import { getGameModeById } from '../data/gameModes';
import { computeRocketStats } from '../data/presets';
import { usePlayerControls } from '../game/usePlayerControls';
import { useGameStore } from '../store/useGameStore';
import {
  CollectibleType,
  EnemyType,
  GraphicsQuality,
  ObstacleType,
  RadarBlip,
  WeaponType,
} from '../types/game';
import {
  ASTEROID_CATEGORIES,
  ASTEROID_CATEGORY_CONFIGS,
  ASTEROID_VARIANTS_PER_CATEGORY,
  AsteroidCategory,
} from './AsteroidSystem';
import {
  ENEMY_POOL_CAPS,
  createEnemyPoolResources,
  createGameplayInstancedResources,
  disposeEnemyPoolResources,
  disposeGameplayInstancedResources,
} from './EnemyModels';
import { CockpitInterior, CockpitTelemetry } from './CockpitInterior';
import { createModeSpecialResources, disposeModeSpecialResources } from './ModeEntities';
import { RocketModel } from './RocketModel';
import { SpaceEnvironment } from './SpaceEnvironment';

const FIXED_DT = 1 / 60;
const MAX_FRAME_DT = 0.05;
const MAX_SUBSTEPS = 4;

const MAX_PROJECTILES = 180;
const MAX_PROJ_ORBS = 96;
const MAX_PROJ_BOLTS = 180;

const MAX_ENEMIES = 47;
const MAX_OBSTACLES = 48;
const MAX_ASTEROID_BUCKET = 24;
const MAX_ROCK_FRAGMENTS = 192;
const MAX_METEORITES = 24;
const MAX_DEBRIS = 24;
const MAX_BARRIERS = 16;

const ASTEROID_BUCKET_COUNT = ASTEROID_CATEGORIES.length * ASTEROID_VARIANTS_PER_CATEGORY;
const ASTEROID_MESH_SLOTS = ASTEROID_CATEGORIES.flatMap((category, catIdx) =>
  ([0, 1, 2] as const).map((variant) => ({
    key: `${category}_${variant}`,
    category,
    variant,
    bucket: catIdx * ASTEROID_VARIANTS_PER_CATEGORY + variant,
  }))
);

function pickRandomAsteroidCategory(): AsteroidCategory {
  const r = Math.random();
  if (r < 0.18) return 'small_meteorite';
  if (r < 0.42) return 'medium_asteroid';
  if (r < 0.58) return 'large_asteroid';
  if (r < 0.72) return 'ancient_asteroid';
  if (r < 0.87) return 'broken_asteroid';
  return 'metallic_asteroid';
}

const MAX_COLLECTIBLES = 48;
const MAX_COINS = 36;
const MAX_POWERUPS = 32;

const MAX_EXPLOSIONS = 40;
const MAX_PARTICLES = 240;

const MAX_GATES = 8;
const MAX_CRYSTALS = 24;
const TRACK_RAIL_PAIRS = 6;
const RACE_CHECKPOINTS = 12;
const RACE_SEGMENT_LEN = 100;

const EXPLORER_LOCATIONS = [
  'XYLAR RING RIFT',
  'CRYO MOON SPIRE',
  'BIOLUME TRENCH',
] as const;

const BOSS_FAN_VX = [-10, -5, 0, 5, 10] as const;
const BOSS_TWIN_OX = [-3.8, 3.8] as const;

const COLOR_LASER = new THREE.Color('#00f0ff');
const COLOR_DUAL_LASER = new THREE.Color('#38bdf8');
const COLOR_PLASMA = new THREE.Color('#4ade80');
const COLOR_BLASTER_CENTER = new THREE.Color('#c084fc');
const COLOR_BLASTER_SIDE = new THREE.Color('#a855f7');
const COLOR_ENEMY_BOLT = new THREE.Color('#ff4d4d');
const COLOR_INTERCEPTOR_BOLT = new THREE.Color('#c084fc');
const COLOR_BOSS_ORB_RED = new THREE.Color('#ff3b00');
const COLOR_BOSS_ORB_PURPLE = new THREE.Color('#a855f7');
const COLOR_BOSS_ORB_GOLD = new THREE.Color('#facc15');
const COLOR_WHITE = new THREE.Color('#ffffff');

const COLOR_POWERUP_ENERGY = new THREE.Color('#00f0ff');
const COLOR_POWERUP_HEALTH = new THREE.Color('#10b981');
const COLOR_POWERUP_SHIELD = new THREE.Color('#a855f7');
const COLOR_POWERUP_OVERDRIVE = new THREE.Color('#ff6b00');

const COLOR_EX_ORANGE = new THREE.Color('#ff6b00');
const COLOR_EX_RED = new THREE.Color('#ff3b00');
const COLOR_EX_CRIMSON = new THREE.Color('#ef4444');
const COLOR_EX_PURPLE = new THREE.Color('#a855f7');
const COLOR_EX_PLASMA = new THREE.Color('#4ade80');
const COLOR_EX_CYAN = new THREE.Color('#00f0ff');
const COLOR_EX_AMBER = new THREE.Color('#fb923c');

const COLOR_GATE_RACE = new THREE.Color('#facc15');
const COLOR_GATE_NEXT = new THREE.Color('#00f0ff');
const COLOR_GATE_SURVEY = new THREE.Color('#10b981');
const COLOR_CRYSTAL_EMERALD = new THREE.Color('#34d399');
const COLOR_CRYSTAL_NEBULA = new THREE.Color('#c084fc');

interface ProjectileSlot {
  fromPlayer: boolean;
  isOrb: boolean;
  weapon: WeaponType | 'enemy_bolt' | 'boss_orb';
  x: number;
  y: number;
  z: number;
  prevX: number;
  prevY: number;
  prevZ: number;
  vx: number;
  vz: number;
  damage: number;
  radius: number;
  color: THREE.Color;
}

interface EnemySlot {
  id: number;
  type: EnemyType;
  slotIndex: number;
  x: number;
  y: number;
  z: number;
  prevX: number;
  prevY: number;
  prevZ: number;
  vx: number;
  vz: number;
  hp: number;
  maxHp: number;
  radius: number;
  fireTimer: number;
  phaseOffset: number;
  hitFlashTimer: number;
  bossPattern: number;
}

interface ObstacleSlot {
  type: ObstacleType;
  category: AsteroidCategory;
  variant: 0 | 1 | 2;
  bucket: number;
  x: number;
  y: number;
  z: number;
  prevX: number;
  prevY: number;
  prevZ: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  prevRx: number;
  prevRy: number;
  prevRz: number;
  spinX: number;
  spinY: number;
  spinZ: number;
  sx: number;
  sy: number;
  sz: number;
  hp: number;
  radius: number;
  halfWidth: number;
}

interface RockFragmentSlot {
  x: number;
  y: number;
  z: number;
  prevX: number;
  prevY: number;
  prevZ: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  prevRx: number;
  prevRy: number;
  prevRz: number;
  spinX: number;
  spinY: number;
  spinZ: number;
  sx: number;
  sy: number;
  sz: number;
  age: number;
  prevAge: number;
  maxAge: number;
}

interface CollectibleSlot {
  type: CollectibleType;
  x: number;
  y: number;
  z: number;
  prevX: number;
  prevY: number;
  prevZ: number;
  vz: number;
  rotY: number;
  prevRotY: number;
}

interface ExplosionSlot {
  x: number;
  y: number;
  z: number;
  age: number;
  prevAge: number;
  maxAge: number;
  scale: number;
  color: THREE.Color;
}

interface ParticleSlot {
  x: number;
  y: number;
  z: number;
  prevX: number;
  prevY: number;
  prevZ: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  prevAge: number;
  maxAge: number;
  size: number;
  color: THREE.Color;
}

interface GateSlot {
  x: number;
  z: number;
  prevZ: number;
  vz: number;
  kind: 'survey' | 'race';
  color: THREE.Color;
  passed: boolean;
  index: number;
}

interface CrystalSlot {
  x: number;
  z: number;
  prevZ: number;
  vz: number;
  rotY: number;
  prevRotY: number;
  color: THREE.Color;
}

interface SpawnItem {
  kind: 'enemy' | 'obstacle';
  subType: EnemyType | ObstacleType;
}

const ENEMY_STATS: Record<
  EnemyType,
  { hpMulLevel: number; baseHp: number; radius: number; baseVz: number; vzMulLevel: number }
> = {
  fighter: { baseHp: 40, hpMulLevel: 6, radius: 1.35, baseVz: 11, vzMulLevel: 1.0 },
  interceptor: { baseHp: 64, hpMulLevel: 10, radius: 1.5, baseVz: 13, vzMulLevel: 1.1 },
  heavy: { baseHp: 170, hpMulLevel: 20, radius: 2.3, baseVz: 6.5, vzMulLevel: 0 },
  boss: { baseHp: 1850, hpMulLevel: 0, radius: 5.2, baseVz: 9, vzMulLevel: 0 },
};

const PARTICLE_BUDGET_BY_QUALITY: Record<GraphicsQuality, number> = {
  low: 5,
  medium: 9,
  high: 14,
};

function createProjectilePool(): ProjectileSlot[] {
  const arr: ProjectileSlot[] = new Array(MAX_PROJECTILES);
  for (let i = 0; i < MAX_PROJECTILES; i++) {
    arr[i] = {
      fromPlayer: true,
      isOrb: false,
      weapon: 'laser',
      x: 0,
      y: 0,
      z: 0,
      prevX: 0,
      prevY: 0,
      prevZ: 0,
      vx: 0,
      vz: 0,
      damage: 0,
      radius: 0.3,
      color: COLOR_LASER,
    };
  }
  return arr;
}

function createEnemyPool(): EnemySlot[] {
  const arr: EnemySlot[] = new Array(MAX_ENEMIES);
  for (let i = 0; i < MAX_ENEMIES; i++) {
    arr[i] = {
      id: 0,
      type: 'fighter',
      slotIndex: -1,
      x: 0,
      y: 0,
      z: 0,
      prevX: 0,
      prevY: 0,
      prevZ: 0,
      vx: 0,
      vz: 0,
      hp: 0,
      maxHp: 1,
      radius: 1,
      fireTimer: 1,
      phaseOffset: 0,
      hitFlashTimer: 0,
      bossPattern: 0,
    };
  }
  return arr;
}

function createObstaclePool(): ObstacleSlot[] {
  const arr: ObstacleSlot[] = new Array(MAX_OBSTACLES);
  for (let i = 0; i < MAX_OBSTACLES; i++) {
    arr[i] = {
      type: 'asteroid',
      category: 'medium_asteroid',
      variant: 0,
      bucket: 3,
      x: 0,
      y: 0,
      z: 0,
      prevX: 0,
      prevY: 0,
      prevZ: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      prevRx: 0,
      prevRy: 0,
      prevRz: 0,
      spinX: 0.9,
      spinY: 1.2,
      spinZ: 0.5,
      sx: 1,
      sy: 1,
      sz: 1,
      hp: 0,
      radius: 1,
      halfWidth: 1,
    };
  }
  return arr;
}

function createRockFragmentPool(): RockFragmentSlot[] {
  const arr: RockFragmentSlot[] = new Array(MAX_ROCK_FRAGMENTS);
  for (let i = 0; i < MAX_ROCK_FRAGMENTS; i++) {
    arr[i] = {
      x: 0,
      y: 0,
      z: 0,
      prevX: 0,
      prevY: 0,
      prevZ: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      prevRx: 0,
      prevRy: 0,
      prevRz: 0,
      spinX: 0,
      spinY: 0,
      spinZ: 0,
      sx: 1,
      sy: 1,
      sz: 1,
      age: 0,
      prevAge: 0,
      maxAge: 0.9,
    };
  }
  return arr;
}

function createCollectiblePool(): CollectibleSlot[] {
  const arr: CollectibleSlot[] = new Array(MAX_COLLECTIBLES);
  for (let i = 0; i < MAX_COLLECTIBLES; i++) {
    arr[i] = {
      type: 'coin',
      x: 0,
      y: 0,
      z: 0,
      prevX: 0,
      prevY: 0,
      prevZ: 0,
      vz: 11,
      rotY: 0,
      prevRotY: 0,
    };
  }
  return arr;
}

function createExplosionPool(): ExplosionSlot[] {
  const arr: ExplosionSlot[] = new Array(MAX_EXPLOSIONS);
  for (let i = 0; i < MAX_EXPLOSIONS; i++) {
    arr[i] = {
      x: 0,
      y: 0,
      z: 0,
      age: 0,
      prevAge: 0,
      maxAge: 0.48,
      scale: 1,
      color: COLOR_EX_ORANGE,
    };
  }
  return arr;
}

function createParticlePool(): ParticleSlot[] {
  const arr: ParticleSlot[] = new Array(MAX_PARTICLES);
  for (let i = 0; i < MAX_PARTICLES; i++) {
    arr[i] = {
      x: 0,
      y: 0,
      z: 0,
      prevX: 0,
      prevY: 0,
      prevZ: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      age: 0,
      prevAge: 0,
      maxAge: 0.45,
      size: 1,
      color: COLOR_EX_ORANGE,
    };
  }
  return arr;
}

function createGatePool(): GateSlot[] {
  const arr: GateSlot[] = new Array(MAX_GATES);
  for (let i = 0; i < MAX_GATES; i++) {
    arr[i] = {
      x: 0,
      z: 0,
      prevZ: 0,
      vz: 18,
      kind: 'survey',
      color: COLOR_GATE_SURVEY,
      passed: false,
      index: 0,
    };
  }
  return arr;
}

function createCrystalPool(): CrystalSlot[] {
  const arr: CrystalSlot[] = new Array(MAX_CRYSTALS);
  for (let i = 0; i < MAX_CRYSTALS; i++) {
    arr[i] = {
      x: 0,
      z: 0,
      prevZ: 0,
      vz: 14,
      rotY: 0,
      prevRotY: 0,
      color: COLOR_CRYSTAL_EMERALD,
    };
  }
  return arr;
}

function createFreeSlotStacks(): Record<EnemyType, { stack: Int16Array; top: number }> {
  const make = (cap: number) => {
    const stack = new Int16Array(cap);
    for (let i = 0; i < cap; i++) stack[i] = cap - 1 - i;
    return { stack, top: cap };
  };
  return {
    fighter: make(ENEMY_POOL_CAPS.fighter),
    interceptor: make(ENEMY_POOL_CAPS.interceptor),
    heavy: make(ENEMY_POOL_CAPS.heavy),
    boss: make(ENEMY_POOL_CAPS.boss),
  };
}

export const GameScene: React.FC = () => {
  const { camera, gl, scene } = useThree();

  const playPhase = useGameStore((s) => s.playPhase);
  const setPlayPhase = useGameStore((s) => s.setPlayPhase);
  const selectedModeId = useGameStore((s) => s.selectedModeId);
  const upgrades = useGameStore((s) => s.upgrades);
  const effectiveQuality = useGameStore((s) => s.effectiveQuality);
  const runNonce = useGameStore((s) => s.runNonce);
  const activeRocketId = useGameStore((s) => s.activeRocketId);
  const savedRockets = useGameStore((s) => s.savedRockets);
  const getActiveRocket = useGameStore((s) => s.getActiveRocket);

  const activeRocket = useMemo(
    () => getActiveRocket(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeRocketId, savedRockets, getActiveRocket]
  );

  const mode = useMemo(() => getGameModeById(selectedModeId), [selectedModeId]);
  const rocketStats = useMemo(() => computeRocketStats(activeRocket), [activeRocket]);

  const togglePause = useCallback(() => {
    const current = useGameStore.getState().playPhase;
    if (current === 'active') setPlayPhase('paused');
    else if (current === 'paused') setPlayPhase('active');
  }, [setPlayPhase]);

  const controlsRef = usePlayerControls(playPhase === 'active', togglePause);
  const [boostingView, setBoostingView] = useState(false);

  const playerGroupRef = useRef<THREE.Group>(null);
  const playerPosRef = useRef(new THREE.Vector3(0, 0, 2));
  const cockpitTelemetryRef = useRef<CockpitTelemetry>({
    pitch: 0,
    roll: 0,
    boosting: false,
    throttle: 0.7,
    healthRatio: 1,
    overdrive: false,
  });
  const speedMultiplierRef = useRef(1.1);
  const stationHealthRatioRef = useRef(1);

  // Core InstancedMesh refs
  const projOrbMeshRef = useRef<THREE.InstancedMesh>(null);
  const projBoltMeshRef = useRef<THREE.InstancedMesh>(null);
  const asteroidMeshRefs = useRef<(THREE.InstancedMesh | null)[]>(
    new Array(ASTEROID_BUCKET_COUNT).fill(null)
  );
  const rockFragmentMeshRef = useRef<THREE.InstancedMesh>(null);
  const meteorCoreMeshRef = useRef<THREE.InstancedMesh>(null);
  const meteorTailMeshRef = useRef<THREE.InstancedMesh>(null);
  const debrisPlateMeshRef = useRef<THREE.InstancedMesh>(null);
  const debrisRodMeshRef = useRef<THREE.InstancedMesh>(null);
  const barrierPylonMeshRef = useRef<THREE.InstancedMesh>(null);
  const barrierFieldMeshRef = useRef<THREE.InstancedMesh>(null);
  const barrierBeamMeshRef = useRef<THREE.InstancedMesh>(null);
  const coinMeshRef = useRef<THREE.InstancedMesh>(null);
  const powerupMeshRef = useRef<THREE.InstancedMesh>(null);
  const powerupHaloMeshRef = useRef<THREE.InstancedMesh>(null);
  const explosionCoreMeshRef = useRef<THREE.InstancedMesh>(null);
  const explosionRingMeshRef = useRef<THREE.InstancedMesh>(null);
  const particleMeshRef = useRef<THREE.InstancedMesh>(null);

  // Mode-specific InstancedMesh refs (only mounted in modes that use them)
  const gateRingMeshRef = useRef<THREE.InstancedMesh>(null);
  const gateCoreMeshRef = useRef<THREE.InstancedMesh>(null);
  const crystalMeshRef = useRef<THREE.InstancedMesh>(null);
  const trackRailMeshRef = useRef<THREE.InstancedMesh>(null);

  const instRes = useMemo(() => createGameplayInstancedResources(), []);
  const enemyPoolRes = useMemo(() => createEnemyPoolResources(), []);

  const usesModeSpecial =
    mode.id === 'planet_explorer' ||
    mode.id === 'nebula_adventure' ||
    mode.id === 'space_racing';

  const modeRes = useMemo(
    () => (usesModeSpecial ? createModeSpecialResources() : null),
    [usesModeSpecial]
  );

  const scratch = useMemo(
    () => ({
      dummy: new THREE.Object3D(),
      camTarget: new THREE.Vector3(),
      camLook: new THREE.Vector3(),
      camLookCur: new THREE.Vector3(0, 0.4, -18),
      boostPull: 0,
      camRoll: 0,
      radarBlips: [] as RadarBlip[],
      asteroidBucketCounts: new Int16Array(ASTEROID_BUCKET_COUNT),
    }),
    []
  );

  // GPU resource disposal
  useEffect(() => {
    return () => {
      disposeGameplayInstancedResources(instRes);
      disposeEnemyPoolResources(enemyPoolRes);
    };
  }, [instRes, enemyPoolRes]);

  useEffect(() => {
    return () => {
      if (modeRes) disposeModeSpecialResources(modeRes);
    };
  }, [modeRes]);

  // Pre-warm shaders & instanceColor buffers
  useEffect(() => {
    const colorMeshes = [
      projOrbMeshRef.current,
      projBoltMeshRef.current,
      powerupMeshRef.current,
      powerupHaloMeshRef.current,
      explosionCoreMeshRef.current,
      particleMeshRef.current,
      gateRingMeshRef.current,
      gateCoreMeshRef.current,
      crystalMeshRef.current,
    ];
    scratch.dummy.position.set(0, -9999, 0);
    scratch.dummy.scale.setScalar(0);
    scratch.dummy.updateMatrix();

    for (let i = 0; i < colorMeshes.length; i++) {
      const m = colorMeshes[i];
      if (!m) continue;
      m.setMatrixAt(0, scratch.dummy.matrix);
      m.setColorAt(0, COLOR_WHITE);
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.count = 1;
    }

    const otherMeshes: (THREE.InstancedMesh | null)[] = [
      ...asteroidMeshRefs.current,
      rockFragmentMeshRef.current,
      meteorCoreMeshRef.current,
      meteorTailMeshRef.current,
      debrisPlateMeshRef.current,
      debrisRodMeshRef.current,
      barrierPylonMeshRef.current,
      barrierFieldMeshRef.current,
      barrierBeamMeshRef.current,
      coinMeshRef.current,
      explosionRingMeshRef.current,
      trackRailMeshRef.current,
    ];
    for (let i = 0; i < otherMeshes.length; i++) {
      const m = otherMeshes[i];
      if (!m) continue;
      m.setMatrixAt(0, scratch.dummy.matrix);
      m.instanceMatrix.needsUpdate = true;
      m.count = 1;
    }

    const types: EnemyType[] = ['fighter', 'interceptor', 'heavy', 'boss'];
    for (let i = 0; i < types.length; i++) {
      const slot = enemyPoolRes.slotsByType[types[i]][0];
      slot.root.position.set(0, -9999, 0);
      slot.root.visible = true;
    }

    gl.compile(scene, camera);

    for (let i = 0; i < types.length; i++) {
      enemyPoolRes.slotsByType[types[i]][0].root.visible = false;
    }
    for (let i = 0; i < colorMeshes.length; i++) {
      if (colorMeshes[i]) colorMeshes[i]!.count = 0;
    }
    for (let i = 0; i < otherMeshes.length; i++) {
      if (otherMeshes[i]) otherMeshes[i]!.count = 0;
    }
  }, [gl, scene, camera, enemyPoolRes, modeRes, scratch]);

  const simRef = useRef({
    nextId: 1,
    accumulator: 0,
    simTime: 0,
    px: 0,
    py: 0,
    pz: 2,
    prevPx: 0,
    prevPy: 0,
    prevPz: 2,
    pvx: 0,
    pvz: 0,
    roll: 0,
    pitch: 0,
    prevRoll: 0,
    prevPitch: 0,
    health: 120,
    maxHealth: 120,
    shield: 60,
    maxShield: 60,
    shieldRegenDelay: 0,
    energy: 100,
    maxEnergy: 100,
    score: 0,
    sessionCoins: 0,
    enemiesDestroyed: 0,
    obstaclesDestroyed: 0,
    stationHealth: 100,
    stationMaxHealth: 100,
    overdriveTime: 0,
    fireCooldown: 0,
    shakeIntensity: 0,
    boosting: false,
    wasBoosting: false,
    lastViewBoosting: false,
    waveIndex: 0,
    spawnQueue: [] as SpawnItem[],
    spawnQueueIdx: 0,
    spawnTimer: 1.0,
    waveClearDelay: 0,
    bannerTimer: 2.6,
    bannerText: mode.title as string | null,
    finished: false,
    hudSyncTimer: 0,
    // Mode-specific simulation fields
    survivalTime: 0,
    crystalsCollected: 0,
    locationsDiscovered: 0,
    gateSpawnTimer: 3.5,
    crystalSpawnTimer: 1.4,
    bossPhase: 1,
    // Space racing state
    raceTime: 0,
    playerTrackDist: 0,
    raceSpeed: 76,
    raceBoostBurst: 0,
    nextCheckpoint: 1,
    racerDist: [12, 6, -4],
    racerX: [-6, 6, -11],
    racerTargetX: [-6, 6, -11],
    racerBaseSpeed: [81, 78, 75],
    // Pools
    projectiles: createProjectilePool(),
    projectileCount: 0,
    enemies: createEnemyPool(),
    enemyCount: 0,
    freeEnemySlots: createFreeSlotStacks(),
    obstacles: createObstaclePool(),
    obstacleCount: 0,
    rockFragments: createRockFragmentPool(),
    rockFragmentCount: 0,
    collectibles: createCollectiblePool(),
    collectibleCount: 0,
    explosions: createExplosionPool(),
    explosionCount: 0,
    particles: createParticlePool(),
    particleCount: 0,
    gates: createGatePool(),
    gateCount: 0,
    crystals: createCrystalPool(),
    crystalCount: 0,
  });

  // Reset simulation cleanly on new run / mode change
  useEffect(() => {
    const maxHealth = 120 + upgrades.maxHealth * 30;
    const maxShield = 60 + upgrades.shieldStrength * 25;
    const maxEnergy = 100 + upgrades.energyCapacity * 20;

    const buildQueue = (waveIdx: number): SpawnItem[] => {
      const wave = mode.waves[waveIdx];
      if (!wave) return [];
      const list: SpawnItem[] = [];
      for (let i = 0; i < wave.enemies.length; i++) {
        const e = wave.enemies[i];
        for (let k = 0; k < e.count; k++) list.push({ kind: 'enemy', subType: e.type });
      }
      for (let i = 0; i < wave.obstacles.length; i++) {
        const o = wave.obstacles[i];
        for (let k = 0; k < o.count; k++) list.push({ kind: 'obstacle', subType: o.type });
      }
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = list[i];
        list[i] = list[j];
        list[j] = tmp;
      }
      return list;
    };

    const sim = simRef.current;
    sim.nextId = 1;
    sim.accumulator = 0;
    sim.simTime = 0;
    sim.px = 0;
    sim.py = 0;
    sim.pz = 2;
    sim.prevPx = 0;
    sim.prevPy = 0;
    sim.prevPz = 2;
    sim.pvx = 0;
    sim.pvz = 0;
    sim.roll = 0;
    sim.pitch = 0;
    sim.prevRoll = 0;
    sim.prevPitch = 0;
    sim.health = maxHealth;
    sim.maxHealth = maxHealth;
    sim.shield = maxShield;
    sim.maxShield = maxShield;
    sim.shieldRegenDelay = 0;
    sim.energy = maxEnergy;
    sim.maxEnergy = maxEnergy;
    sim.score = 0;
    sim.sessionCoins = 0;
    sim.enemiesDestroyed = 0;
    sim.obstaclesDestroyed = 0;
    sim.stationHealth = 100;
    sim.stationMaxHealth = 100;
    sim.overdriveTime = 0;
    sim.fireCooldown = 0;
    sim.shakeIntensity = 0;
    sim.boosting = false;
    sim.wasBoosting = false;
    sim.lastViewBoosting = false;
    sim.waveIndex = 0;
    sim.spawnQueue = buildQueue(0);
    sim.spawnQueueIdx = 0;
    sim.spawnTimer = mode.id === 'boss_battle' ? 0.3 : 1.1;
    sim.waveClearDelay = 0;
    sim.bannerTimer = 2.6;
    sim.bannerText = `${mode.title}: ${mode.subtitle.toUpperCase()}`;
    sim.finished = false;
    sim.hudSyncTimer = 0;

    // Mode-specific resets
    sim.survivalTime = 0;
    sim.crystalsCollected = 0;
    sim.locationsDiscovered = 0;
    sim.gateSpawnTimer = 2.2;
    sim.crystalSpawnTimer = 1.0;
    sim.bossPhase = 1;
    sim.raceTime = 0;
    sim.playerTrackDist = 0;
    sim.raceSpeed = 76;
    sim.raceBoostBurst = 0;
    sim.nextCheckpoint = 1;
    sim.racerDist = [14, 7, -3];
    sim.racerX = [-7, 7, -12];
    sim.racerTargetX = [-7, 7, -12];
    sim.racerBaseSpeed = [80, 77, 74];

    // Clear pools
    sim.projectileCount = 0;
    sim.enemyCount = 0;
    sim.obstacleCount = 0;
    sim.rockFragmentCount = 0;
    sim.collectibleCount = 0;
    sim.explosionCount = 0;
    sim.particleCount = 0;
    sim.gateCount = 0;
    sim.crystalCount = 0;

    // Pre-populate Space Racing checkpoint gates ahead on the track
    if (mode.id === 'space_racing') {
      for (let g = 1; g <= 4; g++) {
        if (sim.gateCount < MAX_GATES) {
          const gate = sim.gates[sim.gateCount++];
          gate.index = g;
          gate.x = Math.sin(g * 1.15) * 11;
          gate.z = sim.pz - g * RACE_SEGMENT_LEN;
          gate.prevZ = gate.z;
          gate.vz = sim.raceSpeed;
          gate.kind = 'race';
          gate.color = g === 1 ? COLOR_GATE_NEXT : COLOR_GATE_RACE;
          gate.passed = false;
        }
      }
    }

    const types: EnemyType[] = ['fighter', 'interceptor', 'heavy', 'boss'];
    for (let t = 0; t < types.length; t++) {
      const et = types[t];
      const cap = ENEMY_POOL_CAPS[et];
      const free = sim.freeEnemySlots[et];
      free.top = cap;
      const slots = enemyPoolRes.slotsByType[et];
      for (let i = 0; i < cap; i++) {
        free.stack[i] = cap - 1 - i;
        slots[i].root.visible = false;
        slots[i].hullMesh.material = slots[i].normalMat;
      }
    }

    if (modeRes) {
      for (let i = 0; i < modeRes.racers.length; i++) {
        modeRes.racers[i].root.visible = mode.id === 'space_racing';
      }
    }

    // Reset level camera orientation cleanly
    camera.rotation.set(0, 0, 0);
    playerPosRef.current.set(0, 0, 2);
    scratch.boostPull = 0;
    scratch.camRoll = 0;
    if (mode.firstPerson) {
      camera.position.set(0, 0.56, 1.45);
      scratch.camLookCur.set(0, 0.35, -36);
      camera.lookAt(scratch.camLookCur);
    } else {
      camera.position.set(0, 6.2, 15.2);
      scratch.camLookCur.set(0, 0.4, -16);
      camera.lookAt(scratch.camLookCur);
    }

    speedMultiplierRef.current = 1.1;
    stationHealthRatioRef.current = 1;
    setBoostingView(false);

    if (playerGroupRef.current) {
      playerGroupRef.current.position.set(0, 0, 2);
      playerGroupRef.current.rotation.set(0, 0, 0);
    }
  }, [runNonce, mode, upgrades, enemyPoolRes, modeRes, camera]);

  // Engine & music lifecycle
  useEffect(() => {
    if (playPhase === 'active') {
      AudioManager.startEngine();
      AudioManager.startMusic();
    } else {
      AudioManager.stopEngine();
    }
    return () => {
      AudioManager.stopEngine();
    };
  }, [playPhase]);

  useFrame((_, delta) => {
    const sim = simRef.current;

    // Position camera nicely behind/inside craft during briefing preview too
    if (playPhase === 'briefing') {
      if (mode.firstPerson) {
        camera.position.set(0, 0.55, 1.45);
        camera.lookAt(0, 0.35, -36);
      } else {
        camera.position.set(0, 5.4, 13.8);
        camera.lookAt(0, 0.4, -16);
      }
      return;
    }

    if (playPhase !== 'active' || sim.finished) return;

    const frameDt = Math.min(delta, MAX_FRAME_DT);
    const input = controlsRef.current;
    const store = useGameStore.getState();

    const spawnProjectile = (
      fromPlayer: boolean,
      isOrb: boolean,
      weapon: WeaponType | 'enemy_bolt' | 'boss_orb',
      x: number,
      y: number,
      z: number,
      vx: number,
      vz: number,
      damage: number,
      radius: number,
      color: THREE.Color
    ) => {
      if (sim.projectileCount >= MAX_PROJECTILES) return;
      const slot = sim.projectiles[sim.projectileCount++];
      slot.fromPlayer = fromPlayer;
      slot.isOrb = isOrb;
      slot.weapon = weapon;
      slot.x = x;
      slot.y = y;
      slot.z = z;
      slot.prevX = x;
      slot.prevY = y;
      slot.prevZ = z;
      slot.vx = vx;
      slot.vz = vz;
      slot.damage = damage;
      slot.radius = radius;
      slot.color = color;
    };

    const spawnParticles = (x: number, y: number, z: number, color: THREE.Color, scale: number) => {
      const budget = PARTICLE_BUDGET_BY_QUALITY[effectiveQuality];
      for (let k = 0; k < budget; k++) {
        if (sim.particleCount >= MAX_PARTICLES) break;
        const pt = sim.particles[sim.particleCount++];
        const angle = Math.random() * Math.PI * 2;
        const elev = (Math.random() - 0.5) * 2.0;
        const speed = (6 + Math.random() * 14) * Math.min(2.2, Math.max(0.7, scale));
        pt.x = x;
        pt.y = y;
        pt.z = z;
        pt.prevX = x;
        pt.prevY = y;
        pt.prevZ = z;
        pt.vx = Math.cos(angle) * speed;
        pt.vy = elev * speed * 0.65;
        pt.vz = Math.sin(angle) * speed;
        pt.age = 0;
        pt.prevAge = 0;
        pt.maxAge = 0.28 + Math.random() * 0.28;
        pt.size = (0.55 + Math.random() * 0.85) * Math.min(2.2, Math.max(0.65, scale));
        pt.color = color;
      }
    };

    const addExplosion = (x: number, y: number, z: number, color: THREE.Color, scale = 1) => {
      if (sim.explosionCount < MAX_EXPLOSIONS) {
        const ex = sim.explosions[sim.explosionCount++];
        ex.x = x;
        ex.y = y;
        ex.z = z;
        ex.age = 0;
        ex.prevAge = 0;
        ex.maxAge = 0.48;
        ex.scale = scale;
        ex.color = color;
      }
      spawnParticles(x, y, z, color, scale);
    };

    const spawnEnemy = (et: EnemyType, xPos?: number, zPos?: number) => {
      const free = sim.freeEnemySlots[et];
      if (sim.enemyCount >= MAX_ENEMIES || free.top <= 0) return;
      const slotIndex = free.stack[--free.top];
      const slot = enemyPoolRes.slotsByType[et][slotIndex];
      const st = ENEMY_STATS[et];
      const hp = st.baseHp + st.hpMulLevel * 2;
      const vz = st.baseVz + st.vzMulLevel * 1.5;
      const x = xPos ?? (et === 'boss' ? 0 : (Math.random() - 0.5) * 28);
      const z = zPos ?? (et === 'boss' ? -82 : -92);

      const e = sim.enemies[sim.enemyCount++];
      e.id = sim.nextId++;
      e.type = et;
      e.slotIndex = slotIndex;
      e.x = x;
      e.y = 0;
      e.z = z;
      e.prevX = x;
      e.prevY = 0;
      e.prevZ = z;
      e.vx = et === 'boss' ? 7.5 : (Math.random() - 0.5) * 5;
      e.vz = vz;
      e.hp = hp;
      e.maxHp = hp;
      e.radius = st.radius;
      e.fireTimer = et === 'boss' ? 1.4 : 1.1 + Math.random() * 1.3;
      e.phaseOffset = Math.random() * Math.PI * 2;
      e.hitFlashTimer = 0;
      e.bossPattern = 0;

      slot.root.position.set(x, 0, z);
      slot.root.rotation.set(0, 0, 0);
      slot.hullMesh.material = slot.normalMat;
      slot.root.visible = true;
    };

    const spawnRockFragments = (
      x: number,
      y: number,
      z: number,
      baseScale: number,
      forwardVz: number
    ) => {
      const count = 4 + Math.floor(Math.random() * 5);
      for (let k = 0; k < count; k++) {
        if (sim.rockFragmentCount >= MAX_ROCK_FRAGMENTS) break;
        const frag = sim.rockFragments[sim.rockFragmentCount++];
        const angle = Math.random() * Math.PI * 2;
        const speed = (5.5 + Math.random() * 11) * Math.min(1.8, Math.max(0.75, baseScale));
        const elev = (Math.random() - 0.4) * 2.0;
        frag.x = x + (Math.random() - 0.5) * 0.7;
        frag.y = y + (Math.random() - 0.5) * 0.5;
        frag.z = z + (Math.random() - 0.5) * 0.7;
        frag.prevX = frag.x;
        frag.prevY = frag.y;
        frag.prevZ = frag.z;
        frag.vx = Math.cos(angle) * speed;
        frag.vy = elev * speed * 0.55;
        frag.vz = Math.sin(angle) * speed * 0.65 + forwardVz;
        frag.rx = Math.random() * Math.PI * 2;
        frag.ry = Math.random() * Math.PI * 2;
        frag.rz = Math.random() * Math.PI * 2;
        frag.prevRx = frag.rx;
        frag.prevRy = frag.ry;
        frag.prevRz = frag.rz;
        frag.spinX = (Math.random() - 0.5) * 10;
        frag.spinY = (Math.random() - 0.5) * 10;
        frag.spinZ = (Math.random() - 0.5) * 10;
        const s = (0.38 + Math.random() * 0.52) * Math.min(1.6, Math.max(0.65, baseScale));
        frag.sx = s * (0.75 + Math.random() * 0.55);
        frag.sy = s * (0.65 + Math.random() * 0.55);
        frag.sz = s * (0.75 + Math.random() * 0.55);
        frag.age = 0;
        frag.prevAge = 0;
        frag.maxAge = 0.72 + Math.random() * 0.48;
      }
    };

    const spawnObstacle = (ot: ObstacleType) => {
      if (sim.obstacleCount >= MAX_OBSTACLES) return;
      const x = (Math.random() - 0.5) * 29;
      const z = -95;
      const rx = Math.random() * Math.PI * 2;
      const ry = Math.random() * Math.PI * 2;
      const rz = Math.random() * Math.PI * 2;

      const o = sim.obstacles[sim.obstacleCount++];
      o.type = ot;
      o.x = x;
      o.z = z;
      o.prevX = x;
      o.prevZ = z;
      const stormBoost = mode.id === 'asteroid_survival' ? 1 + sim.survivalTime * 0.012 : 1;

      if (ot === 'asteroid') {
        const category = pickRandomAsteroidCategory();
        const variant = (Math.floor(Math.random() * ASTEROID_VARIANTS_PER_CATEGORY) as 0 | 1 | 2);
        const catIdx = ASTEROID_CATEGORIES.indexOf(category);
        const cfg = ASTEROID_CATEGORY_CONFIGS[category];
        const baseScale = 0.86 + Math.random() * 0.34;
        const sx = baseScale * (0.82 + Math.random() * 0.38);
        const sy = baseScale * (0.78 + Math.random() * 0.38);
        const sz = baseScale * (0.82 + Math.random() * 0.38);
        const avgScale = (sx + sy + sz) / 3;
        const tumbleMul = category === 'large_asteroid' ? 0.55 : category === 'small_meteorite' ? 1.55 : 1.0;

        o.category = category;
        o.variant = variant;
        o.bucket = catIdx * ASTEROID_VARIANTS_PER_CATEGORY + variant;
        o.y = (Math.random() - 0.5) * 1.4;
        o.prevY = o.y;
        o.vx = (Math.random() - 0.5) * 4.2;
        o.vy = (Math.random() - 0.5) * 1.2;
        o.vz = (14.5 + Math.random() * 5.5) * stormBoost;
        o.rx = rx;
        o.ry = ry;
        o.rz = rz;
        o.prevRx = rx;
        o.prevRy = ry;
        o.prevRz = rz;
        o.spinX = (Math.random() - 0.5) * 2.2 * tumbleMul;
        o.spinY = (Math.random() - 0.5) * 2.4 * tumbleMul;
        o.spinZ = (Math.random() - 0.5) * 2.0 * tumbleMul;
        o.sx = sx;
        o.sy = sy;
        o.sz = sz;
        o.hp = Math.round(40 * cfg.hpMultiplier);
        o.radius = cfg.baseRadius * avgScale * 0.92;
        o.halfWidth = cfg.baseRadius * Math.max(sx, sz) * 0.92;
      } else if (ot === 'meteorite') {
        const baseScale = 0.88 + Math.random() * 0.38;
        o.category = 'small_meteorite';
        o.variant = 1;
        o.bucket = 1;
        o.y = (Math.random() - 0.5) * 1.0;
        o.prevY = o.y;
        o.vx = (Math.random() - 0.5) * 10;
        o.vy = (Math.random() - 0.5) * 1.4;
        o.vz = 24 * stormBoost;
        o.rx = rx;
        o.ry = ry;
        o.rz = rz;
        o.prevRx = rx;
        o.prevRy = ry;
        o.prevRz = rz;
        o.spinX = (Math.random() - 0.5) * 3.0;
        o.spinY = (Math.random() - 0.5) * 3.2;
        o.spinZ = (Math.random() - 0.5) * 2.6;
        o.sx = baseScale * (0.85 + Math.random() * 0.32);
        o.sy = baseScale * (0.8 + Math.random() * 0.32);
        o.sz = baseScale * (0.85 + Math.random() * 0.32);
        o.hp = 48;
        o.radius = 1.45;
        o.halfWidth = 1.45;
      } else {
        o.category = 'medium_asteroid';
        o.variant = 0;
        o.bucket = 3;
        o.y = 0;
        o.prevY = 0;
        o.vx = 0;
        o.vy = 0;
        o.vz = (ot === 'barrier' ? 13 : 15 + Math.random() * 5) * stormBoost;
        o.rx = rx;
        o.ry = ry;
        o.rz = 0;
        o.prevRx = rx;
        o.prevRy = ry;
        o.prevRz = 0;
        o.spinX = 0.9;
        o.spinY = 1.2;
        o.spinZ = 0;
        o.sx = 1;
        o.sy = 1;
        o.sz = 1;
        o.hp = ot === 'barrier' ? 95 : 35;
        o.radius = ot === 'barrier' ? 1.3 : 1.45;
        o.halfWidth = ot === 'barrier' ? 3.2 : 1.45;
      }
    };

    const spawnDrop = (x: number, z: number, guaranteedCoin = false) => {
      if (sim.collectibleCount >= MAX_COLLECTIBLES) return;
      const r = Math.random();
      let type: CollectibleType;
      if (guaranteedCoin || r < 0.46) type = 'coin';
      else if (r < 0.64) type = 'energy';
      else if (r < 0.78) type = 'health';
      else if (r < 0.91) type = 'shield';
      else type = 'overdrive';

      const c = sim.collectibles[sim.collectibleCount++];
      c.type = type;
      c.x = x;
      c.y = 0;
      c.z = z;
      c.prevX = x;
      c.prevY = 0;
      c.prevZ = z;
      c.vz = 11;
      c.rotY = 0;
      c.prevRotY = 0;
    };

    const releaseEnemyAt = (idx: number) => {
      const e = sim.enemies[idx];
      if (e.slotIndex >= 0) {
        enemyPoolRes.slotsByType[e.type][e.slotIndex].root.visible = false;
        const free = sim.freeEnemySlots[e.type];
        free.stack[free.top++] = e.slotIndex;
        e.slotIndex = -1;
      }
      const lastIdx = --sim.enemyCount;
      if (idx !== lastIdx) {
        sim.enemies[idx] = sim.enemies[lastIdx];
        sim.enemies[lastIdx] = e;
      }
    };

    const releaseProjectileAt = (idx: number) => {
      const lastIdx = --sim.projectileCount;
      if (idx !== lastIdx) {
        const tmp = sim.projectiles[idx];
        sim.projectiles[idx] = sim.projectiles[lastIdx];
        sim.projectiles[lastIdx] = tmp;
      }
    };

    const releaseObstacleAt = (idx: number) => {
      const lastIdx = --sim.obstacleCount;
      if (idx !== lastIdx) {
        const tmp = sim.obstacles[idx];
        sim.obstacles[idx] = sim.obstacles[lastIdx];
        sim.obstacles[lastIdx] = tmp;
      }
    };

    const releaseRockFragmentAt = (idx: number) => {
      const lastIdx = --sim.rockFragmentCount;
      if (idx !== lastIdx) {
        const tmp = sim.rockFragments[idx];
        sim.rockFragments[idx] = sim.rockFragments[lastIdx];
        sim.rockFragments[lastIdx] = tmp;
      }
    };

    const releaseCollectibleAt = (idx: number) => {
      const lastIdx = --sim.collectibleCount;
      if (idx !== lastIdx) {
        const tmp = sim.collectibles[idx];
        sim.collectibles[idx] = sim.collectibles[lastIdx];
        sim.collectibles[lastIdx] = tmp;
      }
    };

    const releaseExplosionAt = (idx: number) => {
      const lastIdx = --sim.explosionCount;
      if (idx !== lastIdx) {
        const tmp = sim.explosions[idx];
        sim.explosions[idx] = sim.explosions[lastIdx];
        sim.explosions[lastIdx] = tmp;
      }
    };

    const releaseParticleAt = (idx: number) => {
      const lastIdx = --sim.particleCount;
      if (idx !== lastIdx) {
        const tmp = sim.particles[idx];
        sim.particles[idx] = sim.particles[lastIdx];
        sim.particles[lastIdx] = tmp;
      }
    };

    const releaseGateAt = (idx: number) => {
      const lastIdx = --sim.gateCount;
      if (idx !== lastIdx) {
        const tmp = sim.gates[idx];
        sim.gates[idx] = sim.gates[lastIdx];
        sim.gates[lastIdx] = tmp;
      }
    };

    const releaseCrystalAt = (idx: number) => {
      const lastIdx = --sim.crystalCount;
      if (idx !== lastIdx) {
        const tmp = sim.crystals[idx];
        sim.crystals[idx] = sim.crystals[lastIdx];
        sim.crystals[lastIdx] = tmp;
      }
    };

    const completeModeVictory = () => {
      if (sim.finished) return;
      sim.finished = true;
      store.triggerFlash('victory');
      store.recordModeVictory(mode.id, Math.round(sim.score), sim.sessionCoins);
    };

    const damagePlayer = (amount: number) => {
      AudioManager.playHit();
      sim.shieldRegenDelay = 3.2;
      sim.shakeIntensity = Math.min(1.6, sim.shakeIntensity + 0.75);
      if (sim.shield > 0) {
        const absorbed = Math.min(sim.shield, amount);
        sim.shield -= absorbed;
        const rem = amount - absorbed;
        sim.health = Math.max(0, sim.health - rem);
        store.triggerFlash(rem > 0 ? 'damage' : 'shield');
      } else {
        sim.health = Math.max(0, sim.health - amount);
        store.triggerFlash('damage');
      }

      if (sim.health <= 0 && !sim.finished) {
        sim.finished = true;
        AudioManager.playExplosion(true);
        addExplosion(sim.px, sim.py, sim.pz, COLOR_EX_ORANGE, 2.4);
        store.recordGameOver(Math.round(sim.score), sim.sessionCoins);
      }
    };

    const destroyEnemy = (e: EnemySlot, idx: number) => {
      const isLarge = e.type === 'heavy' || e.type === 'boss';
      AudioManager.playExplosion(isLarge);
      const exColor =
        e.type === 'boss' ? COLOR_EX_RED : e.type === 'interceptor' ? COLOR_EX_PURPLE : COLOR_EX_ORANGE;
      const exScale = e.type === 'boss' ? 4.5 : e.type === 'heavy' ? 1.8 : 1.15;
      addExplosion(e.x, e.y, e.z, exColor, exScale);
      if (isLarge) sim.shakeIntensity = Math.min(2.0, sim.shakeIntensity + 0.9);
      const pts = e.type === 'boss' ? 2500 : e.type === 'heavy' ? 320 : e.type === 'interceptor' ? 180 : 110;
      sim.score += pts;
      sim.enemiesDestroyed++;
      spawnDrop(e.x, e.z, e.type !== 'fighter');
      releaseEnemyAt(idx);

      if (mode.id === 'cockpit_simulator' && sim.enemiesDestroyed >= 12) {
        completeModeVictory();
      } else if (mode.id === 'boss_battle' && e.type === 'boss') {
        completeModeVictory();
      }
    };

    // Fixed-timestep physics step
    const stepSimulation = (dt: number) => {
      if (sim.finished) return;
      sim.simTime += dt;

      // Save previous transforms for interpolation
      sim.prevPx = sim.px;
      sim.prevPy = sim.py;
      sim.prevPz = sim.pz;
      sim.prevRoll = sim.roll;
      sim.prevPitch = sim.pitch;

      for (let i = 0; i < sim.projectileCount; i++) {
        const p = sim.projectiles[i];
        p.prevX = p.x;
        p.prevY = p.y;
        p.prevZ = p.z;
      }
      for (let i = 0; i < sim.enemyCount; i++) {
        const e = sim.enemies[i];
        e.prevX = e.x;
        e.prevY = e.y;
        e.prevZ = e.z;
      }
      for (let i = 0; i < sim.obstacleCount; i++) {
        const o = sim.obstacles[i];
        o.prevX = o.x;
        o.prevY = o.y;
        o.prevZ = o.z;
        o.prevRx = o.rx;
        o.prevRy = o.ry;
        o.prevRz = o.rz;
      }
      for (let i = 0; i < sim.rockFragmentCount; i++) {
        const f = sim.rockFragments[i];
        f.prevX = f.x;
        f.prevY = f.y;
        f.prevZ = f.z;
        f.prevRx = f.rx;
        f.prevRy = f.ry;
        f.prevRz = f.rz;
        f.prevAge = f.age;
      }
      for (let i = 0; i < sim.collectibleCount; i++) {
        const c = sim.collectibles[i];
        c.prevX = c.x;
        c.prevY = c.y;
        c.prevZ = c.z;
        c.prevRotY = c.rotY;
      }
      for (let i = 0; i < sim.explosionCount; i++) {
        sim.explosions[i].prevAge = sim.explosions[i].age;
      }
      for (let i = 0; i < sim.particleCount; i++) {
        const pt = sim.particles[i];
        pt.prevX = pt.x;
        pt.prevY = pt.y;
        pt.prevZ = pt.z;
        pt.prevAge = pt.age;
      }
      for (let i = 0; i < sim.gateCount; i++) {
        sim.gates[i].prevZ = sim.gates[i].z;
      }
      for (let i = 0; i < sim.crystalCount; i++) {
        const cr = sim.crystals[i];
        cr.prevZ = cr.z;
        cr.prevRotY = cr.rotY;
      }

      // 1. BOOST & ENERGY
      const wantsBoost = input.boost && sim.energy > 4;
      sim.boosting = wantsBoost;
      if (wantsBoost && !sim.wasBoosting) {
        AudioManager.playBoost();
      }
      sim.wasBoosting = wantsBoost;
      speedMultiplierRef.current =
        mode.id === 'space_racing'
          ? sim.boosting
            ? 3.3
            : 1.9
          : sim.boosting
          ? 2.4
          : 1.1;

      const boostDrain = Math.max(12, 22 - upgrades.enginePower * 2);
      if (sim.boosting) {
        sim.energy = Math.max(0, sim.energy - boostDrain * dt);
      } else {
        const regen = 12 + upgrades.energyCapacity * 2.5;
        sim.energy = Math.min(sim.maxEnergy, sim.energy + regen * dt);
      }

      if (sim.overdriveTime > 0) {
        sim.overdriveTime = Math.max(0, sim.overdriveTime - dt);
      }

      if (sim.shieldRegenDelay > 0) {
        sim.shieldRegenDelay -= dt;
      } else if (sim.shield < sim.maxShield) {
        sim.shield = Math.min(sim.maxShield, sim.shield + (5 + upgrades.shieldStrength * 1.8) * dt);
      }

      // 2. PLAYER MOVEMENT
      const speedBonus = 1 + upgrades.speed * 0.1 + (rocketStats.speed - 60) * 0.005;
      const boostMult = sim.boosting ? 1.55 + upgrades.enginePower * 0.08 : 1.0;
      const maxLatSpeed = 19.5 * speedBonus * boostMult;
      const maxFwdSpeed = 15 * speedBonus * boostMult;

      const targetVx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      const targetVz = (input.backward ? 1 : 0) - (input.forward ? 1 : 0);

      const moveAlpha = 1 - Math.exp(-10 * dt);
      sim.pvx = THREE.MathUtils.lerp(sim.pvx, targetVx * maxLatSpeed, moveAlpha);
      sim.pvz = THREE.MathUtils.lerp(sim.pvz, targetVz * maxFwdSpeed, moveAlpha);

      sim.px = THREE.MathUtils.clamp(sim.px + sim.pvx * dt, -17.5, 17.5);
      sim.pz = THREE.MathUtils.clamp(sim.pz + sim.pvz * dt, -11, 7.5);
      sim.py = Math.sin(sim.simTime * 3) * (mode.firstPerson ? 0.08 : 0.18);

      sim.roll = THREE.MathUtils.lerp(sim.roll, -sim.pvx * 0.032, moveAlpha);
      sim.pitch = THREE.MathUtils.lerp(sim.pitch, -sim.pvz * 0.014, moveAlpha);

      AudioManager.updateEngine(input.forward ? 1 : 0.45, sim.boosting);

      if (sim.shakeIntensity > 0) {
        sim.shakeIntensity = Math.max(0, sim.shakeIntensity - dt * 2.4);
      }

      // 3. WEAPON FIRING
      sim.fireCooldown = Math.max(0, sim.fireCooldown - dt);
      const dmgScale = (1 + upgrades.weaponDamage * 0.18) * (0.85 + rocketStats.firepower * 0.004);
      const rateScale = (1 + upgrades.fireRate * 0.12) * (sim.overdriveTime > 0 ? 1.75 : 1);

      if (input.shoot && sim.fireCooldown <= 0) {
        const weapon = activeRocket.weaponType;
        AudioManager.playShoot(weapon);

        if (weapon === 'laser') {
          sim.fireCooldown = 0.16 / rateScale;
          spawnProjectile(true, false, weapon, sim.px, sim.py, sim.pz - 2.0, 0, -72, 22 * dmgScale, 0.32, COLOR_LASER);
        } else if (weapon === 'dual_laser') {
          sim.fireCooldown = 0.17 / rateScale;
          spawnProjectile(true, false, weapon, sim.px - 1.1, sim.py, sim.pz - 2.0, 0, -72, 15 * dmgScale, 0.28, COLOR_DUAL_LASER);
          spawnProjectile(true, false, weapon, sim.px + 1.1, sim.py, sim.pz - 2.0, 0, -72, 15 * dmgScale, 0.28, COLOR_DUAL_LASER);
        } else if (weapon === 'plasma') {
          sim.fireCooldown = 0.29 / rateScale;
          spawnProjectile(true, true, weapon, sim.px - 0.55, sim.py, sim.pz - 2.0, 0, -56, 34 * dmgScale, 0.52, COLOR_PLASMA);
          spawnProjectile(true, true, weapon, sim.px + 0.55, sim.py, sim.pz - 2.0, 0, -56, 34 * dmgScale, 0.52, COLOR_PLASMA);
        } else {
          sim.fireCooldown = 0.21 / rateScale;
          spawnProjectile(true, false, weapon, sim.px, sim.py, sim.pz - 2.0, 0, -66, 21 * dmgScale, 0.36, COLOR_BLASTER_CENTER);
          spawnProjectile(true, false, weapon, sim.px - 0.6, sim.py, sim.pz - 2.0, -7.5, -65, 17 * dmgScale, 0.32, COLOR_BLASTER_SIDE);
          spawnProjectile(true, false, weapon, sim.px + 0.6, sim.py, sim.pz - 2.0, 7.5, -65, 17 * dmgScale, 0.32, COLOR_BLASTER_SIDE);
        }
      }

      // 4. MODE-SPECIFIC DIRECTORS
      if (sim.bannerTimer > 0) {
        sim.bannerTimer -= dt;
        if (sim.bannerTimer <= 0) sim.bannerText = null;
      }

      // A) ASTEROID SURVIVAL TIMER
      if (mode.id === 'asteroid_survival') {
        sim.survivalTime += dt;
        sim.score += dt * 45;
        if (sim.survivalTime >= 45) {
          sim.sessionCoins += 150;
          completeModeVictory();
          return;
        }
        // Keep storm dense continuously
        if (sim.spawnQueueIdx >= sim.spawnQueue.length) {
          sim.spawnQueueIdx = 0;
        }
      }

      // B) PLANET EXPLORER & NEBULA ADVENTURE OBJECTIVES
      if (mode.id === 'planet_explorer') {
        sim.gateSpawnTimer -= dt;
        if (sim.gateSpawnTimer <= 0 && sim.locationsDiscovered < 3 && sim.gateCount < MAX_GATES) {
          sim.gateSpawnTimer = 7.2;
          const gate = sim.gates[sim.gateCount++];
          gate.x = (Math.random() - 0.5) * 20;
          gate.z = -92;
          gate.prevZ = -92;
          gate.vz = 15;
          gate.kind = 'survey';
          gate.color = COLOR_GATE_SURVEY;
          gate.passed = false;
          gate.index = sim.locationsDiscovered + 1;
        }

        sim.crystalSpawnTimer -= dt;
        if (sim.crystalSpawnTimer <= 0 && sim.crystalCount < MAX_CRYSTALS) {
          sim.crystalSpawnTimer = 1.9;
          const cr = sim.crystals[sim.crystalCount++];
          cr.x = (Math.random() - 0.5) * 26;
          cr.z = -90;
          cr.prevZ = -90;
          cr.vz = 14;
          cr.rotY = 0;
          cr.prevRotY = 0;
          cr.color = COLOR_CRYSTAL_EMERALD;
        }

        if (sim.spawnQueueIdx >= sim.spawnQueue.length) {
          sim.spawnQueueIdx = 0;
        }
      }

      if (mode.id === 'nebula_adventure') {
        sim.crystalSpawnTimer -= dt;
        if (sim.crystalSpawnTimer <= 0 && sim.crystalCount < MAX_CRYSTALS) {
          sim.crystalSpawnTimer = 1.75;
          const cr = sim.crystals[sim.crystalCount++];
          cr.x = (Math.random() - 0.5) * 26;
          cr.z = -90;
          cr.prevZ = -90;
          cr.vz = 15;
          cr.rotY = 0;
          cr.prevRotY = 0;
          cr.color = COLOR_CRYSTAL_NEBULA;
        }
        if (sim.spawnQueueIdx >= sim.spawnQueue.length) {
          sim.spawnQueueIdx = 0;
        }
      }

      // C) COCKPIT SIMULATOR CONTINUOUS THREATS UNTIL 12 KILLS
      if (mode.id === 'cockpit_simulator' && sim.spawnQueueIdx >= sim.spawnQueue.length && sim.enemyCount < 3) {
        spawnEnemy(Math.random() < 0.4 ? 'interceptor' : 'fighter');
      }

      // D) SPACE RACING TRACK & AI RIVALS
      if (mode.id === 'space_racing') {
        sim.raceTime += dt;
        if (sim.raceBoostBurst > 0) sim.raceBoostBurst = Math.max(0, sim.raceBoostBurst - dt);
        const targetRaceSpeed =
          (72 + upgrades.speed * 3.5 + (rocketStats.speed - 60) * 0.25) *
          (input.forward ? 1.15 : input.backward ? 0.85 : 1.0) *
          (sim.boosting ? 1.42 : 1.0) +
          (sim.raceBoostBurst > 0 ? 32 : 0);

        sim.raceSpeed = THREE.MathUtils.lerp(sim.raceSpeed, targetRaceSpeed, 1 - Math.exp(-5 * dt));
        sim.playerTrackDist += sim.raceSpeed * dt;
        sim.score += sim.raceSpeed * dt * 0.8;

        // Update 3 AI Racers with lane weaving & competitive rubber-banding
        for (let r = 0; r < 3; r++) {
          const distDelta = sim.playerTrackDist - sim.racerDist[r];
          const rubber = THREE.MathUtils.clamp(distDelta * 0.08, -7, 10);
          const waveSpeed = Math.sin(sim.simTime * 1.4 + r * 2.1) * 4;
          sim.racerDist[r] += (sim.racerBaseSpeed[r] + upgrades.speed * 2 + rubber + waveSpeed) * dt;

          if (Math.random() < 0.025) {
            sim.racerTargetX[r] = (Math.random() - 0.5) * 26;
          }
          sim.racerX[r] = THREE.MathUtils.lerp(sim.racerX[r], sim.racerTargetX[r], 1 - Math.exp(-2.2 * dt));
        }

        // Update Checkpoint Gates relative to player
        for (let i = sim.gateCount - 1; i >= 0; i--) {
          const g = sim.gates[i];
          g.z += sim.raceSpeed * dt;
          if (!g.passed && Math.abs(g.z - sim.pz) < 2.8) {
            if (Math.abs(g.x - sim.px) < 4.2) {
              g.passed = true;
              AudioManager.playPickup();
              store.triggerFlash('pickup');
              sim.raceBoostBurst = 1.6;
              sim.energy = Math.min(sim.maxEnergy, sim.energy + 22);
              sim.score += 220;
              sim.sessionCoins += 20;
              sim.nextCheckpoint++;
              sim.bannerText = `CHECKPOINT ${Math.min(RACE_CHECKPOINTS, g.index)}/${RACE_CHECKPOINTS}!`;
              sim.bannerTimer = 1.1;
            }
          }
          if (g.z > sim.pz + 8) {
            if (!g.passed) {
              // Missed gate -> advance checkpoint counter without boost bonus
              sim.nextCheckpoint++;
              sim.raceSpeed *= 0.88;
            }
            const maxExistingIdx = sim.gates.reduce((acc, item, idx) => (idx < sim.gateCount ? Math.max(acc, item.index) : acc), g.index);
            const nextIdx = maxExistingIdx + 1;
            if (nextIdx <= RACE_CHECKPOINTS) {
              g.index = nextIdx;
              g.x = Math.sin(nextIdx * 1.15) * 11;
              g.z = sim.pz - (nextIdx * RACE_SEGMENT_LEN - sim.playerTrackDist);
              g.prevZ = g.z;
              g.passed = false;
              g.color = COLOR_GATE_RACE;
            } else {
              releaseGateAt(i);
            }
          }
        }

        // Highlight active next checkpoint gate
        for (let i = 0; i < sim.gateCount; i++) {
          sim.gates[i].color = sim.gates[i].index === sim.nextCheckpoint ? COLOR_GATE_NEXT : COLOR_GATE_RACE;
        }

        if (sim.nextCheckpoint > RACE_CHECKPOINTS) {
          let ahead = 0;
          for (let r = 0; r < 3; r++) {
            if (sim.racerDist[r] > sim.playerTrackDist) ahead++;
          }
          const pos = ahead + 1;
          sim.sessionCoins += pos === 1 ? 200 : pos === 2 ? 120 : 60;
          sim.score += pos === 1 ? 1500 : pos === 2 ? 900 : 500;
          completeModeVictory();
          return;
        }
      }

      // E) STANDARD WAVE SPAWN DIRECTOR (ALL COMBAT / WAVE MODES)
      const currentWave = mode.waves[sim.waveIndex];
      if (sim.spawnQueueIdx < sim.spawnQueue.length) {
        sim.spawnTimer -= dt;
        if (sim.spawnTimer <= 0) {
          const nextItem = sim.spawnQueue[sim.spawnQueueIdx++];
          sim.spawnTimer = currentWave ? currentWave.spawnInterval : 1.2;
          if (nextItem.kind === 'enemy') {
            spawnEnemy(nextItem.subType as EnemyType);
          } else {
            spawnObstacle(nextItem.subType as ObstacleType);
          }
        }
      } else if (
        mode.id !== 'asteroid_survival' &&
        mode.id !== 'planet_explorer' &&
        mode.id !== 'nebula_adventure' &&
        mode.id !== 'cockpit_simulator' &&
        mode.id !== 'space_racing' &&
        sim.enemyCount === 0
      ) {
        if (sim.waveIndex + 1 < mode.waves.length) {
          sim.waveClearDelay += dt;
          if (sim.waveClearDelay > 1.8) {
            sim.waveClearDelay = 0;
            sim.waveIndex++;
            const nextWave = mode.waves[sim.waveIndex];
            const q: SpawnItem[] = [];
            for (let i = 0; i < nextWave.enemies.length; i++) {
              const e = nextWave.enemies[i];
              for (let k = 0; k < e.count; k++) q.push({ kind: 'enemy', subType: e.type });
            }
            for (let i = 0; i < nextWave.obstacles.length; i++) {
              const o = nextWave.obstacles[i];
              for (let k = 0; k < o.count; k++) q.push({ kind: 'obstacle', subType: o.type });
            }
            for (let i = q.length - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              const tmp = q[i];
              q[i] = q[j];
              q[j] = tmp;
            }
            sim.spawnQueue = q;
            sim.spawnQueueIdx = 0;
            sim.spawnTimer = 1.0;
            sim.bannerText = nextWave.label.toUpperCase();
            sim.bannerTimer = 2.8;
          }
        } else {
          completeModeVictory();
          return;
        }
      }

      // 5. UPDATE GATES (Survey Beacons in Planet Explorer)
      if (mode.id === 'planet_explorer') {
        for (let i = sim.gateCount - 1; i >= 0; i--) {
          const g = sim.gates[i];
          g.z += g.vz * dt;
          if (!g.passed && Math.abs(g.z - sim.pz) < 2.2 && Math.abs(g.x - sim.px) < 3.6) {
            g.passed = true;
            AudioManager.playVictory();
            store.triggerFlash('pickup');
            const locName = EXPLORER_LOCATIONS[sim.locationsDiscovered % EXPLORER_LOCATIONS.length];
            sim.locationsDiscovered++;
            sim.score += 250;
            sim.sessionCoins += 35;
            sim.bannerText = `DISCOVERED: ${locName}!`;
            sim.bannerTimer = 2.2;
            releaseGateAt(i);
            if (sim.locationsDiscovered >= 3 && sim.crystalsCollected >= 8) {
              completeModeVictory();
              return;
            }
            continue;
          }
          if (g.z > 16) releaseGateAt(i);
        }
      }

      // 6. UPDATE CRYSTALS (Planet Explorer & Nebula Adventure)
      for (let i = sim.crystalCount - 1; i >= 0; i--) {
        const cr = sim.crystals[i];
        cr.z += cr.vz * dt;
        cr.rotY += dt * 3.1;

        const dz = cr.z - sim.pz;
        if (dz < 2.4 && dz > -2.4) {
          const dx = cr.x - sim.px;
          if (dx * dx + dz * dz < 5.0) {
            AudioManager.playPickup();
            store.triggerFlash('pickup');
            sim.crystalsCollected++;
            sim.score += 120;
            sim.sessionCoins += 20;
            sim.energy = Math.min(sim.maxEnergy, sim.energy + 20);
            releaseCrystalAt(i);

            if (
              mode.id === 'planet_explorer' &&
              sim.locationsDiscovered >= 3 &&
              sim.crystalsCollected >= 8
            ) {
              completeModeVictory();
              return;
            }
            if (mode.id === 'nebula_adventure' && sim.crystalsCollected >= 10) {
              completeModeVictory();
              return;
            }
            continue;
          }
        }
        if (cr.z > 16) releaseCrystalAt(i);
      }

      // 7. UPDATE PROJECTILES
      for (let i = sim.projectileCount - 1; i >= 0; i--) {
        const p = sim.projectiles[i];
        p.x += p.vx * dt;
        p.z += p.vz * dt;
        if (p.z < -105 || p.z > 22 || Math.abs(p.x) > 36) {
          releaseProjectileAt(i);
        }
      }

      // 8. UPDATE ENEMIES & COLLISIONS
      for (let i = sim.enemyCount - 1; i >= 0; i--) {
        const e = sim.enemies[i];
        if (e.hp <= 0) {
          destroyEnemy(e, i);
          continue;
        }
        if (e.hitFlashTimer > 0) e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);

        if (e.type === 'boss') {
          const hpRatio = e.hp / e.maxHp;
          const nextPhase = hpRatio <= 0.33 ? 3 : hpRatio <= 0.66 ? 2 : 1;
          if (nextPhase > sim.bossPhase) {
            sim.bossPhase = nextPhase;
            sim.bannerText =
              nextPhase === 2
                ? 'BOSS PHASE 2: ESCORT WING DEPLOYED!'
                : 'BOSS PHASE 3: CORE OVERLOAD!';
            sim.bannerTimer = 2.5;
            sim.shakeIntensity += 0.7;
            if (nextPhase === 2) {
              spawnEnemy('interceptor', -10, -78);
              spawnEnemy('interceptor', 10, -78);
            } else {
              spawnObstacle('meteorite');
              spawnObstacle('meteorite');
            }
          }

          if (e.z < -34) {
            e.z += e.vz * dt;
          } else {
            const phaseSpeed = sim.bossPhase === 3 ? 1.55 : sim.bossPhase === 2 ? 1.25 : 1.0;
            e.x += e.vx * phaseSpeed * dt;
            if (e.x > 11 || e.x < -11) e.vx *= -1;
          }
        } else if (e.type === 'heavy') {
          if (e.z < -26) e.z += e.vz * dt;
          else {
            e.z += e.vz * 0.35 * dt;
            e.x += Math.sin(sim.simTime * 1.4 + e.phaseOffset) * 5.5 * dt;
          }
        } else if (e.type === 'interceptor') {
          e.z += e.vz * dt;
          e.x += THREE.MathUtils.clamp(sim.px - e.x, -7, 7) * 0.7 * dt;
        } else {
          e.z += e.vz * dt;
          e.x += Math.sin(sim.simTime * 2.5 + e.phaseOffset) * 7.5 * dt;
        }
        e.x = THREE.MathUtils.clamp(e.x, -18, 18);

        // Enemy firing
        e.fireTimer -= dt;
        if (e.fireTimer <= 0 && e.z > -75 && e.z < sim.pz - 6) {
          if (e.type === 'boss') {
            e.fireTimer = sim.bossPhase === 3 ? 0.78 : sim.bossPhase === 2 ? 0.92 : 1.1;
            e.bossPattern = (e.bossPattern + 1) % 3;
            if (e.bossPattern === 0) {
              for (let k = 0; k < BOSS_FAN_VX.length; k++) {
                spawnProjectile(false, true, 'boss_orb', e.x, 0, e.z + 4, BOSS_FAN_VX[k], 27, 16, 0.55, COLOR_BOSS_ORB_RED);
              }
            } else if (e.bossPattern === 1) {
              const dx = sim.px - e.x;
              const dz = Math.max(8, sim.pz - e.z);
              const vx = (dx / dz) * 32;
              for (let k = 0; k < BOSS_TWIN_OX.length; k++) {
                spawnProjectile(false, true, 'boss_orb', e.x + BOSS_TWIN_OX[k], 0, e.z + 3, vx, 32, 18, 0.55, COLOR_BOSS_ORB_PURPLE);
              }
            } else {
              spawnProjectile(false, true, 'boss_orb', e.x, 0, e.z + 4.5, 0, 35, 20, 0.7, COLOR_BOSS_ORB_GOLD);
              if (sim.bossPhase >= 2) {
                spawnProjectile(false, true, 'boss_orb', e.x - 4, 0, e.z + 4, -8, 30, 15, 0.5, COLOR_BOSS_ORB_RED);
                spawnProjectile(false, true, 'boss_orb', e.x + 4, 0, e.z + 4, 8, 30, 15, 0.5, COLOR_BOSS_ORB_RED);
              }
            }
          } else {
            e.fireTimer = e.type === 'heavy' ? 1.55 : e.type === 'interceptor' ? 1.4 : 1.9;
            const dx = sim.px - e.x;
            const dz = Math.max(8, sim.pz - e.z);
            const vx = (dx / dz) * 26;
            spawnProjectile(
              false,
              false,
              'enemy_bolt',
              e.x,
              0,
              e.z + 1.5,
              e.type === 'fighter' ? vx * 0.45 : vx,
              e.type === 'interceptor' ? 32 : 26,
              e.type === 'heavy' ? 16 : 11,
              0.36,
              e.type === 'interceptor' ? COLOR_INTERCEPTOR_BOLT : COLOR_ENEMY_BOLT
            );
          }
        }

        // Player projectile hits
        let destroyed = false;
        for (let j = sim.projectileCount - 1; j >= 0; j--) {
          const p = sim.projectiles[j];
          if (!p.fromPlayer) continue;
          const hitDist = e.radius + p.radius;
          const dz = p.z - e.z;
          if (dz > hitDist || dz < -hitDist) continue;
          const dx = p.x - e.x;
          if (dx > hitDist || dx < -hitDist) continue;
          if (dx * dx + dz * dz < hitDist * hitDist) {
            e.hp -= p.damage;
            e.hitFlashTimer = 0.08;
            if (p.weapon === 'plasma') {
              addExplosion(p.x, p.y, p.z, COLOR_EX_PLASMA, 0.9);
              for (let k = 0; k < sim.enemyCount; k++) {
                const other = sim.enemies[k];
                if (other.id !== e.id) {
                  const sdz = other.z - p.z;
                  if (sdz > -4.3 && sdz < 4.3) {
                    const sdx = other.x - p.x;
                    if (sdx * sdx + sdz * sdz < 18) {
                      other.hp -= p.damage * 0.5;
                      other.hitFlashTimer = 0.08;
                    }
                  }
                }
              }
            } else {
              spawnParticles(p.x, p.y, p.z, p.color, 0.45);
            }
            releaseProjectileAt(j);

            if (e.hp <= 0) {
              destroyed = true;
              destroyEnemy(e, i);
              break;
            }
          }
        }
        if (destroyed) continue;

        // Enemy-Player collision
        const colDist = e.radius + 1.1;
        const pdz = e.z - sim.pz;
        if (pdz < colDist && pdz > -colDist) {
          const pdx = e.x - sim.px;
          if (pdx * pdx + pdz * pdz < colDist * colDist) {
            damagePlayer(e.type === 'boss' ? 40 : 24);
            if (e.type !== 'boss') {
              AudioManager.playExplosion(false);
              addExplosion(e.x, e.y, e.z, COLOR_EX_ORANGE, 1.2);
              releaseEnemyAt(i);
            }
            continue;
          }
        }

        // Enemy passed behind
        if (e.z > 13) {
          if (mode.defendStation) {
            sim.stationHealth = Math.max(0, sim.stationHealth - (e.type === 'heavy' ? 22 : 12));
            stationHealthRatioRef.current = sim.stationHealth / sim.stationMaxHealth;
            sim.shakeIntensity += 0.5;
            AudioManager.playExplosion(false);
            addExplosion(e.x, 2.5, 11, COLOR_EX_CRIMSON, 1.6);
            if (sim.stationHealth <= 0 && !sim.finished) {
              sim.finished = true;
              store.recordGameOver(Math.round(sim.score), sim.sessionCoins);
            }
          }
          releaseEnemyAt(i);
        }
      }

      // 9. UPDATE OBSTACLES
      for (let i = sim.obstacleCount - 1; i >= 0; i--) {
        const o = sim.obstacles[i];
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        o.z += o.vz * dt;
        o.rx += o.spinX * dt;
        o.ry += o.spinY * dt;
        o.rz += o.spinZ * dt;

        let broken = false;
        for (let j = sim.projectileCount - 1; j >= 0; j--) {
          const p = sim.projectiles[j];
          if (!p.fromPlayer) continue;
          const hitZ = o.radius + p.radius;
          const dz = p.z - o.z;
          if (dz >= hitZ || dz <= -hitZ) continue;
          const hitX = o.halfWidth + p.radius;
          const dx = p.x - o.x;
          if (dx < hitX && dx > -hitX) {
            o.hp -= p.damage;
            spawnParticles(p.x, p.y, p.z, p.color, 0.4);
            releaseProjectileAt(j);
            if (o.hp <= 0) {
              broken = true;
              AudioManager.playExplosion(false);
              const isMetallic = o.type === 'asteroid' && o.category === 'metallic_asteroid';
              addExplosion(
                o.x,
                o.y,
                o.z,
                o.type === 'barrier' ? COLOR_EX_CYAN : isMetallic ? COLOR_BOSS_ORB_GOLD : COLOR_EX_AMBER,
                1.25
              );
              if (o.type === 'asteroid') {
                const cfg = ASTEROID_CATEGORY_CONFIGS[o.category];
                sim.score += Math.round(75 * cfg.hpMultiplier);
                if (isMetallic) {
                  sim.sessionCoins += cfg.bonusCredits;
                } else if (cfg.bonusCredits > 0 && Math.random() < 0.35) {
                  sim.sessionCoins += cfg.bonusCredits;
                }
                spawnRockFragments(o.x, o.y, o.z, cfg.baseRadius * 0.72, o.vz * 0.42);
              } else {
                sim.score += o.type === 'meteorite' ? 120 : o.type === 'barrier' ? 150 : 75;
                if (o.type === 'meteorite') {
                  spawnRockFragments(o.x, o.y, o.z, 0.8, o.vz * 0.45);
                }
              }
              sim.obstaclesDestroyed++;
              if (isMetallic || Math.random() < 0.55) spawnDrop(o.x, o.z, true);
              releaseObstacleAt(i);
              break;
            }
          }
        }
        if (broken) continue;

        const hitPlayerZ = o.radius + 1.1;
        const pdz = o.z - sim.pz;
        if (pdz < hitPlayerZ && pdz > -hitPlayerZ) {
          const hitPlayerX = o.halfWidth + 0.95;
          const pdx = o.x - sim.px;
          if (pdx < hitPlayerX && pdx > -hitPlayerX) {
            damagePlayer(o.type === 'barrier' ? 28 : 20);
            AudioManager.playExplosion(false);
            addExplosion(o.x, o.y, o.z, COLOR_EX_ORANGE, 1.3);
            if (o.type === 'asteroid' || o.type === 'meteorite') {
              const fragScale =
                o.type === 'asteroid'
                  ? ASTEROID_CATEGORY_CONFIGS[o.category].baseRadius * 0.72
                  : 0.8;
              spawnRockFragments(o.x, o.y, o.z, fragScale, o.vz * 0.4);
            }
            releaseObstacleAt(i);
            continue;
          }
        }

        if (o.z > 16) releaseObstacleAt(i);
      }

      // 9b. UPDATE ROCK FRAGMENTS
      for (let i = sim.rockFragmentCount - 1; i >= 0; i--) {
        const f = sim.rockFragments[i];
        f.age += dt;
        if (f.age >= f.maxAge) {
          releaseRockFragmentAt(i);
          continue;
        }
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.z += f.vz * dt;
        f.rx += f.spinX * dt;
        f.ry += f.spinY * dt;
        f.rz += f.spinZ * dt;
        f.vx *= 0.975;
        f.vy *= 0.975;
      }

      // 10. ENEMY PROJECTILES VS PLAYER
      for (let i = sim.projectileCount - 1; i >= 0; i--) {
        const p = sim.projectiles[i];
        if (p.fromPlayer) continue;
        const hitR = p.radius + 1.05;
        const dz = p.z - sim.pz;
        if (dz >= hitR || dz <= -hitR) continue;
        const dx = p.x - sim.px;
        if (dx * dx + dz * dz < hitR * hitR) {
          damagePlayer(p.damage);
          addExplosion(p.x, p.y, p.z, p.color, 0.55);
          releaseProjectileAt(i);
        }
      }

      // 11. COLLECTIBLES
      for (let i = sim.collectibleCount - 1; i >= 0; i--) {
        const c = sim.collectibles[i];
        c.z += c.vz * dt;
        c.rotY += dt * 2.8;

        const dz = c.z - sim.pz;
        if (dz < 2.2 && dz > -2.2) {
          const dx = c.x - sim.px;
          if (dx * dx + dz * dz < 4.5) {
            AudioManager.playPickup();
            store.triggerFlash('pickup');
            if (c.type === 'coin') {
              sim.sessionCoins += 25;
              sim.score += 50;
            } else if (c.type === 'energy') {
              sim.energy = Math.min(sim.maxEnergy, sim.energy + 45);
            } else if (c.type === 'health') {
              sim.health = Math.min(sim.maxHealth, sim.health + 38);
            } else if (c.type === 'shield') {
              sim.shield = Math.min(sim.maxShield, sim.shield + 40);
            } else if (c.type === 'overdrive') {
              sim.overdriveTime = 6.5;
              sim.bannerText = 'WEAPON OVERDRIVE ACTIVE!';
              sim.bannerTimer = 2.0;
            }
            releaseCollectibleAt(i);
            continue;
          }
        }
        if (c.z > 16) releaseCollectibleAt(i);
      }

      // 12. EXPLOSIONS & PARTICLES
      for (let i = sim.explosionCount - 1; i >= 0; i--) {
        const ex = sim.explosions[i];
        ex.age += dt;
        if (ex.age >= ex.maxAge) releaseExplosionAt(i);
      }

      for (let i = sim.particleCount - 1; i >= 0; i--) {
        const pt = sim.particles[i];
        pt.age += dt;
        if (pt.age >= pt.maxAge) {
          releaseParticleAt(i);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.z += pt.vz * dt;
        pt.vx *= 0.94;
        pt.vy *= 0.94;
        pt.vz *= 0.94;
      }
    };

    // Fixed-timestep accumulator
    sim.accumulator += frameDt;
    let substeps = 0;
    while (sim.accumulator >= FIXED_DT && substeps < MAX_SUBSTEPS) {
      stepSimulation(FIXED_DT);
      sim.accumulator -= FIXED_DT;
      substeps++;
    }
    if (substeps === MAX_SUBSTEPS && sim.accumulator > FIXED_DT) {
      sim.accumulator = FIXED_DT;
    }
    const alpha = sim.accumulator / FIXED_DT;

    if (sim.boosting !== sim.lastViewBoosting) {
      sim.lastViewBoosting = sim.boosting;
      setBoostingView(sim.boosting);
    }

    // Interpolated player transforms
    const ix = sim.prevPx + (sim.px - sim.prevPx) * alpha;
    const iy = sim.prevPy + (sim.py - sim.prevPy) * alpha;
    const iz = sim.prevPz + (sim.pz - sim.prevPz) * alpha;
    const iRoll = sim.prevRoll + (sim.roll - sim.prevRoll) * alpha;
    const iPitch = sim.prevPitch + (sim.pitch - sim.prevPitch) * alpha;

    if (playerGroupRef.current) {
      playerGroupRef.current.position.set(ix, iy, iz);
      playerGroupRef.current.rotation.set(iPitch, 0, iRoll);
    }
    playerPosRef.current.set(ix, iy, iz);

    cockpitTelemetryRef.current.pitch = iPitch;
    cockpitTelemetryRef.current.roll = iRoll;
    cockpitTelemetryRef.current.boosting = sim.boosting;
    cockpitTelemetryRef.current.throttle = input.forward ? 1 : input.backward ? 0.25 : 0.65;
    cockpitTelemetryRef.current.healthRatio = sim.maxHealth > 0 ? sim.health / sim.maxHealth : 1;
    cockpitTelemetryRef.current.overdrive = sim.overdriveTime > 0;

    // Mode-aware Camera Following with smooth THREE.MathUtils.damp transitions
    scratch.boostPull = THREE.MathUtils.damp(scratch.boostPull, sim.boosting ? 1 : 0, 6, frameDt);
    scratch.camRoll = THREE.MathUtils.damp(
      scratch.camRoll,
      mode.firstPerson ? iRoll * 0.36 : iRoll * 0.12,
      10,
      frameDt
    );

    const shakeAmt = store.settings.cameraShake ? Math.min(0.45, sim.shakeIntensity * 0.34) : 0;
    const sx = (Math.random() - 0.5) * shakeAmt;
    const sy = (Math.random() - 0.5) * shakeAmt;

    if (mode.firstPerson) {
      // COCKPIT SIMULATOR: First-person view looking forward from canopy with subtle boost pull & banking
      scratch.camTarget.set(
        ix + sx * 0.4,
        iy + 0.56 + sy * 0.4,
        iz - 0.55 + scratch.boostPull * 0.16
      );
      scratch.camLook.set(ix - iRoll * 5.5, iy + 0.35 + iPitch * 10, iz - 38);
      camera.position.x = THREE.MathUtils.damp(camera.position.x, scratch.camTarget.x, 18, frameDt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, scratch.camTarget.y, 18, frameDt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, scratch.camTarget.z, 18, frameDt);
      scratch.camLookCur.x = THREE.MathUtils.damp(scratch.camLookCur.x, scratch.camLook.x, 16, frameDt);
      scratch.camLookCur.y = THREE.MathUtils.damp(scratch.camLookCur.y, scratch.camLook.y, 16, frameDt);
      scratch.camLookCur.z = THREE.MathUtils.damp(scratch.camLookCur.z, scratch.camLook.z, 16, frameDt);
      camera.lookAt(scratch.camLookCur);
      camera.rotation.z = scratch.camRoll;
    } else {
      const zPull =
        mode.id === 'space_racing'
          ? 11.2 + scratch.boostPull * 1.4
          : mode.id === 'boss_battle'
          ? 16.0 + scratch.boostPull * 1.2
          : 13.2 + scratch.boostPull * 1.6;
      const camXScale =
        mode.id === 'space_racing' ? 0.5 : mode.id === 'boss_battle' ? 0.36 : 0.42;
      const camY = mode.id === 'space_racing' ? 4.8 : mode.id === 'boss_battle' ? 7.6 : 6.2;
      const lookXScale =
        mode.id === 'space_racing' ? 0.35 : mode.id === 'boss_battle' ? 0.2 : 0.25;
      const lookZOffset = mode.id === 'space_racing' || mode.id === 'boss_battle' ? -22 : -18;

      scratch.camTarget.set(ix * camXScale + sx, camY + sy, iz + zPull);
      scratch.camLook.set(ix * lookXScale, 0.45, iz + lookZOffset);
      camera.position.x = THREE.MathUtils.damp(camera.position.x, scratch.camTarget.x, 7.5, frameDt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, scratch.camTarget.y, 7.5, frameDt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, scratch.camTarget.z, 7.5, frameDt);
      scratch.camLookCur.x = THREE.MathUtils.damp(scratch.camLookCur.x, scratch.camLook.x, 9, frameDt);
      scratch.camLookCur.y = THREE.MathUtils.damp(scratch.camLookCur.y, scratch.camLook.y, 9, frameDt);
      scratch.camLookCur.z = THREE.MathUtils.damp(scratch.camLookCur.z, scratch.camLook.z, 9, frameDt);
      camera.lookAt(scratch.camLookCur);
      camera.rotation.z = scratch.camRoll;
    }

    const { dummy } = scratch;

    // Projectiles -> 2 InstancedMeshes
    const orbMesh = projOrbMeshRef.current;
    const boltMesh = projBoltMeshRef.current;
    let orbCount = 0;
    let boltCount = 0;
    for (let i = 0; i < sim.projectileCount; i++) {
      const p = sim.projectiles[i];
      const px = p.prevX + (p.x - p.prevX) * alpha;
      const py = p.prevY + (p.y - p.prevY) * alpha;
      const pz = p.prevZ + (p.z - p.prevZ) * alpha;
      dummy.position.set(px, py, pz);
      dummy.rotation.set(0, 0, 0);

      if (p.isOrb) {
        if (orbMesh && orbCount < MAX_PROJ_ORBS) {
          dummy.scale.setScalar(p.radius);
          dummy.updateMatrix();
          orbMesh.setMatrixAt(orbCount, dummy.matrix);
          orbMesh.setColorAt(orbCount, p.color);
          orbCount++;
        }
      } else if (boltMesh && boltCount < MAX_PROJ_BOLTS) {
        dummy.scale.set(p.radius, p.radius, 1);
        dummy.updateMatrix();
        boltMesh.setMatrixAt(boltCount, dummy.matrix);
        boltMesh.setColorAt(boltCount, p.color);
        boltCount++;
      }
    }
    if (orbMesh) {
      orbMesh.count = orbCount;
      if (orbCount > 0) {
        orbMesh.instanceMatrix.needsUpdate = true;
        if (orbMesh.instanceColor) orbMesh.instanceColor.needsUpdate = true;
      }
    }
    if (boltMesh) {
      boltMesh.count = boltCount;
      if (boltCount > 0) {
        boltMesh.instanceMatrix.needsUpdate = true;
        if (boltMesh.instanceColor) boltMesh.instanceColor.needsUpdate = true;
      }
    }

    // Pooled Enemies
    for (let i = 0; i < sim.enemyCount; i++) {
      const e = sim.enemies[i];
      if (e.slotIndex < 0) continue;
      const slot = enemyPoolRes.slotsByType[e.type][e.slotIndex];
      const ex = e.prevX + (e.x - e.prevX) * alpha;
      const ey = e.prevY + (e.y - e.prevY) * alpha;
      const ez = e.prevZ + (e.z - e.prevZ) * alpha;
      slot.root.position.set(ex, ey, ez);
      slot.root.rotation.z =
        e.type === 'boss'
          ? Math.sin(sim.simTime) * 0.06
          : -Math.cos(sim.simTime * 2 + e.phaseOffset) * 0.25;
      if (slot.ringMesh) {
        slot.ringMesh.rotation.z += frameDt * 2.2;
      }
      const targetMat = e.hitFlashTimer > 0 ? slot.flashMat : slot.normalMat;
      if (slot.hullMesh.material !== targetMat) {
        slot.hullMesh.material = targetMat;
      }
    }

    // Pooled Obstacles (6 AsteroidCategories x 3 geometry variations + meteorites/debris/barriers)
    const metCoreMesh = meteorCoreMeshRef.current;
    const metTailMesh = meteorTailMeshRef.current;
    const debPlateMesh = debrisPlateMeshRef.current;
    const debRodMesh = debrisRodMeshRef.current;
    const barPylonMesh = barrierPylonMeshRef.current;
    const barFieldMesh = barrierFieldMeshRef.current;
    const barBeamMesh = barrierBeamMeshRef.current;

    scratch.asteroidBucketCounts.fill(0);
    let metCount = 0;
    let debCount = 0;
    let barCount = 0;

    for (let i = 0; i < sim.obstacleCount; i++) {
      const o = sim.obstacles[i];
      const ox = o.prevX + (o.x - o.prevX) * alpha;
      const oy = o.prevY + (o.y - o.prevY) * alpha;
      const oz = o.prevZ + (o.z - o.prevZ) * alpha;

      if (o.type === 'barrier') {
        if (barCount < MAX_BARRIERS) {
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(1);

          if (barPylonMesh) {
            dummy.position.set(ox - 3.1, oy, oz);
            dummy.updateMatrix();
            barPylonMesh.setMatrixAt(barCount * 2, dummy.matrix);
            dummy.position.set(ox + 3.1, oy, oz);
            dummy.updateMatrix();
            barPylonMesh.setMatrixAt(barCount * 2 + 1, dummy.matrix);
          }
          if (barFieldMesh) {
            dummy.position.set(ox, oy, oz);
            dummy.updateMatrix();
            barFieldMesh.setMatrixAt(barCount, dummy.matrix);
          }
          if (barBeamMesh) {
            dummy.position.set(ox, oy - 0.45, oz);
            dummy.updateMatrix();
            barBeamMesh.setMatrixAt(barCount * 3, dummy.matrix);
            dummy.position.set(ox, oy, oz);
            dummy.updateMatrix();
            barBeamMesh.setMatrixAt(barCount * 3 + 1, dummy.matrix);
            dummy.position.set(ox, oy + 0.45, oz);
            dummy.updateMatrix();
            barBeamMesh.setMatrixAt(barCount * 3 + 2, dummy.matrix);
          }
          barCount++;
        }
      } else {
        const orx = o.prevRx + (o.rx - o.prevRx) * alpha;
        const ory = o.prevRy + (o.ry - o.prevRy) * alpha;
        const orz = o.prevRz + (o.rz - o.prevRz) * alpha;
        dummy.position.set(ox, oy, oz);
        dummy.rotation.set(orx, ory, orz);
        dummy.scale.set(o.sx, o.sy, o.sz);
        dummy.updateMatrix();

        if (o.type === 'asteroid') {
          const bucket = o.bucket;
          const bMesh = asteroidMeshRefs.current[bucket];
          const bCount = scratch.asteroidBucketCounts[bucket];
          if (bMesh && bCount < MAX_ASTEROID_BUCKET) {
            bMesh.setMatrixAt(bCount, dummy.matrix);
            scratch.asteroidBucketCounts[bucket] = bCount + 1;
          }
        } else if (o.type === 'meteorite') {
          if (metCount < MAX_METEORITES) {
            if (metCoreMesh) metCoreMesh.setMatrixAt(metCount, dummy.matrix);
            if (metTailMesh) metTailMesh.setMatrixAt(metCount, dummy.matrix);
            metCount++;
          }
        } else if (debCount < MAX_DEBRIS) {
          if (debPlateMesh) debPlateMesh.setMatrixAt(debCount, dummy.matrix);
          if (debRodMesh) debRodMesh.setMatrixAt(debCount, dummy.matrix);
          debCount++;
        }
      }
    }

    for (let b = 0; b < ASTEROID_BUCKET_COUNT; b++) {
      const bMesh = asteroidMeshRefs.current[b];
      if (!bMesh) continue;
      const cnt = scratch.asteroidBucketCounts[b];
      bMesh.count = cnt;
      if (cnt > 0) bMesh.instanceMatrix.needsUpdate = true;
    }
    if (metCoreMesh) {
      metCoreMesh.count = metCount;
      if (metCount > 0) metCoreMesh.instanceMatrix.needsUpdate = true;
    }
    if (metTailMesh) {
      metTailMesh.count = metCount;
      if (metCount > 0) metTailMesh.instanceMatrix.needsUpdate = true;
    }
    if (debPlateMesh) {
      debPlateMesh.count = debCount;
      if (debCount > 0) debPlateMesh.instanceMatrix.needsUpdate = true;
    }
    if (debRodMesh) {
      debRodMesh.count = debCount;
      if (debCount > 0) debRodMesh.instanceMatrix.needsUpdate = true;
    }
    if (barPylonMesh) {
      barPylonMesh.count = barCount * 2;
      if (barCount > 0) barPylonMesh.instanceMatrix.needsUpdate = true;
    }
    if (barFieldMesh) {
      barFieldMesh.count = barCount;
      if (barCount > 0) barFieldMesh.instanceMatrix.needsUpdate = true;
    }
    if (barBeamMesh) {
      barBeamMesh.count = barCount * 3;
      if (barCount > 0) barBeamMesh.instanceMatrix.needsUpdate = true;
    }

    // Pooled Tumbling Rock Fragments
    const fragMesh = rockFragmentMeshRef.current;
    let fragCount = 0;
    for (let i = 0; i < sim.rockFragmentCount; i++) {
      if (fragCount >= MAX_ROCK_FRAGMENTS) break;
      const f = sim.rockFragments[i];
      const fx = f.prevX + (f.x - f.prevX) * alpha;
      const fy = f.prevY + (f.y - f.prevY) * alpha;
      const fz = f.prevZ + (f.z - f.prevZ) * alpha;
      const frx = f.prevRx + (f.rx - f.prevRx) * alpha;
      const fry = f.prevRy + (f.ry - f.prevRy) * alpha;
      const frz = f.prevRz + (f.rz - f.prevRz) * alpha;
      const fAge = f.prevAge + (f.age - f.prevAge) * alpha;
      const progress = fAge / f.maxAge;
      const fade = progress > 0.65 ? Math.max(0.01, 1 - (progress - 0.65) / 0.35) : 1;

      dummy.position.set(fx, fy, fz);
      dummy.rotation.set(frx, fry, frz);
      dummy.scale.set(f.sx * fade, f.sy * fade, f.sz * fade);
      dummy.updateMatrix();
      if (fragMesh) fragMesh.setMatrixAt(fragCount, dummy.matrix);
      fragCount++;
    }
    if (fragMesh) {
      fragMesh.count = fragCount;
      if (fragCount > 0) fragMesh.instanceMatrix.needsUpdate = true;
    }

    // Collectibles
    const coinMesh = coinMeshRef.current;
    const pwrMesh = powerupMeshRef.current;
    const pwrHaloMesh = powerupHaloMeshRef.current;
    let coinCount = 0;
    let pwrCount = 0;

    for (let i = 0; i < sim.collectibleCount; i++) {
      const c = sim.collectibles[i];
      const cx = c.prevX + (c.x - c.prevX) * alpha;
      const cy = c.prevY + (c.y - c.prevY) * alpha;
      const cz = c.prevZ + (c.z - c.prevZ) * alpha;
      const cry = c.prevRotY + (c.rotY - c.prevRotY) * alpha;

      dummy.position.set(cx, cy, cz);
      dummy.rotation.set(0, cry, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();

      if (c.type === 'coin') {
        if (coinMesh && coinCount < MAX_COINS) coinMesh.setMatrixAt(coinCount++, dummy.matrix);
      } else if (pwrCount < MAX_POWERUPS) {
        const col =
          c.type === 'energy'
            ? COLOR_POWERUP_ENERGY
            : c.type === 'health'
            ? COLOR_POWERUP_HEALTH
            : c.type === 'shield'
            ? COLOR_POWERUP_SHIELD
            : COLOR_POWERUP_OVERDRIVE;
        if (pwrMesh) {
          pwrMesh.setMatrixAt(pwrCount, dummy.matrix);
          pwrMesh.setColorAt(pwrCount, col);
        }
        if (pwrHaloMesh) {
          pwrHaloMesh.setMatrixAt(pwrCount, dummy.matrix);
          pwrHaloMesh.setColorAt(pwrCount, col);
        }
        pwrCount++;
      }
    }
    if (coinMesh) {
      coinMesh.count = coinCount;
      if (coinCount > 0) coinMesh.instanceMatrix.needsUpdate = true;
    }
    if (pwrMesh) {
      pwrMesh.count = pwrCount;
      if (pwrCount > 0) {
        pwrMesh.instanceMatrix.needsUpdate = true;
        if (pwrMesh.instanceColor) pwrMesh.instanceColor.needsUpdate = true;
      }
    }
    if (pwrHaloMesh) {
      pwrHaloMesh.count = pwrCount;
      if (pwrCount > 0) {
        pwrHaloMesh.instanceMatrix.needsUpdate = true;
        if (pwrHaloMesh.instanceColor) pwrHaloMesh.instanceColor.needsUpdate = true;
      }
    }

    // Mode-Special Instanced Updates (Gates, Crystals, Track Rails, AI Racers)
    if (modeRes) {
      const gRing = gateRingMeshRef.current;
      const gCore = gateCoreMeshRef.current;
      let gCount = 0;
      for (let i = 0; i < sim.gateCount; i++) {
        if (gCount >= MAX_GATES) break;
        const g = sim.gates[i];
        const gz = g.prevZ + (g.z - g.prevZ) * alpha;
        dummy.position.set(g.x, 0, gz);
        dummy.rotation.set(0, 0, sim.simTime * 1.4 + i);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        if (gRing) {
          gRing.setMatrixAt(gCount, dummy.matrix);
          gRing.setColorAt(gCount, g.color);
        }
        if (gCore) {
          gCore.setMatrixAt(gCount, dummy.matrix);
          gCore.setColorAt(gCount, g.color);
        }
        gCount++;
      }
      if (gRing) {
        gRing.count = gCount;
        if (gCount > 0) {
          gRing.instanceMatrix.needsUpdate = true;
          if (gRing.instanceColor) gRing.instanceColor.needsUpdate = true;
        }
      }
      if (gCore) {
        gCore.count = gCount;
        if (gCount > 0) {
          gCore.instanceMatrix.needsUpdate = true;
          if (gCore.instanceColor) gCore.instanceColor.needsUpdate = true;
        }
      }

      const crMesh = crystalMeshRef.current;
      let crCount = 0;
      for (let i = 0; i < sim.crystalCount; i++) {
        if (crCount >= MAX_CRYSTALS) break;
        const cr = sim.crystals[i];
        const crz = cr.prevZ + (cr.z - cr.prevZ) * alpha;
        const crRot = cr.prevRotY + (cr.rotY - cr.prevRotY) * alpha;
        dummy.position.set(cr.x, Math.sin(sim.simTime * 3 + i) * 0.3, crz);
        dummy.rotation.set(0.2, crRot, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        if (crMesh) {
          crMesh.setMatrixAt(crCount, dummy.matrix);
          crMesh.setColorAt(crCount, cr.color);
        }
        crCount++;
      }
      if (crMesh) {
        crMesh.count = crCount;
        if (crCount > 0) {
          crMesh.instanceMatrix.needsUpdate = true;
          if (crMesh.instanceColor) crMesh.instanceColor.needsUpdate = true;
        }
      }

      // Space Racing Rails & AI Racers
      const railMesh = trackRailMeshRef.current;
      if (mode.id === 'space_racing') {
        if (railMesh) {
          const offset = (sim.playerTrackDist * 1.4) % 30;
          let idx = 0;
          for (let seg = 0; seg < TRACK_RAIL_PAIRS; seg++) {
            const rz = -120 + seg * 30 + offset;
            dummy.rotation.set(0, 0, 0);
            dummy.scale.setScalar(1);
            dummy.position.set(-19.5, -0.8, rz);
            dummy.updateMatrix();
            railMesh.setMatrixAt(idx++, dummy.matrix);
            dummy.position.set(19.5, -0.8, rz);
            dummy.updateMatrix();
            railMesh.setMatrixAt(idx++, dummy.matrix);
          }
          railMesh.count = idx;
          railMesh.instanceMatrix.needsUpdate = true;
        }

        for (let r = 0; r < modeRes.racers.length; r++) {
          const slot = modeRes.racers[r];
          const relZ = iz - (sim.racerDist[r] - sim.playerTrackDist);
          slot.root.visible = relZ > -145 && relZ < 24;
          if (slot.root.visible) {
            slot.root.position.set(sim.racerX[r], Math.sin(sim.simTime * 3 + r) * 0.2, relZ);
            slot.root.rotation.z = (sim.racerTargetX[r] - sim.racerX[r]) * -0.05;
            slot.flame.scale.set(1, 1, 0.9 + Math.sin(sim.simTime * 30 + r) * 0.25);
          }
        }
      } else {
        if (railMesh) railMesh.count = 0;
        for (let r = 0; r < modeRes.racers.length; r++) {
          modeRes.racers[r].root.visible = false;
        }
      }
    }

    // Explosions
    const exCoreMesh = explosionCoreMeshRef.current;
    const exRingMesh = explosionRingMeshRef.current;
    let exCount = 0;
    for (let i = 0; i < sim.explosionCount; i++) {
      if (exCount >= MAX_EXPLOSIONS) break;
      const ex = sim.explosions[i];
      const iAge = ex.prevAge + (ex.age - ex.prevAge) * alpha;
      const progress = Math.min(1, iAge / ex.maxAge);
      const fade = progress > 0.72 ? 1 - (progress - 0.72) / 0.28 : 1;
      const s = ex.scale * (0.4 + progress * 2.2) * Math.max(0.01, fade);

      dummy.position.set(ex.x, ex.y, ex.z);
      dummy.rotation.set(0, progress * 1.8, 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();

      if (exCoreMesh) {
        exCoreMesh.setMatrixAt(exCount, dummy.matrix);
        exCoreMesh.setColorAt(exCount, ex.color);
      }
      if (exRingMesh) {
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(ex.scale * (0.5 + progress * 2.6) * Math.max(0.01, fade));
        dummy.updateMatrix();
        exRingMesh.setMatrixAt(exCount, dummy.matrix);
      }
      exCount++;
    }
    if (exCoreMesh) {
      exCoreMesh.count = exCount;
      if (exCount > 0) {
        exCoreMesh.instanceMatrix.needsUpdate = true;
        if (exCoreMesh.instanceColor) exCoreMesh.instanceColor.needsUpdate = true;
      }
    }
    if (exRingMesh) {
      exRingMesh.count = exCount;
      if (exCount > 0) exRingMesh.instanceMatrix.needsUpdate = true;
    }

    // Particles
    const partMesh = particleMeshRef.current;
    let partCount = 0;
    for (let i = 0; i < sim.particleCount; i++) {
      if (partCount >= MAX_PARTICLES) break;
      const pt = sim.particles[i];
      const ptx = pt.prevX + (pt.x - pt.prevX) * alpha;
      const pty = pt.prevY + (pt.y - pt.prevY) * alpha;
      const ptz = pt.prevZ + (pt.z - pt.prevZ) * alpha;
      const ptAge = pt.prevAge + (pt.age - pt.prevAge) * alpha;
      const life = Math.max(0, 1 - ptAge / pt.maxAge);

      dummy.position.set(ptx, pty, ptz);
      dummy.rotation.set(ptAge * 5, ptAge * 7, 0);
      dummy.scale.setScalar(pt.size * life);
      dummy.updateMatrix();

      if (partMesh) {
        partMesh.setMatrixAt(partCount, dummy.matrix);
        partMesh.setColorAt(partCount, pt.color);
      }
      partCount++;
    }
    if (partMesh) {
      partMesh.count = partCount;
      if (partCount > 0) {
        partMesh.instanceMatrix.needsUpdate = true;
        if (partMesh.instanceColor) partMesh.instanceColor.needsUpdate = true;
      }
    }

    // Throttled HUD sync (~15Hz)
    sim.hudSyncTimer += frameDt;
    if (sim.hudSyncTimer >= 0.065) {
      sim.hudSyncTimer = 0;
      let boss: EnemySlot | null = null;
      for (let i = 0; i < sim.enemyCount; i++) {
        if (sim.enemies[i].type === 'boss') {
          boss = sim.enemies[i];
          break;
        }
      }

      let racePos = 1;
      if (mode.id === 'space_racing') {
        for (let r = 0; r < 3; r++) {
          if (sim.racerDist[r] > sim.playerTrackDist) racePos++;
        }
      }

      let radarBlips: RadarBlip[] = [];
      if (mode.firstPerson) {
        scratch.radarBlips.length = 0;
        for (let i = 0; i < sim.enemyCount && scratch.radarBlips.length < 18; i++) {
          scratch.radarBlips.push({
            x: sim.enemies[i].x - sim.px,
            z: sim.enemies[i].z - sim.pz,
            kind: 'enemy',
          });
        }
        for (let i = 0; i < sim.obstacleCount && scratch.radarBlips.length < 24; i++) {
          scratch.radarBlips.push({
            x: sim.obstacles[i].x - sim.px,
            z: sim.obstacles[i].z - sim.pz,
            kind: 'obstacle',
          });
        }
        radarBlips = scratch.radarBlips.slice();
      }

      const currentWave = mode.waves[sim.waveIndex];
      const objProgress =
        mode.id === 'asteroid_survival'
          ? Math.min(45, Math.floor(sim.survivalTime))
          : mode.id === 'planet_explorer'
          ? sim.crystalsCollected
          : mode.id === 'nebula_adventure'
          ? sim.crystalsCollected
          : mode.id === 'cockpit_simulator'
          ? sim.enemiesDestroyed
          : mode.id === 'space_racing'
          ? Math.min(RACE_CHECKPOINTS, sim.nextCheckpoint - 1)
          : sim.waveIndex + 1;

      const objTarget =
        mode.id === 'asteroid_survival'
          ? 45
          : mode.id === 'planet_explorer'
          ? 8
          : mode.id === 'nebula_adventure'
          ? 10
          : mode.id === 'cockpit_simulator'
          ? 12
          : mode.id === 'space_racing'
          ? RACE_CHECKPOINTS
          : mode.waves.length;

      const objLabel =
        mode.id === 'asteroid_survival'
          ? 'SURVIVAL TIME'
          : mode.id === 'planet_explorer'
          ? 'CRYSTALS MINED'
          : mode.id === 'nebula_adventure'
          ? 'ENERGY CORES'
          : mode.id === 'cockpit_simulator'
          ? 'HOSTILES CLEARED'
          : mode.id === 'space_racing'
          ? 'CHECKPOINTS'
          : 'COMBAT WAVE';

      const speedKms =
        mode.id === 'space_racing'
          ? Math.round(sim.raceSpeed * 8.4)
          : Math.round(420 + (sim.boosting ? 290 : 0) - sim.pvz * 9);

      store.updateHud({
        modeId: mode.id,
        health: Math.ceil(sim.health),
        maxHealth: sim.maxHealth,
        shield: Math.ceil(sim.shield),
        maxShield: sim.maxShield,
        energy: Math.round(sim.energy),
        maxEnergy: sim.maxEnergy,
        score: Math.round(sim.score),
        sessionCoins: sim.sessionCoins,
        enemiesDestroyed: sim.enemiesDestroyed,
        obstaclesDestroyed: sim.obstaclesDestroyed,
        waveIndex: sim.waveIndex,
        totalWaves: mode.waves.length,
        waveLabel: currentWave?.label || mode.subtitle,
        stationHealth: Math.ceil(sim.stationHealth),
        stationMaxHealth: sim.stationMaxHealth,
        bossName: boss ? 'LEVIATHAN DREADNOUGHT' : null,
        bossHealth: boss ? Math.max(0, Math.ceil(boss.hp)) : 0,
        bossMaxHealth: boss ? boss.maxHp : 0,
        bossPhase: sim.bossPhase,
        overdriveTime: sim.overdriveTime,
        boosting: sim.boosting,
        bannerText: sim.bannerText,
        objectiveLabel: objLabel,
        objectiveProgress: objProgress,
        objectiveTarget: objTarget,
        locationsDiscovered: sim.locationsDiscovered,
        locationsTotal: 3,
        speedKms,
        rollDeg: Math.round((sim.roll * 180) / Math.PI),
        pitchDeg: Math.round((sim.pitch * 180) / Math.PI),
        racePosition: racePos,
        raceTotalRacers: 4,
        raceTime: sim.raceTime,
        radarBlips,
      });
    }
  });

  return (
    <>
      <SpaceEnvironment
        environment={mode.environment}
        quality={effectiveQuality}
        speedMultiplierRef={speedMultiplierRef}
        showStation={Boolean(mode.defendStation)}
        stationHealthRatioRef={stationHealthRatioRef}
        playerPosRef={playerPosRef}
      />

      {/* 3D FIRST-PERSON COCKPIT INTERIOR (rendered only in cockpit mode) */}
      {mode.firstPerson && (
        <CockpitInterior
          telemetryRef={cockpitTelemetryRef}
          visible={playPhase === 'active' || playPhase === 'paused' || playPhase === 'briefing'}
        />
      )}

      {/* PLAYER ROCKET (hidden in First-Person Cockpit Simulator to prevent canopy clipping) */}
      <group ref={playerGroupRef} position={[0, 0, 2]} visible={!mode.firstPerson}>
        <RocketModel
          config={activeRocket}
          boosting={boostingView}
          throttle={0.9}
          showExhaustParticles={!mode.firstPerson}
          scale={0.78}
          quality={effectiveQuality}
          engineActive={playPhase === 'active'}
        />
      </group>

      {/* POOLED ENEMIES */}
      <primitive object={enemyPoolRes.container} />

      {/* MODE-SPECIFIC POOLED ENTITIES (only mounted for modes that use them) */}
      {modeRes && (
        <>
          <instancedMesh
            ref={gateRingMeshRef}
            args={[modeRes.gateRingGeo, modeRes.gateRingMat, MAX_GATES]}
            frustumCulled={false}
          />
          <instancedMesh
            ref={gateCoreMeshRef}
            args={[modeRes.gateCoreGeo, modeRes.gateCoreMat, MAX_GATES]}
            frustumCulled={false}
          />
          <instancedMesh
            ref={crystalMeshRef}
            args={[modeRes.crystalGeo, modeRes.crystalMat, MAX_CRYSTALS]}
            frustumCulled={false}
          />
          <instancedMesh
            ref={trackRailMeshRef}
            args={[modeRes.trackRailGeo, modeRes.trackRailMat, TRACK_RAIL_PAIRS * 2]}
            frustumCulled={false}
          />
          <primitive object={modeRes.racerContainer} />
        </>
      )}

      {/* POOLED PROJECTILES */}
      <instancedMesh
        ref={projOrbMeshRef}
        args={[instRes.projOrbGeo, instRes.projOrbMat, MAX_PROJ_ORBS]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={projBoltMeshRef}
        args={[instRes.projBoltGeo, instRes.projBoltMat, MAX_PROJ_BOLTS]}
        frustumCulled={false}
      />

      {/* POOLED OBSTACLES (6 AsteroidCategories x 3 Geometry Variations + Rock Fragments) */}
      {ASTEROID_MESH_SLOTS.map((slot) => (
        <instancedMesh
          key={slot.key}
          ref={(el) => {
            asteroidMeshRefs.current[slot.bucket] = el;
          }}
          args={[
            instRes.asteroidGeosByCategory[slot.category][slot.variant],
            instRes.asteroidMatsByCategory[slot.category],
            MAX_ASTEROID_BUCKET,
          ]}
          frustumCulled={false}
        />
      ))}
      <instancedMesh
        ref={rockFragmentMeshRef}
        args={[instRes.rockFragmentGeo, instRes.rockFragmentMat, MAX_ROCK_FRAGMENTS]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={meteorCoreMeshRef}
        args={[instRes.meteorCoreGeo, instRes.meteorCoreMat, MAX_METEORITES]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={meteorTailMeshRef}
        args={[instRes.meteorTailGeo, instRes.meteorTailMat, MAX_METEORITES]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={debrisPlateMeshRef}
        args={[instRes.debrisPlateGeo, instRes.debrisPlateMat, MAX_DEBRIS]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={debrisRodMeshRef}
        args={[instRes.debrisRodGeo, instRes.debrisRodMat, MAX_DEBRIS]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={barrierPylonMeshRef}
        args={[instRes.barrierPylonGeo, instRes.barrierPylonMat, MAX_BARRIERS * 2]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={barrierFieldMeshRef}
        args={[instRes.barrierFieldGeo, instRes.barrierFieldMat, MAX_BARRIERS]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={barrierBeamMeshRef}
        args={[instRes.barrierBeamGeo, instRes.barrierBeamMat, MAX_BARRIERS * 3]}
        frustumCulled={false}
      />

      {/* POOLED COLLECTIBLES */}
      <instancedMesh
        ref={coinMeshRef}
        args={[instRes.coinGeo, instRes.coinMat, MAX_COINS]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={powerupMeshRef}
        args={[instRes.powerupGeo, instRes.powerupMat, MAX_POWERUPS]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={powerupHaloMeshRef}
        args={[instRes.powerupHaloGeo, instRes.powerupHaloMat, MAX_POWERUPS]}
        frustumCulled={false}
      />

      {/* POOLED EXPLOSIONS & PARTICLES */}
      <instancedMesh
        ref={explosionCoreMeshRef}
        args={[instRes.explosionCoreGeo, instRes.explosionCoreMat, MAX_EXPLOSIONS]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={explosionRingMeshRef}
        args={[instRes.explosionRingGeo, instRes.explosionRingMat, MAX_EXPLOSIONS]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={particleMeshRef}
        args={[instRes.particleGeo, instRes.particleMat, MAX_PARTICLES]}
        frustumCulled={false}
      />
    </>
  );
};
