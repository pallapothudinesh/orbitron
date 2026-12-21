import React from 'react';
import {
  ChevronDown,
  Coins,
  Compass,
  Play,
  Rocket,
  Sparkles,
  Trophy,
  Wrench,
} from 'lucide-react';
import { GAME_MODES, getGameModeById } from '../../data/gameModes';
import { useGameStore } from '../../store/useGameStore';
import { RocketPreviewCanvas } from '../../three/RocketPreviewCanvas';
import { useInViewport } from './useInViewport';

interface HeroSectionProps {
  onPlayNow: () => void;
  onExploreModes: () => void;
  onCustomizeRocket: () => void;
  onOpenCommandHub: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onPlayNow,
  onExploreModes,
  onCustomizeRocket,
  onOpenCommandHub,
}) => {
  const [heroRef, inView] = useInViewport<HTMLElement>('180px', true);
  const coins = useGameStore((s) => s.coins);
  const highScore = useGameStore((s) => s.highScore);
  const completedModeIds = useGameStore((s) => s.completedModeIds);
  const selectedModeId = useGameStore((s) => s.selectedModeId);
  const activeRocket = useGameStore((s) => s.getActiveRocket());
  const effectiveQuality = useGameStore((s) => s.effectiveQuality);
  const activeMode = getGameModeById(selectedModeId);

  return (
    <section
      id="hero"
      ref={heroRef}
      className="relative min-h-[calc(100vh-4rem)] w-full flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#FFFFFF] via-[#F7F9FC] to-[#EEF2F7]"
    >
      {/* Subtle Light-Blue & Soft-Orange Atmospheric Details + Minimal Orbital Pattern */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 76% 42%, rgba(220, 235, 255, 0.85), rgba(247, 249, 252, 0.1) 48%), radial-gradient(circle at 84% 72%, rgba(255, 241, 221, 0.85), transparent 36%), radial-gradient(circle at 12% 18%, rgba(255, 241, 221, 0.55), transparent 32%)',
        }}
      />

      <svg
        viewBox="0 0 1440 820"
        className="absolute inset-0 w-full h-full pointer-events-none opacity-80"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <pattern id="rv-hero-grid" width="56" height="56" patternUnits="userSpaceOnUse">
            <path d="M 56 0 L 0 0 0 56" fill="none" stroke="#E1E7EF" strokeWidth="0.8" />
          </pattern>
        </defs>
        <rect width="1440" height="820" fill="url(#rv-hero-grid)" opacity="0.45" />
        {/* Clean Orbital Rings */}
        <circle cx="1040" cy="400" r="240" fill="none" stroke="#C7CED8" strokeWidth="1" strokeDasharray="6 8" opacity="0.7" />
        <circle cx="1040" cy="400" r="325" fill="none" stroke="#DCEBFF" strokeWidth="2.5" opacity="0.8" />
        <ellipse
          cx="1040"
          cy="400"
          rx="360"
          ry="132"
          fill="none"
          stroke="#F39A32"
          strokeOpacity="0.22"
          strokeWidth="1.5"
          transform="rotate(-18 1040 400)"
        />
        {/* Minimal Star Dots */}
        <circle cx="180" cy="140" r="2.2" fill="#C7CED8" />
        <circle cx="620" cy="120" r="2" fill="#F39A32" opacity="0.5" />
        <circle cx="780" cy="640" r="2.5" fill="#93C5FD" opacity="0.65" />
        <circle cx="1290" cy="180" r="2.4" fill="#F39A32" opacity="0.45" />
        <circle cx="1340" cy="540" r="2" fill="#C7CED8" />
        <circle cx="460" cy="690" r="2" fill="#C7CED8" />
      </svg>

      {/* Main Split Grid: Copy Left, Realistic 3D Rocket Right */}
      <div className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left Content */}
        <div className="lg:col-span-6 space-y-6">
          <div className="inline-flex flex-wrap items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#F39A32]/35 bg-[#FFF1DD] text-xs font-semibold tracking-wide text-[#D97706]">
            <Sparkles className="w-3.5 h-3.5 text-[#F39A32]" />
            <span>3D Aerospace Combat &amp; Customization Platform</span>
            <span className="text-[#E5B45B]">•</span>
            <span>{GAME_MODES.length} Playable Modes</span>
          </div>

          <div className="space-y-3">
            <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-[#172033] leading-[1.03]">
              ROCKET<span className="text-[#F39A32]">VERSE</span>
            </h1>
            <p className="font-display text-base sm:text-xl font-semibold tracking-[0.08em] text-[#172033]/90 uppercase">
              EXPLORE THE UNKNOWN. CONQUER THE GALAXY.
            </p>
            <p className="text-base sm:text-lg text-[#687386] leading-relaxed max-w-xl">
              Build your rocket, choose your mission, and experience the ultimate space adventure.
              Pilot custom multi-engine spacecraft across asteroid belts, planetary orbits, and real-time online squads.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3.5 pt-1">
            <button
              type="button"
              onClick={onPlayNow}
              className="flex items-center gap-2.5 px-7 py-3.5 rounded-xl font-display text-sm font-bold tracking-wider rv-btn-primary transform hover:-translate-y-0.5"
            >
              <Play className="w-4 h-4 fill-current" />
              PLAY NOW
            </button>

            <button
              type="button"
              onClick={onExploreModes}
              className="flex items-center gap-2 px-5 py-3.5 rounded-xl font-display text-xs sm:text-sm font-bold tracking-wide rv-btn-secondary transform hover:-translate-y-0.5"
            >
              <Compass className="w-4 h-4 text-[#172033]" />
              EXPLORE MODES
            </button>

            <button
              type="button"
              onClick={onCustomizeRocket}
              className="flex items-center gap-2 px-5 py-3.5 rounded-xl font-display text-xs sm:text-sm font-bold tracking-wide rv-btn-outline-accent transform hover:-translate-y-0.5"
            >
              <Wrench className="w-4 h-4 text-[#D97706]" />
              CUSTOMIZE ROCKET
            </button>
          </div>

          {/* Live Telemetry Pills */}
          <div className="flex flex-wrap items-center gap-2.5 pt-2 text-xs">
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FFFFFF] border border-[#E1E7EF] text-[#687386] shadow-sm">
              <Rocket className="w-4 h-4 text-[#F39A32]" />
              <span>Active Craft:</span>
              <span className="font-semibold text-[#172033]">{activeRocket.name}</span>
            </div>

            <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FFFFFF] border border-[#E1E7EF] text-[#172033] font-semibold shadow-sm">
              <Coins className="w-4 h-4 text-[#F39A32]" />
              <span>{coins.toLocaleString()} Credits</span>
            </div>

            <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FFFFFF] border border-[#E1E7EF] text-[#172033] font-semibold shadow-sm">
              <Trophy className="w-4 h-4 text-[#D97706]" />
              <span>
                Best: {highScore.toLocaleString()} • {completedModeIds.length}/{GAME_MODES.length} Modes
              </span>
            </div>

            <button
              type="button"
              onClick={onOpenCommandHub}
              className="px-3.5 py-2 rounded-xl bg-[#DCEBFF]/60 border border-[#BFDBFE] hover:bg-[#DCEBFF] text-[#172033] font-semibold transition"
            >
              Open Full Game Menu →
            </button>
          </div>
        </div>

        {/* Right Side: Live Realistic 3D Rocket Showcase */}
        <div className="lg:col-span-6 relative h-[360px] sm:h-[440px] lg:h-[520px] w-full flex items-center justify-center">
          {/* Soft pedestal glow beneath rocket */}
          <div
            className="absolute w-72 h-72 sm:w-96 sm:h-96 rounded-full pointer-events-none"
            style={{
              background:
                'radial-gradient(circle, rgba(220,235,255,0.9) 0%, rgba(255,241,221,0.5) 48%, transparent 72%)',
            }}
          />

          <div className="relative w-full h-full z-10">
            {inView && (
              <RocketPreviewCanvas
                rocket={activeRocket}
                interactive={false}
                lightBackdrop={true}
                transparent={true}
                environment={activeMode.environment}
                quality={effectiveQuality}
              />
            )}
          </div>

          {/* Floating Aerospace Spec Badge */}
          <div className="hidden sm:flex absolute bottom-6 right-4 z-20 items-center gap-3 px-4 py-2.5 rounded-2xl bg-[#FFFFFF]/95 border border-[#E1E7EF] shadow-[0_10px_28px_rgba(23,32,51,0.08)]">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <div className="text-left">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#687386]">
                Live 3D Aerospace Model
              </div>
              <div className="text-xs font-bold text-[#172033]">
                {activeRocket.name} · {activeRocket.engineType.toUpperCase()} DRIVE
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Scroll Down Indicator */}
      <div className="relative z-10 pb-6 flex justify-center">
        <button
          type="button"
          onClick={onExploreModes}
          className="group flex flex-col items-center gap-1 text-[11px] font-display font-semibold tracking-[0.18em] uppercase text-[#687386] hover:text-[#172033] transition"
        >
          <span>Scroll to Explore</span>
          <ChevronDown className="w-5 h-5 text-[#F39A32] animate-bounce" />
        </button>
      </div>
    </section>
  );
};
