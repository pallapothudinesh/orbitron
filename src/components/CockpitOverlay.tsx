import React, { useMemo } from 'react';
import { useGameStore } from '../store/useGameStore';
import { LiveHudState } from '../types/game';

export interface CockpitOverlayProps {
  hud: LiveHudState;
  rocketName: string;
}

const SEGMENT_COUNT = 10;
const SEGMENT_INDICES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

const SolarCanopyHudFrame: React.FC = React.memo(() => (
  <svg
    viewBox="0 0 1600 900"
    preserveAspectRatio="none"
    className="w-full h-full pointer-events-none"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="solarVignetteTop" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#100E09" stopOpacity="0.65" />
        <stop offset="100%" stopColor="#100E09" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="solarVignetteBot" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0%" stopColor="#100E09" stopOpacity="0.72" />
        <stop offset="100%" stopColor="#100E09" stopOpacity="0" />
      </linearGradient>
    </defs>

    {/* Subtle Peripheral Visor Vignette */}
    <rect x="0" y="0" width="1600" height="75" fill="url(#solarVignetteTop)" />
    <rect x="0" y="760" width="1600" height="140" fill="url(#solarVignetteBot)" />

    {/* Restrained Aerospace Corner Telemetry Framing */}
    <path
      d="M42,96 L42,42 L116,42"
      fill="none"
      stroke="#332719"
      strokeWidth="2.5"
    />
    <path
      d="M46,92 L46,46 L112,46"
      fill="none"
      stroke="rgba(233, 155, 50, 0.38)"
      strokeWidth="1"
    />

    <path
      d="M1558,96 L1558,42 L1484,42"
      fill="none"
      stroke="#332719"
      strokeWidth="2.5"
    />
    <path
      d="M1554,92 L1554,46 L1488,46"
      fill="none"
      stroke="rgba(233, 155, 50, 0.38)"
      strokeWidth="1"
    />

    {/* Subtle Lower Canopy Glass Edge Seam */}
    <path
      d="M170,825 L480,782 L1120,782 L1430,825"
      fill="none"
      stroke="rgba(233, 155, 50, 0.25)"
      strokeWidth="1.4"
    />
  </svg>
));
SolarCanopyHudFrame.displayName = 'SolarCanopyHudFrame';

interface SegmentedBarProps {
  label: string;
  valueText: string;
  pct: number;
  tone: 'orange' | 'gold' | 'alert';
}

const SegmentedBar: React.FC<SegmentedBarProps> = ({ label, valueText, pct, tone }) => {
  const activeCount = Math.round((Math.max(0, Math.min(100, pct)) / 100) * SEGMENT_COUNT);
  const activeStyle =
    tone === 'alert'
      ? 'bg-gradient-to-t from-red-700 to-[#E99B32]'
      : tone === 'gold'
      ? 'bg-gradient-to-t from-[#E99B32] to-[#FFE0A0]'
      : 'bg-gradient-to-t from-[#9a5514] to-[#E99B32]';
  const labelStyle =
    tone === 'alert' ? 'text-red-400' : tone === 'gold' ? 'text-[#FFE0A0]' : 'text-[#E99B32]';

  return (
    <div className="space-y-0.5">
      <div className="flex items-center justify-between text-[9px] font-display tracking-wider">
        <span className={labelStyle}>{label}</span>
        <span className="font-mono text-[#FFE0A0]">{valueText}</span>
      </div>
      <div className="grid grid-cols-10 gap-[2.5px]">
        {SEGMENT_INDICES.map((idx) => (
          <div
            key={idx}
            className={`h-1.5 -skew-x-12 rounded-[1px] ${
              idx < activeCount
                ? activeStyle
                : 'bg-[#100E09]/90 border border-[#332719]/80'
            }`}
          />
        ))}
      </div>
    </div>
  );
};

interface WireframeShipProps {
  hullPct: number;
  shieldPct: number;
  boosting: boolean;
}

const WireframeShipSchematic: React.FC<WireframeShipProps> = React.memo(
  ({ hullPct, shieldPct, boosting }) => {
    const hullStroke = hullPct < 30 ? '#ef4444' : hullPct < 60 ? '#E99B32' : '#FFE0A0';
    const wingStroke = '#E99B32';
    const shieldOpacity = Math.max(0.16, Math.min(0.75, shieldPct / 120));

    return (
      <svg viewBox="0 0 88 88" className="w-12 h-12 sm:w-14 sm:h-14 shrink-0" aria-hidden="true">
        <ellipse
          cx="44"
          cy="44"
          rx="36"
          ry="39"
          fill="none"
          stroke="#FFE0A0"
          strokeWidth="1"
          strokeDasharray="4 3"
          opacity={shieldOpacity}
        />
        <polygon
          points="44,24 14,56 26,64 44,50 62,64 74,56"
          fill="rgba(51, 39, 25, 0.35)"
          stroke={wingStroke}
          strokeWidth="1.3"
        />
        <polygon
          points="44,10 52,34 50,68 44,72 38,68 36,34"
          fill="rgba(233, 155, 50, 0.16)"
          stroke={hullStroke}
          strokeWidth="1.5"
        />
        <polygon
          points="44,22 48,34 44,44 40,34"
          fill="rgba(255, 224, 160, 0.28)"
          stroke="#FFE0A0"
          strokeWidth="1"
        />
        <polygon
          points="39,70 44,82 49,70"
          fill={boosting ? '#FFE0A0' : '#E99B32'}
          opacity={boosting ? 0.98 : 0.72}
        />
        <line x1="10" y1="44" x2="78" y2="44" stroke="rgba(233,155,50,0.22)" strokeWidth="0.7" />
        <line x1="44" y1="8" x2="44" y2="80" stroke="rgba(233,155,50,0.22)" strokeWidth="0.7" />
      </svg>
    );
  }
);
WireframeShipSchematic.displayName = 'WireframeShipSchematic';

export const CockpitOverlay: React.FC<CockpitOverlayProps> = ({ hud, rocketName }) => {
  const activeRocket = useGameStore((s) => s.getActiveRocket());

  const horizonOffsetY = Math.max(-24, Math.min(24, hud.pitchDeg * 1.4));
  const rollAngle = Math.max(-35, Math.min(35, -hud.rollDeg));

  const hullPct = useMemo(
    () => (hud.maxHealth > 0 ? Math.max(0, Math.min(100, (hud.health / hud.maxHealth) * 100)) : 0),
    [hud.health, hud.maxHealth]
  );
  const shieldPct = useMemo(
    () => (hud.maxShield > 0 ? Math.max(0, Math.min(100, (hud.shield / hud.maxShield) * 100)) : 0),
    [hud.shield, hud.maxShield]
  );
  const energyPct = useMemo(
    () => (hud.maxEnergy > 0 ? Math.max(0, Math.min(100, (hud.energy / hud.maxEnergy) * 100)) : 0),
    [hud.energy, hud.maxEnergy]
  );

  const enemyCount = useMemo(
    () => hud.radarBlips.filter((b) => b.kind === 'enemy').length,
    [hud.radarBlips]
  );

  const lowHull = hullPct < 35;
  const bossActive = Boolean(hud.bossName);
  const reticleBracketClass =
    lowHull || bossActive || enemyCount > 0 || hud.overdriveTime > 0
      ? 'border-[#E99B32]'
      : 'border-[#FFE0A0]/80';

  const weaponLabel = activeRocket.weaponType.replace('_', ' ').toUpperCase();
  const engineLabel = activeRocket.engineType.replace('_', ' ').toUpperCase();

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden select-none">
      {/* SUBTLE SOLAR FLARE CANOPY HUD FRAMING */}
      <SolarCanopyHudFrame />

      {/* CENTER TARGET-LOCK RETICLE & ARTIFICIAL HORIZON */}
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="relative w-56 h-56 sm:w-64 sm:h-64 xl:w-72 xl:h-72 flex items-center justify-center">
          {/* Pitch / Roll Artificial Horizon */}
          <div
            className="absolute inset-10 rounded-full border border-[#FFE0A0]/25 flex items-center justify-center will-change-transform"
            style={{
              transform: `translate3d(0, ${horizonOffsetY}px, 0) rotate(${rollAngle}deg)`,
            }}
          >
            <div className="w-28 h-[1px] bg-[#FFE0A0]/45" />
            <div className="absolute -top-2 w-[2px] h-2.5 bg-[#E99B32]/75" />
            <div className="absolute -bottom-2 w-[2px] h-2.5 bg-[#E99B32]/75" />
            <div className="absolute -left-3 w-4 h-[2px] bg-[#FFE0A0]/75" />
            <div className="absolute -right-3 w-4 h-[2px] bg-[#FFE0A0]/75" />
          </div>

          {/* Outer Target-Lock Corner Brackets */}
          <div className="relative w-24 h-24 flex items-center justify-center">
            <span
              className={`absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 shadow-[0_0_8px_rgba(233,155,50,0.45)] ${reticleBracketClass}`}
            />
            <span
              className={`absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 shadow-[0_0_8px_rgba(233,155,50,0.45)] ${reticleBracketClass}`}
            />
            <span
              className={`absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 shadow-[0_0_8px_rgba(233,155,50,0.45)] ${reticleBracketClass}`}
            />
            <span
              className={`absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 shadow-[0_0_8px_rgba(233,155,50,0.45)] ${reticleBracketClass}`}
            />

            {/* Inner Precision Reticle Ring */}
            <div className="w-11 h-11 rounded-full border border-[#FFE0A0]/75 flex items-center justify-center bg-[#E99B32]/[0.05]">
              <div className="w-1.5 h-1.5 rounded-full bg-[#E99B32]" />
            </div>
            <div className="absolute left-2 w-2.5 h-[1px] bg-[#FFE0A0]/75" />
            <div className="absolute right-2 w-2.5 h-[1px] bg-[#FFE0A0]/75" />
          </div>

          {/* Target Lock Readout */}
          <div className="absolute top-1 px-2.5 py-0.5 rounded bg-[#100E09]/90 border border-[#332719] text-[10px] font-mono tracking-widest text-[#FFE0A0]">
            {enemyCount > 0 ? (
              <span className="text-[#E99B32]">TGT LOCK // {enemyCount} BOGEYS</span>
            ) : (
              <span>
                {hud.objectiveLabel} // {hud.objectiveProgress}/{hud.objectiveTarget}
              </span>
            )}
          </div>

          {hud.overdriveTime > 0 && (
            <div className="absolute bottom-1 px-2.5 py-0.5 rounded bg-[#332719]/90 border border-[#E99B32] text-[10px] font-display tracking-widest text-[#FFE0A0]">
              OVERDRIVE {hud.overdriveTime.toFixed(1)}S
            </div>
          )}
        </div>
      </div>

      {/* MASTER CAUTION / LOW-HULL / BOSS WARNING STRIP */}
      {(lowHull || bossActive) && (
        <div className="fixed bottom-[154px] sm:bottom-[162px] left-1/2 -translate-x-1/2 flex flex-wrap items-center justify-center gap-2 px-3">
          {lowHull && (
            <div className="px-3 py-1 rounded bg-[#100E09]/92 border border-red-500/80 text-[10px] font-display font-bold tracking-widest text-[#FFE0A0] shadow-[0_0_16px_rgba(233,155,50,0.3)] animate-pulse">
              WARNING: HULL CRITICAL ({Math.round(hullPct)}%)
            </div>
          )}
          {bossActive && (
            <div className="px-3 py-1 rounded bg-[#100E09]/92 border border-[#E99B32] text-[10px] font-display font-bold tracking-widest text-[#E99B32] shadow-[0_0_16px_rgba(233,155,50,0.25)]">
              BOSS ALERT: {hud.bossName} (P{hud.bossPhase})
            </div>
          )}
        </div>
      )}

      {/* SLEEK LOWER SOLAR FLARE GLASS DASHBOARD CONSOLE */}
      <div className="fixed bottom-2.5 left-1/2 -translate-x-1/2 w-[94%] max-w-[540px] lg:max-w-[660px] flex items-end justify-center gap-2.5 md:gap-3 px-1">
        {/* LEFT WING: WIREFRAME DIAGNOSTIC + HULL / SHIELD / WEAPON */}
        <div className="hidden sm:flex flex-1 min-w-0 rounded-tl-2xl rounded-br-2xl rounded-tr-md rounded-bl-md bg-[#100E09]/88 backdrop-blur-md border border-[#332719] shadow-[0_0_24px_rgba(16,14,9,0.75)] px-3 py-2 items-center gap-2.5">
          <WireframeShipSchematic
            hullPct={hullPct}
            shieldPct={shieldPct}
            boosting={hud.boosting}
          />
          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[10px] font-display font-bold text-[#FFE0A0] truncate uppercase">
                {rocketName}
              </span>
              <span className="text-[9px] font-mono text-[#E99B32] shrink-0">
                P{hud.pitchDeg}° R{hud.rollDeg}°
              </span>
            </div>
            <SegmentedBar
              label="HULL"
              valueText={`${hud.health}/${hud.maxHealth}`}
              pct={hullPct}
              tone={lowHull ? 'alert' : 'orange'}
            />
            <SegmentedBar
              label="SHIELD"
              valueText={`${hud.shield}/${hud.maxShield}`}
              pct={shieldPct}
              tone="gold"
            />
            <div className="flex items-center justify-between text-[8px] font-mono pt-0.5 border-t border-[#332719]/80">
              <span className="text-[#E99B32] truncate">WPN: {weaponLabel}</span>
              <span className="text-[#FFE0A0]">
                {hud.overdriveTime > 0 ? 'OVR' : 'ARMED'}
              </span>
            </div>
          </div>
        </div>

        {/* CENTER CONSOLE: CIRCULAR TACTICAL RADAR */}
        <div className="relative rounded-full w-28 h-28 sm:w-32 sm:h-32 shrink-0 p-1 bg-gradient-to-b from-[#332719] to-[#100E09] border-2 border-[#E99B32]/60 shadow-[0_0_20px_rgba(233,155,50,0.2)] flex items-center justify-center">
          <svg viewBox="-50 -50 100 100" className="w-full h-full">
            <circle
              cx="0"
              cy="0"
              r="46"
              fill="#100E09"
              stroke="rgba(233, 155, 50, 0.45)"
              strokeWidth="1.1"
            />
            <circle cx="0" cy="0" r="31" fill="none" stroke="rgba(255, 224, 160, 0.2)" strokeWidth="0.7" />
            <circle cx="0" cy="0" r="16" fill="none" stroke="rgba(255, 224, 160, 0.16)" strokeWidth="0.7" />
            {/* Forward Sensor Cone */}
            <path
              d="M0,0 L-22,-40 A46,46 0 0,1 22,-40 Z"
              fill="rgba(233, 155, 50, 0.11)"
            />
            <line x1="-46" y1="0" x2="46" y2="0" stroke="rgba(255, 224, 160, 0.16)" strokeWidth="0.7" />
            <line x1="0" y1="-46" x2="0" y2="46" stroke="rgba(255, 224, 160, 0.16)" strokeWidth="0.7" />
            {/* Player Chevron */}
            <polygon points="0,-6 -4,4 0,2 4,4" fill="#FFE0A0" />
            {/* Live Radar Blips */}
            {hud.radarBlips.map((b, idx) => {
              const rx = Math.max(-41, Math.min(41, b.x * 1.45));
              const rz = Math.max(-41, Math.min(41, b.z * 0.45));
              const color =
                b.kind === 'enemy'
                  ? '#ef4444'
                  : b.kind === 'gate'
                  ? '#FFE0A0'
                  : b.kind === 'pickup'
                  ? '#f59e0b'
                  : '#9a7b56';
              return (
                <circle
                  key={idx}
                  cx={rx}
                  cy={rz}
                  r={b.kind === 'enemy' ? 2.5 : 1.8}
                  fill={color}
                />
              );
            })}
          </svg>
          <span className="absolute top-1.5 px-1.5 rounded bg-[#100E09]/85 text-[7px] font-display tracking-widest text-[#FFE0A0]/90">
            TAC-RADAR
          </span>
          <span className="absolute bottom-1.5 px-1.5 rounded bg-[#100E09]/85 text-[8px] font-mono text-[#E99B32]">
            {enemyCount} TGT
          </span>
        </div>

        {/* RIGHT WING: SPEED, THRUST STATUS, PROGRESS & ENERGY */}
        <div className="flex-1 min-w-0 rounded-tr-2xl rounded-bl-2xl rounded-tl-md rounded-br-md bg-[#100E09]/88 backdrop-blur-md border border-[#332719] shadow-[0_0_24px_rgba(16,14,9,0.75)] px-3 py-2 space-y-1">
          <div className="flex items-baseline justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[9px] font-display tracking-widest text-[#E99B32]">
                VELOCITY
              </div>
              <div className="text-[8px] font-mono truncate text-[#FFE0A0]/85">
                {hud.boosting ? `AB ON // ${engineLabel}` : `CRUISE // ${engineLabel}`}
              </div>
            </div>
            <div className="font-display text-xl sm:text-2xl font-black text-[#FFE0A0] leading-none shrink-0">
              {hud.speedKms}{' '}
              <span className="text-[10px] font-semibold text-[#E99B32]">km/s</span>
            </div>
          </div>

          <SegmentedBar
            label="THRUST"
            valueText={hud.boosting ? 'AFTERBURN' : 'NOMINAL'}
            pct={hud.boosting ? 100 : Math.max(28, Math.min(84, Math.round(hud.speedKms / 8)))}
            tone={hud.boosting ? 'gold' : 'orange'}
          />
          <SegmentedBar
            label="ENERGY"
            valueText={`${Math.round(energyPct)}%`}
            pct={energyPct}
            tone="gold"
          />

          <div className="flex items-center justify-between text-[8px] font-mono pt-0.5 border-t border-[#332719]/80 gap-1">
            <span className="text-[#E99B32] truncate">{hud.objectiveLabel}</span>
            <span className="text-[#FFE0A0] shrink-0">
              {hud.objectiveProgress}/{hud.objectiveTarget}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
