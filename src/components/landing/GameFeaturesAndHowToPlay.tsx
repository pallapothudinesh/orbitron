import React from 'react';
import {
  Camera,
  CheckCircle2,
  Compass,
  Crosshair,
  Flame,
  Gauge,
  Layers,
  Mountain,
  Rocket,
  Sparkles,
  Trophy,
  Wrench,
} from 'lucide-react';
import { GameModeId } from '../../types/game';

interface GameFeaturesSectionProps {
  onPlayMode: (modeId: GameModeId) => void;
  onScrollToCustomize: () => void;
  onOpenSettings: () => void;
}

const FEATURES = [
  {
    title: 'Realistic 3D Rockets',
    desc: 'Multi-section metallic fuselages, PBR roughness/metalness textures, combustion nozzles, glass canopies, and crisp panel detailing.',
    icon: Rocket,
    tag: 'PBR 3D CRAFT',
    accentBg: 'bg-[#FFF1DD] text-[#D97706]',
  },
  {
    title: 'Immersive Space Environments',
    desc: 'Six atmospheric space sectors featuring realistic star fields, nebulae, solar flare lighting, planetary rings, and space stations.',
    icon: Compass,
    tag: '6 SECTORS',
    accentBg: 'bg-[#DCEBFF] text-blue-700',
  },
  {
    title: 'Advanced Customization',
    desc: 'Swap body geometry, hull alloys, engines, wings, nose cones, plasma exhaust colors, weapons, and paint persisted locally.',
    icon: Wrench,
    tag: 'LIVE 3D LAB',
    accentBg: 'bg-[#FFF1DD] text-[#D97706]',
  },
  {
    title: 'Realistic Asteroids',
    desc: 'Six rocky and metallic asteroid archetypes with procedural vertex displacement, impact craters, tumbling physics, and debris shatters.',
    icon: Mountain,
    tag: '6 ROCK TYPES',
    accentBg: 'bg-[#F1F4F8] text-[#172033]',
  },
  {
    title: 'First-Person Cockpit',
    desc: 'Solar Flare 3D cockpit interior with multi-function displays, tactical radar, target-lock reticle, velocity HUD, and flight stick.',
    icon: Crosshair,
    tag: 'SOLAR HUD',
    accentBg: 'bg-[#FFF1DD] text-[#D97706]',
  },
  {
    title: 'Third-Person Camera',
    desc: 'Smooth delta-time chase camera with banking roll response, speed-reactive framing, and controlled impact camera feedback.',
    icon: Camera,
    tag: 'DYNAMIC CHASE',
    accentBg: 'bg-[#DCEBFF] text-blue-700',
  },
  {
    title: 'Combat Systems',
    desc: 'Four distinct armaments (Laser, Dual Laser, Plasma Cannon, Energy Blasters) with overdrive cores and deflector shields.',
    icon: Flame,
    tag: '4 LOADOUTS',
    accentBg: 'bg-[#FFF1DD] text-[#D97706]',
  },
  {
    title: 'Missions and Challenges',
    desc: 'Eight specialized game modes including 3-phase boss battles, space station sieges, checkpoint races, and survival storms.',
    icon: Trophy,
    tag: '8 GAME MODES',
    accentBg: 'bg-[#DCEBFF] text-blue-700',
  },
];

export const GameFeaturesSection: React.FC<GameFeaturesSectionProps> = ({
  onPlayMode,
  onScrollToCustomize,
  onOpenSettings,
}) => {
  return (
    <section
      id="features"
      className="relative scroll-mt-16 w-full py-20 sm:py-24 px-4 sm:px-6 lg:px-8 bg-[#EEF2F7] border-t border-[#E1E7EF]"
    >
      <div className="max-w-7xl mx-auto space-y-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2.5">
            <div className="text-xs font-display font-bold tracking-[0.18em] text-[#D97706] uppercase">
              Game Capabilities
            </div>
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#172033]">
              ENGINEERED FOR DEEP SPACE
            </h2>
            <p className="text-sm sm:text-base text-[#687386] max-w-2xl">
              Every system below runs live inside ROCKETVERSE&apos;s Three.js and WebGL engine — optimized with instanced meshes, object pooling, and Low/Medium/High quality tiers.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onPlayMode('cockpit_simulator')}
              className="px-4 py-2.5 rounded-xl rv-btn-outline-accent text-xs font-display font-bold tracking-wide"
            >
              Launch Cockpit View →
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="px-4 py-2.5 rounded-xl rv-btn-secondary text-xs font-semibold"
            >
              Graphics &amp; FPS Settings
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            const clickable =
              feat.title === 'First-Person Cockpit' || feat.title === 'Advanced Customization';
            return (
              <div
                key={feat.title}
                onClick={
                  feat.title === 'First-Person Cockpit'
                    ? () => onPlayMode('cockpit_simulator')
                    : feat.title === 'Advanced Customization'
                    ? onScrollToCustomize
                    : undefined
                }
                className={`group rv-card rv-card-hover rounded-2xl p-6 flex flex-col justify-between gap-4 ${
                  clickable ? 'cursor-pointer' : ''
                }`}
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`p-2.5 rounded-xl ${feat.accentBg} group-hover:scale-105 transition-transform`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-display font-bold tracking-wider px-2.5 py-1 rounded-full bg-[#F7F9FC] border border-[#E1E7EF] text-[#687386]">
                      {feat.tag}
                    </span>
                  </div>

                  <h3 className="font-display text-base font-bold text-[#172033] group-hover:text-[#D97706] transition-colors">
                    {feat.title}
                  </h3>
                  <p className="text-sm text-[#687386] leading-relaxed">{feat.desc}</p>
                </div>

                <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 pt-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Live in Engine</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

const HOW_TO_PLAY_STEPS = [
  {
    step: '01',
    title: 'Choose your gaming mode',
    desc: 'Pick from Galaxy War, Asteroid Survival, Planet Explorer, Boss Battle, Space Station Defence, Space Racing, or Cockpit Simulator.',
  },
  {
    step: '02',
    title: 'Customize your rocket',
    desc: 'Select hull shape, metallic livery, engine thrusters, wings, weapons, and exhaust effects in real time before launch.',
  },
  {
    step: '03',
    title: 'Launch your mission',
    desc: 'Review your sector objectives on the Mission Briefing screen and ignite your hyperdrive into the 3D arena.',
  },
  {
    step: '04',
    title: 'Explore, compete & upgrade',
    desc: 'Pilot with WASD/Arrows, fire with Space, boost with Shift, collect credits, defeat bosses, and upgrade your ship.',
  },
];

export const HowToPlaySection: React.FC<{ onScrollToModes: () => void }> = ({ onScrollToModes }) => {
  return (
    <section
      id="how-to-play"
      className="relative scroll-mt-16 w-full py-20 sm:py-24 px-4 sm:px-6 lg:px-8 bg-[#F7F9FC] border-t border-[#E1E7EF]"
    >
      <div className="max-w-7xl mx-auto space-y-12">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2.5">
            <div className="text-xs font-display font-bold tracking-[0.18em] text-[#D97706] uppercase">
              Flight Academy &amp; Controls
            </div>
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#172033]">
              HOW TO PLAY
            </h2>
            <p className="text-sm sm:text-base text-[#687386] max-w-2xl">
              Go from hangar assembly to orbital combat in four quick steps.
            </p>
          </div>

          <button
            type="button"
            onClick={onScrollToModes}
            className="inline-flex items-center gap-2 self-start lg:self-auto px-4 py-2.5 rounded-xl rv-btn-secondary text-xs font-display font-bold tracking-wide"
          >
            <Layers className="w-4 h-4 text-[#F39A32]" /> Pick First Mission →
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {HOW_TO_PLAY_STEPS.map((item) => (
              <div
                key={item.step}
                className="rv-card rv-card-hover rounded-2xl p-6 flex flex-col justify-between gap-3"
              >
                <div className="space-y-3">
                  <div className="inline-flex items-center px-3 py-1 rounded-full bg-[#FFF1DD] border border-[#F39A32]/35 font-display text-xs font-bold text-[#D97706]">
                    STEP {item.step}
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#172033]">{item.title}</h3>
                  <p className="text-sm text-[#687386] leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Flight Controls Reference Card */}
          <div className="lg:col-span-4 rv-card rounded-2xl p-6 flex flex-col justify-between gap-5">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-display font-bold tracking-wider text-[#D97706]">
                <Gauge className="w-4 h-4 text-[#F39A32]" /> FLIGHT CONTROLS
              </div>
              <h3 className="font-display text-lg font-bold text-[#172033]">
                Instant Pilot Reference
              </h3>
              <p className="text-xs text-[#687386]">
                Consistent across Third-Person Flight, First-Person Cockpit Simulator, Space Racing, and Online Multiplayer.
              </p>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between p-3 rounded-xl bg-[#F7F9FC] border border-[#E1E7EF]">
                <span className="text-[#172033] font-semibold">Move &amp; Steer</span>
                <div className="flex items-center gap-1 font-mono font-bold text-[#172033]">
                  <kbd className="px-2 py-0.5 rounded bg-[#FFFFFF] border border-[#CBD5E1] shadow-xs">W</kbd>
                  <kbd className="px-2 py-0.5 rounded bg-[#FFFFFF] border border-[#CBD5E1] shadow-xs">A</kbd>
                  <kbd className="px-2 py-0.5 rounded bg-[#FFFFFF] border border-[#CBD5E1] shadow-xs">S</kbd>
                  <kbd className="px-2 py-0.5 rounded bg-[#FFFFFF] border border-[#CBD5E1] shadow-xs">D</kbd>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-[#F7F9FC] border border-[#E1E7EF]">
                <span className="text-[#172033] font-semibold">Fire Weapons</span>
                <kbd className="px-3 py-0.5 rounded bg-[#FFFFFF] border border-[#CBD5E1] font-mono font-bold text-[#172033]">
                  SPACEBAR
                </kbd>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-[#F7F9FC] border border-[#E1E7EF]">
                <span className="text-[#172033] font-semibold">Afterburner Boost</span>
                <kbd className="px-3 py-0.5 rounded bg-[#FFFFFF] border border-[#CBD5E1] font-mono font-bold text-[#172033]">
                  SHIFT
                </kbd>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-[#F7F9FC] border border-[#E1E7EF]">
                <span className="text-[#172033] font-semibold">Pause / Menu</span>
                <kbd className="px-3 py-0.5 rounded bg-[#FFFFFF] border border-[#CBD5E1] font-mono font-bold text-[#172033]">
                  ESC
                </kbd>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-[#172033] bg-[#DCEBFF]/60 border border-[#BFDBFE] rounded-xl px-3.5 py-2.5">
              <Sparkles className="w-4 h-4 text-blue-700 shrink-0" />
              <span>Tip: Trigger Boost (Shift) to outrun incoming enemy barrages and hit race gates faster.</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
