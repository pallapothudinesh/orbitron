import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BatteryCharging,
  Camera,
  Crown,
  Eye,
  Flag,
  Flame,
  Heart,
  Home,
  LogOut,
  MessageSquare,
  RefreshCw,
  Send,
  Shield,
  Skull,
  Trophy,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { getGameModeById } from '../data/gameModes';
import { ENVIRONMENT_META } from '../data/presets';
import { useGameStore } from '../store/useGameStore';
import { QUICK_CHAT_MESSAGES, useMultiplayerStore } from '../store/useMultiplayerStore';
import type { LiveHudState, RadarBlip } from '../types/game';
import type { PlayerTeam } from '../types/multiplayer';
import { CockpitOverlay } from './CockpitOverlay';

const TEAM_BADGE: Record<PlayerTeam, { label: string; cls: string }> = {
  alpha: { label: 'ALPHA', cls: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40' },
  bravo: { label: 'BRAVO', cls: 'bg-orange-500/20 text-orange-300 border-orange-400/40' },
  coop: { label: 'SQUAD', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40' },
};

const TEAM_BADGE_COCKPIT: Record<PlayerTeam, { label: string; cls: string }> = {
  alpha: { label: 'ALPHA', cls: 'bg-[#E99B32]/20 text-[#FFE0A0] border-[#E99B32]/50' },
  bravo: { label: 'BRAVO', cls: 'bg-orange-500/20 text-orange-300 border-orange-400/40' },
  coop: { label: 'SQUAD', cls: 'bg-[#9a5514]/25 text-[#E99B32] border-[#E99B32]/40' },
};

export const MultiplayerHud: React.FC = () => {
  const activeRocket = useGameStore((s) => s.getActiveRocket());

  const playerId = useMultiplayerStore((s) => s.playerId);
  const currentRoom = useMultiplayerStore((s) => s.currentRoom);
  const latestSnapshot = useMultiplayerStore((s) => s.latestSnapshot);
  const chatMessages = useMultiplayerStore((s) => s.chatMessages);
  const cameraMode = useMultiplayerStore((s) => s.cameraMode);
  const connectionStatus = useMultiplayerStore((s) => s.connectionStatus);
  const reconnectAttempt = useMultiplayerStore((s) => s.reconnectAttempt);
  const latencyMs = useMultiplayerStore((s) => s.latencyMs);
  const matchResult = useMultiplayerStore((s) => s.matchResult);

  const isCockpit = cameraMode === 'cockpit';
  const toggleCameraMode = useMultiplayerStore((s) => s.toggleCameraMode);
  const sendChat = useMultiplayerStore((s) => s.sendChat);
  const returnToLobby = useMultiplayerStore((s) => s.returnToLobby);
  const exitMatchToMenu = useMultiplayerStore((s) => s.exitMatchToMenu);
  const leaveRoom = useMultiplayerStore((s) => s.leaveRoom);

  const [chatText, setChatText] = useState('');
  const [chatOpen, setChatOpen] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const chatInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages.length]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');
      if (isTyping) return;

      if (e.code === 'KeyC' && !e.repeat) {
        e.preventDefault();
        toggleCameraMode();
      } else if (e.code === 'Escape' && !e.repeat && !matchResult) {
        e.preventDefault();
        setMenuOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleCameraMode, matchResult]);

  const localPlayer = useMemo(() => {
    if (!latestSnapshot) return null;
    return latestSnapshot.players.find((p) => p.playerId === playerId) || null;
  }, [latestSnapshot, playerId]);

  const sortedPlayers = useMemo(() => {
    if (!latestSnapshot) return [];
    return [...latestSnapshot.players].sort((a, b) => {
      if (latestSnapshot.modeId === 'space_racing') {
        return (b.raceProgress ?? 0) - (a.raceProgress ?? 0);
      }
      return b.score - a.score;
    });
  }, [latestSnapshot]);

  const modeId = latestSnapshot?.modeId ?? currentRoom?.config.modeId ?? 'galaxy_war';
  const modeMeta = getGameModeById(modeId);
  const envMeta = ENVIRONMENT_META[latestSnapshot?.environment ?? currentRoom?.config.environment ?? modeMeta.environment];

  const cockpitHud = useMemo<LiveHudState>(() => {
    const lp = localPlayer;
    const snap = latestSnapshot;
    const blips: RadarBlip[] = [];
    if (snap && lp) {
      for (const e of snap.enemies) {
        blips.push({ x: e.x - lp.x, z: e.z - lp.z, kind: 'enemy' });
      }
      for (const o of snap.obstacles) {
        blips.push({ x: o.x - lp.x, z: o.z - lp.z, kind: 'obstacle' });
      }
      for (const c of snap.collectibles) {
        blips.push({ x: c.x - lp.x, z: c.z - lp.z, kind: 'pickup' });
      }
      for (const g of snap.gates) {
        blips.push({ x: g.x - lp.x, z: g.z - lp.z, kind: 'gate' });
      }
    }

    const speedMag = lp ? Math.hypot(lp.vx, lp.vy, lp.vz) : 0;
    const racePos =
      lp && sortedPlayers.length > 0
        ? Math.max(1, sortedPlayers.findIndex((p) => p.playerId === lp.playerId) + 1)
        : 1;

    return {
      modeId,
      health: Math.round(lp?.health ?? 120),
      maxHealth: Math.round(lp?.maxHealth ?? 120),
      shield: Math.round(lp?.shield ?? 60),
      maxShield: Math.round(lp?.maxShield ?? 60),
      energy: Math.round(lp?.energy ?? 100),
      maxEnergy: Math.round(lp?.maxEnergy ?? 100),
      score: lp?.score ?? 0,
      sessionCoins: 0,
      enemiesDestroyed: lp?.kills ?? 0,
      obstaclesDestroyed: 0,
      waveIndex: snap?.waveIndex ?? 0,
      totalWaves: snap?.totalWaves ?? 1,
      waveLabel: snap?.waveLabel ?? modeMeta.subtitle,
      stationHealth: snap?.stationHealth ?? 100,
      stationMaxHealth: snap?.stationMaxHealth ?? 100,
      bossName: snap?.bossName ?? null,
      bossHealth: snap?.bossHealth ?? 0,
      bossMaxHealth: snap?.bossMaxHealth ?? 0,
      bossPhase: snap?.bossPhase ?? 1,
      overdriveTime: lp?.overdriveTime ?? 0,
      boosting: Boolean(lp?.boosting),
      bannerText: snap?.bannerText ?? null,
      objectiveLabel: snap?.objectiveLabel ?? modeMeta.goalSummary,
      objectiveProgress: snap?.objectiveProgress ?? 0,
      objectiveTarget: snap?.objectiveTarget ?? 1,
      locationsDiscovered: 0,
      locationsTotal: 3,
      speedKms: Math.round(420 + speedMag * 12 + (lp?.boosting ? 240 : 0)),
      rollDeg: Math.round(((lp?.roll ?? 0) * 180) / Math.PI),
      pitchDeg: Math.round(((lp?.pitch ?? 0) * 180) / Math.PI),
      racePosition: racePos,
      raceTotalRacers: Math.max(1, sortedPlayers.length),
      raceTime: snap?.elapsedSec ?? 0,
      radarBlips: blips,
    };
  }, [localPlayer, latestSnapshot, sortedPlayers, modeId, modeMeta]);

  const hpPct = localPlayer
    ? Math.max(0, Math.min(100, (localPlayer.health / Math.max(1, localPlayer.maxHealth)) * 100))
    : 100;
  const shieldPct = localPlayer
    ? Math.max(0, Math.min(100, (localPlayer.shield / Math.max(1, localPlayer.maxShield)) * 100))
    : 100;
  const energyPct = localPlayer
    ? Math.max(0, Math.min(100, (localPlayer.energy / Math.max(1, localPlayer.maxEnergy)) * 100))
    : 100;

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    sendChat(chatText, 'chat');
    setChatText('');
    chatInputRef.current?.blur();
  };

  return (
    <>
      {/* COCKPIT OVERLAY WHEN CAMERA MODE IS COCKPIT */}
      {cameraMode === 'cockpit' && !matchResult && (
        <CockpitOverlay
          hud={cockpitHud}
          rocketName={localPlayer?.rocketConfig.name ?? activeRocket.name}
        />
      )}

      <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-3 md:p-5">
        {/* CONNECTION WARNING / RECONNECTING BANNER */}
        {connectionStatus !== 'connected' && (
          <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-xl bg-amber-950/90 border border-amber-400/70 text-amber-200 text-xs font-display font-bold flex items-center gap-2.5 shadow-xl">
            <RefreshCw className="w-4 h-4 animate-spin text-amber-300" />
            <span>
              {connectionStatus === 'reconnecting'
                ? `CONNECTION LOST — RECONNECTING (ATTEMPT #${reconnectAttempt})...`
                : connectionStatus === 'connecting'
                ? 'CONNECTING TO MULTIPLAYER SERVER...'
                : 'DISCONNECTED FROM MULTIPLAYER SERVER'}
            </span>
          </div>
        )}

        {/* TOP BAR: VITALS + OBJECTIVE + SQUADRON LIST */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          {/* LEFT: LOCAL VITALS & CAMERA SWITCH */}
          <div className="space-y-2.5 w-64 sm:w-72">
            <div
              className={`rounded-2xl p-3 space-y-2 ${
                isCockpit ? 'bg-[#100E09]/90 border border-[#332719]' : 'glass-panel'
              }`}
            >
              <div>
                <div className="flex justify-between text-[11px] mb-0.5">
                  <span
                    className={`flex items-center gap-1 font-bold ${
                      isCockpit ? 'text-[#E99B32]' : 'text-emerald-300'
                    }`}
                  >
                    <Heart className="w-3.5 h-3.5" /> HULL
                  </span>
                  <span
                    className={`font-mono font-bold ${
                      isCockpit ? 'text-[#FFE0A0]' : 'text-white'
                    }`}
                  >
                    {Math.round(localPlayer?.health ?? 0)}/{Math.round(localPlayer?.maxHealth ?? 120)}
                  </span>
                </div>
                <div
                  className={`h-1.5 rounded-full overflow-hidden ${
                    isCockpit ? 'bg-[#1b150e] border border-[#332719]' : 'bg-slate-800'
                  }`}
                >
                  <div
                    className={`h-full transition-all duration-150 ${
                      hpPct < 30
                        ? 'bg-red-500'
                        : isCockpit
                        ? 'bg-gradient-to-r from-[#9a5514] via-[#E99B32] to-[#FFE0A0]'
                        : 'bg-gradient-to-r from-emerald-500 to-cyan-400'
                    }`}
                    style={{ width: `${hpPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-0.5">
                  <span
                    className={`flex items-center gap-1 font-bold ${
                      isCockpit ? 'text-[#E99B32]' : 'text-purple-300'
                    }`}
                  >
                    <Shield className="w-3.5 h-3.5" /> SHIELD
                  </span>
                  <span
                    className={`font-mono font-bold ${
                      isCockpit ? 'text-[#FFE0A0]' : 'text-white'
                    }`}
                  >
                    {Math.round(localPlayer?.shield ?? 0)}/{Math.round(localPlayer?.maxShield ?? 60)}
                  </span>
                </div>
                <div
                  className={`h-1.5 rounded-full overflow-hidden ${
                    isCockpit ? 'bg-[#1b150e] border border-[#332719]' : 'bg-slate-800'
                  }`}
                >
                  <div
                    className={`h-full transition-all duration-150 ${
                      isCockpit
                        ? 'bg-gradient-to-r from-[#9a5514] via-[#E99B32] to-[#FFE0A0]'
                        : 'bg-gradient-to-r from-purple-500 to-fuchsia-400'
                    }`}
                    style={{ width: `${shieldPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-0.5">
                  <span
                    className={`flex items-center gap-1 font-bold ${
                      isCockpit ? 'text-[#E99B32]' : 'text-cyan-300'
                    }`}
                  >
                    <BatteryCharging className="w-3.5 h-3.5" /> ENERGY
                  </span>
                  <span
                    className={`font-mono font-bold ${
                      isCockpit ? 'text-[#FFE0A0]' : 'text-white'
                    }`}
                  >
                    {Math.round(localPlayer?.energy ?? 0)}/{Math.round(localPlayer?.maxEnergy ?? 100)}
                  </span>
                </div>
                <div
                  className={`h-1.5 rounded-full overflow-hidden ${
                    isCockpit ? 'bg-[#1b150e] border border-[#332719]' : 'bg-slate-800'
                  }`}
                >
                  <div
                    className={`h-full transition-all duration-150 ${
                      isCockpit
                        ? localPlayer?.boosting
                          ? 'bg-[#FFE0A0]'
                          : 'bg-gradient-to-r from-[#9a5514] via-[#E99B32] to-[#FFE0A0]'
                        : localPlayer?.boosting
                        ? 'bg-orange-400'
                        : 'bg-cyan-400'
                    }`}
                    style={{ width: `${energyPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* CAMERA MODE TOGGLE + LEAVE CONTROLS */}
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={toggleCameraMode}
                className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-display font-bold transition ${
                  isCockpit
                    ? 'bg-[#100E09]/90 border border-[#332719] hover:border-[#E99B32] text-[#FFE0A0] hover:text-white'
                    : 'glass-panel hover:border-cyan-400 text-cyan-300 hover:text-white'
                }`}
                title="Switch Camera View (Key: C)"
              >
                {isCockpit ? (
                  <>
                    <Eye className="w-4 h-4 text-[#E99B32]" /> COCKPIT VIEW
                  </>
                ) : (
                  <>
                    <Camera className="w-4 h-4 text-cyan-300" /> THIRD-PERSON
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className={`px-3 py-2 rounded-xl text-xs font-display font-bold transition ${
                  isCockpit
                    ? 'bg-[#100E09]/90 border border-[#332719] hover:border-[#E99B32] text-[#b8a995] hover:text-[#FFE0A0]'
                    : 'glass-panel hover:border-red-400 text-slate-300 hover:text-white'
                }`}
                title="Match Menu (ESC)"
              >
                MENU
              </button>
            </div>
          </div>

          {/* CENTER: MISSION OBJECTIVE / BOSS / STATION */}
          <div className="flex flex-col items-center gap-2">
            <div
              className={`rounded-xl px-5 py-2 text-center min-w-[240px] ${
                isCockpit ? 'bg-[#100E09]/90 border border-[#332719]' : 'glass-panel'
              }`}
            >
              <div
                className={`font-display text-xs tracking-widest ${
                  isCockpit ? 'text-[#E99B32]' : 'text-cyan-400'
                }`}
              >
                {modeMeta.title} — {envMeta.name.toUpperCase()}
              </div>
              <div
                className={`text-xs mt-0.5 font-semibold ${
                  isCockpit ? 'text-[#b8a995]' : 'text-slate-200'
                }`}
              >
                {latestSnapshot?.objectiveLabel ?? modeMeta.goalSummary}:{' '}
                <span className={`font-mono ${isCockpit ? 'text-[#FFE0A0]' : 'text-cyan-300'}`}>
                  {latestSnapshot?.objectiveProgress ?? 0}/{latestSnapshot?.objectiveTarget ?? 1}
                </span>
              </div>
              {latestSnapshot?.waveLabel && (
                <div className={`text-[11px] ${isCockpit ? 'text-[#9a8b77]' : 'text-slate-400'}`}>
                  {latestSnapshot.waveLabel}
                </div>
              )}
              {latestSnapshot?.timeRemainingSec !== null &&
                latestSnapshot?.timeRemainingSec !== undefined && (
                  <div
                    className={`text-[11px] font-mono mt-0.5 ${
                      isCockpit ? 'text-[#E99B32]' : 'text-amber-300'
                    }`}
                  >
                    TIME LEFT: {Math.max(0, Math.ceil(latestSnapshot.timeRemainingSec))}s
                  </div>
                )}
            </div>

            {modeId === 'space_station_defence' && latestSnapshot && (
              <div
                className={`rounded-xl px-4 py-2 w-64 ${
                  isCockpit ? 'bg-[#100E09]/90 border border-[#332719]' : 'glass-panel'
                }`}
              >
                <div
                  className={`flex justify-between text-[11px] font-bold mb-1 ${
                    isCockpit ? 'text-[#E99B32]' : 'text-sky-300'
                  }`}
                >
                  <span>AEGIS STATION</span>
                  <span className={isCockpit ? 'text-[#FFE0A0]' : ''}>
                    {Math.round(latestSnapshot.stationHealth)}/{latestSnapshot.stationMaxHealth}
                  </span>
                </div>
                <div
                  className={`h-2 rounded-full overflow-hidden ${
                    isCockpit ? 'bg-[#1b150e] border border-[#332719]' : 'bg-slate-800'
                  }`}
                >
                  <div
                    className={`h-full transition-all ${
                      isCockpit
                        ? 'bg-gradient-to-r from-[#9a5514] via-[#E99B32] to-[#FFE0A0]'
                        : 'bg-gradient-to-r from-sky-400 to-cyan-300'
                    }`}
                    style={{
                      width: `${Math.max(
                        0,
                        (latestSnapshot.stationHealth / Math.max(1, latestSnapshot.stationMaxHealth)) *
                          100
                      )}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {latestSnapshot?.bossName && (
              <div
                className={`rounded-xl px-4 py-2 w-72 ${
                  isCockpit
                    ? 'bg-[#100E09]/90 border border-[#E99B32]/70'
                    : 'glass-panel border-red-500/50'
                }`}
              >
                <div
                  className={`flex justify-between text-xs font-display font-bold mb-1 ${
                    isCockpit ? 'text-[#FFE0A0]' : 'text-red-400'
                  }`}
                >
                  <span className="flex items-center gap-1">
                    <Skull className={`w-3.5 h-3.5 ${isCockpit ? 'text-[#E99B32]' : ''}`} />{' '}
                    {latestSnapshot.bossName} (P{latestSnapshot.bossPhase})
                  </span>
                  <span>
                    {Math.round(latestSnapshot.bossHealth)}/{latestSnapshot.bossMaxHealth}
                  </span>
                </div>
                <div
                  className={`h-2 rounded-full overflow-hidden ${
                    isCockpit ? 'bg-[#1b150e] border border-[#332719]' : 'bg-slate-900'
                  }`}
                >
                  <div
                    className={`h-full transition-all ${
                      isCockpit
                        ? 'bg-gradient-to-r from-red-600 via-[#E99B32] to-[#FFE0A0]'
                        : 'bg-gradient-to-r from-red-600 to-orange-500'
                    }`}
                    style={{
                      width: `${
                        latestSnapshot.bossMaxHealth > 0
                          ? (latestSnapshot.bossHealth / latestSnapshot.bossMaxHealth) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: SQUADRON PLAYER LIST + TEAM INDICATORS */}
          <div
            className={`rounded-2xl p-3 w-64 sm:w-72 space-y-2 ${
              isCockpit ? 'bg-[#100E09]/90 border border-[#332719]' : 'glass-panel'
            }`}
          >
            <div
              className={`flex items-center justify-between text-[11px] font-display font-bold ${
                isCockpit ? 'text-[#E99B32]' : 'text-cyan-300'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" /> PILOTS ({sortedPlayers.length})
              </span>
              <span
                className={`flex items-center gap-1 font-mono text-[10px] ${
                  isCockpit ? 'text-[#9a8b77]' : 'text-slate-400'
                }`}
              >
                {connectionStatus === 'connected' ? (
                  <Wifi className={`w-3 h-3 ${isCockpit ? 'text-[#FFE0A0]' : 'text-emerald-400'}`} />
                ) : (
                  <WifiOff className={`w-3 h-3 ${isCockpit ? 'text-[#E99B32]' : 'text-amber-400'}`} />
                )}
                {latencyMs !== null ? `${latencyMs}ms` : '--'}
              </span>
            </div>

            <div className="space-y-1.5 max-h-44 overflow-y-auto custom-scrollbar pr-0.5">
              {sortedPlayers.map((p, idx) => {
                const isSelf = p.playerId === playerId;
                const badgeMap = isCockpit ? TEAM_BADGE_COCKPIT : TEAM_BADGE;
                const teamInfo = badgeMap[p.team] || badgeMap.coop;
                return (
                  <div
                    key={p.playerId}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[11px] border ${
                      isCockpit
                        ? isSelf
                          ? 'bg-[#E99B32]/15 border-[#E99B32]/50'
                          : 'bg-[#1b150e]/85 border-[#332719]'
                        : isSelf
                        ? 'bg-cyan-500/15 border-cyan-400/50'
                        : 'bg-slate-900/75 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className={`font-mono w-4 ${isCockpit ? 'text-[#9a8b77]' : 'text-slate-400'}`}>
                        #{idx + 1}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded border text-[9px] font-display font-bold ${teamInfo.cls}`}
                      >
                        {teamInfo.label}
                      </span>
                      <span
                        className={`truncate font-bold ${
                          p.alive
                            ? isCockpit
                              ? 'text-[#FFE0A0]'
                              : 'text-white'
                            : 'text-red-400 line-through'
                        }`}
                      >
                        {p.username}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 font-mono">
                      <span className={isCockpit ? 'text-[#b8a995]' : 'text-slate-400'}>{p.kills}K</span>
                      <span className={`font-bold ${isCockpit ? 'text-[#E99B32]' : 'text-cyan-300'}`}>
                        {p.score}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* CENTER RESPAWN / WAVE BANNER */}
        {localPlayer && !localPlayer.alive && !matchResult && (
          <div
            className={`my-auto self-center rounded-2xl px-6 py-4 text-center ${
              isCockpit
                ? 'bg-[#100E09]/90 border border-[#E99B32]/60'
                : 'glass-panel border-red-500/50'
            }`}
          >
            <div className="font-display text-lg font-black text-red-400">HULL BREACHED</div>
            <div className={`text-xs mt-1 ${isCockpit ? 'text-[#b8a995]' : 'text-slate-300'}`}>
              Respawning in{' '}
              <span className={`font-mono font-bold ${isCockpit ? 'text-[#FFE0A0]' : 'text-cyan-300'}`}>
                {Math.max(0, localPlayer.respawnTimer).toFixed(1)}s
              </span>
            </div>
          </div>
        )}

        {latestSnapshot?.bannerText && localPlayer?.alive && !matchResult && (
          <div
            className={`my-auto self-center px-6 py-2.5 rounded-2xl text-center ${
              isCockpit
                ? 'bg-[#100E09]/90 border border-[#E99B32]/60'
                : 'glass-panel border-cyan-400/40'
            }`}
          >
            <div
              className={`font-display text-sm md:text-lg font-black tracking-widest ${
                isCockpit ? 'text-[#FFE0A0]' : 'text-cyan-300 neon-text-blue'
              }`}
            >
              {latestSnapshot.bannerText}
            </div>
          </div>
        )}

        {/* BOTTOM ROW: IN-GAME CHAT + 5 QUICK MESSAGES (hidden/compact when cockpit radar overlaps center) */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div
            className={`pointer-events-auto w-full rounded-2xl space-y-2 ${
              isCockpit
                ? 'max-w-[270px] xl:max-w-[280px] bg-[#100E09]/90 border border-[#332719] p-2.5'
                : 'max-w-sm glass-panel p-3'
            }`}
          >
            <div className="flex items-center justify-between">
              <span
                className={`font-display text-[11px] font-bold flex items-center gap-1.5 ${
                  isCockpit ? 'text-[#E99B32]' : 'text-cyan-300'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" /> SQUAD CHAT
              </span>
              <button
                type="button"
                onClick={() => setChatOpen((v) => !v)}
                className={`text-[10px] font-display ${
                  isCockpit ? 'text-[#9a8b77] hover:text-[#FFE0A0]' : 'text-slate-400 hover:text-white'
                }`}
              >
                {chatOpen ? 'HIDE' : 'SHOW'}
              </button>
            </div>

            {chatOpen && (
              <>
                <div className="max-h-24 overflow-y-auto custom-scrollbar space-y-1 text-[11px] pr-1">
                  {chatMessages.slice(-20).map((m) => (
                    <div
                      key={m.id}
                      className={
                        isCockpit
                          ? m.kind === 'system'
                            ? 'text-[#E99B32]/90 italic'
                            : m.kind === 'quick'
                            ? 'text-[#FFE0A0] font-semibold'
                            : 'text-[#b8a995]'
                          : m.kind === 'system'
                          ? 'text-cyan-400/90 italic'
                          : m.kind === 'quick'
                          ? 'text-amber-300 font-semibold'
                          : 'text-slate-200'
                      }
                    >
                      {m.kind !== 'system' && (
                        <span className={`font-bold mr-1 ${isCockpit ? 'text-[#FFE0A0]' : 'text-white'}`}>
                          {m.senderName}:
                        </span>
                      )}
                      <span>{m.text}</span>
                    </div>
                  ))}
                  <div ref={chatEndRef} />
                </div>

                {/* 5 QUICK MESSAGES */}
                <div className="flex flex-wrap gap-1">
                  {QUICK_CHAT_MESSAGES.map((msg) => (
                    <button
                      key={msg}
                      type="button"
                      onClick={() => sendChat(msg, 'quick')}
                      className={`px-2 py-0.5 rounded-md border text-[10px] transition ${
                        isCockpit
                          ? 'bg-[#1b150e] hover:bg-[#E99B32]/20 border-[#332719] hover:border-[#E99B32]/60 text-[#FFE0A0]'
                          : 'bg-slate-800/90 hover:bg-cyan-500/25 border-slate-700 hover:border-cyan-400/50 text-cyan-200'
                      }`}
                    >
                      {msg}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleChatSubmit} className="flex gap-1.5">
                  <input
                    ref={chatInputRef}
                    type="text"
                    maxLength={200}
                    value={chatText}
                    onChange={(e) => setChatText(e.target.value)}
                    onKeyDown={(e) => e.nativeEvent.stopPropagation()}
                    onKeyUp={(e) => e.nativeEvent.stopPropagation()}
                    placeholder="Type message..."
                    className={`flex-1 px-2.5 py-1.5 rounded-lg border outline-none text-xs ${
                      isCockpit
                        ? 'bg-[#1b150e] border-[#332719] focus:border-[#E99B32] text-[#FFE0A0] placeholder:text-[#9a8b77]'
                        : 'bg-slate-900/90 border-slate-700 focus:border-cyan-400 text-white'
                    }`}
                  />
                  <button
                    type="submit"
                    className={`px-2.5 py-1.5 rounded-lg font-bold transition ${
                      isCockpit
                        ? 'bg-[#E99B32] hover:bg-[#FFE0A0] text-[#100E09]'
                        : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                    }`}
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </>
            )}
          </div>

          {!isCockpit && (
            <div className="hidden md:flex items-center gap-3 glass-panel rounded-xl px-4 py-2 text-xs text-slate-300">
              {localPlayer?.boosting && (
                <span className="flex items-center gap-1 text-orange-300 font-display font-bold">
                  <Flame className="w-3.5 h-3.5" /> BOOST
                </span>
              )}
              <span>WASD/Arrows: Fly • SPACE: Fire • SHIFT: Boost • C: Camera</span>
            </div>
          )}
        </div>

        {/* MATCH PAUSE / EXIT OVERLAY */}
        {menuOpen && !matchResult && (
          <div
            className={`pointer-events-auto fixed inset-0 z-40 backdrop-blur-md flex items-center justify-center p-4 ${
              isCockpit ? 'bg-[#100E09]/80' : 'bg-slate-950/75'
            }`}
          >
            <div
              className={`rounded-2xl p-6 w-full max-w-sm text-center space-y-3 ${
                isCockpit ? 'bg-[#100E09]/95 border border-[#332719]' : 'glass-panel'
              }`}
            >
              <h2
                className={`font-display text-xl font-black ${
                  isCockpit ? 'text-[#FFE0A0]' : 'text-cyan-300'
                }`}
              >
                MULTIPLAYER MENU
              </h2>
              <p className={`text-xs ${isCockpit ? 'text-[#9a8b77]' : 'text-slate-400'}`}>
                Flight simulation continues live on the authoritative server.
              </p>
              <button
                onClick={() => setMenuOpen(false)}
                className={`w-full py-3 rounded-xl font-display font-bold text-xs ${
                  isCockpit
                    ? 'bg-gradient-to-r from-[#9a5514] via-[#E99B32] to-[#FFE0A0] text-[#100E09]'
                    : 'bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950'
                }`}
              >
                RESUME FLIGHT
              </button>
              <button
                onClick={() => {
                  toggleCameraMode();
                  setMenuOpen(false);
                }}
                className={`w-full py-3 rounded-xl border font-display font-bold text-xs ${
                  isCockpit
                    ? 'bg-[#1b150e] border-[#332719] hover:border-[#E99B32] text-[#FFE0A0]'
                    : 'bg-slate-900 border-slate-700 hover:border-cyan-400 text-white'
                }`}
              >
                SWITCH TO {isCockpit ? 'THIRD-PERSON' : 'COCKPIT'} VIEW
              </button>
              <button
                onClick={leaveRoom}
                className="w-full py-3 rounded-xl bg-red-950/70 border border-red-500/40 hover:bg-red-900/50 text-red-200 font-display font-bold text-xs flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" /> LEAVE ROOM
              </button>
            </div>
          </div>
        )}

        {/* MATCH VICTORY / GAMEOVER RESULTS MODAL */}
        {matchResult && (
          <div
            className={`pointer-events-auto fixed inset-0 z-50 backdrop-blur-md flex items-center justify-center p-4 ${
              isCockpit ? 'bg-[#100E09]/85' : 'bg-slate-950/85'
            }`}
          >
            <div
              className={`rounded-2xl p-6 md:p-7 w-full max-w-lg space-y-5 ${
                isCockpit
                  ? matchResult.outcome === 'victory'
                    ? 'bg-[#100E09]/95 border border-[#E99B32]/60'
                    : 'bg-[#100E09]/95 border border-red-500/50'
                  : `glass-panel ${
                      matchResult.outcome === 'victory' ? 'border-emerald-400/50' : 'border-red-500/50'
                    }`
              }`}
            >
              <div className="text-center space-y-2">
                <div
                  className={`w-14 h-14 mx-auto rounded-2xl flex items-center justify-center border ${
                    matchResult.outcome === 'victory'
                      ? isCockpit
                        ? 'bg-[#E99B32]/20 border-[#E99B32] text-[#FFE0A0]'
                        : 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                      : 'bg-red-500/20 border-red-400 text-red-400'
                  }`}
                >
                  {matchResult.outcome === 'victory' ? (
                    <Trophy className="w-7 h-7" />
                  ) : (
                    <Flag className="w-7 h-7" />
                  )}
                </div>
                <h2
                  className={`font-display text-2xl font-black ${
                    matchResult.outcome === 'victory'
                      ? isCockpit
                        ? 'text-[#FFE0A0]'
                        : 'text-emerald-300'
                      : 'text-red-400'
                  }`}
                >
                  {matchResult.outcome === 'victory' ? 'SECTOR VICTORY!' : 'MISSION ENDED'}
                </h2>
                <p className={`text-xs ${isCockpit ? 'text-[#b8a995]' : 'text-slate-300'}`}>
                  {matchResult.missionLabel} • Duration {Math.round(matchResult.durationSec)}s
                </p>
              </div>

              <div className="space-y-2 max-h-56 overflow-y-auto custom-scrollbar pr-1">
                {matchResult.standings.map((row) => (
                  <div
                    key={row.playerId}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs ${
                      isCockpit
                        ? row.playerId === playerId
                          ? 'bg-[#E99B32]/15 border-[#E99B32]/50'
                          : 'bg-[#1b150e] border-[#332719]'
                        : row.playerId === playerId
                        ? 'bg-cyan-500/15 border-cyan-400/50'
                        : 'bg-slate-900/80 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-display font-bold w-5 ${
                          isCockpit ? 'text-[#9a8b77]' : 'text-slate-400'
                        }`}
                      >
                        #{row.placement}
                      </span>
                      {row.winner && (
                        <Crown className={`w-4 h-4 ${isCockpit ? 'text-[#E99B32]' : 'text-amber-400'}`} />
                      )}
                      <span className={`font-bold ${isCockpit ? 'text-[#FFE0A0]' : 'text-white'}`}>
                        {row.username}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 font-mono">
                      <span className={isCockpit ? 'text-[#E99B32]' : 'text-emerald-300'}>
                        {row.kills}K
                      </span>
                      <span className="text-red-300">{row.deaths}D</span>
                      <span className={`font-bold ${isCockpit ? 'text-[#FFE0A0]' : 'text-cyan-300'}`}>
                        {row.score.toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={returnToLobby}
                  className={`py-3 rounded-xl font-display font-black text-xs ${
                    isCockpit
                      ? 'bg-gradient-to-r from-[#9a5514] via-[#E99B32] to-[#FFE0A0] text-[#100E09]'
                      : 'bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950'
                  }`}
                >
                  RETURN TO LOBBY
                </button>
                <button
                  onClick={exitMatchToMenu}
                  className={`py-3 rounded-xl border font-display font-bold text-xs flex items-center justify-center gap-1.5 ${
                    isCockpit
                      ? 'bg-[#1b150e] border-[#332719] hover:border-[#E99B32] text-[#FFE0A0]'
                      : 'bg-slate-900 border-slate-700 hover:border-cyan-400 text-white'
                  }`}
                >
                  <Home className="w-4 h-4" /> MAIN MENU
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};
