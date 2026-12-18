import type {
  C2SMessage,
  PlayerInputPayload,
  S2CMessage,
} from '../types/multiplayer';
import type { RocketConfig, UpgradesState } from '../types/game';

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'reconnecting';

export type ServerMessageListener = (message: S2CMessage) => void;
export type StatusChangeListener = (status: ConnectionStatus, attempt: number, error?: string | null) => void;

export interface ClientIdentity {
  playerId?: string;
  username: string;
  rocketConfig: RocketConfig;
  upgrades?: UpgradesState;
}

const INITIAL_RECONNECT_DELAY_MS = 600;
const MAX_RECONNECT_DELAY_MS = 10000;
const PING_INTERVAL_MS = 5000;

function resolveCandidateUrls(): string[] {
  if (typeof window === 'undefined') {
    return ['ws://localhost:8080/ws'];
  }
  const hostname = window.location.hostname || 'localhost';
  const isHttps = window.location.protocol === 'https:';
  const directUrl = `${isHttps ? 'wss' : 'ws'}://${hostname}:8080/ws`;
  const proxyUrl = `${isHttps ? 'wss' : 'ws'}://${window.location.host}/ws`;

  // Prefer direct port 8080 WS endpoint in local dev, falling back to /ws proxy if needed
  return directUrl === proxyUrl ? [directUrl] : [directUrl, proxyUrl];
}

export class MultiplayerClient {
  private static instance: MultiplayerClient | null = null;

  private ws: WebSocket | null = null;
  private status: ConnectionStatus = 'disconnected';
  private identity: ClientIdentity | null = null;
  private manualDisconnect = false;
  private reconnectAttempt = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private urlIndex = 0;

  private pendingRoomId: string | null = null;
  private pendingInviteCode: string | null = null;
  private wasInRoomBeforeDisconnect = false;

  private messageListeners = new Set<ServerMessageListener>();
  private statusListeners = new Set<StatusChangeListener>();

  static getInstance(): MultiplayerClient {
    if (!MultiplayerClient.instance) {
      MultiplayerClient.instance = new MultiplayerClient();
    }
    return MultiplayerClient.instance;
  }

  static connect(identity: ClientIdentity): void {
    MultiplayerClient.getInstance().connect(identity);
  }

  static disconnect(): void {
    MultiplayerClient.getInstance().disconnect();
  }

  static send(message: C2SMessage): boolean {
    return MultiplayerClient.getInstance().send(message);
  }

  static sendInput(payload: PlayerInputPayload): boolean {
    return MultiplayerClient.getInstance().sendInput(payload);
  }

  static getStatus(): ConnectionStatus {
    return MultiplayerClient.getInstance().getStatus();
  }

  getStatus(): ConnectionStatus {
    return this.status;
  }

  isConnected(): boolean {
    return this.status === 'connected' && this.ws?.readyState === WebSocket.OPEN;
  }

  updateIdentity(partial: Partial<ClientIdentity>): void {
    if (!this.identity) return;
    this.identity = { ...this.identity, ...partial };
  }

  setActiveRoomForRejoin(roomId: string | null, inviteCode: string | null): void {
    this.pendingRoomId = roomId;
    this.pendingInviteCode = inviteCode;
  }

  onMessage(listener: ServerMessageListener): () => void {
    this.messageListeners.add(listener);
    return () => {
      this.messageListeners.delete(listener);
    };
  }

  onStatusChange(listener: StatusChangeListener): () => void {
    this.statusListeners.add(listener);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  connect(identity: ClientIdentity): void {
    this.identity = identity;
    this.manualDisconnect = false;
    this.clearReconnectTimer();

    if (
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    this.reconnectAttempt = 0;
    this.openSocket(false);
  }

  disconnect(): void {
    this.manualDisconnect = true;
    this.wasInRoomBeforeDisconnect = false;
    this.pendingRoomId = null;
    this.pendingInviteCode = null;
    this.reconnectAttempt = 0;
    this.clearReconnectTimer();
    this.clearPingTimer();

    if (this.ws) {
      const sock = this.ws;
      this.ws = null;
      sock.onopen = null;
      sock.onmessage = null;
      sock.onerror = null;
      sock.onclose = null;
      try {
        sock.close(1000, 'Client disconnect');
      } catch {
        // ignore close errors
      }
    }

    this.setStatus('disconnected', 0, null);
  }

  send(message: C2SMessage): boolean {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return false;
    }
    try {
      this.ws.send(JSON.stringify(message));
      return true;
    } catch {
      return false;
    }
  }

  sendInput(payload: PlayerInputPayload): boolean {
    return this.send({
      type: 'player_input',
      ...payload,
    });
  }

  private openSocket(isReconnect: boolean): void {
    if (this.manualDisconnect) return;

    const urls = resolveCandidateUrls();
    const url = urls[this.urlIndex % urls.length];
    this.setStatus(isReconnect ? 'reconnecting' : 'connecting', this.reconnectAttempt, null);

    let sock: WebSocket;
    try {
      sock = new WebSocket(url);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to initialize WebSocket';
      this.scheduleReconnect(msg);
      return;
    }

    this.ws = sock;

    sock.onopen = () => {
      if (this.ws !== sock || this.manualDisconnect) return;
      this.reconnectAttempt = 0;
      this.urlIndex = 0;
      this.setStatus('connected', 0, null);
      this.startPingLoop();

      if (this.identity) {
        this.send({
          type: 'hello',
          playerId: this.identity.playerId,
          username: this.identity.username,
          rocketConfig: this.identity.rocketConfig,
          upgrades: this.identity.upgrades,
        });
      }
    };

    sock.onmessage = (event) => {
      if (this.ws !== sock) return;
      let parsed: S2CMessage;
      try {
        parsed = JSON.parse(String(event.data)) as S2CMessage;
      } catch {
        return;
      }

      if (parsed.type === 'welcome') {
        if (this.identity) {
          this.identity.playerId = parsed.playerId;
        }
        if (parsed.currentRoom) {
          this.pendingRoomId = parsed.currentRoom.roomId;
          this.pendingInviteCode = parsed.currentRoom.inviteCode;
        } else if (
          this.wasInRoomBeforeDisconnect &&
          (this.pendingRoomId || this.pendingInviteCode)
        ) {
          this.send({
            type: 'join_room',
            roomId: this.pendingRoomId ?? undefined,
            inviteCode: this.pendingInviteCode ?? undefined,
          });
        }
        this.wasInRoomBeforeDisconnect = false;
      } else if (parsed.type === 'room_joined' || parsed.type === 'room_state') {
        this.pendingRoomId = parsed.room.roomId;
        this.pendingInviteCode = parsed.room.inviteCode;
      } else if (parsed.type === 'room_left') {
        this.pendingRoomId = null;
        this.pendingInviteCode = null;
        this.wasInRoomBeforeDisconnect = false;
      }

      for (const listener of this.messageListeners) {
        listener(parsed);
      }
    };

    sock.onerror = () => {
      // onclose handles reconnect scheduling cleanly
    };

    sock.onclose = (event) => {
      if (this.ws !== sock) return;
      this.ws = null;
      this.clearPingTimer();

      if (this.manualDisconnect) {
        this.setStatus('disconnected', 0, null);
        return;
      }

      if (this.pendingRoomId || this.pendingInviteCode) {
        this.wasInRoomBeforeDisconnect = true;
      }

      // Alternate between direct :8080/ws and Vite /ws proxy across failed attempts
      this.urlIndex = (this.urlIndex + 1) % resolveCandidateUrls().length;

      const reason =
        event.reason ||
        (event.code === 1006
          ? 'Connection lost — attempting to reach multiplayer server'
          : `Disconnected (${event.code})`);
      this.scheduleReconnect(reason);
    };
  }

  private scheduleReconnect(errorMessage: string): void {
    if (this.manualDisconnect) return;
    this.clearReconnectTimer();
    this.reconnectAttempt += 1;

    const exp = Math.min(this.reconnectAttempt - 1, 5);
    const baseDelay = Math.min(
      MAX_RECONNECT_DELAY_MS,
      INITIAL_RECONNECT_DELAY_MS * Math.pow(2, exp)
    );
    const jitter = Math.round(Math.random() * 250);
    const delay = baseDelay + jitter;

    this.setStatus('reconnecting', this.reconnectAttempt, errorMessage);
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.openSocket(true);
    }, delay);
  }

  private startPingLoop(): void {
    this.clearPingTimer();
    this.send({ type: 'ping', clientTime: Date.now() });
    this.pingTimer = setInterval(() => {
      if (this.isConnected()) {
        this.send({ type: 'ping', clientTime: Date.now() });
      }
    }, PING_INTERVAL_MS);
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private clearPingTimer(): void {
    if (this.pingTimer !== null) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private setStatus(status: ConnectionStatus, attempt: number, error: string | null): void {
    this.status = status;
    for (const listener of this.statusListeners) {
      listener(status, attempt, error);
    }
  }
}

export const multiplayerClient = MultiplayerClient.getInstance();
