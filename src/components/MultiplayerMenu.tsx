import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  Globe,
  History,
  KeyRound,
  Lock,
  PlusCircle,
  RefreshCw,
  Rocket,
  Search,
  Send,
  Shield,
  Sparkles,
  Trophy,
  UserPlus,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { GAME_MODES, getGameModeById } from '../data/gameModes';
import { ENVIRONMENT_META } from '../data/presets';
import { useGameStore } from '../store/useGameStore';
import { OrbitronLogo } from './OrbitronLogo';
import { useMultiplayerStore } from '../store/useMultiplayerStore';
import type { EnvironmentType } from '../types/game';
import type {
  MultiplayerDifficulty,
  MultiplayerGameModeId,
  RoomConfig,
} from '../types/multiplayer';

type MenuTab = 'create' | 'join' | 'players';

const MULTIPLAYER_MODES: MultiplayerGameModeId[] = [
  'galaxy_war',
  'asteroid_survival',
  'boss_battle',
  'space_station_defence',
  'space_racing',
  'planet_explorer',
];

const DIFFICULTIES: MultiplayerDifficulty[] = ['Cadet', 'Pilot', 'Veteran', 'Commander', 'Ace'];

const ENVIRONMENTS: EnvironmentType[] = [
  'deep_space',
  'planetary_orbit',
  'asteroid_belt',
  'nebula_galaxy',
  'alien_planet',
  'space_station_zone',
];

export const MultiplayerMenu: React.FC = () => {
  const setScreen = useGameStore((s) => s.setScreen);
  const goBackToHub = useGameStore((s) => s.goBackToHub);
  const activeRocket = useGameStore((s) => s.getActiveRocket());

  const connectionStatus = useMultiplayerStore((s) => s.connectionStatus);
  const connectionError = useMultiplayerStore((s) => s.connectionError);
  const reconnectAttempt = useMultiplayerStore((s) => s.reconnectAttempt);
  const latencyMs = useMultiplayerStore((s) => s.latencyMs);
  const playerId = useMultiplayerStore((s) => s.playerId);
  const username = useMultiplayerStore((s) => s.username);
  const profile = useMultiplayerStore((s) => s.profile);
  const rooms = useMultiplayerStore((s) => s.rooms);
  const onlinePlayers = useMultiplayerStore((s) => s.onlinePlayers);
  const matchHistory = useMultiplayerStore((s) => s.matchHistory);
  const invites = useMultiplayerStore((s) => s.invites);
  const currentRoom = useMultiplayerStore((s) => s.currentRoom);
  const roomError = useMultiplayerStore((s) => s.roomError);
  const notifications = useMultiplayerStore((s) => s.notifications);

  const connect = useMultiplayerStore((s) => s.connect);
  const setUsername = useMultiplayerStore((s) => s.setUsername);
  const syncActiveRocket = useMultiplayerStore((s) => s.syncActiveRocket);
  const refreshLists = useMultiplayerStore((s) => s.refreshLists);
  const createRoom = useMultiplayerStore((s) => s.createRoom);
  const joinRoomByCode = useMultiplayerStore((s) => s.joinRoomByCode);
  const joinRoomById = useMultiplayerStore((s) => s.joinRoomById);
  const sendInvite = useMultiplayerStore((s) => s.sendInvite);
  const acceptInvite = useMultiplayerStore((s) => s.acceptInvite);
  const dismissInvite = useMultiplayerStore((s) => s.dismissInvite);
  const clearRoomError = useMultiplayerStore((s) => s.clearRoomError);
  const dismissNotification = useMultiplayerStore((s) => s.dismissNotification);

  const [activeTab, setActiveTab] = useState<MenuTab>('join');
  const [nameInput, setNameInput] = useState(username);
  const [inviteCodeInput, setInviteCodeInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  const defaultMode = getGameModeById('galaxy_war');
  const [roomConfig, setRoomConfig] = useState<RoomConfig>({
    roomName: `${username}'s Squadron`,
    modeId: 'galaxy_war',
    environment: defaultMode.environment,
    difficulty: defaultMode.difficulty,
    maxPlayers: 4,
    isPrivate: false,
    friendlyFire: false,
    missionLabel: `${defaultMode.title}: ${defaultMode.subtitle}`,
  });

  useEffect(() => {
    connect();
  }, [connect]);

  useEffect(() => {
    if (connectionStatus === 'connected') {
      syncActiveRocket();
      refreshLists();
    }
  }, [connectionStatus, syncActiveRocket, refreshLists]);

  useEffect(() => {
    setNameInput(username);
  }, [username]);

  const filteredRooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rooms;
    return rooms.filter(
      (r) =>
        r.roomName.toLowerCase().includes(q) ||
        r.hostName.toLowerCase().includes(q) ||
        r.inviteCode.toLowerCase().includes(q) ||
        r.config.modeId.replace(/_/g, ' ').toLowerCase().includes(q)
    );
  }, [rooms, searchQuery]);

  const handleModeChange = (modeId: MultiplayerGameModeId) => {
    const mode = getGameModeById(modeId);
    setRoomConfig((prev) => ({
      ...prev,
      modeId,
      environment: mode.environment,
      difficulty: mode.difficulty,
      missionLabel: `${mode.title}: ${mode.subtitle}`,
    }));
  };

  const handleSaveUsername = (e: React.FormEvent) => {
    e.preventDefault();
    setUsername(nameInput);
  };

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    createRoom({
      ...roomConfig,
      roomName: roomConfig.roomName.trim() || `${username}'s Squadron`,
      missionLabel: roomConfig.missionLabel.trim() || getGameModeById(roomConfig.modeId).subtitle,
    });
  };

  const handleJoinByCode = (e: React.FormEvent) => {
    e.preventDefault();
    joinRoomByCode(inviteCodeInput);
  };

  const handleCopyCurrentCode = async () => {
    if (!currentRoom) return;
    try {
      await navigator.clipboard.writeText(currentRoom.inviteCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore clipboard denial
    }
  };

  const otherPlayers = onlinePlayers.filter((p) => p.playerId !== playerId);

  return (
    <div className="relative w-full h-full overflow-y-auto custom-scrollbar rv-light-scope bg-[#F7F9FC] text-[#172033] p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* TOP HEADER */}
        <div className="flex flex-wrap items-center justify-between gap-4 glass-panel rounded-2xl p-4 md:p-5">
          <div className="flex items-center gap-3">
            <OrbitronLogo size="sm" />
            <button
              onClick={goBackToHub}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-cyan-400 text-xs font-display font-bold text-slate-200 transition"
            >
              <ArrowLeft className="w-4 h-4" /> BACK
            </button>
            <div>
              <h1 className="font-display text-xl md:text-2xl font-bold tracking-wider text-[#F6F8FC]">
                ORBITRON MULTIPLAYER
              </h1>
              <p className="text-xs text-slate-400">
                Co-op & Competitive Starfighter Operations • Up to 8 Pilots per Sector
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Active Craft Pill */}
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900/80 border border-slate-700/80 text-xs">
              <Rocket className="w-4 h-4 text-cyan-400" />
              <span className="text-slate-400">Craft:</span>
              <span className="font-bold text-white">{activeRocket.name}</span>
              <button
                onClick={() => setScreen('garage')}
                className="ml-1 text-[11px] font-display text-cyan-300 hover:text-cyan-200 underline"
              >
                Change
              </button>
            </div>

            {/* Connection Badge */}
            <div
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-display font-bold ${
                connectionStatus === 'connected'
                  ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                  : connectionStatus === 'connecting' || connectionStatus === 'reconnecting'
                  ? 'bg-amber-950/60 border-amber-500/40 text-amber-300'
                  : 'bg-red-950/60 border-red-500/40 text-red-300'
              }`}
            >
              {connectionStatus === 'connected' ? (
                <>
                  <Wifi className="w-4 h-4" />
                  <span>ONLINE{latencyMs !== null ? ` • ${latencyMs}ms` : ''}</span>
                </>
              ) : connectionStatus === 'reconnecting' ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>RECONNECTING #{reconnectAttempt}</span>
                </>
              ) : connectionStatus === 'connecting' ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>CONNECTING...</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-4 h-4" />
                  <span>OFFLINE</span>
                  <button
                    onClick={() => connect()}
                    className="ml-1 px-2 py-0.5 rounded bg-red-500/30 hover:bg-red-500/50 text-white"
                  >
                    RETRY
                  </button>
                </>
              )}
            </div>

            {currentRoom && (
              <button
                onClick={() => setScreen('lobby')}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-display font-black text-xs shadow-[0_0_18px_rgba(0,240,255,0.4)]"
              >
                RETURN TO LOBBY ({currentRoom.inviteCode})
              </button>
            )}
          </div>
        </div>

        {/* CONNECTION / ROOM ERROR ALERTS */}
        {(roomError || (connectionStatus !== 'connected' && connectionError)) && (
          <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-red-950/75 border border-red-500/50 text-red-200 text-xs">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
              <div>
                {roomError ? (
                  <span>
                    <strong className="font-display">[{roomError.code}]</strong> {roomError.message}
                  </span>
                ) : (
                  <span>{connectionError}</span>
                )}
              </div>
            </div>
            {roomError && (
              <button
                onClick={clearRoomError}
                className="p-1 rounded hover:bg-red-500/20 text-red-300"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        {/* INCOMING ROOM INVITES */}
        {invites.length > 0 && (
          <div className="space-y-2">
            {invites.map((inv) => (
              <div
                key={inv.inviteId}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-purple-950/70 border border-purple-400/50 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <Sparkles className="w-4 h-4 text-purple-300 shrink-0" />
                  <span>
                    <strong className="text-white">{inv.fromUsername}</strong> invited you to{' '}
                    <strong className="text-cyan-300">{inv.roomName}</strong> (
                    {inv.modeId.replace(/_/g, ' ').toUpperCase()}) • Code{' '}
                    <span className="font-mono font-bold text-amber-300">{inv.inviteCode}</span>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => acceptInvite(inv)}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold"
                  >
                    ACCEPT & JOIN
                  </button>
                  <button
                    onClick={() => dismissInvite(inv.inviteId)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* NAVIGATION TABS + CALLSIGN BAR */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setActiveTab('create')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-display text-xs font-bold tracking-wider transition ${
                activeTab === 'create'
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 shadow-[0_0_20px_rgba(0,240,255,0.35)]'
                  : 'glass-panel text-slate-300 hover:text-white'
              }`}
            >
              <PlusCircle className="w-4 h-4" /> CREATE ROOM
            </button>
            <button
              onClick={() => setActiveTab('join')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-display text-xs font-bold tracking-wider transition ${
                activeTab === 'join'
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 shadow-[0_0_20px_rgba(0,240,255,0.35)]'
                  : 'glass-panel text-slate-300 hover:text-white'
              }`}
            >
              <Globe className="w-4 h-4" /> JOIN ROOM ({rooms.length})
            </button>
            <button
              onClick={() => setActiveTab('players')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-display text-xs font-bold tracking-wider transition ${
                activeTab === 'players'
                  ? 'bg-gradient-to-r from-purple-500 to-fuchsia-600 text-white shadow-[0_0_20px_rgba(168,85,247,0.35)]'
                  : 'glass-panel text-slate-300 hover:text-white'
              }`}
            >
              <Users className="w-4 h-4" /> FRIENDS / PLAYERS ({onlinePlayers.length})
            </button>
          </div>

          {/* Callsign Form */}
          <form onSubmit={handleSaveUsername} className="flex items-center gap-2">
            <input
              type="text"
              value={nameInput}
              maxLength={20}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Pilot Callsign"
              className="px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-700 focus:border-cyan-400 outline-none text-xs text-white w-44"
            />
            <button
              type="submit"
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-cyan-500/20 border border-slate-700 hover:border-cyan-400 text-xs font-display font-bold text-cyan-300 transition"
            >
              SET CALLSIGN
            </button>
          </form>
        </div>

        {/* TAB 1: CREATE ROOM */}
        {activeTab === 'create' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <form
              onSubmit={handleCreateRoom}
              className="lg:col-span-2 glass-panel rounded-2xl p-6 space-y-5"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-white">CONFIGURE SECTOR ROOM</h2>
                  <p className="text-xs text-slate-400">
                    Host an authoritative multiplayer mission with custom rules and invite codes.
                  </p>
                </div>
                <span className="text-[11px] font-mono text-cyan-300 px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/30">
                  MAX 8 PLAYERS
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-display text-slate-300 mb-1.5">ROOM NAME</label>
                  <input
                    type="text"
                    maxLength={32}
                    value={roomConfig.roomName}
                    onChange={(e) => setRoomConfig({ ...roomConfig, roomName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700 focus:border-cyan-400 outline-none text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-display text-slate-300 mb-1.5">
                    MISSION LABEL
                  </label>
                  <input
                    type="text"
                    maxLength={48}
                    value={roomConfig.missionLabel}
                    onChange={(e) => setRoomConfig({ ...roomConfig, missionLabel: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700 focus:border-cyan-400 outline-none text-sm text-white"
                  />
                </div>
              </div>

              {/* Game Mode Selector */}
              <div>
                <label className="block text-xs font-display text-slate-300 mb-2">GAME MODE</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                  {MULTIPLAYER_MODES.map((id) => {
                    const m = GAME_MODES.find((gm) => gm.id === id) || getGameModeById(id);
                    const selected = roomConfig.modeId === id;
                    return (
                      <button
                        type="button"
                        key={id}
                        onClick={() => handleModeChange(id)}
                        className={`p-3 rounded-xl border text-left transition ${
                          selected
                            ? 'bg-cyan-500/15 border-cyan-400 text-white shadow-[0_0_16px_rgba(0,240,255,0.2)]'
                            : 'bg-slate-900/70 border-slate-800 hover:border-slate-600 text-slate-300'
                        }`}
                      >
                        <div className="font-display text-xs font-bold text-cyan-300">
                          {m.title}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                          {m.subtitle}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-display text-slate-300 mb-1.5">
                    ENVIRONMENT
                  </label>
                  <select
                    value={roomConfig.environment}
                    onChange={(e) =>
                      setRoomConfig({ ...roomConfig, environment: e.target.value as EnvironmentType })
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white outline-none focus:border-cyan-400"
                  >
                    {ENVIRONMENTS.map((env) => (
                      <option key={env} value={env}>
                        {ENVIRONMENT_META[env].name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-display text-slate-300 mb-1.5">
                    DIFFICULTY
                  </label>
                  <select
                    value={roomConfig.difficulty}
                    onChange={(e) =>
                      setRoomConfig({
                        ...roomConfig,
                        difficulty: e.target.value as MultiplayerDifficulty,
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white outline-none focus:border-cyan-400"
                  >
                    {DIFFICULTIES.map((diff) => (
                      <option key={diff} value={diff}>
                        {diff}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-display text-slate-300 mb-1.5">
                    MAX PLAYERS ({roomConfig.maxPlayers})
                  </label>
                  <input
                    type="range"
                    min={2}
                    max={8}
                    value={roomConfig.maxPlayers}
                    onChange={(e) =>
                      setRoomConfig({ ...roomConfig, maxPlayers: Number(e.target.value) })
                    }
                    className="w-full accent-cyan-400 mt-2"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-1">
                <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-slate-900/75 border border-slate-800 cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={roomConfig.isPrivate}
                    onChange={(e) => setRoomConfig({ ...roomConfig, isPrivate: e.target.checked })}
                    className="accent-purple-500"
                  />
                  <Lock className="w-3.5 h-3.5 text-purple-400" />
                  <span>Private Room (Invite Code Only)</span>
                </label>

                <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-slate-900/75 border border-slate-800 cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={roomConfig.friendlyFire}
                    onChange={(e) =>
                      setRoomConfig({ ...roomConfig, friendlyFire: e.target.checked })
                    }
                    className="accent-orange-500"
                  />
                  <Shield className="w-3.5 h-3.5 text-orange-400" />
                  <span>Friendly Fire Enabled</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={connectionStatus !== 'connected'}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-50 text-slate-950 font-display font-black text-sm tracking-wider shadow-[0_0_24px_rgba(0,240,255,0.4)] transition"
              >
                CREATE ROOM & ENTER LOBBY
              </button>
            </form>

            {/* SIDEBAR: ROOM CODE & INVITE FRIENDS */}
            <div className="glass-panel-purple rounded-2xl p-5 space-y-4 flex flex-col justify-between">
              <div className="space-y-4">
                <h3 className="font-display text-sm font-bold text-purple-300">
                  INVITE CODE & WINGMEN
                </h3>

                {currentRoom ? (
                  <div className="p-3.5 rounded-xl bg-slate-950/75 border border-cyan-500/40 space-y-2">
                    <div className="text-[11px] text-slate-400">ACTIVE ROOM INVITE CODE</div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-2xl font-black tracking-widest text-cyan-300">
                        {currentRoom.inviteCode}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyCurrentCode}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 text-xs font-display font-bold"
                      >
                        {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedCode ? 'COPIED' : 'COPY'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-300">
                    Creating a room automatically generates a unique{' '}
                    <strong className="text-cyan-300">6-character invite code</strong> you can copy
                    and broadcast to online pilots.
                  </div>
                )}

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-display">ONLINE PILOTS ({otherPlayers.length})</span>
                    <button
                      type="button"
                      onClick={refreshLists}
                      className="text-cyan-300 hover:text-cyan-200 flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" /> Refresh
                    </button>
                  </div>
                  <div className="max-h-56 overflow-y-auto custom-scrollbar space-y-2 pr-1">
                    {otherPlayers.length === 0 ? (
                      <div className="text-xs text-slate-500 py-4 text-center">
                        No other pilots online yet.
                      </div>
                    ) : (
                      otherPlayers.map((p) => (
                        <div
                          key={p.playerId}
                          className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-900/75 border border-slate-800 text-xs"
                        >
                          <div>
                            <div className="font-bold text-white">{p.username}</div>
                            <div className="text-[10px] text-slate-400 uppercase">{p.status}</div>
                          </div>
                          <button
                            type="button"
                            disabled={!currentRoom}
                            onClick={() => sendInvite(p.playerId)}
                            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-500/25 border border-purple-400/50 hover:bg-purple-500/40 disabled:opacity-40 text-purple-200 font-display text-[11px] font-bold"
                            title={currentRoom ? 'Send room invite' : 'Create a room first to invite'}
                          >
                            <Send className="w-3 h-3" /> INVITE
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: JOIN ROOM */}
        {activeTab === 'join' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Join by Invite Code */}
              <form
                onSubmit={handleJoinByCode}
                className="glass-panel-purple rounded-2xl p-5 space-y-3"
              >
                <div className="flex items-center gap-2 font-display text-sm font-bold text-purple-300">
                  <KeyRound className="w-4 h-4" /> JOIN WITH INVITE CODE
                </div>
                <p className="text-xs text-slate-400">
                  Enter a 6-character code from a friend to jump directly into private or public rooms.
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={8}
                    value={inviteCodeInput}
                    onChange={(e) => setInviteCodeInput(e.target.value.toUpperCase())}
                    placeholder="ABC123"
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-purple-400 outline-none font-mono text-base tracking-widest uppercase text-white"
                  />
                  <button
                    type="submit"
                    disabled={connectionStatus !== 'connected'}
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-500 to-fuchsia-600 hover:from-purple-400 hover:to-fuchsia-500 disabled:opacity-50 text-white font-display font-bold text-xs"
                  >
                    JOIN
                  </button>
                </div>
              </form>

              {/* Public Room Search & Refresh */}
              <div className="lg:col-span-2 glass-panel rounded-2xl p-5 flex flex-col justify-between gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-display text-sm font-bold text-cyan-300">
                    PUBLIC SECTOR ROOMS
                  </div>
                  <button
                    onClick={refreshLists}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-cyan-400 text-xs font-display font-bold text-cyan-300"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> REFRESH LIST
                  </button>
                </div>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by room name, host, mode, or code..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700 focus:border-cyan-400 outline-none text-xs text-white"
                  />
                </div>
              </div>
            </div>

            {/* Room Browser Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredRooms.length === 0 ? (
                <div className="md:col-span-2 lg:col-span-3 glass-panel rounded-2xl p-10 text-center space-y-3">
                  <Globe className="w-10 h-10 text-slate-600 mx-auto" />
                  <div className="font-display text-sm font-bold text-slate-300">
                    NO ACTIVE PUBLIC ROOMS FOUND
                  </div>
                  <p className="text-xs text-slate-500">
                    Create a new sector room or enter a private invite code above.
                  </p>
                  <button
                    onClick={() => setActiveTab('create')}
                    className="px-5 py-2.5 rounded-xl bg-cyan-500/20 border border-cyan-400/50 text-cyan-300 font-display text-xs font-bold"
                  >
                    CREATE NEW ROOM
                  </button>
                </div>
              ) : (
                filteredRooms.map((room) => {
                  const full = room.playerCount >= room.maxPlayers;
                  const modeMeta = getGameModeById(room.config.modeId);
                  const envMeta = ENVIRONMENT_META[room.config.environment];
                  return (
                    <div
                      key={room.roomId}
                      className="glass-panel rounded-2xl p-5 flex flex-col justify-between gap-4 border-cyan-500/25 hover:border-cyan-400/60 transition"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-display text-sm font-bold text-white">
                              {room.roomName}
                            </h3>
                            <div className="text-xs text-slate-400">
                              Host: <span className="text-slate-200">{room.hostName}</span>
                            </div>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-display font-bold uppercase ${
                              room.phase === 'lobby'
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            }`}
                          >
                            {room.phase === 'lobby' ? 'OPEN' : room.phase}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-1.5 text-[11px]">
                          <span className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 font-semibold">
                            {modeMeta.title}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                            {envMeta.name}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-purple-500/15 text-purple-300">
                            {room.config.difficulty}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                        <div className="text-xs text-slate-300 flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-cyan-400" />
                          <span className={full ? 'text-red-400 font-bold' : 'font-bold text-white'}>
                            {room.playerCount} / {room.maxPlayers}
                          </span>
                          <span className="text-slate-500 font-mono ml-1">#{room.inviteCode}</span>
                        </div>

                        <button
                          onClick={() => joinRoomById(room.roomId)}
                          disabled={full || connectionStatus !== 'connected'}
                          className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-40 text-slate-950 font-display font-bold text-xs transition"
                        >
                          {full ? 'FULL' : 'JOIN'}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 3: FRIENDS / PLAYERS + STATS & MATCH HISTORY */}
        {activeTab === 'players' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Online Players List */}
            <div className="lg:col-span-2 glass-panel rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-cyan-400" /> ACTIVE PILOTS IN SECTOR
                </h2>
                <button
                  onClick={refreshLists}
                  className="flex items-center gap-1 text-xs font-display text-cyan-300 hover:text-cyan-200"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Refresh
                </button>
              </div>

              <div className="space-y-2.5 max-h-[420px] overflow-y-auto custom-scrollbar pr-1">
                {onlinePlayers.map((p) => {
                  const isSelf = p.playerId === playerId;
                  return (
                    <div
                      key={p.playerId}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-slate-900/80 border border-slate-800"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-2.5 h-2.5 rounded-full ${
                            p.status === 'online'
                              ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                              : p.status === 'in_lobby'
                              ? 'bg-cyan-400'
                              : p.status === 'in_game'
                              ? 'bg-amber-400'
                              : 'bg-slate-600'
                          }`}
                        />
                        <div>
                          <div className="text-sm font-bold text-white flex items-center gap-2">
                            {p.username}
                            {isSelf && (
                              <span className="text-[10px] font-display px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300">
                                YOU
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Craft: {p.rocketConfig.name} • Wins: {p.wins} • Best:{' '}
                            {p.highScore.toLocaleString()}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono uppercase px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          {p.status.replace('_', ' ')}
                        </span>
                        {!isSelf && currentRoom && (
                          <button
                            onClick={() => sendInvite(p.playerId)}
                            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-purple-500/25 border border-purple-400/50 hover:bg-purple-500/40 text-purple-200 font-display text-[11px] font-bold"
                          >
                            <UserPlus className="w-3.5 h-3.5" /> INVITE
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Pilot Profile Stats & Match History */}
            <div className="space-y-4">
              <div className="glass-panel-purple rounded-2xl p-5 space-y-3">
                <div className="font-display text-sm font-bold text-purple-300 flex items-center gap-2">
                  <Trophy className="w-4 h-4" /> PILOT COMBAT RECORD
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
                    <div className="text-[10px] text-slate-400">WINS</div>
                    <div className="font-display text-lg font-black text-emerald-300">
                      {profile?.wins ?? 0}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
                    <div className="text-[10px] text-slate-400">MATCHES</div>
                    <div className="font-display text-lg font-black text-white">
                      {profile?.matchesPlayed ?? 0}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
                    <div className="text-[10px] text-slate-400">HIGH SCORE</div>
                    <div className="font-display text-lg font-black text-cyan-300">
                      {(profile?.highScore ?? 0).toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>

              <div className="glass-panel rounded-2xl p-5 space-y-3">
                <div className="font-display text-sm font-bold text-cyan-300 flex items-center gap-2">
                  <History className="w-4 h-4" /> RECENT MATCH HISTORY
                </div>
                <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar pr-1">
                  {matchHistory.length === 0 ? (
                    <div className="text-xs text-slate-500 py-4 text-center">
                      Complete a multiplayer match to record combat history.
                    </div>
                  ) : (
                    matchHistory.map((m) => (
                      <div
                        key={m.matchId}
                        className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-xs flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="font-bold text-white flex items-center gap-1.5">
                            <span
                              className={
                                m.outcome === 'victory' ? 'text-emerald-400' : 'text-red-400'
                              }
                            >
                              {m.outcome.toUpperCase()}
                            </span>
                            <span>• {m.modeId.replace(/_/g, ' ')}</span>
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {m.missionLabel} • #{m.placement}/{m.playerCount} • {m.kills} kills
                          </div>
                        </div>
                        <div className="font-display font-bold text-cyan-300">
                          {m.score.toLocaleString()}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SYSTEM NOTIFICATIONS */}
        {notifications.length > 0 && (
          <div className="fixed bottom-4 right-4 z-50 space-y-2 max-w-sm">
            {notifications.slice(-3).map((n) => (
              <div
                key={n.id}
                className={`flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border text-xs shadow-lg backdrop-blur-md ${
                  n.kind === 'error'
                    ? 'bg-red-950/90 border-red-500/50 text-red-200'
                    : n.kind === 'warning'
                    ? 'bg-amber-950/90 border-amber-500/50 text-amber-200'
                    : n.kind === 'success'
                    ? 'bg-emerald-950/90 border-emerald-500/50 text-emerald-200'
                    : 'bg-slate-900/90 border-cyan-500/40 text-cyan-100'
                }`}
              >
                <span>{n.text}</span>
                <button onClick={() => dismissNotification(n.id)} className="opacity-70 hover:opacity-100">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
