import React, { useEffect, useMemo, useState } from 'react';
import {
  BatteryCharging,
  Coins,
  Compass,
  Flag,
  Flame,
  Heart,
  Home,
  Pause,
  Play,
  Rocket,
  RotateCcw,
  Settings,
  Shield,
  Skull,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { getGameModeById } from '../data/gameModes';
import { ENVIRONMENT_META, PRESET_ROCKETS } from '../data/presets';
import { useGameStore } from '../store/useGameStore';
import { CockpitOverlay } from './CockpitOverlay';
import { OrbitronLogo, OrbitronWordmark } from './OrbitronLogo';
import { SettingsScreen } from './SettingsScreen';

export const GameHud: React.FC = () => {
  const hud = useGameStore((s) => s.hud);
  const playPhase = useGameStore((s) => s.playPhase);
  const setPlayPhase = useGameStore((s) => s.setPlayPhase);
  const beginActiveFlight = useGameStore((s) => s.beginActiveFlight);
  const restartMission = useGameStore((s) => s.restartMission);
  const setScreen = useGameStore((s) => s.setScreen);
  const selectedModeId = useGameStore((s) => s.selectedModeId);
  const screenFlash = useGameStore((s) => s.screenFlash);
  const activeRocketId = useGameStore((s) => s.activeRocketId);
  const savedRockets = useGameStore((s) => s.savedRockets);

  const [pauseSettingsOpen, setPauseSettingsOpen] = useState(false);
  const [warpIntro, setWarpIntro] = useState(true);

  const activeRocket = useMemo(
    () =>
      savedRockets.find((r) => r.id === activeRocketId) ||
      PRESET_ROCKETS.find((r) => r.id === activeRocketId) ||
      PRESET_ROCKETS[0],
    [savedRockets, activeRocketId]
  );

  const mode = useMemo(() => getGameModeById(selectedModeId), [selectedModeId]);
  const envMeta = ENVIRONMENT_META[mode.environment];
  const isCockpit = mode.firstPerson;

  // Short cinematic warp transition when entering briefing
  useEffect(() => {
    if (playPhase === 'briefing') {
      setWarpIntro(true);
      const t = setTimeout(() => setWarpIntro(false), 650);
      return () => clearTimeout(t);
    }
  }, [playPhase, selectedModeId]);

  // Allow Enter or Space to launch from briefing screen
  useEffect(() => {
    if (playPhase !== 'briefing' || warpIntro) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        beginActiveFlight();
      } else if (e.code === 'Escape') {
        e.preventDefault();
        setScreen('missions');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [playPhase, warpIntro, beginActiveFlight, setScreen]);

  const hpPct = Math.max(0, Math.min(100, (hud.health / hud.maxHealth) * 100));
  const shieldPct = Math.max(0, Math.min(100, (hud.shield / hud.maxShield) * 100));
  const energyPct = Math.max(0, Math.min(100, (hud.energy / hud.maxEnergy) * 100));

  return (
    <>
      {/* FIRST-PERSON COCKPIT SIMULATOR OVERLAY */}
      {mode.firstPerson && playPhase === 'active' && (
        <CockpitOverlay hud={hud} rocketName={activeRocket.name} />
      )}

      <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-4 md:p-6">
        {/* SCREEN FLASH OVERLAY */}
        {screenFlash && (
          <div
            className={`fixed inset-0 pointer-events-none transition-opacity duration-200 ${
              screenFlash === 'damage'
                ? 'bg-red-500/30'
                : screenFlash === 'shield'
                ? isCockpit
                  ? 'bg-[#E99B32]/20'
                  : 'bg-purple-500/20'
                : screenFlash === 'pickup'
                ? isCockpit
                  ? 'bg-[#FFE0A0]/15'
                  : 'bg-emerald-400/15'
                : isCockpit
                ? 'bg-[#E99B32]/25'
                : 'bg-cyan-400/25'
            }`}
          />
        )}

        {/* TOP HUD */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          {/* VITALS PANEL */}
          <div
            className={`rounded-2xl p-3.5 w-64 sm:w-72 space-y-2.5 ${
              isCockpit ? 'bg-[#100E09]/90 border border-[#332719]' : 'glass-panel'
            }`}
          >
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span
                  className={`flex items-center gap-1.5 font-semibold ${
                    isCockpit ? 'text-[#E99B32]' : 'text-emerald-300'
                  }`}
                >
                  <Heart className="w-3.5 h-3.5" /> HULL INTEGRITY
                </span>
                <span
                  className={`font-mono font-bold ${
                    isCockpit ? 'text-[#FFE0A0]' : 'text-white'
                  }`}
                >
                  {hud.health}/{hud.maxHealth}
                </span>
              </div>
              <div
                className={`h-2 rounded-full overflow-hidden ${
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
              <div className="flex items-center justify-between text-xs mb-1">
                <span
                  className={`flex items-center gap-1.5 font-semibold ${
                    isCockpit ? 'text-[#E99B32]' : 'text-purple-300'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" /> DEFLECTOR SHIELD
                </span>
                <span
                  className={`font-mono font-bold ${
                    isCockpit ? 'text-[#FFE0A0]' : 'text-white'
                  }`}
                >
                  {hud.shield}/{hud.maxShield}
                </span>
              </div>
              <div
                className={`h-2 rounded-full overflow-hidden ${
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
              <div className="flex items-center justify-between text-xs mb-1">
                <span
                  className={`flex items-center gap-1.5 font-semibold ${
                    isCockpit ? 'text-[#E99B32]' : 'text-cyan-300'
                  }`}
                >
                  <BatteryCharging className="w-3.5 h-3.5" /> THRUSTER ENERGY
                </span>
                <span
                  className={`font-mono font-bold ${
                    isCockpit ? 'text-[#FFE0A0]' : 'text-white'
                  }`}
                >
                  {hud.energy}/{hud.maxEnergy}
                </span>
              </div>
              <div
                className={`h-2 rounded-full overflow-hidden ${
                  isCockpit ? 'bg-[#1b150e] border border-[#332719]' : 'bg-slate-800'
                }`}
              >
                <div
                  className={`h-full transition-all duration-150 ${
                    isCockpit
                      ? hud.boosting
                        ? 'bg-[#FFE0A0]'
                        : 'bg-gradient-to-r from-[#9a5514] via-[#E99B32] to-[#FFE0A0]'
                      : hud.boosting
                      ? 'bg-orange-400'
                      : 'bg-cyan-400'
                  }`}
                  style={{ width: `${energyPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* MODE-SPECIFIC OBJECTIVE / BOSS / STATION / RACING STATUS */}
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
                {mode.title} — {envMeta.name.toUpperCase()}
              </div>

              {mode.id === 'space_racing' ? (
                <div
                  className={`flex items-center justify-center gap-4 text-xs mt-1 font-semibold ${
                    isCockpit ? 'text-[#b8a995]' : 'text-slate-200'
                  }`}
                >
                  <span
                    className={`flex items-center gap-1 font-display ${
                      isCockpit ? 'text-[#FFE0A0]' : 'text-amber-300'
                    }`}
                  >
                    <Flag className="w-3.5 h-3.5" /> POS {hud.racePosition}/{hud.raceTotalRacers}
                  </span>
                  <span>
                    GATE {hud.objectiveProgress}/{hud.objectiveTarget}
                  </span>
                  <span className={`font-mono ${isCockpit ? 'text-[#E99B32]' : 'text-cyan-300'}`}>
                    {hud.speedKms} km/s
                  </span>
                  <span className={`font-mono ${isCockpit ? 'text-[#9a8b77]' : 'text-slate-400'}`}>
                    {hud.raceTime.toFixed(1)}s
                  </span>
                </div>
              ) : mode.id === 'planet_explorer' ? (
                <div
                  className={`flex items-center justify-center gap-4 text-xs mt-1 font-semibold ${
                    isCockpit ? 'text-[#b8a995]' : 'text-slate-200'
                  }`}
                >
                  <span
                    className={`flex items-center gap-1 ${
                      isCockpit ? 'text-[#FFE0A0]' : 'text-emerald-300'
                    }`}
                  >
                    <Compass className="w-3.5 h-3.5" /> Locations {hud.locationsDiscovered}/{hud.locationsTotal}
                  </span>
                  <span
                    className={`flex items-center gap-1 ${
                      isCockpit ? 'text-[#E99B32]' : 'text-cyan-300'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Crystals {hud.objectiveProgress}/{hud.objectiveTarget}
                  </span>
                </div>
              ) : mode.id === 'asteroid_survival' ? (
                <div className="mt-1 space-y-1">
                  <div
                    className={`text-xs font-bold ${
                      isCockpit ? 'text-[#FFE0A0]' : 'text-orange-300'
                    }`}
                  >
                    SURVIVE: {hud.objectiveProgress}s / {hud.objectiveTarget}s
                  </div>
                  <div
                    className={`h-1.5 w-48 mx-auto rounded-full overflow-hidden ${
                      isCockpit ? 'bg-[#1b150e] border border-[#332719]' : 'bg-slate-800'
                    }`}
                  >
                    <div
                      className={`h-full transition-all ${
                        isCockpit
                          ? 'bg-gradient-to-r from-[#9a5514] via-[#E99B32] to-[#FFE0A0]'
                          : 'bg-gradient-to-r from-orange-500 to-amber-300'
                      }`}
                      style={{ width: `${(hud.objectiveProgress / hud.objectiveTarget) * 100}%` }}
                    />
                  </div>
                </div>
              ) : mode.id === 'nebula_adventure' || mode.id === 'cockpit_simulator' ? (
                <div
                  className={`text-xs mt-0.5 font-semibold ${
                    isCockpit ? 'text-[#FFE0A0]' : 'text-purple-200'
                  }`}
                >
                  {hud.objectiveLabel}: {hud.objectiveProgress} / {hud.objectiveTarget}
                </div>
              ) : (
                <div className={`text-xs mt-0.5 ${isCockpit ? 'text-[#b8a995]' : 'text-slate-300'}`}>
                  Wave {Math.min(hud.waveIndex + 1, hud.totalWaves)}/{hud.totalWaves} — {hud.waveLabel}
                </div>
              )}
            </div>

            {mode.defendStation && (
              <div
                className={`rounded-xl px-4 py-2 w-64 ${
                  isCockpit ? 'bg-[#100E09]/90 border border-[#332719]' : 'glass-panel'
                }`}
              >
                <div
                  className={`flex justify-between text-xs font-semibold mb-1 ${
                    isCockpit ? 'text-[#E99B32]' : 'text-sky-300'
                  }`}
                >
                  <span>AEGIS STATION INTEGRITY</span>
                  <span className={isCockpit ? 'text-[#FFE0A0]' : ''}>{hud.stationHealth}%</span>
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
                    style={{ width: `${(hud.stationHealth / hud.stationMaxHealth) * 100}%` }}
                  />
                </div>
              </div>
            )}

            {hud.bossName && (
              <div
                className={`rounded-xl px-4 py-2.5 w-80 ${
                  isCockpit
                    ? 'bg-[#100E09]/90 border border-[#E99B32]/70'
                    : 'glass-panel border-red-500/50'
                }`}
              >
                <div
                  className={`flex items-center justify-between text-xs font-display font-bold mb-1 ${
                    isCockpit ? 'text-[#FFE0A0]' : 'text-red-400'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <Skull className={`w-4 h-4 ${isCockpit ? 'text-[#E99B32]' : ''}`} />{' '}
                    {hud.bossName} (PHASE {hud.bossPhase})
                  </span>
                  <span>
                    {hud.bossHealth}/{hud.bossMaxHealth}
                  </span>
                </div>
                <div
                  className={`h-2.5 rounded-full overflow-hidden ${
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
                      width: `${hud.bossMaxHealth > 0 ? (hud.bossHealth / hud.bossMaxHealth) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* SCORE, COINS & PAUSE */}
          <div className="flex items-start gap-2.5">
            <div
              className={`rounded-2xl px-4 py-3 text-right space-y-1 ${
                isCockpit ? 'bg-[#100E09]/90 border border-[#332719]' : 'glass-panel'
              }`}
            >
              <div
                className={`text-[11px] font-display tracking-widest ${
                  isCockpit ? 'text-[#9a8b77]' : 'text-slate-400'
                }`}
              >
                SCORE
              </div>
              <div
                className={`font-display text-2xl font-black ${
                  isCockpit ? 'text-[#FFE0A0]' : 'text-white neon-text-blue'
                }`}
              >
                {hud.score.toLocaleString()}
              </div>
              <div
                className={`flex items-center justify-end gap-1.5 text-xs font-bold ${
                  isCockpit ? 'text-[#E99B32]' : 'text-amber-300'
                }`}
              >
                <Coins className="w-3.5 h-3.5" /> +{hud.sessionCoins} Credits
              </div>
            </div>

            {playPhase !== 'briefing' && (
              <button
                onClick={() => setPlayPhase(playPhase === 'active' ? 'paused' : 'active')}
                className={`pointer-events-auto p-3 rounded-xl transition ${
                  isCockpit
                    ? 'bg-[#100E09]/90 border border-[#332719] text-[#E99B32] hover:text-[#FFE0A0] hover:border-[#E99B32]'
                    : 'glass-panel text-cyan-300 hover:text-white hover:border-cyan-400'
                }`}
                title="Pause (ESC)"
              >
                <Pause className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* CENTER WAVE / MODE BANNER */}
        {hud.bannerText && playPhase === 'active' && (
          <div
            className={`my-auto self-center px-8 py-3 rounded-2xl text-center animate-pulse ${
              isCockpit
                ? 'bg-[#100E09]/90 border border-[#E99B32]/60'
                : 'glass-panel border-cyan-400/50'
            }`}
          >
            <div
              className={`font-display text-lg md:text-2xl font-black tracking-widest ${
                isCockpit ? 'text-[#FFE0A0]' : 'text-cyan-300 neon-text-blue'
              }`}
            >
              {hud.bannerText}
            </div>
          </div>
        )}

        {/* BOTTOM WEAPON & BOOST BAR (hidden in Cockpit Simulator to avoid overlapping radar) */}
        {!mode.firstPerson && (
          <div className="flex items-end justify-between gap-4">
            <div className="glass-panel rounded-xl px-4 py-2.5 flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-cyan-400" />
                <div>
                  <div className="text-[10px] text-slate-400 uppercase tracking-wider">Weapon</div>
                  <div className="font-display text-xs font-bold text-white uppercase">
                    {activeRocket.weaponType.replace('_', ' ')}
                  </div>
                </div>
              </div>
              {hud.overdriveTime > 0 && (
                <span className="px-2.5 py-1 rounded-md bg-orange-500/25 border border-orange-400 text-orange-300 font-display text-xs font-bold animate-pulse">
                  OVERDRIVE {hud.overdriveTime.toFixed(1)}s
                </span>
              )}
              {hud.boosting && (
                <span className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-cyan-500/25 border border-cyan-400 text-cyan-300 font-display text-xs font-bold">
                  <Flame className="w-3.5 h-3.5" /> BOOST
                </span>
              )}
            </div>

            <div className="hidden sm:block text-xs text-slate-400 glass-panel rounded-xl px-3.5 py-2">
              {mode.controlsHint} • ESC: Pause
            </div>
          </div>
        )}

        {/* CINEMATIC TRANSITION + MISSION BRIEFING OVERLAY */}
        {playPhase === 'briefing' && (
          <div
            className={`pointer-events-auto fixed inset-0 z-40 backdrop-blur-md flex items-center justify-center p-4 ${
              isCockpit ? 'bg-[#100E09]/80' : 'bg-slate-950/75'
            }`}
          >
            {warpIntro ? (
              <div className="flex flex-col items-center text-center space-y-3 animate-pulse">
                <OrbitronLogo size="lg" />
                <div
                  className={`font-display text-xs tracking-[0.35em] ${
                    isCockpit ? 'text-[#E99B32]' : 'text-[#2789D8]'
                  }`}
                >
                  <OrbitronWordmark /> // ENGAGING HYPERDRIVE
                </div>
                <div
                  className={`font-display text-3xl md:text-5xl font-bold ${
                    isCockpit ? 'text-[#FFE0A0]' : 'text-[#F6F8FC] neon-text-blue'
                  }`}
                >
                  {mode.title}
                </div>
                <div className={`text-xs ${isCockpit ? 'text-[#b8a995]' : 'text-[#9FB0C7]'}`}>
                  Loading {envMeta.name} • Spawning {activeRocket.name}
                </div>
              </div>
            ) : (
              <div
                className={`rounded-2xl p-6 md:p-8 w-full max-w-lg space-y-5 ${
                  isCockpit
                    ? 'bg-[#100E09]/90 border border-[#332719]'
                    : 'glass-panel border-cyan-400/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-display text-xs tracking-widest px-3 py-1 rounded-md border ${
                      isCockpit
                        ? 'bg-[#E99B32]/15 border-[#E99B32]/50 text-[#FFE0A0]'
                        : 'bg-cyan-500/20 border-cyan-400/50 text-cyan-300'
                    }`}
                  >
                    MISSION BRIEFING
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      isCockpit ? 'text-[#b8a995]' : 'text-purple-300'
                    }`}
                  >
                    {envMeta.name} • {mode.difficulty}
                  </span>
                </div>

                <div>
                  <h2
                    className={`font-display text-2xl md:text-3xl font-black ${
                      isCockpit ? 'text-[#FFE0A0]' : 'text-white neon-text-blue'
                    }`}
                  >
                    {mode.title}
                  </h2>
                  <p className={`text-sm mt-1.5 ${isCockpit ? 'text-[#b8a995]' : 'text-slate-300'}`}>
                    {mode.description}
                  </p>
                </div>

                <div
                  className={`rounded-xl p-4 border space-y-2 ${
                    isCockpit
                      ? 'bg-[#1b150e] border-[#332719]'
                      : 'bg-slate-900/75 border-slate-800'
                  }`}
                >
                  <div
                    className={`font-display text-xs tracking-wider ${
                      isCockpit ? 'text-[#E99B32]' : 'text-cyan-400'
                    }`}
                  >
                    PRIMARY OBJECTIVES
                  </div>
                  {mode.objectives.map((obj, i) => (
                    <div
                      key={i}
                      className={`text-xs flex items-center gap-2 ${
                        isCockpit ? 'text-[#FFE0A0]' : 'text-slate-200'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          isCockpit ? 'bg-[#E99B32]' : 'bg-cyan-400'
                        }`}
                      />
                      {obj}
                    </div>
                  ))}
                </div>

                <div
                  className={`flex items-center justify-between text-xs px-3.5 py-2.5 rounded-xl border ${
                    isCockpit
                      ? 'bg-[#1b150e] border-[#332719]'
                      : 'bg-slate-900/60 border-slate-800'
                  }`}
                >
                  <span
                    className={`flex items-center gap-2 ${
                      isCockpit ? 'text-[#b8a995]' : 'text-slate-300'
                    }`}
                  >
                    <Rocket className={`w-4 h-4 ${isCockpit ? 'text-[#E99B32]' : 'text-cyan-400'}`} />
                    Craft:{' '}
                    <strong className={isCockpit ? 'text-[#FFE0A0]' : 'text-white'}>
                      {activeRocket.name}
                    </strong>
                  </span>
                  <span className={`font-bold ${isCockpit ? 'text-[#E99B32]' : 'text-amber-300'}`}>
                    Reward: +{mode.rewardCoins} Credits
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <button
                    onClick={beginActiveFlight}
                    className={`flex-1 flex items-center justify-center gap-2 py-3.5 rounded-xl font-display font-black text-sm transition ${
                      isCockpit
                        ? 'bg-gradient-to-r from-[#9a5514] via-[#E99B32] to-[#FFE0A0] hover:brightness-110 text-[#100E09] shadow-[0_0_24px_rgba(233,155,50,0.4)]'
                        : 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 shadow-[0_0_24px_rgba(0,240,255,0.45)]'
                    }`}
                  >
                    <Play className="w-4 h-4 fill-current" /> LAUNCH MISSION
                  </button>
                  <button
                    onClick={() => setScreen('missions')}
                    className={`px-4 py-3.5 rounded-xl border font-display font-bold text-xs transition ${
                      isCockpit
                        ? 'bg-[#1b150e] border-[#332719] hover:border-[#E99B32] text-[#FFE0A0]'
                        : 'bg-slate-900 border-slate-700 hover:border-purple-400 text-slate-200'
                    }`}
                  >
                    CHANGE MODE
                  </button>
                  <button
                    onClick={() => setScreen('menu')}
                    className={`px-4 py-3.5 rounded-xl border font-display font-bold text-xs transition ${
                      isCockpit
                        ? 'bg-[#1b150e] border-[#332719] hover:border-[#E99B32] text-[#b8a995]'
                        : 'bg-slate-900 border-slate-700 hover:border-cyan-400 text-slate-300'
                    }`}
                  >
                    MENU
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* PAUSE MODAL */}
        {playPhase === 'paused' && (
          <div
            className={`pointer-events-auto fixed inset-0 z-40 backdrop-blur-md flex items-center justify-center p-4 ${
              isCockpit ? 'bg-[#100E09]/85' : 'bg-slate-950/80'
            }`}
          >
            {pauseSettingsOpen ? (
              <div
                className={`w-full max-w-3xl h-[80vh] rounded-2xl overflow-hidden border shadow-2xl ${
                  isCockpit ? 'border-[#332719]' : 'border-cyan-500/30'
                }`}
              >
                <SettingsScreen onBack={() => setPauseSettingsOpen(false)} />
              </div>
            ) : (
              <div
                className={`rounded-2xl p-7 w-full max-w-sm text-center space-y-4 ${
                  isCockpit ? 'bg-[#100E09]/95 border border-[#332719]' : 'glass-panel'
                }`}
              >
                <h2
                  className={`font-display text-2xl font-black tracking-wider ${
                    isCockpit ? 'text-[#FFE0A0]' : 'text-cyan-400 neon-text-blue'
                  }`}
                >
                  MISSION PAUSED
                </h2>
                <p className={`text-xs ${isCockpit ? 'text-[#9a8b77]' : 'text-slate-400'}`}>
                  {mode.title} — {mode.subtitle}
                </p>

                <div className="space-y-2.5 pt-2">
                  <button
                    onClick={() => {
                      setPauseSettingsOpen(false);
                      setPlayPhase('active');
                    }}
                    className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-display font-bold text-sm ${
                      isCockpit
                        ? 'bg-gradient-to-r from-[#9a5514] via-[#E99B32] to-[#FFE0A0] text-[#100E09]'
                        : 'bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950'
                    }`}
                  >
                    <Play className="w-4 h-4 fill-current" /> RESUME
                  </button>
                  <button
                    onClick={restartMission}
                    className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl border font-display font-bold text-sm transition ${
                      isCockpit
                        ? 'bg-[#1b150e] border-[#332719] hover:border-[#E99B32] text-[#FFE0A0]'
                        : 'bg-slate-900 border-slate-700 hover:border-cyan-400 text-white'
                    }`}
                  >
                    <RotateCcw className="w-4 h-4" /> RESTART MODE
                  </button>
                  <button
                    onClick={() => setPauseSettingsOpen(true)}
                    className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl border font-display font-bold text-sm transition ${
                      isCockpit
                        ? 'bg-[#1b150e] border-[#332719] hover:border-[#E99B32] text-[#FFE0A0]'
                        : 'bg-slate-900 border-slate-700 hover:border-purple-400 text-white'
                    }`}
                  >
                    <Settings className="w-4 h-4" /> SETTINGS
                  </button>
                  <button
                    onClick={() => setScreen('missions')}
                    className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl border font-display font-bold text-sm transition ${
                      isCockpit
                        ? 'bg-[#1b150e] border-[#E99B32]/40 hover:border-[#E99B32] text-[#E99B32]'
                        : 'bg-purple-950/60 border-purple-500/40 hover:bg-purple-900/50 text-purple-200'
                    }`}
                  >
                    <Compass className="w-4 h-4" /> SELECT MISSION
                  </button>
                  <button
                    onClick={() => setScreen('menu')}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-red-950/60 border border-red-500/40 hover:bg-red-900/50 text-red-200 font-display font-bold text-sm transition"
                  >
                    <Home className="w-4 h-4" /> MAIN MENU
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* VICTORY MODAL */}
        {playPhase === 'victory' && (
          <div
            className={`pointer-events-auto fixed inset-0 z-40 backdrop-blur-md flex items-center justify-center p-4 ${
              isCockpit ? 'bg-[#100E09]/85' : 'bg-slate-950/80'
            }`}
          >
            <div
              className={`rounded-2xl p-7 w-full max-w-md text-center space-y-5 ${
                isCockpit
                  ? 'bg-[#100E09]/95 border border-[#E99B32]/60'
                  : 'glass-panel border-emerald-400/40'
              }`}
            >
              <div
                className={`w-14 h-14 mx-auto rounded-2xl border flex items-center justify-center ${
                  isCockpit
                    ? 'bg-[#E99B32]/20 border-[#E99B32] text-[#FFE0A0]'
                    : 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                }`}
              >
                <Trophy className="w-7 h-7" />
              </div>
              <div>
                <h2
                  className={`font-display text-2xl font-black ${
                    isCockpit ? 'text-[#FFE0A0]' : 'text-emerald-300'
                  }`}
                >
                  MISSION COMPLETE!
                </h2>
                <p className={`text-sm mt-1 ${isCockpit ? 'text-[#b8a995]' : 'text-slate-300'}`}>
                  {mode.title} — {mode.subtitle} cleared
                </p>
                {mode.id === 'space_racing' && (
                  <p
                    className={`text-xs font-bold mt-1 ${
                      isCockpit ? 'text-[#E99B32]' : 'text-amber-300'
                    }`}
                  >
                    Finished in Position #{hud.racePosition} ({hud.raceTime.toFixed(1)}s)
                  </p>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div
                  className={`rounded-xl p-3 border ${
                    isCockpit
                      ? 'bg-[#1b150e] border-[#332719]'
                      : 'bg-slate-900/80 border-slate-800'
                  }`}
                >
                  <div className={`text-[11px] ${isCockpit ? 'text-[#9a8b77]' : 'text-slate-400'}`}>
                    FINAL SCORE
                  </div>
                  <div
                    className={`font-display text-lg font-bold ${
                      isCockpit ? 'text-[#FFE0A0]' : 'text-white'
                    }`}
                  >
                    {hud.score}
                  </div>
                </div>
                <div
                  className={`rounded-xl p-3 border ${
                    isCockpit
                      ? 'bg-[#1b150e] border-[#332719]'
                      : 'bg-slate-900/80 border-slate-800'
                  }`}
                >
                  <div className={`text-[11px] ${isCockpit ? 'text-[#9a8b77]' : 'text-slate-400'}`}>
                    ENEMIES
                  </div>
                  <div
                    className={`font-display text-lg font-bold ${
                      isCockpit ? 'text-[#E99B32]' : 'text-cyan-300'
                    }`}
                  >
                    {hud.enemiesDestroyed}
                  </div>
                </div>
                <div
                  className={`rounded-xl p-3 border ${
                    isCockpit
                      ? 'bg-[#1b150e] border-[#332719]'
                      : 'bg-slate-900/80 border-slate-800'
                  }`}
                >
                  <div className={`text-[11px] ${isCockpit ? 'text-[#9a8b77]' : 'text-slate-400'}`}>
                    REWARD
                  </div>
                  <div
                    className={`font-display text-lg font-bold ${
                      isCockpit ? 'text-[#FFE0A0]' : 'text-amber-300'
                    }`}
                  >
                    +{hud.sessionCoins + mode.rewardCoins}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2.5">
                <button
                  onClick={() => setScreen('missions')}
                  className={`w-full py-3 rounded-xl font-display font-bold text-sm ${
                    isCockpit
                      ? 'bg-gradient-to-r from-[#9a5514] via-[#E99B32] to-[#FFE0A0] text-[#100E09]'
                      : 'bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950'
                  }`}
                >
                  SELECT ANOTHER MODE
                </button>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    onClick={restartMission}
                    className={`py-2.5 rounded-xl border font-display font-bold text-xs ${
                      isCockpit
                        ? 'bg-[#1b150e] border-[#332719] hover:border-[#E99B32] text-[#FFE0A0]'
                        : 'bg-slate-900 border-slate-700 hover:border-cyan-400 text-white'
                    }`}
                  >
                    REPLAY
                  </button>
                  <button
                    onClick={() => setScreen('menu')}
                    className={`py-2.5 rounded-xl border font-display font-bold text-xs ${
                      isCockpit
                        ? 'bg-[#1b150e] border-[#332719] hover:border-[#E99B32] text-[#FFE0A0]'
                        : 'bg-slate-900 border-slate-700 hover:border-cyan-400 text-white'
                    }`}
                  >
                    MAIN MENU
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* GAME OVER MODAL */}
        {playPhase === 'gameover' && (
          <div
            className={`pointer-events-auto fixed inset-0 z-40 backdrop-blur-md flex items-center justify-center p-4 ${
              isCockpit ? 'bg-[#100E09]/85' : 'bg-slate-950/85'
            }`}
          >
            <div
              className={`rounded-2xl p-7 w-full max-w-md text-center space-y-5 ${
                isCockpit
                  ? 'bg-[#100E09]/95 border border-red-500/50'
                  : 'glass-panel border-red-500/40'
              }`}
            >
              <div className="w-14 h-14 mx-auto rounded-2xl bg-red-500/20 border border-red-400 flex items-center justify-center text-red-400">
                <Skull className="w-7 h-7" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-black text-red-400">MISSION FAILED</h2>
                <p className={`text-sm mt-1 ${isCockpit ? 'text-[#b8a995]' : 'text-slate-300'}`}>
                  {mode.defendStation && hud.stationHealth <= 0
                    ? 'Aegis Orbital Station was overwhelmed.'
                    : 'Your spacecraft hull integrity reached zero.'}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div
                  className={`rounded-xl p-3 border ${
                    isCockpit
                      ? 'bg-[#1b150e] border-[#332719]'
                      : 'bg-slate-900/80 border-slate-800'
                  }`}
                >
                  <div className={`text-[11px] ${isCockpit ? 'text-[#9a8b77]' : 'text-slate-400'}`}>
                    FINAL SCORE
                  </div>
                  <div
                    className={`font-display text-lg font-bold ${
                      isCockpit ? 'text-[#FFE0A0]' : 'text-white'
                    }`}
                  >
                    {hud.score}
                  </div>
                </div>
                <div
                  className={`rounded-xl p-3 border ${
                    isCockpit
                      ? 'bg-[#1b150e] border-[#332719]'
                      : 'bg-slate-900/80 border-slate-800'
                  }`}
                >
                  <div className={`text-[11px] ${isCockpit ? 'text-[#9a8b77]' : 'text-slate-400'}`}>
                    ENEMIES
                  </div>
                  <div
                    className={`font-display text-lg font-bold ${
                      isCockpit ? 'text-[#E99B32]' : 'text-cyan-300'
                    }`}
                  >
                    {hud.enemiesDestroyed}
                  </div>
                </div>
                <div
                  className={`rounded-xl p-3 border ${
                    isCockpit
                      ? 'bg-[#1b150e] border-[#332719]'
                      : 'bg-slate-900/80 border-slate-800'
                  }`}
                >
                  <div className={`text-[11px] ${isCockpit ? 'text-[#9a8b77]' : 'text-slate-400'}`}>
                    CREDITS
                  </div>
                  <div
                    className={`font-display text-lg font-bold ${
                      isCockpit ? 'text-[#FFE0A0]' : 'text-amber-300'
                    }`}
                  >
                    +{hud.sessionCoins}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={restartMission}
                  className="py-3 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 text-white font-display font-bold text-xs"
                >
                  RETRY
                </button>
                <button
                  onClick={() => setScreen('missions')}
                  className={`py-3 rounded-xl border font-display font-bold text-xs ${
                    isCockpit
                      ? 'bg-[#1b150e] border-[#332719] hover:border-[#E99B32] text-[#FFE0A0]'
                      : 'bg-slate-900 border-slate-700 hover:border-purple-400 text-white'
                  }`}
                >
                  MODES
                </button>
                <button
                  onClick={() => setScreen('menu')}
                  className={`py-3 rounded-xl border font-display font-bold text-xs ${
                    isCockpit
                      ? 'bg-[#1b150e] border-[#332719] hover:border-[#E99B32] text-[#FFE0A0]'
                      : 'bg-slate-900 border-slate-700 hover:border-cyan-400 text-white'
                  }`}
                >
                  MENU
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};
