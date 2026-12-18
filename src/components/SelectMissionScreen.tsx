import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Coins,
  Compass,
  Crosshair,
  Flag,
  Flame,
  Play,
  Rocket,
  ShieldAlert,
  Skull,
  Sparkles,
  Swords,
} from 'lucide-react';
import { GAME_MODES } from '../data/gameModes';
import { ENVIRONMENT_META } from '../data/presets';
import { useGameStore } from '../store/useGameStore';
import { GameModeId } from '../types/game';

const MODE_ICONS: Record<GameModeId, React.ReactNode> = {
  galaxy_war: <Swords className="w-4 h-4" />,
  asteroid_survival: <Flame className="w-4 h-4" />,
  planet_explorer: <Compass className="w-4 h-4" />,
  nebula_adventure: <Sparkles className="w-4 h-4" />,
  boss_battle: <Skull className="w-4 h-4" />,
  space_station_defence: <ShieldAlert className="w-4 h-4" />,
  cockpit_simulator: <Crosshair className="w-4 h-4" />,
  space_racing: <Flag className="w-4 h-4" />,
};

const DIFFICULTY_STYLES: Record<string, string> = {
  Cadet: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
  Pilot: 'bg-sky-500/20 text-sky-300 border-sky-400/40',
  Veteran: 'bg-purple-500/20 text-purple-300 border-purple-400/40',
  Commander: 'bg-orange-500/20 text-orange-300 border-orange-400/40',
  Ace: 'bg-red-500/20 text-red-300 border-red-400/40',
};

const ModePreviewArtwork: React.FC<{ modeId: GameModeId; accent: string; secondary: string }> = ({
  modeId,
  accent,
  secondary,
}) => {
  return (
    <div className="relative w-full h-36 overflow-hidden rounded-t-2xl bg-[#040714]">
      {/* Cosmic Radial Gradient Backdrop */}
      <div
        className="absolute inset-0 opacity-75 transition-transform duration-700 group-hover:scale-110"
        style={{
          background: `radial-gradient(circle at 75% 28%, ${accent}44, transparent 58%), radial-gradient(circle at 20% 80%, ${secondary}38, transparent 55%), linear-gradient(180deg, #060b1f 0%, #030510 100%)`,
        }}
      />

      {/* Animated SVG Mode Preview Artwork */}
      <svg
        viewBox="0 0 320 144"
        className="absolute inset-0 w-full h-full transition-transform duration-700 group-hover:scale-105"
        preserveAspectRatio="xMidYMid slice"
      >
        {/* Star Dust */}
        <g opacity="0.7">
          <circle cx="28" cy="24" r="1.2" fill="#fff" />
          <circle cx="74" cy="48" r="1" fill="#bae6fd" />
          <circle cx="132" cy="18" r="1.4" fill="#fff" />
          <circle cx="195" cy="36" r="1.1" fill="#e9d5ff" />
          <circle cx="278" cy="22" r="1.3" fill="#fff" />
          <circle cx="298" cy="84" r="1" fill="#bae6fd" />
          <circle cx="52" cy="108" r="1.2" fill="#fff" />
          <circle cx="168" cy="118" r="1" fill="#fde68a" />
        </g>

        {modeId === 'galaxy_war' && (
          <g>
            {/* Fleet Formation & Laser Bolts */}
            <polygon points="220,38 242,48 220,58 226,48" fill="#ef4444" opacity="0.9" />
            <polygon points="256,56 276,65 256,74 261,65" fill="#a855f7" opacity="0.85" />
            <polygon points="236,78 260,90 236,102 242,90" fill="#ef4444" opacity="0.9" />
            <line x1="78" y1="74" x2="205" y2="50" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
            <line x1="88" y1="84" x2="225" y2="88" stroke={accent} strokeWidth="2" strokeLinecap="round" opacity="0.8" />
            <polygon points="48,72 86,80 48,88 56,80" fill="#e2e8f0" />
          </g>
        )}

        {modeId === 'asteroid_survival' && (
          <g>
            {/* Tumbling Asteroid Belt + Meteor Streaks */}
            <line x1="270" y1="16" x2="185" y2="54" stroke="#ff7b00" strokeWidth="3" opacity="0.65" />
            <circle cx="184" cy="54" r="11" fill="#7c2d12" stroke="#ff6b00" strokeWidth="2" />
            <polygon points="235,84 256,76 268,94 254,114 230,106" fill="#78716c" stroke="#a8a29e" strokeWidth="1.5" />
            <polygon points="118,32 136,24 146,42 132,56 112,48" fill="#57534e" stroke="#a8a29e" strokeWidth="1.2" />
            <polygon points="74,82 94,76 102,94 86,104 68,96" fill="#78716c" />
            <polygon points="34,96 64,102 34,112 42,102" fill="#38bdf8" />
          </g>
        )}

        {modeId === 'planet_explorer' && (
          <g>
            {/* Ringed Alien Planet + Warp Survey Beacon + Crystals */}
            <circle cx="238" cy="64" r="38" fill="#065f46" stroke="#34d399" strokeWidth="1.5" />
            <ellipse cx="238" cy="66" rx="64" ry="15" fill="none" stroke="#5eead4" strokeWidth="3" opacity="0.6" transform="rotate(-14 238 66)" />
            <circle cx="118" cy="74" r="22" fill="none" stroke="#10b981" strokeWidth="2.5" strokeDasharray="6 4" />
            <polygon points="154,92 162,80 170,92 162,104" fill="#34d399" />
            <polygon points="62,78 92,84 62,92 68,84" fill="#e2e8f0" />
          </g>
        )}

        {modeId === 'nebula_adventure' && (
          <g>
            {/* Glowing Nebula Clouds + Energy Cores + Barrier */}
            <circle cx="195" cy="56" r="46" fill="#a855f7" opacity="0.22" />
            <circle cx="245" cy="84" r="40" fill="#ec4899" opacity="0.2" />
            <rect x="192" y="34" width="6" height="76" rx="3" fill="#00f0ff" opacity="0.7" />
            <polygon points="122,64 134,50 146,64 134,78" fill="#c084fc" stroke="#f5d0fe" strokeWidth="1.5" />
            <polygon points="248,46 258,34 268,46 258,58" fill="#38bdf8" />
            <polygon points="56,74 90,82 56,90 64,82" fill="#e2e8f0" />
          </g>
        )}

        {modeId === 'boss_battle' && (
          <g>
            {/* Colossal Leviathan Boss Silhouette + Reactor + Shield Halo */}
            <ellipse cx="222" cy="70" rx="54" ry="20" fill="none" stroke="#a855f7" strokeWidth="2" opacity="0.65" />
            <polygon points="172,70 218,38 286,44 298,70 286,96 218,102" fill="#1e293b" stroke="#ef4444" strokeWidth="2" />
            <circle cx="204" cy="70" r="11" fill="#ff3b00" />
            <line x1="194" y1="70" x2="108" y2="50" stroke="#ff6b00" strokeWidth="2" opacity="0.85" />
            <line x1="194" y1="70" x2="108" y2="90" stroke="#a855f7" strokeWidth="2" opacity="0.85" />
            <polygon points="48,72 82,78 48,84 55,78" fill="#e2e8f0" />
          </g>
        )}

        {modeId === 'space_station_defence' && (
          <g>
            {/* Aegis Orbital Station Ring + Defensive Dome */}
            <circle cx="88" cy="74" r="46" fill="none" stroke="#00f0ff" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.55" />
            <circle cx="88" cy="74" r="28" fill="none" stroke="#cbd5e1" strokeWidth="5" />
            <circle cx="88" cy="74" r="28" fill="none" stroke="#00f0ff" strokeWidth="1.5" />
            <rect x="82" y="34" width="12" height="80" rx="2" fill="#94a3b8" />
            <rect x="44" y="68" width="88" height="12" rx="2" fill="#1d4ed8" opacity="0.85" />
            <polygon points="244,44 268,54 244,64" fill="#ef4444" />
            <polygon points="224,90 250,100 224,110" fill="#a855f7" />
          </g>
        )}

        {modeId === 'cockpit_simulator' && (
          <g>
            {/* First-person Cockpit Visor Frame + Tactical Radar & Reticle */}
            <path d="M0,144 L44,24 L112,8 L208,8 L276,24 L320,144" fill="none" stroke="#1e293b" strokeWidth="6" />
            <circle cx="160" cy="68" r="26" fill="none" stroke="#22d3ee" strokeWidth="1.5" opacity="0.75" />
            <line x1="126" y1="68" x2="146" y2="68" stroke="#22d3ee" strokeWidth="1.5" />
            <line x1="174" y1="68" x2="194" y2="68" stroke="#22d3ee" strokeWidth="1.5" />
            <line x1="160" y1="36" x2="160" y2="52" stroke="#22d3ee" strokeWidth="1.5" />
            <circle cx="66" cy="112" r="20" fill="#041224" stroke="#22d3ee" strokeWidth="1.5" />
            <circle cx="72" cy="105" r="2.5" fill="#ef4444" />
            <circle cx="58" cy="116" r="2" fill="#facc15" />
            <rect x="224" y="98" width="64" height="28" rx="4" fill="#041224" stroke="#a855f7" strokeWidth="1.5" />
          </g>
        )}

        {modeId === 'space_racing' && (
          <g>
            {/* Perspective Space Track Lanes + Holographic Gates + Rival Racers */}
            <line x1="30" y1="144" x2="152" y2="34" stroke={secondary} strokeWidth="2" opacity="0.45" />
            <line x1="290" y1="144" x2="168" y2="34" stroke={secondary} strokeWidth="2" opacity="0.45" />
            <ellipse cx="160" cy="64" rx="46" ry="22" fill="none" stroke="#facc15" strokeWidth="3" />
            <ellipse cx="160" cy="48" rx="28" ry="13" fill="none" stroke="#00f0ff" strokeWidth="2" opacity="0.7" />
            <polygon points="108,108 130,96 122,118" fill="#ef4444" />
            <polygon points="196,102 216,114 192,118" fill="#a855f7" />
            <polygon points="152,126 160,96 168,126" fill="#e2e8f0" />
          </g>
        )}
      </svg>

      {/* Subtle Scanline Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#070b1a] via-transparent to-transparent pointer-events-none" />

      {/* Top Environment & Reward Badges */}
      <div className="relative z-10 flex items-center justify-between p-3">
        <span className="text-[10px] font-display font-bold tracking-wider px-2.5 py-1 rounded-md bg-slate-950/80 border border-slate-700/80 text-slate-200 uppercase">
          {ENVIRONMENT_META[
            GAME_MODES.find((m) => m.id === modeId)?.environment || 'deep_space'
          ].name}
        </span>
        <span
          className="flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-md bg-slate-950/80 border"
          style={{ borderColor: `${accent}66`, color: accent }}
        >
          {MODE_ICONS[modeId]}
        </span>
      </div>
    </div>
  );
};

export const SelectMissionScreen: React.FC = () => {
  const coins = useGameStore((s) => s.coins);
  const completedModeIds = useGameStore((s) => s.completedModeIds);
  const selectedModeId = useGameStore((s) => s.selectedModeId);
  const startGameMode = useGameStore((s) => s.startGameMode);
  const setScreen = useGameStore((s) => s.setScreen);
  const activeRocketId = useGameStore((s) => s.activeRocketId);
  const savedRockets = useGameStore((s) => s.savedRockets);
  const getActiveRocket = useGameStore((s) => s.getActiveRocket);

  const [hoveredId, setHoveredId] = useState<GameModeId | null>(null);
  const activeRocket = React.useMemo(
    () => getActiveRocket(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeRocketId, savedRockets, getActiveRocket]
  );

  return (
    <div className="w-full h-full flex flex-col bg-[#040610] overflow-hidden">
      {/* HEADER */}
      <header className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-cyan-500/20 bg-slate-950/85 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setScreen('menu')}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-cyan-400 text-slate-200 text-sm transition"
          >
            <ArrowLeft className="w-4 h-4" /> Main Menu
          </button>
          <div>
            <h1 className="inline-block w-fit font-display text-xl md:text-2xl font-black tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-white to-purple-400 [filter:drop-shadow(0_0_12px_rgba(0,240,255,0.5))] pr-1">
              SELECT YOUR MISSION
            </h1>
            <p className="text-xs text-slate-400">
              8 distinct space operations — each loads its own 3D environment, objectives & rules
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg glass-panel text-xs text-slate-300">
            <Rocket className="w-3.5 h-3.5 text-cyan-400" />
            Craft: <span className="text-white font-bold">{activeRocket.name}</span>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg glass-panel text-xs font-bold text-amber-300">
            <Coins className="w-3.5 h-3.5" /> {coins.toLocaleString()}
          </div>
          <div className="px-3 py-1.5 rounded-lg glass-panel text-xs font-bold text-cyan-300">
            Cleared: {completedModeIds.length} / {GAME_MODES.length}
          </div>
        </div>
      </header>

      {/* 8 GAME MODE CARDS GRID */}
      <div className="flex-1 overflow-y-auto p-5 md:p-6 custom-scrollbar">
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {GAME_MODES.map((mode) => {
            const completed = completedModeIds.includes(mode.id);
            const isSelected = selectedModeId === mode.id;
            const isHovered = hoveredId === mode.id;

            return (
              <div
                key={mode.id}
                onMouseEnter={() => setHoveredId(mode.id)}
                onMouseLeave={() => setHoveredId(null)}
                className={`group relative rounded-2xl flex flex-col justify-between bg-[#070b1a]/95 border transition-all duration-300 hover:-translate-y-1.5 ${
                  isSelected
                    ? 'border-cyan-400/70 shadow-[0_0_26px_rgba(0,240,255,0.22)]'
                    : 'border-slate-800/90 hover:border-purple-400/60 hover:shadow-[0_12px_32px_rgba(0,240,255,0.16)]'
                }`}
                style={{
                  boxShadow: isHovered
                    ? `0 10px 30px ${mode.accentColor}26, inset 0 1px 0 rgba(255,255,255,0.1)`
                    : undefined,
                }}
              >
                <div>
                  <ModePreviewArtwork
                    modeId={mode.id}
                    accent={mode.accentColor}
                    secondary={mode.secondaryColor}
                  />

                  <div className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${
                          DIFFICULTY_STYLES[mode.difficulty] || DIFFICULTY_STYLES.Pilot
                        }`}
                      >
                        {mode.difficulty}
                      </span>
                      {completed ? (
                        <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-300">
                          <CheckCircle2 className="w-3.5 h-3.5" /> CLEARED
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-[11px] font-bold text-amber-300">
                          <Coins className="w-3 h-3" /> +{mode.rewardCoins}
                        </span>
                      )}
                    </div>

                    <div>
                      <h2 className="font-display text-base font-black tracking-wide text-white group-hover:text-cyan-300 transition-colors">
                        {mode.title}
                      </h2>
                      <div className="text-[11px] font-semibold text-purple-300/90">
                        {mode.subtitle}
                      </div>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed min-h-[3.2rem]">
                      {mode.description}
                    </p>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-1">
                  <button
                    onClick={() => startGameMode(mode.id, false)}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-display font-bold text-xs tracking-wider text-slate-950 transition-all shadow-lg group-hover:brightness-110"
                    style={{
                      background: `linear-gradient(90deg, ${mode.accentColor}, ${mode.secondaryColor})`,
                    }}
                  >
                    <Play className="w-3.5 h-3.5 fill-current" /> PLAY {mode.title}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
