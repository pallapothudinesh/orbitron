import React, { useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Compass,
  Crosshair,
  Flag,
  Flame,
  Play,
  ShieldAlert,
  Skull,
  Sparkles,
  Swords,
} from 'lucide-react';
import { GAME_MODES } from '../../data/gameModes';
import { ENVIRONMENT_META } from '../../data/presets';
import { useGameStore } from '../../store/useGameStore';
import { GameModeConfig, GameModeId } from '../../types/game';

interface GameModesSectionProps {
  onPlayMode: (modeId: GameModeId) => void;
  onOpenMissionSelect: () => void;
}

const ORDERED_MODE_IDS: GameModeId[] = [
  'galaxy_war',
  'asteroid_survival',
  'planet_explorer',
  'boss_battle',
  'space_station_defence',
  'space_racing',
  'cockpit_simulator',
  'nebula_adventure',
];

const FEATURED_MODE_IDS = new Set<GameModeId>([
  'galaxy_war',
  'asteroid_survival',
  'planet_explorer',
  'boss_battle',
  'space_station_defence',
  'space_racing',
]);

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

const DIFFICULTY_BADGE: Record<GameModeConfig['difficulty'], string> = {
  Cadet: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Pilot: 'bg-[#DCEBFF] text-blue-800 border-blue-200',
  Veteran: 'bg-[#FFF1DD] text-[#D97706] border-[#F39A32]/40',
  Commander: 'bg-orange-50 text-orange-700 border-orange-200',
  Ace: 'bg-red-50 text-red-700 border-red-200',
};

/* Realistic dark-space thumbnails preserve outer-space drama inside crisp white cards */
const ModeThumbnail: React.FC<{ mode: GameModeConfig }> = ({ mode }) => {
  const envName = ENVIRONMENT_META[mode.environment].name;

  return (
    <div className="relative h-44 w-full overflow-hidden rounded-t-2xl bg-[#0f172a]">
      <div
        className="absolute inset-0 opacity-90 transition-transform duration-700 group-hover:scale-110"
        style={{
          background: `radial-gradient(circle at 72% 28%, ${mode.accentColor}55, transparent 60%), radial-gradient(circle at 22% 82%, ${mode.secondaryColor}44, #090e1a 74%)`,
        }}
      />

      <svg
        viewBox="0 0 360 176"
        className="absolute inset-0 w-full h-full transition-transform duration-700 group-hover:scale-105"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <radialGradient id={`planet-light-${mode.id}`} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor={mode.accentColor} stopOpacity="0.92" />
            <stop offset="55%" stopColor={mode.secondaryColor} stopOpacity="0.65" />
            <stop offset="100%" stopColor="#090e1a" stopOpacity="0.98" />
          </radialGradient>
        </defs>

        <circle cx="34" cy="28" r="1.3" fill="#ffffff" opacity="0.85" />
        <circle cx="88" cy="48" r="1" fill="#ffffff" opacity="0.65" />
        <circle cx="144" cy="22" r="1.4" fill="#F39A32" opacity="0.8" />
        <circle cx="212" cy="36" r="1.1" fill="#ffffff" opacity="0.75" />
        <circle cx="318" cy="26" r="1.5" fill="#FFE0A0" opacity="0.85" />
        <circle cx="292" cy="138" r="1.2" fill="#ffffff" opacity="0.6" />
        <circle cx="62" cy="142" r="1.1" fill="#F39A32" opacity="0.7" />

        {mode.id === 'galaxy_war' && (
          <g>
            <circle cx="275" cy="56" r="46" fill={`url(#planet-light-${mode.id})`} opacity="0.78" />
            <ellipse cx="275" cy="56" rx="74" ry="16" fill="none" stroke="#F39A32" strokeWidth="1.5" opacity="0.5" transform="rotate(-18 275 56)" />
            <polygon points="105,112 140,94 128,128" fill="#e2e8f0" />
            <polygon points="128,128 140,94 148,118" fill="#94a3b8" />
            <polygon points="215,62 238,52 226,74" fill="#ef4444" />
            <polygon points="248,96 276,84 264,110" fill="#f97316" />
            <line x1="142" y1="100" x2="224" y2="66" stroke="#FFE0A0" strokeWidth="2.4" />
            <line x1="146" y1="112" x2="256" y2="96" stroke={mode.accentColor} strokeWidth="2" />
          </g>
        )}

        {mode.id === 'asteroid_survival' && (
          <g>
            <circle cx="295" cy="36" r="24" fill="#FFE0A0" opacity="0.22" />
            <circle cx="295" cy="36" r="11" fill="#F39A32" opacity="0.9" />
            <polygon points="74,64 102,48 124,68 112,96 80,92" fill="#64748b" stroke="#cbd5e1" strokeWidth="1.2" />
            <circle cx="94" cy="70" r="6" fill="#334155" opacity="0.8" />
            <polygon points="184,42 214,32 230,58 208,76 178,68" fill="#78716c" stroke="#F39A32" strokeWidth="1" />
            <polygon points="244,108 280,90 306,118 284,148 242,138" fill="#475569" stroke="#f97316" strokeWidth="1.4" />
            <polygon points="128,128 152,114 166,136 144,152" fill="#52525b" />
            <line x1="210" y1="54" x2="152" y2="108" stroke="#f97316" strokeWidth="2" strokeDasharray="6 4" opacity="0.7" />
          </g>
        )}

        {mode.id === 'planet_explorer' && (
          <g>
            <circle cx="235" cy="96" r="64" fill={`url(#planet-light-${mode.id})`} />
            <ellipse cx="235" cy="96" rx="108" ry="24" fill="none" stroke="#FFE0A0" strokeWidth="2.4" opacity="0.75" transform="rotate(-14 235 96)" />
            <circle cx="116" cy="84" r="22" fill="none" stroke="#10b981" strokeWidth="2.5" opacity="0.95" />
            <circle cx="116" cy="84" r="14" fill="none" stroke="#FFE0A0" strokeWidth="1.2" strokeDasharray="4 4" />
            <polygon points="74,116 96,102 88,126" fill="#e2e8f0" />
          </g>
        )}

        {mode.id === 'boss_battle' && (
          <g>
            <circle cx="180" cy="48" r="56" fill="#ef4444" opacity="0.2" />
            <polygon points="180,26 266,58 246,112 206,128 154,128 114,112 94,58" fill="#1e293b" stroke="#ef4444" strokeWidth="2" />
            <polygon points="154,68 206,68 194,100 166,100" fill="#F39A32" opacity="0.9" />
            <circle cx="180" cy="84" r="11" fill="#FFE0A0" />
            <line x1="126" y1="98" x2="72" y2="148" stroke="#ef4444" strokeWidth="2.8" />
            <line x1="234" y1="98" x2="288" y2="148" stroke="#ef4444" strokeWidth="2.8" />
          </g>
        )}

        {mode.id === 'space_station_defence' && (
          <g>
            <circle cx="180" cy="88" r="46" fill="none" stroke="#F39A32" strokeWidth="3.5" opacity="0.85" />
            <circle cx="180" cy="88" r="24" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
            <rect x="122" y="83" width="116" height="10" rx="3" fill="#64748b" stroke="#cbd5e1" strokeWidth="1" />
            <rect x="175" y="34" width="10" height="108" rx="3" fill="#64748b" stroke="#cbd5e1" strokeWidth="1" />
            <circle cx="180" cy="88" r="7" fill="#FFE0A0" />
            <polygon points="74,46 92,56 72,66" fill="#ef4444" />
            <polygon points="286,44 268,54 288,64" fill="#f97316" />
          </g>
        )}

        {mode.id === 'space_racing' && (
          <g>
            <line x1="40" y1="158" x2="170" y2="42" stroke="#F39A32" strokeWidth="2" opacity="0.5" />
            <line x1="320" y1="158" x2="190" y2="42" stroke="#F39A32" strokeWidth="2" opacity="0.5" />
            <ellipse cx="180" cy="76" rx="58" ry="26" fill="none" stroke="#FFE0A0" strokeWidth="3.2" />
            <ellipse cx="180" cy="54" rx="34" ry="15" fill="none" stroke="#38bdf8" strokeWidth="2.2" opacity="0.9" />
            <polygon points="118,124 142,110 132,134" fill="#ef4444" />
            <polygon points="224,116 248,128 218,132" fill="#a855f7" />
            <polygon points="170,144 180,108 190,144" fill="#f8fafc" />
          </g>
        )}

        {mode.id === 'cockpit_simulator' && (
          <g>
            <circle cx="268" cy="64" r="36" fill={`url(#planet-light-${mode.id})`} opacity="0.78" />
            <path d="M20,168 L112,86 L248,86 L340,168" fill="none" stroke="#F39A32" strokeWidth="3" opacity="0.8" />
            <circle cx="180" cy="82" r="24" fill="none" stroke="#FFE0A0" strokeWidth="1.8" strokeDasharray="6 4" />
            <circle cx="180" cy="82" r="7" fill="none" stroke="#F39A32" strokeWidth="1.6" />
            <rect x="116" y="132" width="128" height="28" rx="6" fill="#0f172a" stroke="#F39A32" strokeWidth="1.5" />
            <circle cx="180" cy="146" r="9" fill="none" stroke="#FFE0A0" strokeWidth="1.5" />
          </g>
        )}

        {mode.id === 'nebula_adventure' && (
          <g>
            <ellipse cx="128" cy="76" rx="82" ry="42" fill="#a855f7" opacity="0.34" />
            <ellipse cx="238" cy="96" rx="74" ry="38" fill="#F39A32" opacity="0.26" />
            <polygon points="180,50 198,84 180,118 162,84" fill="#FFE0A0" opacity="0.92" />
            <polygon points="108,82 120,104 108,126 96,104" fill="#c084fc" opacity="0.88" />
            <polygon points="256,64 268,86 256,108 244,86" fill="#F39A32" opacity="0.88" />
          </g>
        )}
      </svg>

      <div className="relative z-10 flex items-center justify-between p-3.5">
        <span className="text-[10px] font-display font-bold tracking-wider px-2.5 py-1 rounded-md bg-white/90 text-[#172033] uppercase shadow-sm">
          {envName}
        </span>
        <span
          className="flex items-center justify-center w-8 h-8 rounded-lg bg-white/92 shadow-sm"
          style={{ color: '#172033' }}
        >
          {MODE_ICONS[mode.id]}
        </span>
      </div>
    </div>
  );
};

export const GameModesSection: React.FC<GameModesSectionProps> = ({
  onPlayMode,
  onOpenMissionSelect,
}) => {
  const completedModeIds = useGameStore((s) => s.completedModeIds);
  const [filter, setFilter] = useState<'featured' | 'all'>('featured');

  const orderedModes = ORDERED_MODE_IDS.map((id) => GAME_MODES.find((m) => m.id === id)).filter(
    (m): m is GameModeConfig => Boolean(m)
  );
  const visibleModes =
    filter === 'featured'
      ? orderedModes.filter((m) => FEATURED_MODE_IDS.has(m.id))
      : orderedModes;

  return (
    <section
      id="modes"
      className="relative scroll-mt-16 w-full py-20 sm:py-24 px-4 sm:px-6 lg:px-8 bg-[#F7F9FC] border-t border-[#E1E7EF]"
    >
      <div className="max-w-7xl mx-auto space-y-10">
        {/* Heading & Filter Controls */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2.5">
            <div className="text-xs font-display font-bold tracking-[0.18em] text-[#D97706] uppercase">
              Mission Selection
            </div>
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#172033]">
              CHOOSE YOUR MISSION
            </h2>
            <p className="text-sm sm:text-base text-[#687386] max-w-2xl">
              Every galaxy has a different challenge. Choose your adventure and launch directly into real-time 3D space.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFilter('featured')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition border ${
                filter === 'featured'
                  ? 'bg-[#FFF1DD] border-[#F39A32] text-[#D97706]'
                  : 'bg-[#FFFFFF] border-[#E1E7EF] text-[#687386] hover:text-[#172033]'
              }`}
            >
              Core 6 Modes
            </button>
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition border ${
                filter === 'all'
                  ? 'bg-[#FFF1DD] border-[#F39A32] text-[#D97706]'
                  : 'bg-[#FFFFFF] border-[#E1E7EF] text-[#687386] hover:text-[#172033]'
              }`}
            >
              All {orderedModes.length} Modes
            </button>
            <button
              type="button"
              onClick={onOpenMissionSelect}
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-[#E1E7EF] bg-[#FFFFFF] hover:border-[#172033] text-[#172033] transition"
            >
              Full Tactical View →
            </button>
          </div>
        </div>

        {/* Mode Cards Grid */}
        <div
          className={`grid grid-cols-1 sm:grid-cols-2 ${
            visibleModes.length === 8 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
          } gap-6`}
        >
          {visibleModes.map((mode) => {
            const isCleared = completedModeIds.includes(mode.id);
            return (
              <article
                key={mode.id}
                className="group relative flex flex-col justify-between rounded-2xl rv-card rv-card-hover overflow-hidden"
              >
                <div>
                  <ModeThumbnail mode={mode} />

                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${DIFFICULTY_BADGE[mode.difficulty]}`}
                      >
                        {mode.difficulty}
                      </span>

                      {isCleared ? (
                        <span className="flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Cleared
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-xs font-semibold text-[#D97706]">
                          <Coins className="w-3.5 h-3.5 text-[#F39A32]" /> +{mode.rewardCoins}
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="font-display text-lg font-bold text-[#172033] group-hover:text-[#D97706] transition-colors">
                        {mode.title}
                      </h3>
                      <div className="text-xs font-medium text-[#687386]">
                        {mode.subtitle}
                      </div>
                    </div>

                    <p className="text-sm text-[#687386] leading-relaxed min-h-[3.75rem]">
                      {mode.description}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-1">
                  <button
                    type="button"
                    onClick={() => onPlayMode(mode.id)}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-display font-bold text-xs tracking-wider rv-btn-primary"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    PLAY MODE
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
