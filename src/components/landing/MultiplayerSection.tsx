import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  KeyRound,
  Lock,
  PlusCircle,
  RefreshCw,
  Rocket,
  Shield,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { GAME_MODES, getGameModeById } from '../../data/gameModes';
import { useMultiplayerStore } from '../../store/useMultiplayerStore';
import type { MultiplayerGameModeId } from '../../types/multiplayer';
import { useInViewport } from './useInViewport';

const MULTIPLAYER_MODES: MultiplayerGameModeId[] = [
  'galaxy_war',
  'asteroid_survival',
  'boss_battle',
  'space_station_defence',
  'space_racing',
  'planet_explorer',
];

export const MultiplayerSection: React.FC<{
  onOpenMultiplayerHub: () => void;
  onOpenLobby: () => void;
}> = ({ onOpenMultiplayerHub, onOpenLobby }) => {
  const [sectionRef, inView] = useInViewport<HTMLElement>('200px');

  const connectionStatus = useMultiplayerStore((s) => s.connectionStatus);
  const connectionError = useMultiplayerStore((s) => s.connectionError);
  const latencyMs = useMultiplayerStore((s) => s.latencyMs);
  const username = useMultiplayerStore((s) => s.username);
  const rooms = useMultiplayerStore((s) => s.rooms);
  const onlinePlayers = useMultiplayerStore((s) => s.onlinePlayers);
  const currentRoom = useMultiplayerStore((s) => s.currentRoom);
  const playerId = useMultiplayerStore((s) => s.playerId);
  const roomError = useMultiplayerStore((s) => s.roomError);

  const connect = useMultiplayerStore((s) => s.connect);
  const refreshLists = useMultiplayerStore((s) => s.refreshLists);
  const createRoom = useMultiplayerStore((s) => s.createRoom);
  const joinRoomByCode = useMultiplayerStore((s) => s.joinRoomByCode);
  const joinRoomById = useMultiplayerStore((s) => s.joinRoomById);
  const setReady = useMultiplayerStore((s) => s.setReady);
  const clearRoomError = useMultiplayerStore((s) => s.clearRoomError);

  const [roomName, setRoomName] = useState(`${username}'s Squadron`);
  const [selectedMode, setSelectedMode] = useState<MultiplayerGameModeId>('galaxy_war');
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [isPrivate, setIsPrivate] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    if (inView && connectionStatus === 'disconnected') {
      connect();
    }
  }, [inView, connectionStatus, connect]);

  const isOnline = connectionStatus === 'connected';
  const meInRoom = currentRoom?.players.find((p) => p.playerId === playerId);

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    clearRoomError();
    if (!isOnline) {
      connect();
      return;
    }
    const modeCfg = getGameModeById(selectedMode);
    createRoom({
      roomName: roomName.trim() || `${username}'s Squadron`,
      modeId: selectedMode,
      environment: modeCfg.environment,
      difficulty: modeCfg.difficulty,
      maxPlayers,
      isPrivate,
      friendlyFire: false,
      missionLabel: `${modeCfg.title} - ${modeCfg.subtitle}`,
    });
  };

  const handleJoinCode = (e: React.FormEvent) => {
    e.preventDefault();
    clearRoomError();
    if (!joinCode.trim()) return;
    if (!isOnline) {
      connect();
      return;
    }
    joinRoomByCode(joinCode.trim().toUpperCase());
  };

  const handleCopyCode = () => {
    if (!currentRoom) return;
    navigator.clipboard?.writeText(currentRoom.inviteCode).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <section
      id="multiplayer"
      ref={sectionRef}
      className="relative scroll-mt-16 w-full py-20 sm:py-24 px-4 sm:px-6 lg:px-8 bg-[#FFFFFF] border-t border-[#E1E7EF]"
    >
      <div className="max-w-7xl mx-auto space-y-10">
        {/* Header & Live Server Status */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2.5">
            <div className="text-xs font-display font-bold tracking-[0.18em] text-[#D97706] uppercase">
              Real-Time Co-Op &amp; Racing
            </div>
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#172033]">
              YOUR CREW. YOUR GALAXY. YOUR MISSION.
            </h2>
            <p className="text-sm sm:text-base text-[#687386] max-w-2xl">
              Create private or public rooms, invite friends with 6-character codes, inspect each pilot&apos;s customized 3D rocket in the lobby, and fly together in real time.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold ${
                isOnline
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : connectionStatus === 'connecting'
                  ? 'bg-[#FFF1DD] border-[#F39A32]/40 text-[#D97706]'
                  : 'bg-red-50 border-red-200 text-red-700'
              }`}
            >
              {isOnline ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
              <span>
                {isOnline
                  ? `ONLINE • ${latencyMs ?? '--'}ms`
                  : connectionStatus === 'connecting'
                  ? 'CONNECTING...'
                  : 'SERVER OFFLINE'}
              </span>
            </div>

            {!isOnline && (
              <button
                type="button"
                onClick={() => connect()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl rv-btn-outline-accent text-xs font-bold"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Connect Server
              </button>
            )}

            <button
              type="button"
              onClick={onOpenMultiplayerHub}
              className="px-4 py-2 rounded-xl rv-btn-primary text-xs font-display font-bold tracking-wider"
            >
              Open Multiplayer Hub →
            </button>
          </div>
        </div>

        {(connectionError || roomError) && (
          <div className="flex items-start justify-between gap-3 p-4 rounded-xl bg-[#FFF1DD] border border-[#F39A32]/45 text-xs text-[#172033]">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">{roomError?.message || connectionError}</div>
                {!isOnline && (
                  <div className="text-[#687386] mt-1">
                    Start the multiplayer backend with <code className="px-1.5 py-0.5 rounded bg-white border border-[#E1E7EF] text-[#172033]">npm run server</code> (port <code className="px-1.5 py-0.5 rounded bg-white border border-[#E1E7EF] text-[#172033]">8080</code>).
                  </div>
                )}
              </div>
            </div>
            {roomError && (
              <button
                type="button"
                onClick={clearRoomError}
                className="text-[#D97706] hover:underline font-semibold text-xs shrink-0"
              >
                Dismiss
              </button>
            )}
          </div>
        )}

        {/* 3-Panel Dashboard */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Create Room */}
          <form
            onSubmit={handleCreateRoom}
            className="lg:col-span-4 rv-card rounded-2xl p-6 flex flex-col justify-between gap-4"
          >
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-display font-bold tracking-wider text-[#D97706]">
                <PlusCircle className="w-4 h-4 text-[#F39A32]" /> CREATE ROOM
              </div>

              <div>
                <label
                  htmlFor="mp-landing-room-name"
                  className="block text-xs font-medium text-[#687386] mb-1"
                >
                  Squadron Room Name
                </label>
                <input
                  id="mp-landing-room-name"
                  type="text"
                  maxLength={28}
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F9FC] border border-[#E1E7EF] focus:border-[#F39A32] focus:bg-[#FFFFFF] focus:outline-none text-sm text-[#172033]"
                />
              </div>

              <div>
                <label
                  htmlFor="mp-landing-mode"
                  className="block text-xs font-medium text-[#687386] mb-1"
                >
                  Multiplayer Game Mode
                </label>
                <select
                  id="mp-landing-mode"
                  value={selectedMode}
                  onChange={(e) => setSelectedMode(e.target.value as MultiplayerGameModeId)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F9FC] border border-[#E1E7EF] focus:border-[#F39A32] focus:bg-[#FFFFFF] focus:outline-none text-sm text-[#172033]"
                >
                  {MULTIPLAYER_MODES.map((id) => {
                    const m = GAME_MODES.find((gm) => gm.id === id);
                    return (
                      <option key={id} value={id}>
                        {m?.title || id}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="mp-landing-max-players"
                    className="block text-xs font-medium text-[#687386] mb-1"
                  >
                    Max Pilots (2–8)
                  </label>
                  <select
                    id="mp-landing-max-players"
                    value={maxPlayers}
                    onChange={(e) => setMaxPlayers(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#F7F9FC] border border-[#E1E7EF] text-sm text-[#172033]"
                  >
                    {[2, 4, 6, 8].map((n) => (
                      <option key={n} value={n}>
                        {n} Players
                      </option>
                    ))}
                  </select>
                </div>

                <label className="flex items-center justify-between px-3 py-2.5 mt-5 rounded-xl bg-[#F7F9FC] border border-[#E1E7EF] text-xs font-semibold text-[#172033] cursor-pointer">
                  <span className="flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#F39A32]" /> Private
                  </span>
                  <input
                    type="checkbox"
                    checked={isPrivate}
                    onChange={(e) => setIsPrivate(e.target.checked)}
                    className="accent-[#F39A32]"
                  />
                </label>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl font-display text-xs font-bold tracking-wider rv-btn-primary"
            >
              {isOnline ? 'CREATE ROOM & ENTER 3D LOBBY' : 'CONNECT & CREATE ROOM'}
            </button>
          </form>

          {/* Join by Invite Code & Active Rooms */}
          <div className="lg:col-span-4 rv-card rounded-2xl p-6 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-display font-bold tracking-wider text-[#D97706]">
                  <KeyRound className="w-4 h-4 text-[#F39A32]" /> JOIN ROOM
                </div>
                {isOnline && (
                  <button
                    type="button"
                    onClick={refreshLists}
                    className="text-xs font-medium text-[#687386] hover:text-[#172033] flex items-center gap-1"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Refresh
                  </button>
                )}
              </div>

              <form onSubmit={handleJoinCode} className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="ENTER ROOM CODE"
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#F7F9FC] border border-[#E1E7EF] focus:border-[#F39A32] focus:bg-[#FFFFFF] focus:outline-none font-mono text-sm tracking-widest uppercase text-[#172033]"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl rv-btn-primary font-display text-xs font-bold tracking-wider"
                >
                  JOIN
                </button>
              </form>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#687386]">
                  <span>PUBLIC ROOMS ({rooms.length})</span>
                  <span className="px-2 py-0.5 rounded-full bg-[#DCEBFF] text-blue-800">
                    {onlinePlayers.length} Pilots Online
                  </span>
                </div>

                {rooms.length === 0 ? (
                  <div className="p-4 rounded-xl bg-[#F7F9FC] border border-[#E1E7EF] text-xs text-[#687386] text-center">
                    {isOnline
                      ? 'No open public rooms right now. Create a room on the left to host your crew!'
                      : 'Connect to the multiplayer server to browse active rooms.'}
                  </div>
                ) : (
                  <div className="space-y-2 max-h-44 overflow-y-auto custom-scrollbar">
                    {rooms.slice(0, 4).map((r) => (
                      <div
                        key={r.roomId}
                        className="p-3 rounded-xl bg-[#F7F9FC] border border-[#E1E7EF] flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#172033] truncate">{r.roomName}</div>
                          <div className="text-[11px] text-[#687386] truncate">
                            {getGameModeById(r.config.modeId).title} • {r.playerCount}/{r.maxPlayers} Pilots
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => joinRoomById(r.roomId)}
                          className="px-3 py-1.5 rounded-lg rv-btn-outline-accent text-[11px] font-bold shrink-0"
                        >
                          JOIN
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenMultiplayerHub}
              className="w-full py-2.5 rounded-xl rv-btn-secondary text-xs font-display font-bold tracking-wide"
            >
              Invite Friends &amp; Match History →
            </button>
          </div>

          {/* Player Lobby & Ready Status */}
          <div className="lg:col-span-4 rv-card rounded-2xl p-6 flex flex-col justify-between gap-4">
            {currentRoom ? (
              <>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-display font-bold tracking-wider text-[#D97706]">
                      <Users className="w-4 h-4 text-[#F39A32]" /> PLAYER LOBBY
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFF1DD] border border-[#F39A32]/40 font-mono text-xs font-bold text-[#D97706]"
                    >
                      {copiedCode ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      {currentRoom.inviteCode}
                    </button>
                  </div>

                  <div className="text-sm font-bold text-[#172033]">{currentRoom.config.roomName}</div>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto custom-scrollbar">
                    {currentRoom.players.map((p) => (
                      <div
                        key={p.playerId}
                        className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#F7F9FC] border border-[#E1E7EF] text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Rocket className="w-3.5 h-3.5 text-[#F39A32] shrink-0" />
                          <span className="font-semibold text-[#172033] truncate">{p.username}</span>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            p.ready
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-[#FFF1DD] text-[#D97706] border border-[#F39A32]/35'
                          }`}
                        >
                          {p.ready ? 'READY' : 'NOT READY'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setReady(!(meInRoom?.ready ?? false))}
                    className="flex-1 py-2.5 rounded-xl rv-btn-outline-accent text-xs font-display font-bold"
                  >
                    {meInRoom?.ready ? 'SET NOT READY' : 'MARK READY'}
                  </button>
                  <button
                    type="button"
                    onClick={onOpenLobby}
                    className="flex-1 py-2.5 rounded-xl rv-btn-primary text-xs font-display font-bold"
                  >
                    OPEN 3D LOBBY
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-display font-bold tracking-wider text-[#D97706]">
                    <Shield className="w-4 h-4 text-[#F39A32]" /> MULTIPLAYER MODES
                  </div>
                  <p className="text-xs text-[#687386] leading-relaxed">
                    All connected pilots sync positions, boosts, weapons, enemies, and third-person or cockpit cameras at 20Hz over WebSocket.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {MULTIPLAYER_MODES.map((id) => (
                      <span
                        key={id}
                        className="px-2.5 py-1 rounded-lg bg-[#DCEBFF]/70 border border-[#BFDBFE] text-[11px] font-semibold text-[#172033]"
                      >
                        {getGameModeById(id).title}
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onOpenMultiplayerHub}
                  className="w-full py-3 rounded-xl rv-btn-outline-accent text-xs font-display font-bold tracking-wide"
                >
                  ENTER PLAYER LOBBY &amp; INVITES
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
