import crypto from 'node:crypto';
import type { WebSocket } from 'ws';
import type {
  BodyLength,
  BodyMaterial,
  BodyShape,
  EngineType,
  EnvironmentType,
  FlameColor,
  NoseType,
  RocketConfig,
  UpgradesState,
  WeaponType,
  WingType,
} from '../src/types/game.ts';
import type {
  C2SMessage,
  ChatMessage,
  LobbyPlayer,
  MatchHistoryEntry,
  MatchPlayerResult,
  MatchResultSummary,
  MultiplayerDifficulty,
  MultiplayerGameModeId,
  PlayerProfile,
  RoomConfig,
  RoomErrorCode,
  RoomInvite,
  RoomPhase,
  RoomState,
  RoomSummary,
  S2CMessage,
  WorldSnapshot,
} from '../src/types/multiplayer.ts';
import { GameSimulation } from './GameSimulation.ts';
import { ProfileStore, sanitizeUsername } from './ProfileStore.ts';

const RECONNECT_GRACE_MS = 15_000;
const EXPIRED_CODE_TTL_MS = 5 * 60_000;
const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const VALID_MODES: ReadonlySet<MultiplayerGameModeId> = new Set([
  'galaxy_war',
  'asteroid_survival',
  'boss_battle',
  'space_station_defence',
  'space_racing',
  'planet_explorer',
]);

const VALID_DIFFICULTIES: ReadonlySet<MultiplayerDifficulty> = new Set([
  'Cadet',
  'Pilot',
  'Veteran',
  'Commander',
  'Ace',
]);

const VALID_ENVIRONMENTS: ReadonlySet<EnvironmentType> = new Set([
  'deep_space',
  'planetary_orbit',
  'asteroid_belt',
  'nebula_galaxy',
  'alien_planet',
  'space_station_zone',
]);

interface PlayerSession {
  playerId: string;
  ws: WebSocket | null;
  connected: boolean;
  roomId: string | null;
  profile: PlayerProfile;
  upgrades?: UpgradesState;
  pingMs?: number;
  disconnectTimer: NodeJS.Timeout | null;
}

interface InternalRoom {
  roomId: string;
  inviteCode: string;
  hostId: string;
  config: RoomConfig;
  phase: RoomPhase;
  players: Map<string, LobbyPlayer>;
  createdAt: number;
  startedAt: number | null;
  sim: GameSimulation | null;
}

const VALID_BODY_SHAPES: ReadonlySet<BodyShape> = new Set<BodyShape>([
  'sleek',
  'military',
  'futuristic',
  'heavy',
]);
const VALID_BODY_LENGTHS: ReadonlySet<BodyLength> = new Set<BodyLength>([
  'short',
  'standard',
  'long',
]);
const VALID_BODY_MATERIALS: ReadonlySet<BodyMaterial> = new Set<BodyMaterial>([
  'metallic',
  'matte',
  'chrome',
  'carbon',
]);
const VALID_ENGINE_TYPES: ReadonlySet<EngineType> = new Set<EngineType>([
  'single',
  'twin',
  'triple',
  'high_power',
  'futuristic',
]);
const VALID_WING_TYPES: ReadonlySet<WingType> = new Set<WingType>([
  'standard',
  'wide',
  'aerodynamic',
  'futuristic',
]);
const VALID_NOSE_TYPES: ReadonlySet<NoseType> = new Set<NoseType>([
  'sharp',
  'rounded',
  'aerodynamic',
]);
const VALID_WEAPON_TYPES: ReadonlySet<WeaponType> = new Set<WeaponType>([
  'laser',
  'plasma',
  'dual_laser',
  'energy_blaster',
]);
const VALID_FLAME_COLORS: ReadonlySet<FlameColor> = new Set<FlameColor>([
  'blue',
  'orange',
  'purple',
]);

const DEFAULT_ROCKET_CONFIG: RocketConfig = {
  id: 'custom-draft',
  name: 'Nova Striker',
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
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function normalizeRoomConfig(raw: Partial<RoomConfig> | undefined): RoomConfig {
  const r = raw ?? {};
  const obj: Partial<RoomConfig> = isPlainObject(r) ? r : {};
  const modeId: MultiplayerGameModeId =
    typeof obj.modeId === 'string' && VALID_MODES.has(obj.modeId as MultiplayerGameModeId)
      ? (obj.modeId as MultiplayerGameModeId)
      : 'galaxy_war';
  const difficulty: MultiplayerDifficulty =
    typeof obj.difficulty === 'string' &&
    VALID_DIFFICULTIES.has(obj.difficulty as MultiplayerDifficulty)
      ? (obj.difficulty as MultiplayerDifficulty)
      : 'Pilot';
  const environment: EnvironmentType =
    typeof obj.environment === 'string' &&
    VALID_ENVIRONMENTS.has(obj.environment as EnvironmentType)
      ? (obj.environment as EnvironmentType)
      : 'deep_space';
  const roomName =
    (typeof obj.roomName === 'string' ? obj.roomName : '').trim().slice(0, 32) ||
    'Squadron Sector';
  const missionLabel =
    (typeof obj.missionLabel === 'string' ? obj.missionLabel : '').trim().slice(0, 48) ||
    'Fleet Operations';
  const rawMax =
    typeof obj.maxPlayers === 'number' || typeof obj.maxPlayers === 'string'
      ? Number(obj.maxPlayers)
      : NaN;
  const maxPlayers = clamp(
    Math.round(Number.isFinite(rawMax) && rawMax !== 0 ? rawMax : 4),
    2,
    8
  );

  return {
    roomName,
    modeId,
    environment,
    difficulty,
    maxPlayers,
    isPrivate: Boolean(obj.isPrivate),
    friendlyFire: Boolean(obj.friendlyFire),
    missionLabel,
  };
}

function normalizeRocketConfig(
  raw: Partial<RocketConfig> | undefined,
  fallback: RocketConfig = DEFAULT_ROCKET_CONFIG
): RocketConfig {
  const r = raw ?? {};
  const obj: Partial<RocketConfig> = isPlainObject(r) ? r : {};
  return {
    id: typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim().slice(0, 64) : fallback.id,
    name:
      typeof obj.name === 'string' && obj.name.trim()
        ? obj.name.trim().slice(0, 32)
        : fallback.name,
    bodyShape:
      typeof obj.bodyShape === 'string' && VALID_BODY_SHAPES.has(obj.bodyShape as BodyShape)
        ? (obj.bodyShape as BodyShape)
        : fallback.bodyShape,
    bodyLength:
      typeof obj.bodyLength === 'string' && VALID_BODY_LENGTHS.has(obj.bodyLength as BodyLength)
        ? (obj.bodyLength as BodyLength)
        : fallback.bodyLength,
    bodyMaterial:
      typeof obj.bodyMaterial === 'string' &&
      VALID_BODY_MATERIALS.has(obj.bodyMaterial as BodyMaterial)
        ? (obj.bodyMaterial as BodyMaterial)
        : fallback.bodyMaterial,
    color:
      typeof obj.color === 'string' && obj.color.trim() ? obj.color.trim().slice(0, 32) : fallback.color,
    accentColor:
      typeof obj.accentColor === 'string' && obj.accentColor.trim()
        ? obj.accentColor.trim().slice(0, 32)
        : fallback.accentColor,
    engineType:
      typeof obj.engineType === 'string' && VALID_ENGINE_TYPES.has(obj.engineType as EngineType)
        ? (obj.engineType as EngineType)
        : fallback.engineType,
    wingType:
      typeof obj.wingType === 'string' && VALID_WING_TYPES.has(obj.wingType as WingType)
        ? (obj.wingType as WingType)
        : fallback.wingType,
    noseType:
      typeof obj.noseType === 'string' && VALID_NOSE_TYPES.has(obj.noseType as NoseType)
        ? (obj.noseType as NoseType)
        : fallback.noseType,
    weaponType:
      typeof obj.weaponType === 'string' && VALID_WEAPON_TYPES.has(obj.weaponType as WeaponType)
        ? (obj.weaponType as WeaponType)
        : fallback.weaponType,
    flameColor:
      typeof obj.flameColor === 'string' && VALID_FLAME_COLORS.has(obj.flameColor as FlameColor)
        ? (obj.flameColor as FlameColor)
        : fallback.flameColor,
    particleTrails:
      typeof obj.particleTrails === 'boolean' ? obj.particleTrails : fallback.particleTrails,
    energyAura: typeof obj.energyAura === 'boolean' ? obj.energyAura : fallback.energyAura,
    isPreset: typeof obj.isPreset === 'boolean' ? obj.isPreset : fallback.isPreset,
    unlockCost:
      typeof obj.unlockCost === 'number' && Number.isFinite(obj.unlockCost)
        ? obj.unlockCost
        : fallback.unlockCost,
    description:
      typeof obj.description === 'string'
        ? obj.description.slice(0, 200)
        : fallback.description,
  };
}

function normalizeUpgrades(raw: Partial<UpgradesState> | undefined): UpgradesState | undefined {
  if (!isPlainObject(raw)) return undefined;
  const pick = (key: keyof UpgradesState): number => {
    const val = raw[key];
    return typeof val === 'number' && Number.isFinite(val) ? clamp(Math.round(val), 0, 20) : 0;
  };
  return {
    speed: pick('speed'),
    enginePower: pick('enginePower'),
    shieldStrength: pick('shieldStrength'),
    fireRate: pick('fireRate'),
    weaponDamage: pick('weaponDamage'),
    energyCapacity: pick('energyCapacity'),
    maxHealth: pick('maxHealth'),
  };
}

export class RoomManager {
  private readonly profileStore: ProfileStore;
  private readonly sessions: Map<string, PlayerSession> = new Map();
  private readonly socketToPlayerId: Map<WebSocket, string> = new Map();
  private readonly rooms: Map<string, InternalRoom> = new Map();
  private readonly inviteCodeToRoomId: Map<string, string> = new Map();
  private readonly expiredKeys: Map<string, number> = new Map();

  constructor(profileStore: ProfileStore) {
    this.profileStore = profileStore;
  }

  getStats(): { roomsCount: number; onlinePlayersCount: number } {
    let onlinePlayersCount = 0;
    for (const s of this.sessions.values()) {
      if (s.connected) onlinePlayersCount++;
    }
    return {
      roomsCount: this.rooms.size,
      onlinePlayersCount,
    };
  }

  getPublicRooms(): RoomSummary[] {
    const list: RoomSummary[] = [];
    for (const room of this.rooms.values()) {
      if (room.config.isPrivate || room.phase === 'ended') continue;
      const host = room.players.get(room.hostId);
      list.push({
        roomId: room.roomId,
        inviteCode: room.inviteCode,
        roomName: room.config.roomName,
        hostId: room.hostId,
        hostName: host?.username || 'Host',
        config: { ...room.config },
        playerCount: room.players.size,
        maxPlayers: room.config.maxPlayers,
        phase: room.phase,
        createdAt: room.createdAt,
      });
    }
    list.sort((a, b) => b.createdAt - a.createdAt);
    return list;
  }

  getOnlinePlayers(): LobbyPlayer[] {
    const list: LobbyPlayer[] = [];
    for (const session of this.sessions.values()) {
      if (!session.connected) continue;
      list.push(this.buildLobbyPlayerFromSession(session));
    }
    list.sort((a, b) => a.username.localeCompare(b.username));
    return list;
  }

  private buildLobbyPlayerFromSession(session: PlayerSession): LobbyPlayer {
    const room = session.roomId ? this.rooms.get(session.roomId) : undefined;
    const inRoom = room?.players.get(session.playerId);
    let status: LobbyPlayer['status'] = session.connected ? 'online' : 'offline';
    if (session.connected && room) {
      status = room.phase === 'playing' ? 'in_game' : 'in_lobby';
    }
    return {
      playerId: session.playerId,
      username: session.profile.username,
      status,
      roomId: session.roomId,
      rocketConfig: session.profile.rocketConfig,
      ready: inRoom ? inRoom.ready : false,
      isHost: inRoom ? inRoom.isHost : false,
      connected: session.connected,
      team: inRoom ? inRoom.team : 'coop',
      wins: session.profile.wins,
      matchesPlayed: session.profile.matchesPlayed,
      highScore: session.profile.highScore,
      pingMs: session.pingMs,
    };
  }

  private toRoomState(room: InternalRoom): RoomState {
    return {
      roomId: room.roomId,
      inviteCode: room.inviteCode,
      roomName: room.config.roomName,
      hostId: room.hostId,
      config: { ...room.config },
      phase: room.phase,
      players: Array.from(room.players.values()).map((p) => ({ ...p })),
      createdAt: room.createdAt,
      startedAt: room.startedAt,
    };
  }

  private send(ws: WebSocket | null, msg: S2CMessage): void {
    if (!ws || ws.readyState !== 1) return;
    try {
      ws.send(JSON.stringify(msg));
    } catch (err) {
      console.error('[RoomManager] WebSocket send failed:', err);
    }
  }

  private sendToPlayer(playerId: string, msg: S2CMessage): void {
    const session = this.sessions.get(playerId);
    if (session) {
      this.send(session.ws, msg);
    }
  }

  private sendError(ws: WebSocket | null, code: RoomErrorCode, message: string): void {
    this.send(ws, { type: 'error', code, message });
  }

  private broadcastToRoom(room: InternalRoom, msg: S2CMessage): void {
    const serialized = JSON.stringify(msg);
    for (const player of room.players.values()) {
      const session = this.sessions.get(player.playerId);
      if (session?.ws && session.ws.readyState === 1) {
        try {
          session.ws.send(serialized);
        } catch {
          // ignore broken socket, disconnect handler will clean up
        }
      }
    }
  }

  private broadcastSystemChat(room: InternalRoom, text: string): void {
    const msg: ChatMessage = {
      id: `sys_${crypto.randomUUID().slice(0, 8)}`,
      roomId: room.roomId,
      senderId: 'system',
      senderName: 'SYSTEM',
      text,
      kind: 'system',
      timestamp: Date.now(),
    };
    this.broadcastToRoom(room, { type: 'chat_message', message: msg });
  }

  private broadcastRoomList(): void {
    const rooms = this.getPublicRooms();
    const serialized = JSON.stringify({ type: 'room_list', rooms } satisfies S2CMessage);
    for (const session of this.sessions.values()) {
      if (session.connected && session.ws && session.ws.readyState === 1) {
        try {
          session.ws.send(serialized);
        } catch {
          // ignore
        }
      }
    }
  }

  private broadcastPlayerList(): void {
    const players = this.getOnlinePlayers();
    const serialized = JSON.stringify({ type: 'player_list', players } satisfies S2CMessage);
    for (const session of this.sessions.values()) {
      if (session.connected && session.ws && session.ws.readyState === 1) {
        try {
          session.ws.send(serialized);
        } catch {
          // ignore
        }
      }
    }
  }

  private generateInviteCode(): string {
    for (let attempt = 0; attempt < 25; attempt++) {
      let code = '';
      for (let i = 0; i < 6; i++) {
        code += INVITE_ALPHABET[crypto.randomInt(0, INVITE_ALPHABET.length)];
      }
      if (!this.inviteCodeToRoomId.has(code)) {
        return code;
      }
    }
    return crypto.randomBytes(3).toString('hex').toUpperCase();
  }

  private markExpired(key: string): void {
    this.expiredKeys.set(key, Date.now() + EXPIRED_CODE_TTL_MS);
    if (this.expiredKeys.size > 500) {
      const now = Date.now();
      for (const [k, exp] of this.expiredKeys.entries()) {
        if (exp <= now) this.expiredKeys.delete(k);
      }
    }
  }

  private isExpiredKey(key: string): boolean {
    const exp = this.expiredKeys.get(key);
    if (!exp) return false;
    if (exp <= Date.now()) {
      this.expiredKeys.delete(key);
      return false;
    }
    return true;
  }

  private cleanupRoom(room: InternalRoom, reason: 'closed' | 'expired'): void {
    if (room.sim) {
      room.sim.stop();
      room.sim = null;
    }
    this.markExpired(room.roomId);
    this.markExpired(room.inviteCode);
    this.inviteCodeToRoomId.delete(room.inviteCode);
    this.rooms.delete(room.roomId);

    for (const lp of room.players.values()) {
      const session = this.sessions.get(lp.playerId);
      if (session) {
        if (session.roomId === room.roomId) {
          session.roomId = null;
        }
        this.send(session.ws, {
          type: 'room_left',
          roomId: room.roomId,
          reason,
        });
        if (!session.connected) {
          this.sessions.delete(lp.playerId);
        }
      }
    }
    room.players.clear();
    this.broadcastRoomList();
    this.broadcastPlayerList();
  }

  handleMessage(ws: WebSocket, msg: C2SMessage): void {
    const rawMsg: unknown = msg;
    if (!isPlainObject(rawMsg) || typeof rawMsg.type !== 'string') {
      this.sendError(ws, 'BAD_REQUEST', 'Invalid message payload');
      return;
    }

    if (msg.type === 'ping') {
      if (
        msg.clientTime !== undefined &&
        (typeof msg.clientTime !== 'number' || !Number.isFinite(msg.clientTime))
      ) {
        this.sendError(ws, 'BAD_REQUEST', 'Invalid ping clientTime');
        return;
      }
      const clientTime =
        typeof msg.clientTime === 'number' && Number.isFinite(msg.clientTime)
          ? msg.clientTime
          : Date.now();
      const existingId = this.socketToPlayerId.get(ws);
      if (existingId) {
        const s = this.sessions.get(existingId);
        if (s && typeof msg.clientTime === 'number' && Number.isFinite(msg.clientTime)) {
          const rtt = Math.max(1, Date.now() - msg.clientTime);
          if (rtt < 10000) s.pingMs = rtt;
        }
      }
      this.send(ws, {
        type: 'pong',
        clientTime,
        serverTime: Date.now(),
      });
      return;
    }

    if (msg.type === 'hello') {
      if (msg.playerId !== undefined && typeof msg.playerId !== 'string') {
        this.sendError(ws, 'BAD_REQUEST', 'Invalid playerId');
        return;
      }
      if (msg.username !== undefined && typeof msg.username !== 'string') {
        this.sendError(ws, 'BAD_REQUEST', 'Invalid username');
        return;
      }
      if (msg.rocketConfig !== undefined && !isPlainObject(msg.rocketConfig)) {
        this.sendError(ws, 'BAD_REQUEST', 'Invalid rocketConfig');
        return;
      }
      if (msg.upgrades !== undefined && !isPlainObject(msg.upgrades)) {
        this.sendError(ws, 'BAD_REQUEST', 'Invalid upgrades');
        return;
      }
      this.handleHello(ws, msg);
      return;
    }

    const playerId = this.socketToPlayerId.get(ws);
    if (!playerId) {
      this.sendError(ws, 'BAD_REQUEST', 'Must send hello before other messages');
      return;
    }
    const session = this.sessions.get(playerId);
    if (!session) {
      this.sendError(ws, 'BAD_REQUEST', 'Session not found');
      return;
    }

    switch (msg.type) {
      case 'update_profile':
        if (msg.username !== undefined && typeof msg.username !== 'string') {
          this.sendError(ws, 'BAD_REQUEST', 'Invalid username');
          break;
        }
        if (msg.rocketConfig !== undefined && !isPlainObject(msg.rocketConfig)) {
          this.sendError(ws, 'BAD_REQUEST', 'Invalid rocketConfig');
          break;
        }
        if (msg.upgrades !== undefined && !isPlainObject(msg.upgrades)) {
          this.sendError(ws, 'BAD_REQUEST', 'Invalid upgrades');
          break;
        }
        this.handleUpdateProfile(session, msg);
        break;
      case 'list_rooms':
        this.send(ws, { type: 'room_list', rooms: this.getPublicRooms() });
        break;
      case 'list_players':
        this.send(ws, { type: 'player_list', players: this.getOnlinePlayers() });
        break;
      case 'create_room':
        if (!isPlainObject(msg.config)) {
          this.sendError(ws, 'BAD_REQUEST', 'Invalid create_room config');
          break;
        }
        this.handleCreateRoom(session, msg.config);
        break;
      case 'join_room':
        if (msg.roomId !== undefined && typeof msg.roomId !== 'string') {
          this.sendError(ws, 'BAD_REQUEST', 'Invalid roomId');
          break;
        }
        if (msg.inviteCode !== undefined && typeof msg.inviteCode !== 'string') {
          this.sendError(ws, 'BAD_REQUEST', 'Invalid inviteCode');
          break;
        }
        this.handleJoinRoom(session, msg.roomId, msg.inviteCode);
        break;
      case 'leave_room':
        this.handleLeaveRoom(session);
        break;
      case 'set_ready':
        if (typeof msg.ready !== 'boolean') {
          this.sendError(ws, 'BAD_REQUEST', 'Invalid ready flag');
          break;
        }
        this.handleSetReady(session, msg.ready);
        break;
      case 'update_room_config':
        if (!isPlainObject(msg.config)) {
          this.sendError(ws, 'BAD_REQUEST', 'Invalid update_room_config config');
          break;
        }
        this.handleUpdateRoomConfig(session, msg.config);
        break;
      case 'kick_player':
        if (typeof msg.targetPlayerId !== 'string' || !msg.targetPlayerId.trim()) {
          this.sendError(ws, 'BAD_REQUEST', 'Invalid targetPlayerId');
          break;
        }
        this.handleKickPlayer(session, msg.targetPlayerId);
        break;
      case 'start_match':
        this.handleStartMatch(session);
        break;
      case 'close_room':
        this.handleCloseRoom(session);
        break;
      case 'send_invite':
        if (typeof msg.targetPlayerId !== 'string' || !msg.targetPlayerId.trim()) {
          this.sendError(ws, 'BAD_REQUEST', 'Invalid targetPlayerId');
          break;
        }
        if (msg.roomId !== undefined && typeof msg.roomId !== 'string') {
          this.sendError(ws, 'BAD_REQUEST', 'Invalid roomId');
          break;
        }
        this.handleSendInvite(session, msg.targetPlayerId, msg.roomId);
        break;
      case 'chat_message':
        if (typeof msg.text !== 'string') {
          this.sendError(ws, 'BAD_REQUEST', 'Invalid chat message text');
          break;
        }
        if (msg.kind !== undefined && msg.kind !== 'chat' && msg.kind !== 'quick') {
          this.sendError(ws, 'BAD_REQUEST', 'Invalid chat message kind');
          break;
        }
        this.handleChatMessage(session, msg.text, msg.kind);
        break;
      case 'player_input':
        if (typeof msg.seq !== 'number' || !Number.isFinite(msg.seq)) {
          this.sendError(ws, 'BAD_REQUEST', 'Invalid player_input sequence');
          break;
        }
        if (msg.dt !== undefined && (typeof msg.dt !== 'number' || !Number.isFinite(msg.dt))) {
          this.sendError(ws, 'BAD_REQUEST', 'Invalid player_input dt');
          break;
        }
        if (msg.yaw !== undefined && (typeof msg.yaw !== 'number' || !Number.isFinite(msg.yaw))) {
          this.sendError(ws, 'BAD_REQUEST', 'Invalid player_input yaw');
          break;
        }
        if (
          msg.pitch !== undefined &&
          (typeof msg.pitch !== 'number' || !Number.isFinite(msg.pitch))
        ) {
          this.sendError(ws, 'BAD_REQUEST', 'Invalid player_input pitch');
          break;
        }
        this.handlePlayerInput(session, msg);
        break;
      case 'return_to_lobby':
        this.handleReturnToLobby(session);
        break;
      default:
        this.sendError(ws, 'BAD_REQUEST', 'Unknown message type');
    }
  }

  private handleHello(
    ws: WebSocket,
    msg: Extract<C2SMessage, { type: 'hello' }>
  ): void {
    const safeUsername = typeof msg.username === 'string' ? msg.username : '';
    const safeRocketConfig = normalizeRocketConfig(msg.rocketConfig);
    const safeUpgrades = normalizeUpgrades(msg.upgrades);
    const profile = this.profileStore.getOrCreateProfile(
      msg.playerId,
      safeUsername,
      safeRocketConfig,
      safeUpgrades
    );
    const playerId = profile.playerId;

    // Detach any old player bound to this socket
    const prevPlayerOnSocket = this.socketToPlayerId.get(ws);
    if (prevPlayerOnSocket && prevPlayerOnSocket !== playerId) {
      this.handleDisconnect(ws);
    }

    const existing = this.sessions.get(playerId);
    let session: PlayerSession;

    if (existing) {
      if (existing.disconnectTimer) {
        clearTimeout(existing.disconnectTimer);
        existing.disconnectTimer = null;
      }
      if (existing.ws && existing.ws !== ws) {
        this.socketToPlayerId.delete(existing.ws);
        try {
          existing.ws.close(4000, 'Replaced by newer connection');
        } catch {
          // ignore
        }
      }
      existing.ws = ws;
      existing.connected = true;
      existing.profile = profile;
      if (safeUpgrades) existing.upgrades = safeUpgrades;
      session = existing;
    } else {
      session = {
        playerId,
        ws,
        connected: true,
        roomId: null,
        profile,
        upgrades: safeUpgrades,
        disconnectTimer: null,
      };
      this.sessions.set(playerId, session);
    }

    this.socketToPlayerId.set(ws, playerId);

    // Restore room connection if within grace window
    let currentRoom: RoomState | null = null;
    if (session.roomId) {
      const room = this.rooms.get(session.roomId);
      if (room && room.players.has(playerId)) {
        const lp = room.players.get(playerId)!;
        lp.connected = true;
        lp.username = profile.username;
        lp.rocketConfig = profile.rocketConfig;
        lp.status = room.phase === 'playing' ? 'in_game' : 'in_lobby';
        if (room.sim) {
          room.sim.setPlayerConnected(playerId, true);
        }
        currentRoom = this.toRoomState(room);
        this.broadcastToRoom(room, { type: 'room_state', room: currentRoom });
      } else {
        session.roomId = null;
      }
    }

    this.send(ws, {
      type: 'welcome',
      playerId,
      profile,
      rooms: this.getPublicRooms(),
      players: this.getOnlinePlayers(),
      currentRoom,
    });

    this.broadcastPlayerList();
  }

  private handleUpdateProfile(
    session: PlayerSession,
    msg: Extract<C2SMessage, { type: 'update_profile' }>
  ): void {
    const safeRocketConfig =
      msg.rocketConfig !== undefined
        ? normalizeRocketConfig(msg.rocketConfig, session.profile.rocketConfig)
        : undefined;
    const safeUpgrades =
      msg.upgrades !== undefined ? normalizeUpgrades(msg.upgrades) : undefined;
    const updated = this.profileStore.updateProfile(session.playerId, {
      username: typeof msg.username === 'string' ? msg.username : undefined,
      rocketConfig: safeRocketConfig,
      upgrades: safeUpgrades,
    });
    if (!updated) return;
    session.profile = updated;
    if (safeUpgrades) session.upgrades = safeUpgrades;

    if (session.roomId) {
      const room = this.rooms.get(session.roomId);
      const lp = room?.players.get(session.playerId);
      if (room && lp) {
        lp.username = updated.username;
        lp.rocketConfig = updated.rocketConfig;
        this.broadcastToRoom(room, {
          type: 'room_state',
          room: this.toRoomState(room),
        });
      }
    }

    this.send(session.ws, { type: 'profile_updated', profile: updated });
    this.broadcastPlayerList();
  }

  private handleCreateRoom(
    session: PlayerSession,
    rawConfig: Partial<RoomConfig> | undefined
  ): void {
    if (!isPlainObject(rawConfig)) {
      this.sendError(session.ws, 'BAD_REQUEST', 'Invalid room config');
      return;
    }
    if (session.roomId && this.rooms.has(session.roomId)) {
      this.sendError(session.ws, 'ALREADY_IN_ROOM', 'You are already in a room');
      return;
    }

    const config = normalizeRoomConfig(rawConfig);
    const roomId = `room_${crypto.randomUUID().slice(0, 8)}`;
    const inviteCode = this.generateInviteCode();

    const hostLobbyPlayer: LobbyPlayer = {
      playerId: session.playerId,
      username: session.profile.username,
      status: 'in_lobby',
      roomId,
      rocketConfig: session.profile.rocketConfig,
      ready: true,
      isHost: true,
      connected: true,
      team: 'coop',
      wins: session.profile.wins,
      matchesPlayed: session.profile.matchesPlayed,
      highScore: session.profile.highScore,
      pingMs: session.pingMs,
    };

    const room: InternalRoom = {
      roomId,
      inviteCode,
      hostId: session.playerId,
      config,
      phase: 'lobby',
      players: new Map([[session.playerId, hostLobbyPlayer]]),
      createdAt: Date.now(),
      startedAt: null,
      sim: null,
    };

    this.rooms.set(roomId, room);
    this.inviteCodeToRoomId.set(inviteCode, roomId);
    session.roomId = roomId;

    const roomState = this.toRoomState(room);
    this.send(session.ws, { type: 'room_joined', room: roomState });
    this.broadcastRoomList();
    this.broadcastPlayerList();
  }

  private handleJoinRoom(
    session: PlayerSession,
    roomId?: string,
    inviteCode?: string
  ): void {
    if (session.roomId && this.rooms.has(session.roomId)) {
      this.sendError(session.ws, 'ALREADY_IN_ROOM', 'You are already in a room');
      return;
    }

    const normalizedCode = inviteCode ? inviteCode.trim().toUpperCase() : '';
    const normalizedRoomId = roomId ? roomId.trim() : '';

    let targetRoom: InternalRoom | undefined;
    if (normalizedCode) {
      const mappedId = this.inviteCodeToRoomId.get(normalizedCode);
      if (mappedId) {
        targetRoom = this.rooms.get(mappedId);
      }
    } else if (normalizedRoomId) {
      targetRoom = this.rooms.get(normalizedRoomId);
    }

    if (!targetRoom) {
      if (
        (normalizedCode && this.isExpiredKey(normalizedCode)) ||
        (normalizedRoomId && this.isExpiredKey(normalizedRoomId))
      ) {
        this.sendError(session.ws, 'ROOM_EXPIRED', 'This room has expired or been closed');
      } else {
        this.sendError(
          session.ws,
          'INVALID_CODE',
          normalizedCode
            ? `Invalid invite code "${normalizedCode}"`
            : 'Room code or ID not found'
        );
      }
      return;
    }

    if (targetRoom.players.has(session.playerId)) {
      this.sendError(session.ws, 'ALREADY_IN_ROOM', 'You are already in this room');
      return;
    }

    if (targetRoom.phase !== 'lobby') {
      this.sendError(
        session.ws,
        'INVALID_STATE',
        'Match is already in progress'
      );
      return;
    }

    if (targetRoom.players.size >= targetRoom.config.maxPlayers) {
      this.sendError(session.ws, 'ROOM_FULL', 'Room is full');
      return;
    }

    const lobbyPlayer: LobbyPlayer = {
      playerId: session.playerId,
      username: session.profile.username,
      status: 'in_lobby',
      roomId: targetRoom.roomId,
      rocketConfig: session.profile.rocketConfig,
      ready: false,
      isHost: false,
      connected: true,
      team: 'coop',
      wins: session.profile.wins,
      matchesPlayed: session.profile.matchesPlayed,
      highScore: session.profile.highScore,
      pingMs: session.pingMs,
    };

    targetRoom.players.set(session.playerId, lobbyPlayer);
    session.roomId = targetRoom.roomId;

    const roomState = this.toRoomState(targetRoom);
    this.send(session.ws, { type: 'room_joined', room: roomState });
    this.broadcastToRoom(targetRoom, { type: 'room_state', room: roomState });
    this.broadcastSystemChat(targetRoom, `${session.profile.username} joined the lobby.`);
    this.broadcastRoomList();
    this.broadcastPlayerList();
  }

  private handleLeaveRoom(session: PlayerSession): void {
    if (!session.roomId) return;
    const room = this.rooms.get(session.roomId);
    session.roomId = null;
    if (!room) return;

    this.removePlayerFromRoom(room, session.playerId, 'left');
  }

  private removePlayerFromRoom(
    room: InternalRoom,
    playerId: string,
    reason: 'left' | 'kicked' | 'expired'
  ): void {
    const leaving = room.players.get(playerId);
    if (!leaving) return;

    room.players.delete(playerId);
    if (room.sim) {
      room.sim.removePlayer(playerId);
    }

    const session = this.sessions.get(playerId);
    if (session) {
      if (session.roomId === room.roomId) {
        session.roomId = null;
      }
      if (reason !== 'expired') {
        this.send(session.ws, {
          type: 'room_left',
          roomId: room.roomId,
          reason,
        });
      }
    }

    if (room.players.size === 0) {
      this.cleanupRoom(room, 'expired');
      return;
    }

    // Transfer host if needed
    if (room.hostId === playerId) {
      const nextHost =
        Array.from(room.players.values()).find((p) => p.connected) ||
        Array.from(room.players.values())[0];
      if (nextHost) {
        room.hostId = nextHost.playerId;
        nextHost.isHost = true;
        nextHost.ready = true;
        this.broadcastSystemChat(
          room,
          `${leaving.username} left. ${nextHost.username} is now host.`
        );
      }
    } else if (reason === 'left') {
      this.broadcastSystemChat(room, `${leaving.username} left the room.`);
    }

    this.broadcastToRoom(room, {
      type: 'room_state',
      room: this.toRoomState(room),
    });
    this.broadcastRoomList();
    this.broadcastPlayerList();
  }

  private handleSetReady(session: PlayerSession, ready: boolean): void {
    if (!session.roomId) return;
    const room = this.rooms.get(session.roomId);
    if (!room) return;
    if (room.phase !== 'lobby') {
      this.sendError(session.ws, 'INVALID_STATE', 'Cannot toggle ready outside lobby');
      return;
    }
    const lp = room.players.get(session.playerId);
    if (!lp) return;
    lp.ready = Boolean(ready);
    this.broadcastToRoom(room, {
      type: 'room_state',
      room: this.toRoomState(room),
    });
  }

  private handleUpdateRoomConfig(
    session: PlayerSession,
    patch: Partial<RoomConfig> | undefined
  ): void {
    if (!isPlainObject(patch)) {
      this.sendError(session.ws, 'BAD_REQUEST', 'Invalid room config');
      return;
    }
    if (!session.roomId) return;
    const room = this.rooms.get(session.roomId);
    if (!room) return;
    if (room.hostId !== session.playerId) {
      this.sendError(session.ws, 'NOT_HOST', 'Only the host can update room settings');
      return;
    }
    if (room.phase !== 'lobby') {
      this.sendError(session.ws, 'INVALID_STATE', 'Cannot edit settings during a match');
      return;
    }

    const merged = normalizeRoomConfig({
      ...room.config,
      ...patch,
    });
    merged.maxPlayers = Math.max(merged.maxPlayers, Math.max(2, room.players.size));
    room.config = merged;

    this.broadcastToRoom(room, {
      type: 'room_state',
      room: this.toRoomState(room),
    });
    this.broadcastRoomList();
  }

  private handleKickPlayer(session: PlayerSession, targetPlayerId: string): void {
    if (!session.roomId) return;
    const room = this.rooms.get(session.roomId);
    if (!room) return;
    if (room.hostId !== session.playerId) {
      this.sendError(session.ws, 'NOT_HOST', 'Only the host can kick players');
      return;
    }
    if (targetPlayerId === session.playerId) {
      this.sendError(session.ws, 'BAD_REQUEST', 'Host cannot kick themselves');
      return;
    }
    const target = room.players.get(targetPlayerId);
    if (!target) {
      this.sendError(session.ws, 'PLAYER_NOT_FOUND', 'Target player not in room');
      return;
    }

    this.broadcastSystemChat(room, `${target.username} was removed by host.`);
    this.removePlayerFromRoom(room, targetPlayerId, 'kicked');
  }

  private handleStartMatch(session: PlayerSession): void {
    if (!session.roomId) return;
    const room = this.rooms.get(session.roomId);
    if (!room) return;
    if (room.hostId !== session.playerId) {
      this.sendError(session.ws, 'NOT_HOST', 'Only the host can start the match');
      return;
    }
    if (room.phase !== 'lobby') {
      this.sendError(session.ws, 'INVALID_STATE', 'Match is already active');
      return;
    }

    const playersList = Array.from(room.players.values());
    if (playersList.length < 2) {
      this.sendError(
        session.ws,
        'NOT_ENOUGH_PLAYERS',
        'At least 2 players are required to start a multiplayer match'
      );
      return;
    }

    const unready = playersList.filter(
      (p) => p.playerId !== room.hostId && p.connected && !p.ready
    );
    if (unready.length > 0) {
      this.sendError(
        session.ws,
        'PLAYERS_NOT_READY',
        'All non-host players must be ready before starting'
      );
      return;
    }

    room.phase = 'playing';
    room.startedAt = Date.now();
    for (const lp of room.players.values()) {
      lp.status = lp.connected ? 'in_game' : 'offline';
    }

    const upgradesMap = new Map<string, UpgradesState>();
    for (const lp of playersList) {
      const s = this.sessions.get(lp.playerId);
      if (s?.upgrades) {
        upgradesMap.set(lp.playerId, s.upgrades);
      }
    }

    const startTime = Date.now();
    this.broadcastToRoom(room, {
      type: 'match_started',
      roomId: room.roomId,
      modeId: room.config.modeId,
      environment: room.config.environment,
      startTime,
    });
    this.broadcastToRoom(room, {
      type: 'room_state',
      room: this.toRoomState(room),
    });
    this.broadcastRoomList();
    this.broadcastPlayerList();

    room.sim = new GameSimulation(room.config, playersList, upgradesMap, {
      onSnapshot: (snapshot) => {
        this.broadcastToRoom(room, { type: 'world_snapshot', snapshot });
      },
      onMatchFinished: (outcome, finalSnapshot) => {
        this.handleMatchFinished(room, outcome, finalSnapshot);
      },
    });
    room.sim.start();
  }

  private handleMatchFinished(
    room: InternalRoom,
    outcome: 'victory' | 'defeat',
    finalSnapshot: WorldSnapshot
  ): void {
    // Broadcast final snapshot so clients see victory/gameover phase immediately
    this.broadcastToRoom(room, { type: 'world_snapshot', snapshot: finalSnapshot });

    room.phase = 'ended';
    room.sim = null;

    const sortedPlayers = [...finalSnapshot.players].sort((a, b) => {
      if (room.config.modeId === 'space_racing') {
        const cpDiff = (b.checkpointIndex ?? 0) - (a.checkpointIndex ?? 0);
        if (cpDiff !== 0) return cpDiff;
        const progDiff = (b.raceProgress ?? 0) - (a.raceProgress ?? 0);
        if (progDiff !== 0) return progDiff;
      }
      if (b.score !== a.score) return b.score - a.score;
      if (b.kills !== a.kills) return b.kills - a.kills;
      return a.deaths - b.deaths;
    });

    const matchId = `m_${crypto.randomUUID().slice(0, 10)}`;
    const durationSec = Math.max(1, Math.round(finalSnapshot.elapsedSec));
    const isRacing = room.config.modeId === 'space_racing';

    const standings: MatchPlayerResult[] = sortedPlayers.map((p, idx) => {
      const placement = idx + 1;
      const winner =
        outcome === 'victory' && (isRacing ? placement === 1 : true);
      return {
        playerId: p.playerId,
        username: p.username,
        score: p.score,
        kills: p.kills,
        deaths: p.deaths,
        placement,
        winner,
      };
    });

    const result: MatchResultSummary = {
      matchId,
      roomId: room.roomId,
      modeId: room.config.modeId,
      missionLabel: room.config.missionLabel,
      outcome,
      durationSec,
      winnerPlayerId: outcome === 'victory' && standings[0] ? standings[0].playerId : null,
      standings,
    };

    const now = Date.now();
    for (const st of standings) {
      const entry: MatchHistoryEntry = {
        matchId,
        roomId: room.roomId,
        modeId: room.config.modeId,
        missionLabel: room.config.missionLabel,
        outcome: st.winner ? 'victory' : 'defeat',
        score: st.score,
        kills: st.kills,
        placement: st.placement,
        playerCount: standings.length,
        durationSec,
        timestamp: now,
      };
      const updatedProfile = this.profileStore.recordMatchResult(
        st.playerId,
        entry,
        st.winner
      );
      const session = this.sessions.get(st.playerId);
      if (session && updatedProfile) {
        session.profile = updatedProfile;
        this.send(session.ws, {
          type: 'profile_updated',
          profile: updatedProfile,
        });
      }
      const lp = room.players.get(st.playerId);
      if (lp && updatedProfile) {
        lp.wins = updatedProfile.wins;
        lp.matchesPlayed = updatedProfile.matchesPlayed;
        lp.highScore = updatedProfile.highScore;
      }
    }

    this.broadcastToRoom(room, { type: 'match_ended', result });
    this.broadcastToRoom(room, {
      type: 'room_state',
      room: this.toRoomState(room),
    });
    this.broadcastRoomList();
    this.broadcastPlayerList();
  }

  private handleCloseRoom(session: PlayerSession): void {
    if (!session.roomId) return;
    const room = this.rooms.get(session.roomId);
    if (!room) return;
    if (room.hostId !== session.playerId) {
      this.sendError(session.ws, 'NOT_HOST', 'Only the host can close the room');
      return;
    }
    this.cleanupRoom(room, 'closed');
  }

  private handleSendInvite(
    session: PlayerSession,
    targetPlayerId: string,
    explicitRoomId?: string
  ): void {
    const roomId = explicitRoomId || session.roomId;
    if (!roomId) {
      this.sendError(session.ws, 'ROOM_NOT_FOUND', 'You must be in a room to invite players');
      return;
    }
    const room = this.rooms.get(roomId);
    if (!room) {
      this.sendError(session.ws, 'ROOM_NOT_FOUND', 'Room does not exist');
      return;
    }
    const target = this.sessions.get(targetPlayerId);
    if (!target || !target.connected) {
      this.sendError(session.ws, 'PLAYER_NOT_FOUND', 'Target player is offline');
      return;
    }

    const invite: RoomInvite = {
      inviteId: `inv_${crypto.randomUUID().slice(0, 8)}`,
      roomId: room.roomId,
      inviteCode: room.inviteCode,
      roomName: room.config.roomName,
      modeId: room.config.modeId,
      fromPlayerId: session.playerId,
      fromUsername: session.profile.username,
      timestamp: Date.now(),
    };
    this.send(target.ws, { type: 'room_invite', invite });
  }

  private handleChatMessage(
    session: PlayerSession,
    rawText: string,
    kind?: 'chat' | 'quick'
  ): void {
    if (!session.roomId) {
      this.sendError(session.ws, 'ROOM_NOT_FOUND', 'Join a room before sending chat messages');
      return;
    }
    const room = this.rooms.get(session.roomId);
    if (!room) return;
    const text = (rawText || '').trim().slice(0, 240);
    if (!text) return;

    const message: ChatMessage = {
      id: `msg_${crypto.randomUUID().slice(0, 8)}`,
      roomId: room.roomId,
      senderId: session.playerId,
      senderName: session.profile.username,
      text,
      kind: kind === 'quick' ? 'quick' : 'chat',
      timestamp: Date.now(),
    };
    this.broadcastToRoom(room, { type: 'chat_message', message });
  }

  private handlePlayerInput(
    session: PlayerSession,
    msg: Extract<C2SMessage, { type: 'player_input' }>
  ): void {
    if (!session.roomId) return;
    const room = this.rooms.get(session.roomId);
    if (!room || room.phase !== 'playing' || !room.sim) return;
    room.sim.setPlayerInput(session.playerId, msg);
  }

  private handleReturnToLobby(session: PlayerSession): void {
    if (!session.roomId) return;
    const room = this.rooms.get(session.roomId);
    if (!room) return;

    if (room.phase === 'ended') {
      room.phase = 'lobby';
      room.startedAt = null;
      for (const lp of room.players.values()) {
        lp.ready = lp.playerId === room.hostId;
        lp.status = lp.connected ? 'in_lobby' : 'offline';
      }
      this.broadcastToRoom(room, {
        type: 'room_state',
        room: this.toRoomState(room),
      });
      this.broadcastRoomList();
      this.broadcastPlayerList();
    } else {
      this.send(session.ws, {
        type: 'room_state',
        room: this.toRoomState(room),
      });
    }
  }

  handleDisconnect(ws: WebSocket): void {
    const playerId = this.socketToPlayerId.get(ws);
    if (!playerId) return;
    this.socketToPlayerId.delete(ws);

    const session = this.sessions.get(playerId);
    if (!session || session.ws !== ws) return;

    session.ws = null;
    session.connected = false;

    const room = session.roomId ? this.rooms.get(session.roomId) : undefined;
    if (!room) {
      this.sessions.delete(playerId);
      this.broadcastPlayerList();
      return;
    }

    const lp = room.players.get(playerId);
    if (lp) {
      lp.connected = false;
      lp.status = 'offline';
    }
    if (room.sim) {
      room.sim.setPlayerConnected(playerId, false);
    }

    // Immediate host transfer on host disconnect when another connected player is present
    if (room.hostId === playerId) {
      const nextHost = Array.from(room.players.values()).find(
        (p) => p.playerId !== playerId && p.connected
      );
      if (nextHost) {
        if (lp) lp.isHost = false;
        room.hostId = nextHost.playerId;
        nextHost.isHost = true;
        nextHost.ready = true;
        this.broadcastSystemChat(
          room,
          `${session.profile.username} disconnected. ${nextHost.username} is now host.`
        );
      }
    }

    this.broadcastToRoom(room, {
      type: 'room_state',
      room: this.toRoomState(room),
    });
    this.broadcastPlayerList();

    // Start reconnection grace window
    if (session.disconnectTimer) {
      clearTimeout(session.disconnectTimer);
    }
    session.disconnectTimer = setTimeout(() => {
      session.disconnectTimer = null;
      if (session.connected) return;
      const activeRoom = session.roomId ? this.rooms.get(session.roomId) : undefined;
      if (activeRoom) {
        this.removePlayerFromRoom(activeRoom, playerId, 'expired');
      }
      this.sessions.delete(playerId);
      this.broadcastPlayerList();
    }, RECONNECT_GRACE_MS);
  }

  shutdown(): void {
    for (const room of this.rooms.values()) {
      if (room.sim) {
        room.sim.stop();
        room.sim = null;
      }
    }
    for (const session of this.sessions.values()) {
      if (session.disconnectTimer) {
        clearTimeout(session.disconnectTimer);
        session.disconnectTimer = null;
      }
    }
  }
}
