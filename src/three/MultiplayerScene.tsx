import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import { usePlayerControls } from '../game/usePlayerControls';
import { MultiplayerClient } from '../network/MultiplayerClient';
import { useGameStore } from '../store/useGameStore';
import { useMultiplayerStore } from '../store/useMultiplayerStore';
import type { EnemyType, RocketConfig, UpgradesState } from '../types/game';
import type {
  MultiplayerGameModeId,
  NetCollectibleState,
  NetEnemyState,
  NetGateState,
  NetObstacleState,
  NetPlayerState,
  NetProjectileState,
  PlayerTeam,
  WorldSnapshot,
} from '../types/multiplayer';
import {
  ASTEROID_CATEGORIES,
  ASTEROID_VARIANTS_PER_CATEGORY,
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

const INPUT_SEND_INTERVAL = 1 / 30;
const INTERP_DELAY_MS = 85;
const MAX_EXTRAPOLATION_SEC = 0.08;
const MAX_REMOTE_PLAYERS = 7;
const MAX_PENDING_INPUTS = 64;

const MAX_PROJ_ORBS = 120;
const MAX_PROJ_BOLTS = 220;

const MAX_ASTEROID_BUCKET = 24;
const MAX_ROCK_FRAGMENTS = 192;
const MAX_TRACKED_ROCKS = 64;
const MAX_METEORITES = 32;
const MAX_DEBRIS = 32;
const MAX_BARRIERS = 24;

const ASTEROID_BUCKET_COUNT = ASTEROID_CATEGORIES.length * ASTEROID_VARIANTS_PER_CATEGORY;
const ASTEROID_MESH_SLOTS = ASTEROID_CATEGORIES.flatMap((category, catIdx) =>
  ([0, 1, 2] as const).map((variant) => ({
    key: `${category}_${variant}`,
    category,
    variant,
    bucket: catIdx * ASTEROID_VARIANTS_PER_CATEGORY + variant,
  }))
);

const MAX_COINS = 48;
const MAX_POWERUPS = 48;

const MAX_EXPLOSIONS = 48;
const MAX_PARTICLES = 280;

const MAX_GATES = 12;
const MAX_CRYSTALS = 32;
const TRACK_RAIL_PAIRS = 6;

const COLOR_WHITE = new THREE.Color('#ffffff');
const COLOR_POWERUP_ENERGY = new THREE.Color('#00f0ff');
const COLOR_POWERUP_HEALTH = new THREE.Color('#10b981');
const COLOR_POWERUP_SHIELD = new THREE.Color('#a855f7');
const COLOR_POWERUP_OVERDRIVE = new THREE.Color('#ff6b00');
const COLOR_CRYSTAL_EMERALD = new THREE.Color('#34d399');
const COLOR_GATE_CLEARED = new THREE.Color('#10b981');

const TEAM_STYLES: Record<PlayerTeam, { label: string; badge: string; border: string }> = {
  alpha: {
    label: 'ALPHA',
    badge: 'bg-cyan-500/25 text-cyan-200 border-cyan-400/60',
    border: 'border-cyan-400/50',
  },
  bravo: {
    label: 'BRAVO',
    badge: 'bg-orange-500/25 text-orange-200 border-orange-400/60',
    border: 'border-orange-400/50',
  },
  coop: {
    label: 'SQUAD',
    badge: 'bg-emerald-500/25 text-emerald-200 border-emerald-400/60',
    border: 'border-emerald-400/50',
  },
};

interface PendingInput {
  seq: number;
  dt: number;
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  boost: boolean;
}

interface ExplosionSlot {
  x: number;
  y: number;
  z: number;
  age: number;
  maxAge: number;
  scale: number;
  color: THREE.Color;
}

interface ParticleSlot {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxAge: number;
  size: number;
  color: THREE.Color;
}

interface RockFragmentSlot {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  spinX: number;
  spinY: number;
  spinZ: number;
  sx: number;
  sy: number;
  sz: number;
  age: number;
  maxAge: number;
}

interface TrackedRockSlot {
  id: number;
  x: number;
  y: number;
  z: number;
  vz: number;
  scale: number;
}

interface RemoteRosterEntry {
  playerId: string;
  username: string;
  team: PlayerTeam;
  rocketConfig: RocketConfig;
}

interface RemotePlayerHandle {
  update: (
    x: number,
    y: number,
    z: number,
    pitch: number,
    yaw: number,
    roll: number,
    alive: boolean,
    connected: boolean,
    boosting: boolean,
    health: number,
    maxHealth: number,
    shield: number,
    maxShield: number
  ) => void;
}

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

function stepPredictedKinematics(
  state: {
    x: number;
    z: number;
    vx: number;
    vz: number;
    roll: number;
    pitch: number;
    energy: number;
    maxEnergy: number;
  },
  input: { forward: boolean; backward: boolean; left: boolean; right: boolean; boost: boolean },
  dt: number,
  speedBonus: number,
  upgrades: UpgradesState
): boolean {
  const wantsBoost = input.boost && state.energy > 4;
  const boostDrain = Math.max(12, 22 - upgrades.enginePower * 2);
  if (wantsBoost) {
    state.energy = Math.max(0, state.energy - boostDrain * dt);
  } else {
    const regen = 12 + upgrades.energyCapacity * 2.5;
    state.energy = Math.min(state.maxEnergy, state.energy + regen * dt);
  }

  const boostMult = wantsBoost ? 1.55 + upgrades.enginePower * 0.08 : 1.0;
  const maxLatSpeed = 19.5 * speedBonus * boostMult;
  const maxFwdSpeed = 15.0 * speedBonus * boostMult;

  const targetVx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const targetVz = (input.backward ? 1 : 0) - (input.forward ? 1 : 0);
  const moveAlpha = 1 - Math.exp(-10 * dt);

  state.vx = lerp(state.vx, targetVx * maxLatSpeed, moveAlpha);
  state.vz = lerp(state.vz, targetVz * maxFwdSpeed, moveAlpha);
  state.x = clamp(state.x + state.vx * dt, -17.5, 17.5);
  state.z = clamp(state.z + state.vz * dt, -11, 7.5);
  state.roll = lerp(state.roll, -state.vx * 0.032, moveAlpha);
  state.pitch = lerp(state.pitch, -state.vz * 0.014, moveAlpha);

  return wantsBoost;
}

function createExplosionPool(): ExplosionSlot[] {
  const arr: ExplosionSlot[] = new Array(MAX_EXPLOSIONS);
  for (let i = 0; i < MAX_EXPLOSIONS; i++) {
    arr[i] = {
      x: 0,
      y: 0,
      z: 0,
      age: 0,
      maxAge: 0.48,
      scale: 1,
      color: new THREE.Color('#ff6b00'),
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
      vx: 0,
      vy: 0,
      vz: 0,
      age: 0,
      maxAge: 0.5,
      size: 0.25,
      color: new THREE.Color('#ff6b00'),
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
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      spinX: 0,
      spinY: 0,
      spinZ: 0,
      sx: 1,
      sy: 1,
      sz: 1,
      age: 0,
      maxAge: 0.9,
    };
  }
  return arr;
}

function createTrackedRockPool(): TrackedRockSlot[] {
  const arr: TrackedRockSlot[] = new Array(MAX_TRACKED_ROCKS);
  for (let i = 0; i < MAX_TRACKED_ROCKS; i++) {
    arr[i] = { id: 0, x: 0, y: 0, z: 0, vz: 0, scale: 1 };
  }
  return arr;
}

function buildRosterSignature(players: RemoteRosterEntry[]): string {
  return players
    .map(
      (p) =>
        `${p.playerId}:${p.username}:${p.team}:${p.rocketConfig.id}:${p.rocketConfig.bodyShape}:${p.rocketConfig.bodyLength}:${p.rocketConfig.bodyMaterial}:${p.rocketConfig.color}:${p.rocketConfig.accentColor}:${p.rocketConfig.engineType}:${p.rocketConfig.wingType}:${p.rocketConfig.noseType}:${p.rocketConfig.flameColor}:${p.rocketConfig.energyAura}`
    )
    .join('|');
}

interface RemoteRocketActorProps {
  entry: RemoteRosterEntry;
  quality: 'low' | 'medium' | 'high';
  matchActive: boolean;
  registerHandle: (playerId: string, handle: RemotePlayerHandle | null) => void;
}

const RemoteRocketActor: React.FC<RemoteRocketActorProps> = React.memo(
  ({ entry, quality, matchActive, registerHandle }) => {
    const groupRef = useRef<THREE.Group>(null);
    const cardRef = useRef<HTMLDivElement>(null);
    const hpFillRef = useRef<HTMLDivElement>(null);
    const shieldFillRef = useRef<HTMLDivElement>(null);
    const [boosting, setBoosting] = useState(false);
    const [aliveState, setAliveState] = useState(true);
    const stateCacheRef = useRef({ boosting: false, alive: true });

    const teamStyle = TEAM_STYLES[entry.team] || TEAM_STYLES.coop;

    useEffect(() => {
      const handle: RemotePlayerHandle = {
        update: (
          x,
          y,
          z,
          pitch,
          yaw,
          roll,
          alive,
          connected,
          isBoosting,
          health,
          maxHealth,
          shield,
          maxShield
        ) => {
          const visible = alive && connected;
          if (groupRef.current) {
            groupRef.current.visible = visible;
            if (visible) {
              groupRef.current.position.set(x, y, z);
              groupRef.current.rotation.set(pitch, yaw, roll);
            }
          }
          if (cardRef.current) {
            cardRef.current.style.display = visible ? 'block' : 'none';
          }
          if (hpFillRef.current) {
            const hpPct = clamp((health / Math.max(1, maxHealth)) * 100, 0, 100);
            hpFillRef.current.style.width = `${hpPct}%`;
          }
          if (shieldFillRef.current) {
            const shPct = clamp((shield / Math.max(1, maxShield)) * 100, 0, 100);
            shieldFillRef.current.style.width = `${shPct}%`;
          }
          if (stateCacheRef.current.boosting !== isBoosting) {
            stateCacheRef.current.boosting = isBoosting;
            setBoosting(isBoosting);
          }
          if (stateCacheRef.current.alive !== visible) {
            stateCacheRef.current.alive = visible;
            setAliveState(visible);
          }
        },
      };
      registerHandle(entry.playerId, handle);
      return () => {
        registerHandle(entry.playerId, null);
      };
    }, [entry.playerId, registerHandle]);

    return (
      <group ref={groupRef} visible={false}>
        <RocketModel
          config={entry.rocketConfig}
          boosting={boosting}
          throttle={0.85}
          showExhaustParticles={aliveState}
          scale={0.78}
          quality={quality}
          engineActive={matchActive && aliveState}
        />
        <Html position={[0, 1.95, 0]} center distanceFactor={20} zIndexRange={[10, 0]}>
          <div
            ref={cardRef}
            style={{ display: 'none' }}
            className={`pointer-events-none select-none min-w-[110px] rounded-lg bg-slate-950/80 backdrop-blur-sm border ${teamStyle.border} px-2 py-1 shadow-lg`}
          >
            <div className="flex items-center justify-between gap-1.5 text-[10px] leading-tight mb-1">
              <span
                className={`px-1 rounded border text-[8px] font-display font-bold ${teamStyle.badge}`}
              >
                {teamStyle.label}
              </span>
              <span className="font-bold text-white truncate max-w-[78px]">
                {entry.username}
              </span>
            </div>
            <div className="h-1 w-full rounded-full bg-slate-800 overflow-hidden mb-0.5">
              <div
                ref={hpFillRef}
                className="h-full bg-gradient-to-r from-emerald-400 to-cyan-400"
                style={{ width: '100%' }}
              />
            </div>
            <div className="h-1 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                ref={shieldFillRef}
                className="h-full bg-gradient-to-r from-purple-500 to-fuchsia-400"
                style={{ width: '100%' }}
              />
            </div>
          </div>
        </Html>
      </group>
    );
  }
);
RemoteRocketActor.displayName = 'RemoteRocketActor';

export const MultiplayerScene: React.FC = () => {
  const { camera, gl, scene } = useThree();

  const effectiveQuality = useGameStore((s) => s.effectiveQuality);
  const settings = useGameStore((s) => s.settings);
  const localRocketConfig = useGameStore((s) => s.getActiveRocket());
  const localUpgrades = useGameStore((s) => s.upgrades);

  const playerId = useMultiplayerStore((s) => s.playerId);
  const currentRoom = useMultiplayerStore((s) => s.currentRoom);
  const inMultiplayerMatch = useMultiplayerStore((s) => s.inMultiplayerMatch);
  const matchResult = useMultiplayerStore((s) => s.matchResult);
  const cameraMode = useMultiplayerStore((s) => s.cameraMode);
  const latestSnapshot = useMultiplayerStore((s) => s.latestSnapshot);

  const modeId: MultiplayerGameModeId =
    latestSnapshot?.modeId ?? currentRoom?.config.modeId ?? 'galaxy_war';
  const environment =
    latestSnapshot?.environment ?? currentRoom?.config.environment ?? 'deep_space';
  const isCockpit = cameraMode === 'cockpit';
  const matchActive = inMultiplayerMatch && !matchResult;

  const localPlayerFromLatest = useMemo(() => {
    if (!latestSnapshot) return null;
    return latestSnapshot.players.find((p) => p.playerId === playerId) ?? null;
  }, [latestSnapshot, playerId]);

  const localAlive = localPlayerFromLatest ? localPlayerFromLatest.alive : true;
  const localActiveRocket = localPlayerFromLatest?.rocketConfig ?? localRocketConfig;

  const [localBoostingView, setLocalBoostingView] = useState(false);
  const [remoteRoster, setRemoteRoster] = useState<RemoteRosterEntry[]>([]);
  const rosterSigRef = useRef('');

  // Keep remote player RocketModels mounted stably across snapshots
  useEffect(() => {
    const sourcePlayers =
      latestSnapshot?.players ??
      currentRoom?.players.map((p) => ({
        playerId: p.playerId,
        username: p.username,
        team: p.team,
        rocketConfig: p.rocketConfig,
      })) ??
      [];

    const filtered: RemoteRosterEntry[] = [];
    for (let i = 0; i < sourcePlayers.length && filtered.length < MAX_REMOTE_PLAYERS; i++) {
      const p = sourcePlayers[i];
      if (p.playerId === playerId) continue;
      filtered.push({
        playerId: p.playerId,
        username: p.username,
        team: p.team,
        rocketConfig: p.rocketConfig,
      });
    }

    const sig = buildRosterSignature(filtered);
    if (sig !== rosterSigRef.current) {
      rosterSigRef.current = sig;
      setRemoteRoster(filtered);
    }
  }, [latestSnapshot, currentRoom, playerId]);

  const remoteHandlesRef = useRef<Map<string, RemotePlayerHandle>>(new Map());
  const registerRemoteHandle = useMemo(
    () => (id: string, handle: RemotePlayerHandle | null) => {
      if (handle) remoteHandlesRef.current.set(id, handle);
      else remoteHandlesRef.current.delete(id);
    },
    []
  );

  // Controls (Escape is handled by MultiplayerHud)
  const noopPause = useMemo(() => () => {}, []);
  const controlsRef = usePlayerControls(matchActive, noopPause);

  // Refs for local rocket & SpaceEnvironment dynamic parameters
  const localGroupRef = useRef<THREE.Group>(null);
  const playerPosRef = useRef(new THREE.Vector3(0, 0, 2.5));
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

  // InstancedMesh refs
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

  const gateRingMeshRef = useRef<THREE.InstancedMesh>(null);
  const gateCoreMeshRef = useRef<THREE.InstancedMesh>(null);
  const crystalMeshRef = useRef<THREE.InstancedMesh>(null);
  const trackRailMeshRef = useRef<THREE.InstancedMesh>(null);

  // Pooled GPU resources
  const instRes = useMemo(() => createGameplayInstancedResources(), []);
  const enemyPoolRes = useMemo(() => createEnemyPoolResources(), []);
  const usesModeSpecial = modeId === 'space_racing' || modeId === 'planet_explorer';
  const modeRes = useMemo(
    () => (usesModeSpecial ? createModeSpecialResources() : null),
    [usesModeSpecial]
  );

  // Pre-allocated scratch buffers & lookup maps (zero allocations in useFrame)
  const scratch = useMemo(
    () => ({
      dummy: new THREE.Object3D(),
      color: new THREE.Color(),
      camTarget: new THREE.Vector3(),
      camLook: new THREE.Vector3(),
      camLookCur: new THREE.Vector3(0, 0.4, -18),
      cockpitBlend: 0,
      boostPull: 0,
      camRoll: 0,
      prevPlayers: new Map<string, NetPlayerState>(),
      prevProjectiles: new Map<number, NetProjectileState>(),
      prevEnemies: new Map<number, NetEnemyState>(),
      prevObstacles: new Map<number, NetObstacleState>(),
      prevCollectibles: new Map<number, NetCollectibleState>(),
      prevGates: new Map<number, NetGateState>(),
      asteroidBucketCounts: new Int16Array(ASTEROID_BUCKET_COUNT),
      liveRockIds: new Set<number>(),
    }),
    []
  );

  // GPU resource disposal on unmount
  useEffect(() => {
    return () => {
      AudioManager.stopEngine();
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

  // Client prediction, reconciliation, input sequencer, & FX pools
  const runtimeRef = useRef({
    elapsed: 0,
    inputAccum: 0,
    inputSeq: 0,
    pendingInputs: [] as PendingInput[],

    initialized: false,
    alive: true,
    x: 0,
    z: 2.5,
    prevX: 0,
    prevZ: 2.5,
    vx: 0,
    vz: 0,
    roll: 0,
    pitch: 0,
    prevRoll: 0,
    prevPitch: 0,
    energy: 100,
    maxEnergy: 100,
    visOffsetX: 0,
    visOffsetZ: 0,
    boosting: false,
    wasBoosting: false,
    lastViewBoosting: false,
    localFireCooldown: 0,

    lastReconciledTick: -1,
    lastExplosionTick: -1,
    lastObstacleTick: -1,
    lastLocalVitalSum: -1,
    shakeIntensity: 0,

    explosions: createExplosionPool(),
    explosionCount: 0,
    particles: createParticlePool(),
    particleCount: 0,
    rockFragments: createRockFragmentPool(),
    rockFragmentCount: 0,
    trackedRocks: createTrackedRockPool(),
    trackedRockCount: 0,
  });

  // Reset prediction state when entering a new room/match
  useEffect(() => {
    const rt = runtimeRef.current;
    rt.elapsed = 0;
    rt.inputAccum = 0;
    rt.inputSeq = 0;
    rt.pendingInputs.length = 0;
    rt.initialized = false;
    rt.alive = true;
    rt.x = 0;
    rt.z = 2.5;
    rt.prevX = 0;
    rt.prevZ = 2.5;
    rt.vx = 0;
    rt.vz = 0;
    rt.roll = 0;
    rt.pitch = 0;
    rt.prevRoll = 0;
    rt.prevPitch = 0;
    rt.visOffsetX = 0;
    rt.visOffsetZ = 0;
    rt.boosting = false;
    rt.wasBoosting = false;
    rt.lastViewBoosting = false;
    rt.localFireCooldown = 0;
    rt.lastReconciledTick = -1;
    rt.lastExplosionTick = -1;
    rt.lastObstacleTick = -1;
    rt.lastLocalVitalSum = -1;
    rt.shakeIntensity = 0;
    rt.explosionCount = 0;
    rt.particleCount = 0;
    rt.rockFragmentCount = 0;
    rt.trackedRockCount = 0;
    playerPosRef.current.set(0, 0, 2.5);
    scratch.cockpitBlend = useMultiplayerStore.getState().cameraMode === 'cockpit' ? 1 : 0;
    scratch.boostPull = 0;
    scratch.camRoll = 0;
    scratch.camLookCur.set(0, 0.4, -18);
  }, [currentRoom?.roomId, scratch]);

  useFrame((_, rawDt) => {
    const frameDt = Math.min(rawDt, 0.05);
    const rt = runtimeRef.current;
    rt.elapsed += frameDt;

    const mpState = useMultiplayerStore.getState();
    const snapBuffer = mpState.snapshotBuffer;
    const latest = mpState.latestSnapshot;
    const activePlayerId = mpState.playerId;
    const curModeId: MultiplayerGameModeId =
      latest?.modeId ?? mpState.currentRoom?.config.modeId ?? 'galaxy_war';
    const cockpitView = mpState.cameraMode === 'cockpit';
    const isMatchLive = mpState.inMultiplayerMatch && !mpState.matchResult;

    const input = controlsRef.current;
    const bonuses = computeServerRocketBonuses(localActiveRocket);
    const speedBonus =
      1 + localUpgrades.speed * 0.08 + (bonuses.speed - 60) * 0.005;

    // 1. RECONCILE WITH LATEST AUTHORITATIVE SNAPSHOT & PROCESS EXPLOSION EVENTS
    if (latest) {
      stationHealthRatioRef.current =
        latest.stationHealth / Math.max(1, latest.stationMaxHealth);

      // Process explosion events across any unseen snapshot frames
      let playedExSfx = false;
      const particleBudget =
        effectiveQuality === 'low' ? 5 : effectiveQuality === 'medium' ? 9 : 14;

      for (let f = 0; f < snapBuffer.length; f++) {
        const frameSnap = snapBuffer[f].snapshot;
        if (frameSnap.tick <= rt.lastExplosionTick) continue;
        rt.lastExplosionTick = frameSnap.tick;

        for (let k = 0; k < frameSnap.explosions.length; k++) {
          const ev = frameSnap.explosions[k];
          if (rt.explosionCount < MAX_EXPLOSIONS) {
            const ex = rt.explosions[rt.explosionCount++];
            ex.x = ev.x;
            ex.y = ev.y;
            ex.z = ev.z;
            ex.age = 0;
            ex.maxAge = ev.scale > 2.5 ? 0.85 : 0.46;
            ex.scale = ev.scale;
            ex.color.set(ev.color);
          }

          const count = ev.scale > 2.5 ? particleBudget * 2 : particleBudget;
          for (let p = 0; p < count; p++) {
            if (rt.particleCount >= MAX_PARTICLES) break;
            const pt = rt.particles[rt.particleCount++];
            const ang = Math.random() * Math.PI * 2;
            const spd = (3.5 + Math.random() * 11) * Math.min(2.2, ev.scale);
            pt.x = ev.x;
            pt.y = ev.y;
            pt.z = ev.z;
            pt.vx = Math.cos(ang) * spd;
            pt.vy = (Math.random() - 0.35) * spd * 0.7;
            pt.vz = Math.sin(ang) * spd;
            pt.age = 0;
            pt.maxAge = 0.35 + Math.random() * 0.35;
            pt.size = (0.2 + Math.random() * 0.28) * Math.min(2, ev.scale);
            pt.color.set(ev.color);
          }

          if (!playedExSfx && ev.kind !== 'hit') {
            AudioManager.playExplosion(ev.kind === 'boss' || ev.kind === 'station' || ev.scale >= 1.8);
            playedExSfx = true;
          }
          if (ev.kind === 'boss' || ev.kind === 'station') {
            rt.shakeIntensity = Math.min(1.6, rt.shakeIntensity + 0.55);
          }
        }
      }

      // Detect destroyed asteroids/meteorites across snapshots -> spawn 4-8 tumbling rock fragments
      if (latest.tick !== rt.lastObstacleTick) {
        rt.lastObstacleTick = latest.tick;
        scratch.liveRockIds.clear();
        for (let i = 0; i < latest.obstacles.length; i++) {
          const obs = latest.obstacles[i];
          if (obs.type === 'asteroid' || obs.type === 'meteorite') {
            scratch.liveRockIds.add(obs.id);
          }
        }
        for (let i = 0; i < rt.trackedRockCount; i++) {
          const tr = rt.trackedRocks[i];
          if (!scratch.liveRockIds.has(tr.id) && tr.z < 14) {
            const fragCount = 4 + (tr.id % 5);
            for (let k = 0; k < fragCount; k++) {
              if (rt.rockFragmentCount >= MAX_ROCK_FRAGMENTS) break;
              const frag = rt.rockFragments[rt.rockFragmentCount++];
              const angle = Math.random() * Math.PI * 2;
              const speed = (5.0 + Math.random() * 10.5) * Math.min(1.8, Math.max(0.75, tr.scale));
              frag.x = tr.x + (Math.random() - 0.5) * 0.65;
              frag.y = tr.y + (Math.random() - 0.5) * 0.45;
              frag.z = tr.z + (Math.random() - 0.5) * 0.65;
              frag.vx = Math.cos(angle) * speed;
              frag.vy = (Math.random() - 0.4) * speed;
              frag.vz = Math.sin(angle) * speed * 0.65 + tr.vz * 0.42;
              frag.rx = Math.random() * Math.PI * 2;
              frag.ry = Math.random() * Math.PI * 2;
              frag.rz = Math.random() * Math.PI * 2;
              frag.spinX = (Math.random() - 0.5) * 10;
              frag.spinY = (Math.random() - 0.5) * 10;
              frag.spinZ = (Math.random() - 0.5) * 10;
              const s = (0.38 + Math.random() * 0.5) * Math.min(1.6, Math.max(0.65, tr.scale));
              frag.sx = s * (0.75 + Math.random() * 0.55);
              frag.sy = s * (0.65 + Math.random() * 0.55);
              frag.sz = s * (0.75 + Math.random() * 0.55);
              frag.age = 0;
              frag.maxAge = 0.72 + Math.random() * 0.48;
            }
          }
        }
        let nextTracked = 0;
        for (let i = 0; i < latest.obstacles.length && nextTracked < MAX_TRACKED_ROCKS; i++) {
          const obs = latest.obstacles[i];
          if (obs.type === 'asteroid' || obs.type === 'meteorite') {
            const tr = rt.trackedRocks[nextTracked++];
            tr.id = obs.id;
            tr.x = obs.x;
            tr.y = obs.y;
            tr.z = obs.z;
            tr.vz = obs.vz;
            tr.scale = obs.scale || 1;
          }
        }
        rt.trackedRockCount = nextTracked;
      }

      // Server reconciliation for local player
      if (latest.tick !== rt.lastReconciledTick) {
        rt.lastReconciledTick = latest.tick;
        const srvLocal = latest.players.find((p) => p.playerId === activePlayerId);

        if (srvLocal) {
          rt.maxEnergy = srvLocal.maxEnergy;

          const vitalSum = srvLocal.health + srvLocal.shield;
          if (rt.lastLocalVitalSum >= 0 && vitalSum < rt.lastLocalVitalSum - 1) {
            AudioManager.playHit();
            rt.shakeIntensity = Math.min(1.5, rt.shakeIntensity + 0.65);
          }
          rt.lastLocalVitalSum = vitalSum;

          if (!srvLocal.alive) {
            rt.alive = false;
            rt.pendingInputs.length = 0;
            rt.x = srvLocal.x;
            rt.z = srvLocal.z;
            rt.prevX = srvLocal.x;
            rt.prevZ = srvLocal.z;
            rt.vx = 0;
            rt.vz = 0;
            rt.visOffsetX = 0;
            rt.visOffsetZ = 0;
          } else if (!rt.initialized || !rt.alive) {
            rt.initialized = true;
            rt.alive = true;
            rt.x = srvLocal.x;
            rt.z = srvLocal.z;
            rt.prevX = srvLocal.x;
            rt.prevZ = srvLocal.z;
            rt.vx = srvLocal.vx;
            rt.vz = srvLocal.vz;
            rt.roll = srvLocal.roll;
            rt.pitch = srvLocal.pitch;
            rt.prevRoll = srvLocal.roll;
            rt.prevPitch = srvLocal.pitch;
            rt.energy = srvLocal.energy;
            rt.visOffsetX = 0;
            rt.visOffsetZ = 0;
            rt.pendingInputs.length = 0;
          } else {
            const oldVisX = rt.x + rt.visOffsetX;
            const oldVisZ = rt.z + rt.visOffsetZ;

            // Prune acknowledged inputs
            let dropCount = 0;
            while (
              dropCount < rt.pendingInputs.length &&
              rt.pendingInputs[dropCount].seq <= srvLocal.lastProcessedInputSeq
            ) {
              dropCount++;
            }
            if (dropCount > 0) {
              rt.pendingInputs.splice(0, dropCount);
            }

            // Replay unacknowledged inputs from authoritative state
            const replayState = {
              x: srvLocal.x,
              z: srvLocal.z,
              vx: srvLocal.vx,
              vz: srvLocal.vz,
              roll: srvLocal.roll,
              pitch: srvLocal.pitch,
              energy: srvLocal.energy,
              maxEnergy: srvLocal.maxEnergy,
            };

            for (let i = 0; i < rt.pendingInputs.length; i++) {
              stepPredictedKinematics(
                replayState,
                rt.pendingInputs[i],
                rt.pendingInputs[i].dt,
                speedBonus,
                localUpgrades
              );
            }

            rt.x = replayState.x;
            rt.z = replayState.z;
            rt.vx = replayState.vx;
            rt.vz = replayState.vz;
            rt.roll = replayState.roll;
            rt.pitch = replayState.pitch;
            rt.energy = replayState.energy;

            const errX = oldVisX - replayState.x;
            const errZ = oldVisZ - replayState.z;
            if (errX * errX + errZ * errZ > 36) {
              rt.visOffsetX = 0;
              rt.visOffsetZ = 0;
            } else {
              rt.visOffsetX = errX;
              rt.visOffsetZ = errZ;
            }
          }
        }
      }
    }

    // 2. 30Hz INPUT TRANSMISSION + LOCAL PREDICTION STEP
    rt.inputAccum += frameDt;
    let steps = 0;
    while (rt.inputAccum >= INPUT_SEND_INTERVAL && steps < 4) {
      rt.inputAccum -= INPUT_SEND_INTERVAL;
      steps++;

      if (isMatchLive && rt.alive) {
        rt.prevX = rt.x;
        rt.prevZ = rt.z;
        rt.prevRoll = rt.roll;
        rt.prevPitch = rt.pitch;

        const seq = ++rt.inputSeq;
        MultiplayerClient.sendInput({
          seq,
          dt: INPUT_SEND_INTERVAL,
          forward: input.forward,
          backward: input.backward,
          left: input.left,
          right: input.right,
          shoot: input.shoot,
          boost: input.boost,
        });

        rt.pendingInputs.push({
          seq,
          dt: INPUT_SEND_INTERVAL,
          forward: input.forward,
          backward: input.backward,
          left: input.left,
          right: input.right,
          boost: input.boost,
        });
        if (rt.pendingInputs.length > MAX_PENDING_INPUTS) {
          rt.pendingInputs.shift();
        }

        const predState = {
          x: rt.x,
          z: rt.z,
          vx: rt.vx,
          vz: rt.vz,
          roll: rt.roll,
          pitch: rt.pitch,
          energy: rt.energy,
          maxEnergy: rt.maxEnergy,
        };
        const boosted = stepPredictedKinematics(
          predState,
          input,
          INPUT_SEND_INTERVAL,
          speedBonus,
          localUpgrades
        );
        rt.x = predState.x;
        rt.z = predState.z;
        rt.vx = predState.vx;
        rt.vz = predState.vz;
        rt.roll = predState.roll;
        rt.pitch = predState.pitch;
        rt.energy = predState.energy;
        rt.boosting = boosted;
      }
    }
    if (steps === 4 && rt.inputAccum > INPUT_SEND_INTERVAL) {
      rt.inputAccum = INPUT_SEND_INTERVAL;
    }

    // Smoothly decay visual reconciliation error
    const reconDecay = Math.exp(-14 * frameDt);
    rt.visOffsetX *= reconDecay;
    rt.visOffsetZ *= reconDecay;

    const predAlpha = clamp(rt.inputAccum / INPUT_SEND_INTERVAL, 0, 1);
    const ix = lerp(rt.prevX, rt.x, predAlpha) + rt.visOffsetX;
    const iz = lerp(rt.prevZ, rt.z, predAlpha) + rt.visOffsetZ;
    const iRoll = lerp(rt.prevRoll, rt.roll, predAlpha);
    const iPitch = lerp(rt.prevPitch, rt.pitch, predAlpha);
    const iy = Math.sin(rt.elapsed * 3) * (cockpitView ? 0.08 : 0.16);

    // Local audio feedback (engine, boost, firing)
    if (isMatchLive && rt.alive) {
      if (rt.boosting && !rt.wasBoosting) {
        AudioManager.playBoost();
      }
      rt.wasBoosting = rt.boosting;
      AudioManager.updateEngine(input.forward ? 1 : 0.45, rt.boosting);

      rt.localFireCooldown = Math.max(0, rt.localFireCooldown - frameDt);
      if (input.shoot && rt.localFireCooldown <= 0 && curModeId !== 'space_racing') {
        const weapon = localActiveRocket.weaponType;
        const rateScale = 1 + localUpgrades.fireRate * 0.12;
        AudioManager.playShoot(weapon);
        rt.localFireCooldown =
          (weapon === 'laser'
            ? 0.16
            : weapon === 'dual_laser'
            ? 0.17
            : weapon === 'plasma'
            ? 0.29
            : 0.21) / rateScale;
      }
    } else {
      rt.boosting = false;
      rt.wasBoosting = false;
      AudioManager.updateEngine(0, false);
    }

    if (rt.boosting !== rt.lastViewBoosting) {
      rt.lastViewBoosting = rt.boosting;
      setLocalBoostingView(rt.boosting);
    }

    speedMultiplierRef.current =
      curModeId === 'space_racing'
        ? rt.boosting
          ? 3.3
          : 1.9
        : rt.boosting
        ? 2.4
        : 1.1;

    if (rt.shakeIntensity > 0) {
      rt.shakeIntensity = Math.max(0, rt.shakeIntensity - frameDt * 2.4);
    }

    // Update local player exterior model (hidden seamlessly in Cockpit mode)
    playerPosRef.current.set(ix, iy, iz);
    const srvLocal = latest?.players.find((p) => p.playerId === activePlayerId);
    cockpitTelemetryRef.current.pitch = iPitch;
    cockpitTelemetryRef.current.roll = iRoll;
    cockpitTelemetryRef.current.boosting = rt.boosting;
    cockpitTelemetryRef.current.throttle = input.forward ? 1 : input.backward ? 0.25 : 0.65;
    cockpitTelemetryRef.current.healthRatio = srvLocal
      ? srvLocal.health / Math.max(1, srvLocal.maxHealth)
      : 1;
    cockpitTelemetryRef.current.overdrive = Boolean(srvLocal && srvLocal.overdriveTime > 0);

    // 3. CAMERA CONTROL (Smooth Third-Person <-> First-Person Cockpit transition via THREE.MathUtils.damp)
    scratch.cockpitBlend = THREE.MathUtils.damp(
      scratch.cockpitBlend,
      cockpitView ? 1 : 0,
      8.5,
      frameDt
    );
    scratch.boostPull = THREE.MathUtils.damp(scratch.boostPull, rt.boosting ? 1 : 0, 6, frameDt);
    scratch.camRoll = THREE.MathUtils.damp(
      scratch.camRoll,
      lerp(iRoll * 0.12, iRoll * 0.36, scratch.cockpitBlend),
      10,
      frameDt
    );

    if (localGroupRef.current) {
      localGroupRef.current.visible = !cockpitView && scratch.cockpitBlend < 0.35 && rt.alive;
      localGroupRef.current.position.set(ix, iy, iz);
      localGroupRef.current.rotation.set(iPitch, 0, iRoll);
    }

    const shakeAmt = settings.cameraShake ? Math.min(0.45, rt.shakeIntensity * 0.34) : 0;
    const sx = (Math.random() - 0.5) * shakeAmt;
    const sy = (Math.random() - 0.5) * shakeAmt;

    const tpXScale = curModeId === 'space_racing' ? 0.5 : curModeId === 'boss_battle' ? 0.36 : 0.42;
    const tpY = curModeId === 'space_racing' ? 4.8 : curModeId === 'boss_battle' ? 7.6 : 6.2;
    const tpZOffset =
      curModeId === 'space_racing'
        ? 11.2 + scratch.boostPull * 1.4
        : curModeId === 'boss_battle'
        ? 16.0 + scratch.boostPull * 1.2
        : 13.2 + scratch.boostPull * 1.6;
    const tpLookXScale =
      curModeId === 'space_racing' ? 0.35 : curModeId === 'boss_battle' ? 0.2 : 0.25;
    const tpLookZ = curModeId === 'space_racing' || curModeId === 'boss_battle' ? -22 : -18;

    const tpPosX = ix * tpXScale + sx;
    const tpPosY = tpY + sy;
    const tpPosZ = iz + tpZOffset;
    const tpLookX = ix * tpLookXScale;
    const tpLookY = 0.45;
    const tpLookZPos = iz + tpLookZ;

    const fpPosX = ix + sx * 0.4;
    const fpPosY = iy + 0.56 + sy * 0.4;
    const fpPosZ = iz - 0.55 + scratch.boostPull * 0.16;
    const fpLookX = ix - iRoll * 5.5;
    const fpLookY = iy + 0.35 + iPitch * 10;
    const fpLookZPos = iz - 38;

    const blend = scratch.cockpitBlend;
    scratch.camTarget.set(
      lerp(tpPosX, fpPosX, blend),
      lerp(tpPosY, fpPosY, blend),
      lerp(tpPosZ, fpPosZ, blend)
    );
    scratch.camLook.set(
      lerp(tpLookX, fpLookX, blend),
      lerp(tpLookY, fpLookY, blend),
      lerp(tpLookZPos, fpLookZPos, blend)
    );

    const posDamp = lerp(8, 18, blend);
    const lookDamp = lerp(9, 16, blend);
    camera.position.x = THREE.MathUtils.damp(camera.position.x, scratch.camTarget.x, posDamp, frameDt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, scratch.camTarget.y, posDamp, frameDt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, scratch.camTarget.z, posDamp, frameDt);
    scratch.camLookCur.x = THREE.MathUtils.damp(scratch.camLookCur.x, scratch.camLook.x, lookDamp, frameDt);
    scratch.camLookCur.y = THREE.MathUtils.damp(scratch.camLookCur.y, scratch.camLook.y, lookDamp, frameDt);
    scratch.camLookCur.z = THREE.MathUtils.damp(scratch.camLookCur.z, scratch.camLook.z, lookDamp, frameDt);
    camera.lookAt(scratch.camLookCur);
    camera.rotation.z = scratch.camRoll;

    // 4. SNAPSHOT INTERPOLATION SELECTION
    let snapA: WorldSnapshot | null = null;
    let snapB: WorldSnapshot | null = null;
    let interpT = 1;
    let extrapSec = 0;

    if (snapBuffer.length === 1) {
      snapB = snapBuffer[0].snapshot;
      extrapSec = clamp(
        (performance.now() - snapBuffer[0].receivedAt) * 0.001,
        0,
        MAX_EXTRAPOLATION_SEC
      );
    } else if (snapBuffer.length > 1) {
      const renderTime = performance.now() - INTERP_DELAY_MS;
      const lastIdx = snapBuffer.length - 1;

      if (renderTime <= snapBuffer[0].receivedAt) {
        snapB = snapBuffer[0].snapshot;
      } else if (renderTime >= snapBuffer[lastIdx].receivedAt) {
        snapA = snapBuffer[lastIdx - 1].snapshot;
        snapB = snapBuffer[lastIdx].snapshot;
        interpT = 1;
        extrapSec = clamp(
          (renderTime - snapBuffer[lastIdx].receivedAt) * 0.001,
          0,
          MAX_EXTRAPOLATION_SEC
        );
      } else {
        for (let i = 0; i < lastIdx; i++) {
          const fA = snapBuffer[i];
          const fB = snapBuffer[i + 1];
          if (renderTime >= fA.receivedAt && renderTime <= fB.receivedAt) {
            snapA = fA.snapshot;
            snapB = fB.snapshot;
            const span = Math.max(1, fB.receivedAt - fA.receivedAt);
            interpT = clamp((renderTime - fA.receivedAt) / span, 0, 1);
            break;
          }
        }
        if (!snapB) {
          snapB = snapBuffer[lastIdx].snapshot;
        }
      }
    }

    const { dummy } = scratch;

    // 5. UPDATE WORLD ENTITIES FROM INTERPOLATED SNAPSHOT
    if (snapB) {
      scratch.prevPlayers.clear();
      scratch.prevProjectiles.clear();
      scratch.prevEnemies.clear();
      scratch.prevObstacles.clear();
      scratch.prevCollectibles.clear();
      scratch.prevGates.clear();

      if (snapA) {
        for (let i = 0; i < snapA.players.length; i++) {
          const p = snapA.players[i];
          scratch.prevPlayers.set(p.playerId, p);
        }
        for (let i = 0; i < snapA.projectiles.length; i++) {
          const pr = snapA.projectiles[i];
          scratch.prevProjectiles.set(pr.id, pr);
        }
        for (let i = 0; i < snapA.enemies.length; i++) {
          const e = snapA.enemies[i];
          scratch.prevEnemies.set(e.id, e);
        }
        for (let i = 0; i < snapA.obstacles.length; i++) {
          const o = snapA.obstacles[i];
          scratch.prevObstacles.set(o.id, o);
        }
        for (let i = 0; i < snapA.collectibles.length; i++) {
          const c = snapA.collectibles[i];
          scratch.prevCollectibles.set(c.id, c);
        }
        for (let i = 0; i < snapA.gates.length; i++) {
          const g = snapA.gates[i];
          scratch.prevGates.set(g.id, g);
        }
      }

      // Remote players (up to 7)
      let localRaceProgress = 0;
      for (let i = 0; i < snapB.players.length; i++) {
        const pB = snapB.players[i];
        if (pB.playerId === activePlayerId) {
          localRaceProgress = pB.raceProgress ?? 0;
          continue;
        }
        const handle = remoteHandlesRef.current.get(pB.playerId);
        if (!handle) continue;

        const pA = scratch.prevPlayers.get(pB.playerId);
        let rx = pA ? lerp(pA.x, pB.x, interpT) : pB.x;
        let ry = pA ? lerp(pA.y, pB.y, interpT) : pB.y;
        let rz = pA ? lerp(pA.z, pB.z, interpT) : pB.z;
        if (extrapSec > 0 && pB.alive) {
          rx = clamp(rx + pB.vx * extrapSec, -17.5, 17.5);
          rz = clamp(rz + pB.vz * extrapSec, -11, 7.5);
        }
        const rPitch = pA ? lerp(pA.pitch, pB.pitch, interpT) : pB.pitch;
        const rYaw = pA ? lerp(pA.yaw, pB.yaw, interpT) : pB.yaw;
        const rRoll = pA ? lerp(pA.roll, pB.roll, interpT) : pB.roll;

        handle.update(
          rx,
          ry,
          rz,
          rPitch,
          rYaw,
          rRoll,
          pB.alive,
          pB.connected,
          pB.boosting,
          pB.health,
          pB.maxHealth,
          pB.shield,
          pB.maxShield
        );
      }

      // Projectiles -> 2 InstancedMeshes
      const orbMesh = projOrbMeshRef.current;
      const boltMesh = projBoltMeshRef.current;
      let orbCount = 0;
      let boltCount = 0;

      for (let i = 0; i < snapB.projectiles.length; i++) {
        const prB = snapB.projectiles[i];
        const prA = scratch.prevProjectiles.get(prB.id);
        let px = prA ? lerp(prA.x, prB.x, interpT) : prB.x;
        let py = prA ? lerp(prA.y, prB.y, interpT) : prB.y;
        let pz = prA ? lerp(prA.z, prB.z, interpT) : prB.z;
        if (extrapSec > 0) {
          px += prB.vx * extrapSec;
          py += prB.vy * extrapSec;
          pz += prB.vz * extrapSec;
        }

        dummy.position.set(px, py, pz);
        dummy.rotation.set(0, 0, 0);
        scratch.color.set(prB.color);

        const isOrb = prB.kind === 'plasma' || prB.kind === 'boss_orb';
        if (isOrb) {
          if (orbMesh && orbCount < MAX_PROJ_ORBS) {
            dummy.scale.setScalar(prB.radius);
            dummy.updateMatrix();
            orbMesh.setMatrixAt(orbCount, dummy.matrix);
            orbMesh.setColorAt(orbCount, scratch.color);
            orbCount++;
          }
        } else if (boltMesh && boltCount < MAX_PROJ_BOLTS) {
          dummy.scale.set(prB.radius, prB.radius, 1);
          dummy.updateMatrix();
          boltMesh.setMatrixAt(boltCount, dummy.matrix);
          boltMesh.setColorAt(boltCount, scratch.color);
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
      let fighterUsed = 0;
      let interceptorUsed = 0;
      let heavyUsed = 0;
      let bossUsed = 0;

      for (let i = 0; i < snapB.enemies.length; i++) {
        const eB = snapB.enemies[i];
        let slotIdx = -1;
        if (eB.type === 'fighter' && fighterUsed < ENEMY_POOL_CAPS.fighter) {
          slotIdx = fighterUsed++;
        } else if (eB.type === 'interceptor' && interceptorUsed < ENEMY_POOL_CAPS.interceptor) {
          slotIdx = interceptorUsed++;
        } else if (eB.type === 'heavy' && heavyUsed < ENEMY_POOL_CAPS.heavy) {
          slotIdx = heavyUsed++;
        } else if (eB.type === 'boss' && bossUsed < ENEMY_POOL_CAPS.boss) {
          slotIdx = bossUsed++;
        }
        if (slotIdx < 0) continue;

        const slot = enemyPoolRes.slotsByType[eB.type][slotIdx];
        const eA = scratch.prevEnemies.get(eB.id);
        let ex = eA ? lerp(eA.x, eB.x, interpT) : eB.x;
        let ey = eA ? lerp(eA.y, eB.y, interpT) : eB.y;
        let ez = eA ? lerp(eA.z, eB.z, interpT) : eB.z;
        if (extrapSec > 0) {
          ex += eB.vx * extrapSec;
          ey += eB.vy * extrapSec;
          ez += eB.vz * extrapSec;
        }

        slot.root.visible = true;
        slot.root.position.set(ex, ey, ez);
        slot.root.rotation.y = eA ? lerp(eA.yaw, eB.yaw, interpT) : eB.yaw;
        slot.root.rotation.z =
          eB.type === 'boss'
            ? Math.sin(rt.elapsed) * 0.06
            : -Math.cos(rt.elapsed * 2 + eB.id) * 0.22;

        if (slot.ringMesh) {
          slot.ringMesh.rotation.z += frameDt * 2.2;
        }
        const targetMat = eB.hitFlash > 0 ? slot.flashMat : slot.normalMat;
        if (slot.hullMesh.material !== targetMat) {
          slot.hullMesh.material = targetMat;
        }
      }

      // Hide unused enemy slots
      for (let i = fighterUsed; i < ENEMY_POOL_CAPS.fighter; i++) {
        enemyPoolRes.slotsByType.fighter[i].root.visible = false;
      }
      for (let i = interceptorUsed; i < ENEMY_POOL_CAPS.interceptor; i++) {
        enemyPoolRes.slotsByType.interceptor[i].root.visible = false;
      }
      for (let i = heavyUsed; i < ENEMY_POOL_CAPS.heavy; i++) {
        enemyPoolRes.slotsByType.heavy[i].root.visible = false;
      }
      for (let i = bossUsed; i < ENEMY_POOL_CAPS.boss; i++) {
        enemyPoolRes.slotsByType.boss[i].root.visible = false;
      }

      // Pooled Obstacles (6 AsteroidCategories x 3 Geometry Variations + meteorites/debris/barriers)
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

      for (let i = 0; i < snapB.obstacles.length; i++) {
        const oB = snapB.obstacles[i];
        const oA = scratch.prevObstacles.get(oB.id);
        let ox = oA ? lerp(oA.x, oB.x, interpT) : oB.x;
        let oy = oA ? lerp(oA.y, oB.y, interpT) : oB.y;
        let oz = oA ? lerp(oA.z, oB.z, interpT) : oB.z;
        if (extrapSec > 0) {
          ox += oB.vx * extrapSec;
          oy += oB.vy * extrapSec;
          oz += oB.vz * extrapSec;
        }

        if (oB.type === 'barrier') {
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
          const idHash = (oB.id * 2654435761) >>> 0;
          const tumbleSign = (idHash & 1) === 0 ? 1 : -1;
          const orx = (oA ? lerp(oA.rx, oB.rx, interpT) : oB.rx) + (idHash % 7) * 0.45;
          const ory = (oA ? lerp(oA.ry, oB.ry, interpT) : oB.ry) + ((idHash >>> 3) % 7) * 0.45;
          const orz =
            (oA ? lerp(oA.rz, oB.rz, interpT) : oB.rz) +
            rt.elapsed * (0.45 + ((idHash >>> 6) % 5) * 0.22) * tumbleSign;
          const baseScale = oB.scale || 1;
          dummy.position.set(ox, oy, oz);
          dummy.rotation.set(orx, ory, orz);

          if (oB.type === 'asteroid') {
            const sx = baseScale * (0.82 + ((idHash >>> 9) % 5) * 0.09);
            const sy = baseScale * (0.78 + ((idHash >>> 12) % 5) * 0.09);
            const sz = baseScale * (0.82 + ((idHash >>> 15) % 5) * 0.09);
            dummy.scale.set(sx, sy, sz);
            dummy.updateMatrix();

            const bucket = oB.id % ASTEROID_BUCKET_COUNT;
            const bMesh = asteroidMeshRefs.current[bucket];
            const bCount = scratch.asteroidBucketCounts[bucket];
            if (bMesh && bCount < MAX_ASTEROID_BUCKET) {
              bMesh.setMatrixAt(bCount, dummy.matrix);
              scratch.asteroidBucketCounts[bucket] = bCount + 1;
            }
          } else if (oB.type === 'meteorite') {
            dummy.scale.setScalar(baseScale);
            dummy.updateMatrix();
            if (metCount < MAX_METEORITES) {
              if (metCoreMesh) metCoreMesh.setMatrixAt(metCount, dummy.matrix);
              if (metTailMesh) metTailMesh.setMatrixAt(metCount, dummy.matrix);
              metCount++;
            }
          } else if (debCount < MAX_DEBRIS) {
            dummy.scale.setScalar(baseScale);
            dummy.updateMatrix();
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

      // Collectibles (coins, powerups, and explorer crystals)
      const coinMesh = coinMeshRef.current;
      const pwrMesh = powerupMeshRef.current;
      const pwrHaloMesh = powerupHaloMeshRef.current;
      const crMesh = crystalMeshRef.current;
      let coinCount = 0;
      let pwrCount = 0;
      let crCount = 0;

      for (let i = 0; i < snapB.collectibles.length; i++) {
        const cB = snapB.collectibles[i];
        const cA = scratch.prevCollectibles.get(cB.id);
        const cx = cA ? lerp(cA.x, cB.x, interpT) : cB.x;
        const cy = cA ? lerp(cA.y, cB.y, interpT) : cB.y;
        const cz = cA ? lerp(cA.z, cB.z, interpT) : cB.z;
        const rotY = rt.elapsed * 2.8 + cB.id * 0.7;

        if (cB.type === 'crystal') {
          if (crMesh && crCount < MAX_CRYSTALS) {
            dummy.position.set(cx, cy + Math.sin(rt.elapsed * 3 + cB.id) * 0.3, cz);
            dummy.rotation.set(0.2, rotY, 0);
            dummy.scale.setScalar(1);
            dummy.updateMatrix();
            crMesh.setMatrixAt(crCount, dummy.matrix);
            crMesh.setColorAt(crCount, COLOR_CRYSTAL_EMERALD);
            crCount++;
          }
          continue;
        }

        dummy.position.set(cx, cy, cz);
        dummy.rotation.set(0, rotY, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();

        if (cB.type === 'coin') {
          if (coinMesh && coinCount < MAX_COINS) {
            coinMesh.setMatrixAt(coinCount++, dummy.matrix);
          }
        } else if (pwrCount < MAX_POWERUPS) {
          const col =
            cB.type === 'energy'
              ? COLOR_POWERUP_ENERGY
              : cB.type === 'health'
              ? COLOR_POWERUP_HEALTH
              : cB.type === 'shield'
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
      if (crMesh) {
        crMesh.count = crCount;
        if (crCount > 0) {
          crMesh.instanceMatrix.needsUpdate = true;
          if (crMesh.instanceColor) crMesh.instanceColor.needsUpdate = true;
        }
      }

      // Racing / Explorer Gates & Space Racing Guide Rails
      if (modeRes) {
        const gRing = gateRingMeshRef.current;
        const gCore = gateCoreMeshRef.current;
        let gCount = 0;

        for (let i = 0; i < snapB.gates.length; i++) {
          if (gCount >= MAX_GATES) break;
          const gB = snapB.gates[i];
          const gA = scratch.prevGates.get(gB.id);
          const gx = gA ? lerp(gA.x, gB.x, interpT) : gB.x;
          const gy = gA ? lerp(gA.y, gB.y, interpT) : gB.y;
          const gz = gA ? lerp(gA.z, gB.z, interpT) : gB.z;

          dummy.position.set(gx, gy, gz);
          dummy.rotation.set(0, 0, rt.elapsed * 1.4 + gB.index);
          dummy.scale.setScalar(Math.max(0.6, (gB.radius || 3.4) / 3.4));
          dummy.updateMatrix();

          const cleared = gB.clearedByPlayerIds.includes(activePlayerId);
          if (cleared) {
            scratch.color.copy(COLOR_GATE_CLEARED);
          } else {
            scratch.color.set(gB.color);
          }

          if (gRing) {
            gRing.setMatrixAt(gCount, dummy.matrix);
            gRing.setColorAt(gCount, scratch.color);
          }
          if (gCore) {
            gCore.setMatrixAt(gCount, dummy.matrix);
            gCore.setColorAt(gCount, scratch.color);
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

        const railMesh = trackRailMeshRef.current;
        if (railMesh) {
          if (curModeId === 'space_racing') {
            const offset = (localRaceProgress * 1.4) % 30;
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
          } else {
            railMesh.count = 0;
          }
        }
      }
    }

    // 6. STEP & RENDER LOCAL EXPLOSION + PARTICLE + ROCK FRAGMENT POOLS
    for (let i = rt.rockFragmentCount - 1; i >= 0; i--) {
      const f = rt.rockFragments[i];
      f.age += frameDt;
      if (f.age >= f.maxAge) {
        const lastIdx = --rt.rockFragmentCount;
        if (i !== lastIdx) {
          rt.rockFragments[i] = rt.rockFragments[lastIdx];
          rt.rockFragments[lastIdx] = f;
        }
        continue;
      }
      f.x += f.vx * frameDt;
      f.y += f.vy * frameDt;
      f.z += f.vz * frameDt;
      f.rx += f.spinX * frameDt;
      f.ry += f.spinY * frameDt;
      f.rz += f.spinZ * frameDt;
      const damp = Math.pow(0.975, frameDt * 60);
      f.vx *= damp;
      f.vy *= damp;
    }

    const fragMesh = rockFragmentMeshRef.current;
    let fragCount = 0;
    for (let i = 0; i < rt.rockFragmentCount; i++) {
      if (fragCount >= MAX_ROCK_FRAGMENTS) break;
      const f = rt.rockFragments[i];
      const progress = f.age / f.maxAge;
      const fade = progress > 0.65 ? Math.max(0.01, 1 - (progress - 0.65) / 0.35) : 1;

      dummy.position.set(f.x, f.y, f.z);
      dummy.rotation.set(f.rx, f.ry, f.rz);
      dummy.scale.set(f.sx * fade, f.sy * fade, f.sz * fade);
      dummy.updateMatrix();
      if (fragMesh) fragMesh.setMatrixAt(fragCount, dummy.matrix);
      fragCount++;
    }
    if (fragMesh) {
      fragMesh.count = fragCount;
      if (fragCount > 0) fragMesh.instanceMatrix.needsUpdate = true;
    }

    for (let i = rt.explosionCount - 1; i >= 0; i--) {
      const ex = rt.explosions[i];
      ex.age += frameDt;
      if (ex.age >= ex.maxAge) {
        const lastIdx = --rt.explosionCount;
        if (i !== lastIdx) {
          rt.explosions[i] = rt.explosions[lastIdx];
          rt.explosions[lastIdx] = ex;
        }
      }
    }

    for (let i = rt.particleCount - 1; i >= 0; i--) {
      const pt = rt.particles[i];
      pt.age += frameDt;
      if (pt.age >= pt.maxAge) {
        const lastIdx = --rt.particleCount;
        if (i !== lastIdx) {
          rt.particles[i] = rt.particles[lastIdx];
          rt.particles[lastIdx] = pt;
        }
        continue;
      }
      pt.x += pt.vx * frameDt;
      pt.y += pt.vy * frameDt;
      pt.z += pt.vz * frameDt;
      const damp = Math.pow(0.94, frameDt * 60);
      pt.vx *= damp;
      pt.vy *= damp;
      pt.vz *= damp;
    }

    const exCoreMesh = explosionCoreMeshRef.current;
    const exRingMesh = explosionRingMeshRef.current;
    let exCount = 0;
    for (let i = 0; i < rt.explosionCount; i++) {
      if (exCount >= MAX_EXPLOSIONS) break;
      const ex = rt.explosions[i];
      const progress = Math.min(1, ex.age / ex.maxAge);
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

    const partMesh = particleMeshRef.current;
    let partCount = 0;
    for (let i = 0; i < rt.particleCount; i++) {
      if (partCount >= MAX_PARTICLES) break;
      const pt = rt.particles[i];
      const life = Math.max(0, 1 - pt.age / pt.maxAge);

      dummy.position.set(pt.x, pt.y, pt.z);
      dummy.rotation.set(pt.age * 5, pt.age * 7, 0);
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
  });

  return (
    <>
      <SpaceEnvironment
        environment={environment}
        quality={effectiveQuality}
        speedMultiplierRef={speedMultiplierRef}
        showStation={modeId === 'space_station_defence'}
        stationHealthRatioRef={stationHealthRatioRef}
        playerPosRef={playerPosRef}
      />

      {/* 3D FIRST-PERSON COCKPIT INTERIOR (rendered only in cockpit camera mode) */}
      {isCockpit && (
        <CockpitInterior telemetryRef={cockpitTelemetryRef} visible={isCockpit && localAlive} />
      )}

      {/* LOCAL PLAYER ROCKET (hidden seamlessly in Cockpit mode) */}
      <group
        ref={localGroupRef}
        position={[0, 0, 2.5]}
        visible={!isCockpit && localAlive}
      >
        <RocketModel
          config={localActiveRocket}
          boosting={localBoostingView}
          throttle={0.9}
          showExhaustParticles={!isCockpit && localAlive}
          scale={0.78}
          quality={effectiveQuality}
          engineActive={matchActive && localAlive}
        />
      </group>

      {/* REMOTE PLAYERS (up to 7) WITH CUSTOMIZED ROCKET MODELS + FLOATING HUD */}
      {remoteRoster.map((entry) => (
        <RemoteRocketActor
          key={entry.playerId}
          entry={entry}
          quality={effectiveQuality}
          matchActive={matchActive}
          registerHandle={registerRemoteHandle}
        />
      ))}

      {/* POOLED ENEMIES */}
      <primitive object={enemyPoolRes.container} />

      {/* MODE-SPECIFIC POOLED ENTITIES */}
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
