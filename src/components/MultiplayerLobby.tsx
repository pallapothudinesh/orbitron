import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  Lock,
  MessageSquare,
  Play,
  Rocket,
  Send,
  Settings2,
  Shield,
  Sparkles,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { GAME_MODES, getGameModeById } from '../data/gameModes';
import { ENVIRONMENT_META } from '../data/presets';
import { useGameStore } from '../store/useGameStore';
import { QUICK_CHAT_MESSAGES, useMultiplayerStore } from '../store/useMultiplayerStore';
import { RocketPreviewCanvas } from '../three/RocketPreviewCanvas';
import { OrbitronLogo } from './OrbitronLogo';
import type { EnvironmentType } from '../types/game';
import type { MultiplayerDifficulty, MultiplayerGameModeId } from '../types/multiplayer';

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

export const MultiplayerLobby: React.FC = () => {
  const setScreen = useGameStore((s) => s.setScreen);
  const activeRocket = useGameStore((s) => s.getActiveRocket());

  const playerId = useMultiplayerStore((s) => s.playerId);
  const currentRoom = useMultiplayerStore((s) => s.currentRoom);
  const onlinePlayers = useMultiplayerStore((s) => s.onlinePlayers);
  const chatMessages = useMultiplayerStore((s) => s.chatMessages);
  const roomError = useMultiplayerStore((s) => s.roomError);
  const connectionStatus = useMultiplayerStore((s) => s.connectionStatus);

  const leaveRoom = useMultiplayerStore((s) => s.leaveRoom);
  const setReady = useMultiplayerStore((s) => s.setReady);
  const updateRoomConfig = useMultiplayerStore((s) => s.updateRoomConfig);
  const kickPlayer = useMultiplayerStore((s) => s.kickPlayer);
  const startMatch = useMultiplayerStore((s) => s.startMatch);
  const closeRoom = useMultiplayerStore((s) => s.closeRoom);
  const sendInvite = useMultiplayerStore((s) => s.sendInvite);
  const sendChat = useMultiplayerStore((s) => s.sendChat);
  const syncActiveRocket = useMultiplayerStore((s) => s.syncActiveRocket);
  const refreshLists = useMultiplayerStore((s) => s.refreshLists);
  const clearRoomError = useMultiplayerStore((s) => s.clearRoomError);

  const [inspectedPlayerId, setInspectedPlayerId] = useState<string>(playerId);
  const [copiedCode, setCopiedCode] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [showInviteModal, setShowInviteModal] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (connectionStatus === 'connected') {
      syncActiveRocket();
      refreshLists();
    }
  }, [connectionStatus, syncActiveRocket, refreshLists]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages.length]);

  const localPlayer = useMemo(
    () => currentRoom?.players.find((p) => p.playerId === playerId) || null,
    [currentRoom, playerId]
  );

  const inspectedPlayer = useMemo(() => {
    if (!currentRoom) return null;
    return (
      currentRoom.players.find((p) => p.playerId === inspectedPlayerId) ||
      localPlayer ||
      currentRoom.players[0] ||
      null
    );
  }, [currentRoom, inspectedPlayerId, localPlayer]);

  if (!currentRoom) {
    return (
      <div className="w-full h-full flex items-center justify-center rv-light-scope bg-[#F7F9FC] p-6">
        <div className="glass-panel rounded-2xl p-8 max-w-md w-full text-center space-y-4">
          <div className="font-display text-lg font-bold text-cyan-300">NO ACTIVE LOBBY</div>
          <p className="text-xs text-slate-400">
            You are not currently inside a multiplayer room.
          </p>
          <button
            onClick={() => setScreen('multiplayer')}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-display font-bold text-xs"
          >
            OPEN MULTIPLAYER BROWSER
          </button>
        </div>
      </div>
    );
  }

  const isHost = currentRoom.hostId === playerId;
  const nonHostPlayers = currentRoom.players.filter((p) => p.playerId !== currentRoom.hostId);
  const allNonHostReady = nonHostPlayers.every((p) => p.ready);
  const canStart = isHost && currentRoom.players.length >= 2 && allNonHostReady;
  const modeMeta = getGameModeById(currentRoom.config.modeId);
  const envMeta = ENVIRONMENT_META[currentRoom.config.environment];

  const invitablePlayers = onlinePlayers.filter(
    (p) => p.playerId !== playerId && !currentRoom.players.some((rp) => rp.playerId === p.playerId)
  );

  const handleCopyInviteCode = async () => {
    try {
      await navigator.clipboard.writeText(currentRoom.inviteCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    sendChat(chatInput, 'chat');
    setChatInput('');
  };

  return (
    <div className="relative w-full h-full overflow-y-auto custom-scrollbar rv-light-scope bg-[#F7F9FC] text-[#172033] p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-4">
        {/* TOP LOBBY HEADER */}
        <div className="flex flex-wrap items-center justify-between gap-4 glass-panel rounded-2xl p-4">
          <div className="flex items-center gap-3">
            <OrbitronLogo size="sm" />
            <button
              onClick={leaveRoom}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-red-400 text-xs font-display font-bold text-slate-200 transition"
            >
              <ArrowLeft className="w-4 h-4" /> LEAVE ROOM
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-lg md:text-xl font-black text-white">
                  {currentRoom.roomName}
                </h1>
                {currentRoom.config.isPrivate && (
                  <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-purple-500/20 border border-purple-400/40 text-purple-300 text-[10px] font-display font-bold">
                    <Lock className="w-3 h-3" /> PRIVATE
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-400">
                {modeMeta.title} • {envMeta.name} • {currentRoom.config.difficulty} •{' '}
                {currentRoom.config.missionLabel}
              </div>
            </div>
          </div>

          {/* INVITE CODE + COPY */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-3 px-4 py-2 rounded-xl bg-slate-950/80 border border-cyan-500/40">
              <div>
                <div className="text-[10px] font-display text-slate-400">INVITE CODE</div>
                <div className="font-mono text-lg font-black tracking-widest text-cyan-300">
                  {currentRoom.inviteCode}
                </div>
              </div>
              <button
                onClick={handleCopyInviteCode}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-200 text-xs font-display font-bold transition"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedCode ? 'COPIED!' : 'COPY INVITE CODE'}
              </button>
            </div>

            <button
              onClick={() => {
                refreshLists();
                setShowInviteModal((v) => !v);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/50 text-purple-200 text-xs font-display font-bold transition"
            >
              <UserPlus className="w-4 h-4" /> INVITE PILOTS
            </button>
          </div>
        </div>

        {/* RECONNECTING / ERROR BANNER */}
        {connectionStatus !== 'connected' && (
          <div className="px-4 py-2.5 rounded-xl bg-amber-950/75 border border-amber-500/50 text-amber-200 text-xs flex items-center gap-2">
            <WifiOff className="w-4 h-4" />
            <span>Connection unstable ({connectionStatus}). Attempting automatic rejoin...</span>
          </div>
        )}

        {roomError && (
          <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-red-950/80 border border-red-500/50 text-red-200 text-xs">
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-400" />
              <strong>[{roomError.code}]</strong> {roomError.message}
            </span>
            <button onClick={clearRoomError}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* INVITE PILOTS DRAWER */}
        {showInviteModal && (
          <div className="glass-panel-purple rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-display text-xs font-bold text-purple-300">
                INVITE ONLINE PILOTS TO {currentRoom.roomName}
              </span>
              <button onClick={() => setShowInviteModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            {invitablePlayers.length === 0 ? (
              <div className="text-xs text-slate-400">No other pilots outside this room are online.</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {invitablePlayers.map((p) => (
                  <div
                    key={p.playerId}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-900/80 border border-slate-800 text-xs"
                  >
                    <div>
                      <div className="font-bold text-white">{p.username}</div>
                      <div className="text-[10px] text-slate-400 uppercase">{p.status}</div>
                    </div>
                    <button
                      onClick={() => sendInvite(p.playerId, currentRoom.roomId)}
                      className="px-2.5 py-1 rounded-lg bg-purple-500/30 hover:bg-purple-500/50 text-purple-200 font-display font-bold text-[11px]"
                    >
                      SEND
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MAIN LOBBY GRID: 3D SHOWCASE + SQUADRON + HOST CONTROLS / CHAT */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* LEFT: 3D ROCKET PREVIEW HANGAR (5 cols) */}
          <div className="lg:col-span-5 glass-panel rounded-2xl overflow-hidden flex flex-col min-h-[380px]">
            <div className="px-4 py-3 border-b border-slate-800/80 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Rocket className="w-4 h-4 text-cyan-400" />
                <span className="font-display text-xs font-bold text-cyan-300">
                  3D HANGAR INSPECTION
                </span>
              </div>
              {inspectedPlayer && (
                <span className="text-xs text-slate-300">
                  {inspectedPlayer.username} •{' '}
                  <strong className="text-white">{inspectedPlayer.rocketConfig.name}</strong>
                </span>
              )}
            </div>

            <div className="relative flex-1 min-h-[300px]">
              <RocketPreviewCanvas
                rocket={inspectedPlayer?.rocketConfig ?? activeRocket}
                environment={currentRoom.config.environment}
                interactive
                lightBackdrop={false}
              />
              {inspectedPlayer && (
                <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-950/75 backdrop-blur-md border border-slate-800 text-[11px]">
                  <span className="text-slate-300">
                    Hull: <strong className="text-white uppercase">{inspectedPlayer.rocketConfig.bodyShape}</strong> •{' '}
                    Engine: <strong className="text-cyan-300 uppercase">{inspectedPlayer.rocketConfig.engineType.replace('_', ' ')}</strong>
                  </span>
                  <span className="text-amber-300 font-display font-bold uppercase">
                    Weapon: {inspectedPlayer.rocketConfig.weaponType.replace('_', ' ')}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* CENTER: CONNECTED PILOTS & READY / START CONTROLS (4 cols) */}
          <div className="lg:col-span-4 glass-panel rounded-2xl p-4 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-bold text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-cyan-400" />
                  SQUADRON ({currentRoom.players.length}/{currentRoom.config.maxPlayers})
                </h2>
                <span className="text-[11px] font-mono text-slate-400">
                  Click pilot to inspect craft
                </span>
              </div>

              <div className="space-y-2 max-h-[300px] overflow-y-auto custom-scrollbar pr-1">
                {currentRoom.players.map((p) => {
                  const isSelf = p.playerId === playerId;
                  const selected = inspectedPlayer?.playerId === p.playerId;
                  return (
                    <div
                      key={p.playerId}
                      onClick={() => setInspectedPlayerId(p.playerId)}
                      className={`p-3 rounded-xl border cursor-pointer transition flex items-center justify-between gap-2 ${
                        selected
                          ? 'bg-cyan-500/15 border-cyan-400'
                          : 'bg-slate-900/75 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-3.5 h-8 rounded-full shrink-0 border border-white/20"
                          style={{
                            background: `linear-gradient(180deg, ${p.rocketConfig.color}, ${p.rocketConfig.accentColor})`,
                          }}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-white truncate">
                            {p.isHost && <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                            <span className="truncate">{p.username}</span>
                            {isSelf && (
                              <span className="text-[9px] font-display px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300">
                                YOU
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {p.rocketConfig.name} • {p.rocketConfig.weaponType.replace('_', ' ')}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {!p.connected ? (
                          <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-300 text-[10px] font-display font-bold flex items-center gap-1">
                            <WifiOff className="w-3 h-3" /> DC
                          </span>
                        ) : p.isHost ? (
                          <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] font-display font-bold">
                            HOST
                          </span>
                        ) : p.ready ? (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-display font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> READY
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px] font-display font-bold flex items-center gap-1">
                            <Clock className="w-3 h-3" /> WAIT
                          </span>
                        )}

                        {typeof p.pingMs === 'number' && (
                          <span className="text-[10px] font-mono text-slate-500 hidden sm:inline">
                            {p.pingMs}ms
                          </span>
                        )}

                        {isHost && !isSelf && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              kickPlayer(p.playerId);
                            }}
                            title="Kick Player"
                            className="p-1.5 rounded-lg bg-red-950/70 hover:bg-red-600 text-red-300 hover:text-white transition"
                          >
                            <UserMinus className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ACTION BUTTONS */}
            <div className="space-y-2.5 pt-2 border-t border-slate-800">
              {!isHost && localPlayer && (
                <button
                  onClick={() => setReady(!localPlayer.ready)}
                  className={`w-full py-3.5 rounded-xl font-display font-black text-sm tracking-wider transition flex items-center justify-center gap-2 ${
                    localPlayer.ready
                      ? 'bg-emerald-500/20 border border-emerald-400 text-emerald-300 hover:bg-emerald-500/30'
                      : 'bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 shadow-[0_0_22px_rgba(0,240,255,0.4)]'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {localPlayer.ready ? 'READY — CLICK TO CANCEL' : 'READY FOR LAUNCH'}
                </button>
              )}

              {isHost && (
                <>
                  <button
                    onClick={startMatch}
                    disabled={!canStart}
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-400 via-cyan-400 to-blue-500 hover:from-emerald-300 hover:to-blue-400 disabled:opacity-40 text-slate-950 font-display font-black text-sm tracking-wider shadow-[0_0_24px_rgba(16,185,129,0.4)] transition flex items-center justify-center gap-2"
                  >
                    <Play className="w-4 h-4 fill-current" /> START GAME
                  </button>
                  {!canStart && (
                    <div className="text-[11px] text-center text-amber-300">
                      {currentRoom.players.length < 2
                        ? 'Waiting for at least 2 players to join...'
                        : 'Waiting for all non-host pilots to mark READY...'}
                    </div>
                  )}
                  <button
                    onClick={closeRoom}
                    className="w-full py-2.5 rounded-xl bg-red-950/60 border border-red-500/40 hover:bg-red-900/50 text-red-200 font-display font-bold text-xs flex items-center justify-center gap-2 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> CLOSE ROOM
                  </button>
                </>
              )}
            </div>
          </div>

          {/* RIGHT: HOST CONTROLS + LOBBY CHAT (3 cols) */}
          <div className="lg:col-span-3 space-y-4 flex flex-col">
            {/* Host Settings Panel (visible to all, editable by host) */}
            <div className="glass-panel-purple rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-display text-xs font-bold text-purple-300 flex items-center gap-1.5">
                  <Settings2 className="w-4 h-4" /> MISSION SETTINGS
                </span>
                {!isHost && (
                  <span className="text-[10px] font-mono text-slate-400">HOST CONTROLLED</span>
                )}
              </div>

              <div className="space-y-2.5 text-xs">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">MODE</label>
                  <select
                    disabled={!isHost}
                    value={currentRoom.config.modeId}
                    onChange={(e) => {
                      const nextModeId = e.target.value as MultiplayerGameModeId;
                      const gm = getGameModeById(nextModeId);
                      updateRoomConfig({
                        modeId: nextModeId,
                        environment: gm.environment,
                        difficulty: gm.difficulty,
                        missionLabel: `${gm.title}: ${gm.subtitle}`,
                      });
                    }}
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 disabled:opacity-60 text-white outline-none"
                  >
                    {MULTIPLAYER_MODES.map((id) => {
                      const gm = GAME_MODES.find((g) => g.id === id) || getGameModeById(id);
                      return (
                        <option key={id} value={id}>
                          {gm.title}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">MAP / SECTOR</label>
                  <select
                    disabled={!isHost}
                    value={currentRoom.config.environment}
                    onChange={(e) =>
                      updateRoomConfig({ environment: e.target.value as EnvironmentType })
                    }
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 disabled:opacity-60 text-white outline-none"
                  >
                    {ENVIRONMENTS.map((env) => (
                      <option key={env} value={env}>
                        {ENVIRONMENT_META[env].name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">DIFFICULTY</label>
                    <select
                      disabled={!isHost}
                      value={currentRoom.config.difficulty}
                      onChange={(e) =>
                        updateRoomConfig({
                          difficulty: e.target.value as MultiplayerDifficulty,
                        })
                      }
                      className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 disabled:opacity-60 text-white outline-none"
                    >
                      {DIFFICULTIES.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">FRIENDLY FIRE</label>
                    <button
                      type="button"
                      disabled={!isHost}
                      onClick={() =>
                        updateRoomConfig({ friendlyFire: !currentRoom.config.friendlyFire })
                      }
                      className={`w-full py-2 rounded-lg border font-display font-bold text-[11px] flex items-center justify-center gap-1 disabled:opacity-60 ${
                        currentRoom.config.friendlyFire
                          ? 'bg-orange-500/20 border-orange-400 text-orange-300'
                          : 'bg-slate-900 border-slate-700 text-slate-400'
                      }`}
                    >
                      <Shield className="w-3.5 h-3.5" />
                      {currentRoom.config.friendlyFire ? 'ON' : 'OFF'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Lobby Chat */}
            <div className="glass-panel rounded-2xl p-4 flex-1 flex flex-col min-h-[240px]">
              <div className="font-display text-xs font-bold text-cyan-300 flex items-center gap-1.5 mb-2">
                <MessageSquare className="w-4 h-4" /> SQUADRON COMMS
              </div>

              <div className="flex-1 max-h-44 overflow-y-auto custom-scrollbar space-y-1.5 text-xs pr-1 mb-2">
                {chatMessages.map((m) => (
                  <div
                    key={m.id}
                    className={
                      m.kind === 'system'
                        ? 'text-cyan-400/90 italic'
                        : m.kind === 'quick'
                        ? 'text-amber-300'
                        : 'text-slate-200'
                    }
                  >
                    {m.kind !== 'system' && (
                      <span className="font-bold text-white mr-1.5">{m.senderName}:</span>
                    )}
                    <span>{m.text}</span>
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>

              <div className="flex flex-wrap gap-1 mb-2">
                {QUICK_CHAT_MESSAGES.slice(0, 3).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendChat(q, 'quick')}
                    className="px-2 py-0.5 rounded bg-slate-800 hover:bg-cyan-500/20 border border-slate-700 text-[10px] text-cyan-200"
                  >
                    {q}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSendChat} className="flex gap-1.5">
                <input
                  type="text"
                  maxLength={200}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Message squad..."
                  className="flex-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 focus:border-cyan-400 outline-none text-xs text-white"
                />
                <button
                  type="submit"
                  className="px-3 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
