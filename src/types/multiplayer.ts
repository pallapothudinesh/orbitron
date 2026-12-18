import type {
  CollectibleType,
  EnemyType,
  EnvironmentType,
  ObstacleType,
  RocketConfig,
  UpgradesState,
  WeaponType,
} from './game.ts';

export type MultiplayerGameModeId =
  | 'galaxy_war'
  | 'asteroid_survival'
  | 'boss_battle'
  | 'space_station_defence'
  | 'space_racing'
  | 'planet_explorer';

export type MultiplayerDifficulty =
  | 'Cadet'
  | 'Pilot'
  | 'Veteran'
  | 'Commander'
  | 'Ace';

export type RoomPhase = 'lobby' | 'starting' | 'playing' | 'ended';

export type PlayerTeam = 'alpha' | 'bravo' | 'coop';

export type CameraViewMode = 'third_person' | 'cockpit';

export type RoomErrorCode =
  | 'INVALID_CODE'
  | 'ROOM_FULL'
  | 'ROOM_EXPIRED'
  | 'ALREADY_IN_ROOM'
  | 'ROOM_NOT_FOUND'
  | 'NOT_HOST'
  | 'NOT_ENOUGH_PLAYERS'
  | 'PLAYERS_NOT_READY'
  | 'INVALID_STATE'
  | 'PLAYER_NOT_FOUND'
  | 'BAD_REQUEST';

export interface RoomConfig {
  roomName: string;
  modeId: MultiplayerGameModeId;
  environment: EnvironmentType;
  difficulty: MultiplayerDifficulty;
  maxPlayers: number;
  isPrivate: boolean;
  friendlyFire: boolean;
  missionLabel: string;
}

export interface MatchHistoryEntry {
  matchId: string;
  roomId: string;
  modeId: MultiplayerGameModeId;
  missionLabel: string;
  outcome: 'victory' | 'defeat';
  score: number;
  kills: number;
  placement: number;
  playerCount: number;
  durationSec: number;
  timestamp: number;
}

export interface PlayerProfile {
  playerId: string;
  username: string;
  wins: number;
  matchesPlayed: number;
  highScore: number;
  rocketConfig: RocketConfig;
  upgrades?: UpgradesState;
  matchHistory: MatchHistoryEntry[];
  lastSeenAt: number;
}

export interface LobbyPlayer {
  playerId: string;
  username: string;
  status: 'online' | 'in_lobby' | 'in_game' | 'offline';
  roomId: string | null;
  rocketConfig: RocketConfig;
  ready: boolean;
  isHost: boolean;
  connected: boolean;
  team: PlayerTeam;
  wins: number;
  matchesPlayed: number;
  highScore: number;
  pingMs?: number;
}

export interface RoomSummary {
  roomId: string;
  inviteCode: string;
  roomName: string;
  hostId: string;
  hostName: string;
  config: RoomConfig;
  playerCount: number;
  maxPlayers: number;
  phase: RoomPhase;
  createdAt: number;
}

export interface RoomState {
  roomId: string;
  inviteCode: string;
  roomName: string;
  hostId: string;
  config: RoomConfig;
  phase: RoomPhase;
  players: LobbyPlayer[];
  createdAt: number;
  startedAt: number | null;
}

export interface NetPlayerState {
  playerId: string;
  username: string;
  team: PlayerTeam;
  rocketConfig: RocketConfig;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  pitch: number;
  yaw: number;
  roll: number;
  health: number;
  maxHealth: number;
  shield: number;
  maxShield: number;
  energy: number;
  maxEnergy: number;
  score: number;
  kills: number;
  deaths: number;
  boosting: boolean;
  shooting: boolean;
  alive: boolean;
  respawnTimer: number;
  overdriveTime: number;
  invulnTime: number;
  connected: boolean;
  lastProcessedInputSeq: number;
  raceProgress?: number;
  lap?: number;
  checkpointIndex?: number;
}

export interface NetProjectileState {
  id: number;
  ownerId: string;
  fromEnemy: boolean;
  kind: WeaponType | 'enemy_bolt' | 'boss_orb';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  color: string;
  radius: number;
  damage: number;
}

export interface NetEnemyState {
  id: number;
  type: EnemyType;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  health: number;
  maxHealth: number;
  hitFlash: number;
  phase?: number;
}

export interface NetObstacleState {
  id: number;
  type: ObstacleType;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  scale: number;
  health: number;
  maxHealth: number;
}

export interface NetCollectibleState {
  id: number;
  type: CollectibleType | 'crystal';
  x: number;
  y: number;
  z: number;
  value: number;
}

export interface NetGateState {
  id: number;
  kind: 'race_gate' | 'warp_beacon';
  index: number;
  x: number;
  y: number;
  z: number;
  radius: number;
  color: string;
  clearedByPlayerIds: string[];
}

export interface NetExplosionEvent {
  id: number;
  x: number;
  y: number;
  z: number;
  color: string;
  scale: number;
  kind: 'hit' | 'kill' | 'boss' | 'station';
}

export interface ChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  text: string;
  kind: 'chat' | 'quick' | 'system';
  timestamp: number;
}

export interface WorldSnapshot {
  tick: number;
  serverTime: number;
  modeId: MultiplayerGameModeId;
  environment: EnvironmentType;
  phase: 'playing' | 'victory' | 'gameover';
  elapsedSec: number;
  timeRemainingSec: number | null;
  waveIndex: number;
  totalWaves: number;
  waveLabel: string;
  objectiveLabel: string;
  objectiveProgress: number;
  objectiveTarget: number;
  stationHealth: number;
  stationMaxHealth: number;
  bossName: string | null;
  bossHealth: number;
  bossMaxHealth: number;
  bossPhase: number;
  bannerText: string | null;
  players: NetPlayerState[];
  projectiles: NetProjectileState[];
  enemies: NetEnemyState[];
  obstacles: NetObstacleState[];
  collectibles: NetCollectibleState[];
  gates: NetGateState[];
  explosions: NetExplosionEvent[];
}

export interface RoomInvite {
  inviteId: string;
  roomId: string;
  inviteCode: string;
  roomName: string;
  modeId: MultiplayerGameModeId;
  fromPlayerId: string;
  fromUsername: string;
  timestamp: number;
}

export interface MatchPlayerResult {
  playerId: string;
  username: string;
  score: number;
  kills: number;
  deaths: number;
  placement: number;
  winner: boolean;
}

export interface MatchResultSummary {
  matchId: string;
  roomId: string;
  modeId: MultiplayerGameModeId;
  missionLabel: string;
  outcome: 'victory' | 'defeat';
  durationSec: number;
  winnerPlayerId: string | null;
  standings: MatchPlayerResult[];
}

export interface PlayerInputPayload {
  seq: number;
  dt: number;
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  shoot: boolean;
  boost: boolean;
  yaw?: number;
  pitch?: number;
}

export type C2SMessage =
  | {
      type: 'hello';
      playerId?: string;
      username: string;
      rocketConfig: RocketConfig;
      upgrades?: UpgradesState;
    }
  | {
      type: 'update_profile';
      username?: string;
      rocketConfig?: RocketConfig;
      upgrades?: UpgradesState;
    }
  | { type: 'list_rooms' }
  | { type: 'list_players' }
  | { type: 'create_room'; config: RoomConfig }
  | { type: 'join_room'; roomId?: string; inviteCode?: string }
  | { type: 'leave_room' }
  | { type: 'set_ready'; ready: boolean }
  | { type: 'update_room_config'; config: Partial<RoomConfig> }
  | { type: 'kick_player'; targetPlayerId: string }
  | { type: 'start_match' }
  | { type: 'close_room' }
  | { type: 'send_invite'; targetPlayerId: string; roomId?: string }
  | { type: 'chat_message'; text: string; kind?: 'chat' | 'quick' }
  | ({ type: 'player_input' } & PlayerInputPayload)
  | { type: 'return_to_lobby' }
  | { type: 'ping'; clientTime: number };

export type S2CMessage =
  | {
      type: 'welcome';
      playerId: string;
      profile: PlayerProfile;
      rooms: RoomSummary[];
      players: LobbyPlayer[];
      currentRoom: RoomState | null;
    }
  | { type: 'profile_updated'; profile: PlayerProfile }
  | { type: 'room_list'; rooms: RoomSummary[] }
  | { type: 'player_list'; players: LobbyPlayer[] }
  | { type: 'room_joined'; room: RoomState }
  | { type: 'room_state'; room: RoomState }
  | {
      type: 'room_left';
      roomId: string;
      reason?: 'left' | 'kicked' | 'closed' | 'expired';
    }
  | { type: 'room_invite'; invite: RoomInvite }
  | { type: 'chat_message'; message: ChatMessage }
  | {
      type: 'match_started';
      roomId: string;
      modeId: MultiplayerGameModeId;
      environment: EnvironmentType;
      startTime: number;
    }
  | { type: 'world_snapshot'; snapshot: WorldSnapshot }
  | { type: 'match_ended'; result: MatchResultSummary }
  | { type: 'error'; code: RoomErrorCode; message: string }
  | { type: 'pong'; clientTime: number; serverTime: number };
