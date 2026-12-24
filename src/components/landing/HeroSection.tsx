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
import { OrbitronWordmark } from '../OrbitronLogo';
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
      className="relative min-h-[calc(100vh-4rem)] w-full flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0B1220] via-[#0E1729] to-[#0B1220]"
    >
      {/* Subtle Cosmic Blue & Rocket Orange Atmospheric Glows */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 74% 44%, rgba(39, 137, 216, 0.2), transparent 48%), radial-gradient(circle at 82% 70%, rgba(244, 161, 47, 0.14), transparent 36%), radial-gradient(circle at 14% 20%, rgba(39, 137, 216, 0.12), transparent 35%)',
        }}
      />

      <svg
        viewBox="0 0 1440 820"
        className="absolute inset-0 w-full h-full pointer-events-none opacity-85"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <pattern id="orb-hero-grid" width="56" height="56" patternUnits="userSpaceOnUse">
            <path d="M 56 0 L 0 0 0 56" fill="none" stroke="#293A54" strokeWidth="0.65" />
          </pattern>
        </defs>
        <rect width="1440" height="820" fill="url(#orb-hero-grid)" opacity="0.28" />
        {/* Orbital Rings */}
        <circle cx="1040" cy="400" r="240" fill="none" stroke="#293A54" strokeWidth="1.2" strokeDasharray="6 8" opacity="0.85" />
        <circle cx="1040" cy="400" r="325" fill="none" stroke="#2789D8" strokeOpacity="0.28" strokeWidth="1.8" />
        <ellipse
          cx="1040"
          cy="400"
          rx="360"
          ry="132"
          fill="none"
          stroke="#F4A12F"
          strokeOpacity="0.28"
          strokeWidth="1.5"
          transform="rotate(-18 1040 400)"
        />
        {/* Star Dots */}
        <circle cx="180" cy="140" r="2.1" fill="#657386" />
        <circle cx="620" cy="120" r="2" fill="#F4A12F" opacity="0.7" />
        <circle cx="780" cy="640" r="2.4" fill="#2789D8" opacity="0.75" />
        <circle cx="1290" cy="180" r="2.2" fill="#F4A12F" opacity="0.65" />
        <circle cx="1340" cy="540" r="1.8" fill="#F6F8FC" opacity="0.55" />
        <circle cx="460" cy="690" r="2" fill="#657386" />
      </svg>

      {/* Main Split Grid: Brand & CTAs Left, Live 3D Rocket Right */}
      <div className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left Content */}
        <div className="lg:col-span-6 space-y-6">
          <div className="inline-flex flex-wrap items-center gap-2 px-3.5 py-1.5 rounded-full rv-badge-blue text-xs font-display font-semibold tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-[#F4A12F]" />
            <span>3D Aerospace Combat &amp; Customization Platform</span>
            <span className="text-[#2789D8]">•</span>
            <span>{GAME_MODES.length} Playable Modes</span>
          </div>

          <div className="space-y-3">
            <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.03]">
              <OrbitronWordmark className="tracking-tight" />
            </h1>
            <p className="font-display text-base sm:text-xl font-semibold tracking-[0.12em] text-[#F6F8FC]/90 uppercase">
              EXPLORE BEYOND. PLAY BEYOND.
            </p>
            <p className="text-base sm:text-lg text-[#9FB0C7] leading-relaxed max-w-xl">
              Build your rocket, choose your mission, and experience the ultimate space adventure.
              Pilot custom multi-engine spacecraft across asteroid belts, planetary orbits, and real-time online squads.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3.5 pt-1">
            <button
              type="button"
              onClick={onPlayNow}
              className="flex items-center gap-2.5 px-7 py-3.5 rounded-xl text-sm tracking-wider rv-btn-primary transform hover:-translate-y-0.5"
            >
              <Play className="w-4 h-4 fill-current" />
              PLAY NOW
            </button>

            <button
              type="button"
              onClick={onExploreModes}
              className="flex items-center gap-2 px-5 py-3.5 rounded-xl text-xs sm:text-sm tracking-wide rv-btn-blue transform hover:-translate-y-0.5"
            >
              <Compass className="w-4 h-4 text-[#2789D8]" />
              EXPLORE MODES
            </button>

            <button
              type="button"
              onClick={onCustomizeRocket}
              className="flex items-center gap-2 px-5 py-3.5 rounded-xl text-xs sm:text-sm tracking-wide rv-btn-outline-accent transform hover:-translate-y-0.5"
            >
              <Wrench className="w-4 h-4 text-[#F4A12F]" />
              CUSTOMIZE ROCKET
            </button>
          </div>

          {/* Live Telemetry Pills */}
          <div className="flex flex-wrap items-center gap-2.5 pt-2 text-xs">
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#131F33] border border-[#293A54] text-[#9FB0C7]">
              <Rocket className="w-4 h-4 text-[#F4A12F]" />
              <span>Active Craft:</span>
              <span className="font-display font-semibold text-[#F6F8FC]">{activeRocket.name}</span>
            </div>

            <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#131F33] border border-[#293A54] text-[#F6F8FC] font-display font-semibold">
              <Coins className="w-4 h-4 text-[#F4A12F]" />
              <span>{coins.toLocaleString()} Credits</span>
            </div>

            <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#131F33] border border-[#293A54] text-[#F6F8FC] font-display font-semibold">
              <Trophy className="w-4 h-4 text-[#2789D8]" />
              <span>
                Best: {highScore.toLocaleString()} • {completedModeIds.length}/{GAME_MODES.length} Modes
              </span>
            </div>

            <button
              type="button"
              onClick={onOpenCommandHub}
              className="px-3.5 py-2 rounded-xl rv-btn-secondary text-xs"
            >
              Open Full Game Menu →
            </button>
          </div>
        </div>

        {/* Right Side: Live Realistic 3D Rocket Showcase */}
        <div className="lg:col-span-6 relative h-[360px] sm:h-[440px] lg:h-[520px] w-full flex items-center justify-center">
          <div
            className="absolute w-72 h-72 sm:w-96 sm:h-96 rounded-full pointer-events-none"
            style={{
              background:
                'radial-gradient(circle, rgba(39,137,216,0.28) 0%, rgba(244,161,47,0.16) 46%, transparent 72%)',
            }}
          />

          <div className="relative w-full h-full z-10">
            {inView && (
              <RocketPreviewCanvas
                rocket={activeRocket}
                interactive={false}
                lightBackdrop={false}
                transparent={true}
                environment={activeMode.environment}
                quality={effectiveQuality}
              />
            )}
          </div>

          {/* Floating Aerospace Spec Badge */}
          <div className="hidden sm:flex absolute bottom-6 right-4 z-20 items-center gap-3 px-4 py-2.5 rounded-2xl bg-[#131F33]/92 backdrop-blur-md border border-[#293A54] shadow-[0_14px_32px_rgba(4,9,20,0.55)]">
            <span className="flex items-center justify-center w-6 h-6 rounded-full rv-badge-green">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            </span>
            <div className="text-left">
              <div className="text-[10px] font-display font-semibold uppercase tracking-wider text-[#657386]">
                Live 3D Aerospace Model
              </div>
              <div className="font-display text-xs font-bold text-[#F6F8FC]">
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
          className="group flex flex-col items-center gap-1 text-[11px] font-display font-semibold tracking-[0.18em] uppercase text-[#657386] hover:text-[#F6F8FC] transition"
        >
          <span>Scroll to Explore</span>
          <ChevronDown className="w-5 h-5 text-[#F4A12F] animate-bounce" />
        </button>
      </div>
    </section>
  );
};
