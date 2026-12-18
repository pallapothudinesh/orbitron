import { create } from 'zustand';
import { AudioManager } from '../audio/AudioManager';
import { ConnectionStatus, multiplayerClient } from '../network/MultiplayerClient';
import { useGameStore } from './useGameStore';
import type {
  CameraViewMode,
  ChatMessage,
  LobbyPlayer,
  MatchHistoryEntry,
  MatchResultSummary,
  PlayerProfile,
  RoomConfig,
  RoomErrorCode,
  RoomInvite,
  RoomState,
  RoomSummary,
  S2CMessage,
  WorldSnapshot,
} from '../types/multiplayer';

const PLAYER_ID_KEY = 'rocketverse_mp_player_id';
const USERNAME_KEY = 'rocketverse_mp_username';
const SNAPSHOT_BUFFER_LIMIT = 6;
const CHAT_HISTORY_LIMIT = 80;
const NOTIFICATION_LIMIT = 8;

export const QUICK_CHAT_MESSAGES = [
  'Follow me!',
  'Enemy spotted!',
  'Need assistance!',
  'Attack together!',
  'Great job!',
] as const;

export interface SnapshotFrame {
  snapshot: WorldSnapshot;
  receivedAt: number;
}

export interface MultiplayerNotification {
  id: string;
  text: string;
  kind: 'info' | 'success' | 'warning' | 'error';
  timestamp: number;
}

function getOrCreateLocalPlayerId(): string {
  try {
    const existing = localStorage.getItem(PLAYER_ID_KEY);
    if (existing && existing.trim().length > 0) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `pilot-${crypto.randomUUID().slice(0, 8)}`
        : `pilot-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(PLAYER_ID_KEY, generated);
    return generated;
  } catch {
    return `pilot-${Math.random().toString(36).slice(2, 10)}`;
  }
}

function loadSavedUsername(playerId: string): string {
  try {
    const saved = localStorage.getItem(USERNAME_KEY);
    if (saved && saved.trim().length >= 2) return saved.trim().slice(0, 20);
  } catch {
    // ignore storage errors
  }
  const suffix = playerId.replace(/^pilot-/, '').slice(0, 4).toUpperCase() || '01';
  return `Pilot-${suffix}`;
}

function persistPlayerId(playerId: string): void {
  try {
    localStorage.setItem(PLAYER_ID_KEY, playerId);
  } catch {
    // ignore
  }
}

function persistUsername(username: string): void {
  try {
    localStorage.setItem(USERNAME_KEY, username);
  } catch {
    // ignore
  }
}

function makeNotif(
  text: string,
  kind: MultiplayerNotification['kind'] = 'info'
): MultiplayerNotification {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    text,
    kind,
    timestamp: Date.now(),
  };
}

interface MultiplayerStore {
  connectionStatus: ConnectionStatus;
  connectionError: string | null;
  reconnectAttempt: number;
  latencyMs: number | null;

  playerId: string;
  username: string;
  profile: PlayerProfile | null;
  rooms: RoomSummary[];
  onlinePlayers: LobbyPlayer[];
  matchHistory: MatchHistoryEntry[];
  invites: RoomInvite[];

  currentRoom: RoomState | null;
  inMultiplayerMatch: boolean;
  latestSnapshot: WorldSnapshot | null;
  previousSnapshot: WorldSnapshot | null;
  snapshotReceivedAt: number;
  prevSnapshotReceivedAt: number;
  snapshotBuffer: SnapshotFrame[];

  chatMessages: ChatMessage[];
  notifications: MultiplayerNotification[];
  roomError: { code: RoomErrorCode; message: string } | null;
  matchResult: MatchResultSummary | null;
  cameraMode: CameraViewMode;

  connect: (usernameOverride?: string) => void;
  disconnect: () => void;
  setUsername: (username: string) => void;
  syncActiveRocket: () => void;
  refreshLists: () => void;

  createRoom: (config: RoomConfig) => void;
  joinRoomByCode: (inviteCode: string) => void;
  joinRoomById: (roomId: string) => void;
  leaveRoom: () => void;

  setReady: (ready: boolean) => void;
  updateRoomConfig: (config: Partial<RoomConfig>) => void;
  kickPlayer: (targetPlayerId: string) => void;
  startMatch: () => void;
  closeRoom: () => void;

  sendInvite: (targetPlayerId: string, roomId?: string) => void;
  acceptInvite: (invite: RoomInvite) => void;
  dismissInvite: (inviteId: string) => void;

  sendChat: (text: string, kind?: 'chat' | 'quick') => void;
  returnToLobby: () => void;
  exitMatchToMenu: () => void;

  setCameraMode: (mode: CameraViewMode) => void;
  toggleCameraMode: () => void;
  clearRoomError: () => void;
  pushNotification: (text: string, kind?: MultiplayerNotification['kind']) => void;
  dismissNotification: (id: string) => void;
  clearMatchResult: () => void;
}

const initialPlayerId = getOrCreateLocalPlayerId();
const initialUsername = loadSavedUsername(initialPlayerId);

let listenersBound = false;

function bindClientListeners(): void {
  if (listenersBound) return;
  listenersBound = true;

  multiplayerClient.onStatusChange((status, attempt, error) => {
    useMultiplayerStore.setState((state) => {
      const nextNotifs = [...state.notifications];
      if (status === 'connected' && state.connectionStatus === 'reconnecting') {
        nextNotifs.push(makeNotif('Reconnected to Rocketverse multiplayer server.', 'success'));
      } else if (status === 'reconnecting' && attempt === 1) {
        nextNotifs.push(makeNotif('Connection lost — attempting automatic reconnect...', 'warning'));
      }
      return {
        connectionStatus: status,
        reconnectAttempt: attempt,
        connectionError: error ?? null,
        notifications: nextNotifs.slice(-NOTIFICATION_LIMIT),
      };
    });
  });

  multiplayerClient.onMessage((msg: S2CMessage) => {
    handleServerMessage(msg);
  });
}

function handleServerMessage(msg: S2CMessage): void {
  const store = useMultiplayerStore;

  switch (msg.type) {
    case 'welcome': {
      persistPlayerId(msg.playerId);
      persistUsername(msg.profile.username);
      const isPlayingRoom = msg.currentRoom?.phase === 'playing';
      store.setState({
        playerId: msg.playerId,
        username: msg.profile.username,
        profile: msg.profile,
        matchHistory: msg.profile.matchHistory || [],
        rooms: msg.rooms,
        onlinePlayers: msg.players,
        currentRoom: msg.currentRoom,
        inMultiplayerMatch: isPlayingRoom,
        roomError: null,
      });

      const currentScreen = useGameStore.getState().screen;
      if (isPlayingRoom && currentScreen !== 'playing') {
        useGameStore.getState().setScreen('playing');
      } else if (msg.currentRoom && currentScreen === 'multiplayer') {
        useGameStore.getState().setScreen('lobby');
      }
      break;
    }

    case 'profile_updated': {
      persistUsername(msg.profile.username);
      store.setState({
        username: msg.profile.username,
        profile: msg.profile,
        matchHistory: msg.profile.matchHistory || [],
      });
      break;
    }

    case 'room_list': {
      store.setState({ rooms: msg.rooms });
      break;
    }

    case 'player_list': {
      store.setState({ onlinePlayers: msg.players });
      break;
    }

    case 'room_joined': {
      AudioManager.playPickup();
      const sysMsg: ChatMessage = {
        id: `sys-join-${Date.now()}`,
        roomId: msg.room.roomId,
        senderId: 'system',
        senderName: 'SYSTEM',
        text: `Joined room "${msg.room.roomName}" (Code: ${msg.room.inviteCode})`,
        kind: 'system',
        timestamp: Date.now(),
      };
      store.setState({
        currentRoom: msg.room,
        inMultiplayerMatch: msg.room.phase === 'playing',
        roomError: null,
        matchResult: null,
        latestSnapshot: null,
        previousSnapshot: null,
        snapshotBuffer: [],
        chatMessages: [sysMsg],
      });
      const targetScreen = msg.room.phase === 'playing' ? 'playing' : 'lobby';
      if (useGameStore.getState().screen !== targetScreen) {
        useGameStore.getState().setScreen(targetScreen);
      }
      break;
    }

    case 'room_state': {
      const prevState = store.getState();
      const shouldAutoReturnLobby =
        msg.room.phase === 'lobby' && prevState.inMultiplayerMatch && !prevState.matchResult;
      store.setState((state) => ({
        currentRoom: msg.room,
        inMultiplayerMatch:
          msg.room.phase === 'playing'
            ? true
            : shouldAutoReturnLobby
            ? false
            : state.inMultiplayerMatch,
      }));
      if (shouldAutoReturnLobby && useGameStore.getState().screen === 'playing') {
        useGameStore.getState().setScreen('lobby');
      }
      break;
    }

    case 'room_left': {
      AudioManager.stopEngine();
      AudioManager.stopMusic();
      const reasonText =
        msg.reason === 'kicked'
          ? 'You were removed from the room by the host.'
          : msg.reason === 'closed'
          ? 'The host closed the room.'
          : msg.reason === 'expired'
          ? 'The room session expired.'
          : null;

      store.setState((state) => ({
        currentRoom: null,
        inMultiplayerMatch: false,
        latestSnapshot: null,
        previousSnapshot: null,
        snapshotBuffer: [],
        matchResult: null,
        chatMessages: [],
        notifications: reasonText
          ? [
              ...state.notifications,
              makeNotif(reasonText, msg.reason === 'kicked' ? 'error' : 'warning'),
            ].slice(-NOTIFICATION_LIMIT)
          : state.notifications,
      }));

      const screen = useGameStore.getState().screen;
      if (screen === 'lobby' || screen === 'playing') {
        useGameStore.getState().setScreen('multiplayer');
      }
      break;
    }

    case 'room_invite': {
      AudioManager.playPickup();
      store.setState((state) => {
        const deduped = state.invites.filter((i) => i.inviteId !== msg.invite.inviteId);
        return {
          invites: [...deduped, msg.invite].slice(-6),
          notifications: [
            ...state.notifications,
            makeNotif(
              `${msg.invite.fromUsername} invited you to "${msg.invite.roomName}" (${msg.invite.inviteCode})`,
              'info'
            ),
          ].slice(-NOTIFICATION_LIMIT),
        };
      });
      break;
    }

    case 'chat_message': {
      store.setState((state) => ({
        chatMessages: [...state.chatMessages, msg.message].slice(-CHAT_HISTORY_LIMIT),
      }));
      break;
    }

    case 'match_started': {
      AudioManager.unlock();
      AudioManager.startMusic();
      store.setState((state) => ({
        inMultiplayerMatch: true,
        matchResult: null,
        latestSnapshot: null,
        previousSnapshot: null,
        snapshotReceivedAt: 0,
        prevSnapshotReceivedAt: 0,
        snapshotBuffer: [],
        roomError: null,
        chatMessages: [
          ...state.chatMessages,
          {
            id: `sys-start-${Date.now()}`,
            roomId: msg.roomId,
            senderId: 'system',
            senderName: 'SYSTEM',
            text: `Match launched! Mode: ${msg.modeId.replace(/_/g, ' ').toUpperCase()}`,
            kind: 'system' as const,
            timestamp: Date.now(),
          },
        ].slice(-CHAT_HISTORY_LIMIT),
      }));
      useGameStore.getState().setScreen('playing');
      break;
    }

    case 'world_snapshot': {
      const now = performance.now();
      store.setState((state) => {
        const nextBuffer = [
          ...state.snapshotBuffer,
          { snapshot: msg.snapshot, receivedAt: now },
        ];
        if (nextBuffer.length > SNAPSHOT_BUFFER_LIMIT) {
          nextBuffer.splice(0, nextBuffer.length - SNAPSHOT_BUFFER_LIMIT);
        }
        return {
          previousSnapshot: state.latestSnapshot,
          prevSnapshotReceivedAt: state.snapshotReceivedAt,
          latestSnapshot: msg.snapshot,
          snapshotReceivedAt: now,
          snapshotBuffer: nextBuffer,
        };
      });
      break;
    }

    case 'match_ended': {
      AudioManager.stopEngine();
      if (msg.result.outcome === 'victory') {
        AudioManager.playVictory();
      }
      store.setState({
        matchResult: msg.result,
      });
      break;
    }

    case 'error': {
      store.setState((state) => ({
        roomError: { code: msg.code, message: msg.message },
        notifications: [
          ...state.notifications,
          makeNotif(msg.message, 'error'),
        ].slice(-NOTIFICATION_LIMIT),
      }));
      break;
    }

    case 'pong': {
      const rtt = Math.max(1, Math.round(Date.now() - msg.clientTime));
      store.setState({ latencyMs: rtt });
      break;
    }
  }
}

export const useMultiplayerStore = create<MultiplayerStore>((set, get) => ({
  connectionStatus: 'disconnected',
  connectionError: null,
  reconnectAttempt: 0,
  latencyMs: null,

  playerId: initialPlayerId,
  username: initialUsername,
  profile: null,
  rooms: [],
  onlinePlayers: [],
  matchHistory: [],
  invites: [],

  currentRoom: null,
  inMultiplayerMatch: false,
  latestSnapshot: null,
  previousSnapshot: null,
  snapshotReceivedAt: 0,
  prevSnapshotReceivedAt: 0,
  snapshotBuffer: [],

  chatMessages: [],
  notifications: [],
  roomError: null,
  matchResult: null,
  cameraMode: 'third_person',

  connect: (usernameOverride) => {
    bindClientListeners();
    const state = get();
    const chosenName = (usernameOverride ?? state.username).trim().slice(0, 20) || state.username;
    if (chosenName !== state.username) {
      persistUsername(chosenName);
      set({ username: chosenName });
    }
    const gameState = useGameStore.getState();
    multiplayerClient.connect({
      playerId: state.playerId,
      username: chosenName,
      rocketConfig: gameState.getActiveRocket(),
      upgrades: gameState.upgrades,
    });
  },

  disconnect: () => {
    AudioManager.stopEngine();
    AudioManager.stopMusic();
    multiplayerClient.disconnect();
    set({
      connectionStatus: 'disconnected',
      connectionError: null,
      reconnectAttempt: 0,
      latencyMs: null,
      currentRoom: null,
      inMultiplayerMatch: false,
      latestSnapshot: null,
      previousSnapshot: null,
      snapshotBuffer: [],
      matchResult: null,
      chatMessages: [],
    });
  },

  setUsername: (username) => {
    const clean = username.trim().slice(0, 20);
    if (!clean) return;
    persistUsername(clean);
    set({ username: clean });
    multiplayerClient.updateIdentity({ username: clean });
    const gameState = useGameStore.getState();
    multiplayerClient.send({
      type: 'update_profile',
      username: clean,
      rocketConfig: gameState.getActiveRocket(),
      upgrades: gameState.upgrades,
    });
  },

  syncActiveRocket: () => {
    const gameState = useGameStore.getState();
    const rocket = gameState.getActiveRocket();
    multiplayerClient.updateIdentity({
      rocketConfig: rocket,
      upgrades: gameState.upgrades,
    });
    multiplayerClient.send({
      type: 'update_profile',
      rocketConfig: rocket,
      upgrades: gameState.upgrades,
    });
  },

  refreshLists: () => {
    multiplayerClient.send({ type: 'list_rooms' });
    multiplayerClient.send({ type: 'list_players' });
  },

  createRoom: (config) => {
    AudioManager.playUiClick();
    set({ roomError: null });
    get().syncActiveRocket();
    multiplayerClient.send({ type: 'create_room', config });
  },

  joinRoomByCode: (inviteCode) => {
    AudioManager.playUiClick();
    const cleaned = inviteCode.trim().toUpperCase();
    if (!cleaned) {
      set({ roomError: { code: 'INVALID_CODE', message: 'Enter a 6-character invite code.' } });
      return;
    }
    set({ roomError: null });
    get().syncActiveRocket();
    multiplayerClient.send({ type: 'join_room', inviteCode: cleaned });
  },

  joinRoomById: (roomId) => {
    AudioManager.playUiClick();
    set({ roomError: null });
    get().syncActiveRocket();
    multiplayerClient.send({ type: 'join_room', roomId });
  },

  leaveRoom: () => {
    AudioManager.playUiClick();
    AudioManager.stopEngine();
    AudioManager.stopMusic();
    multiplayerClient.setActiveRoomForRejoin(null, null);
    multiplayerClient.send({ type: 'leave_room' });
    set({
      currentRoom: null,
      inMultiplayerMatch: false,
      latestSnapshot: null,
      previousSnapshot: null,
      snapshotBuffer: [],
      matchResult: null,
      chatMessages: [],
      roomError: null,
    });
    const screen = useGameStore.getState().screen;
    if (screen === 'lobby' || screen === 'playing') {
      useGameStore.getState().setScreen('multiplayer');
    }
  },

  setReady: (ready) => {
    AudioManager.playUiClick();
    multiplayerClient.send({ type: 'set_ready', ready });
  },

  updateRoomConfig: (config) => {
    AudioManager.playUiClick();
    multiplayerClient.send({ type: 'update_room_config', config });
  },

  kickPlayer: (targetPlayerId) => {
    AudioManager.playUiClick();
    multiplayerClient.send({ type: 'kick_player', targetPlayerId });
  },

  startMatch: () => {
    AudioManager.unlock();
    AudioManager.playUiClick();
    set({ roomError: null });
    multiplayerClient.send({ type: 'start_match' });
  },

  closeRoom: () => {
    AudioManager.playUiClick();
    AudioManager.stopEngine();
    AudioManager.stopMusic();
    multiplayerClient.setActiveRoomForRejoin(null, null);
    multiplayerClient.send({ type: 'close_room' });
    set({
      currentRoom: null,
      inMultiplayerMatch: false,
      latestSnapshot: null,
      previousSnapshot: null,
      snapshotBuffer: [],
      matchResult: null,
      chatMessages: [],
    });
    useGameStore.getState().setScreen('multiplayer');
  },

  sendInvite: (targetPlayerId, roomId) => {
    AudioManager.playUiClick();
    const targetRoomId = roomId ?? get().currentRoom?.roomId;
    multiplayerClient.send({
      type: 'send_invite',
      targetPlayerId,
      roomId: targetRoomId,
    });
    get().pushNotification('Room invite transmitted.', 'success');
  },

  acceptInvite: (invite) => {
    AudioManager.playUiClick();
    set((state) => ({
      invites: state.invites.filter((i) => i.inviteId !== invite.inviteId),
      roomError: null,
    }));
    get().syncActiveRocket();
    multiplayerClient.send({
      type: 'join_room',
      roomId: invite.roomId,
      inviteCode: invite.inviteCode,
    });
  },

  dismissInvite: (inviteId) => {
    set((state) => ({
      invites: state.invites.filter((i) => i.inviteId !== inviteId),
    }));
  },

  sendChat: (text, kind = 'chat') => {
    const clean = text.trim();
    if (!clean) return;
    multiplayerClient.send({
      type: 'chat_message',
      text: clean.slice(0, 200),
      kind,
    });
  },

  returnToLobby: () => {
    AudioManager.playUiClick();
    AudioManager.stopEngine();
    AudioManager.stopMusic();
    multiplayerClient.send({ type: 'return_to_lobby' });
    set({
      inMultiplayerMatch: false,
      latestSnapshot: null,
      previousSnapshot: null,
      snapshotBuffer: [],
      matchResult: null,
    });
    useGameStore.getState().setScreen('lobby');
  },

  exitMatchToMenu: () => {
    get().leaveRoom();
    useGameStore.getState().setScreen('menu');
  },

  setCameraMode: (cameraMode) => {
    AudioManager.playUiClick();
    set({ cameraMode });
  },

  toggleCameraMode: () => {
    AudioManager.playUiClick();
    set((state) => ({
      cameraMode: state.cameraMode === 'third_person' ? 'cockpit' : 'third_person',
    }));
  },

  clearRoomError: () => set({ roomError: null }),

  pushNotification: (text, kind = 'info') =>
    set((state) => ({
      notifications: [...state.notifications, makeNotif(text, kind)].slice(-NOTIFICATION_LIMIT),
    })),

  dismissNotification: (id) =>
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== id),
    })),

  clearMatchResult: () => set({ matchResult: null }),
}));
