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
    accentBg: 'bg-[#F4A12F]/15 text-[#F4A12F] border border-[#F4A12F]/35',
  },
  {
    title: 'Immersive Space Environments',
    desc: 'Six atmospheric space sectors featuring realistic star fields, nebulae, solar flare lighting, planetary rings, and space stations.',
    icon: Compass,
    tag: '6 SECTORS',
    accentBg: 'bg-[#2789D8]/18 text-[#2789D8] border border-[#2789D8]/40',
  },
  {
    title: 'Advanced Customization',
    desc: 'Swap body geometry, hull alloys, engines, wings, nose cones, plasma exhaust colors, weapons, and paint persisted locally.',
    icon: Wrench,
    tag: 'LIVE 3D LAB',
    accentBg: 'bg-[#F4A12F]/15 text-[#F4A12F] border border-[#F4A12F]/35',
  },
  {
    title: 'Realistic Asteroids',
    desc: 'Six rocky and metallic asteroid archetypes with procedural vertex displacement, impact craters, tumbling physics, and debris shatters.',
    icon: Mountain,
    tag: '6 ROCK TYPES',
    accentBg: 'bg-[#2789D8]/18 text-[#93C5FD] border border-[#293A54]',
  },
  {
    title: 'First-Person Cockpit',
    desc: 'Solar Flare 3D cockpit interior with multi-function displays, tactical radar, target-lock reticle, velocity HUD, and flight stick.',
    icon: Crosshair,
    tag: 'SOLAR HUD',
    accentBg: 'bg-[#F4A12F]/15 text-[#F4A12F] border border-[#F4A12F]/35',
  },
  {
    title: 'Third-Person Camera',
    desc: 'Smooth delta-time chase camera with banking roll response, speed-reactive framing, and controlled impact camera feedback.',
    icon: Camera,
    tag: 'DYNAMIC CHASE',
    accentBg: 'bg-[#2789D8]/18 text-[#2789D8] border border-[#2789D8]/40',
  },
  {
    title: 'Combat Systems',
    desc: 'Four distinct armaments (Laser, Dual Laser, Plasma Cannon, Energy Blasters) with overdrive cores and deflector shields.',
    icon: Flame,
    tag: '4 LOADOUTS',
    accentBg: 'bg-[#F4A12F]/15 text-[#F4A12F] border border-[#F4A12F]/35',
  },
  {
    title: 'Missions and Challenges',
    desc: 'Eight specialized game modes including 3-phase boss battles, space station sieges, checkpoint races, and survival storms.',
    icon: Trophy,
    tag: '8 GAME MODES',
    accentBg: 'bg-[#2789D8]/18 text-[#2789D8] border border-[#2789D8]/40',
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
      className="relative scroll-mt-16 w-full py-20 sm:py-24 px-4 sm:px-6 lg:px-8 bg-[#0E1729] border-t border-[#293A54]"
    >
      <div className="max-w-7xl mx-auto space-y-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2.5">
            <div className="text-xs font-display font-bold tracking-[0.18em] text-[#F4A12F] uppercase">
              Game Capabilities
            </div>
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#F6F8FC]">
              ENGINEERED FOR DEEP SPACE
            </h2>
            <p className="text-sm sm:text-base text-[#9FB0C7] max-w-2xl">
              Every system below runs live inside ORBITRON&apos;s Three.js and WebGL engine — optimized with instanced meshes, object pooling, and Low/Medium/High quality tiers.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onPlayMode('cockpit_simulator')}
              className="px-4 py-2.5 rounded-xl rv-btn-outline-accent text-xs tracking-wide"
            >
              Launch Cockpit View →
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="px-4 py-2.5 rounded-xl rv-btn-blue text-xs"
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
                    <span className="text-[10px] font-display font-bold tracking-wider px-2.5 py-1 rounded-full bg-[#0B1220] border border-[#293A54] text-[#657386]">
                      {feat.tag}
                    </span>
                  </div>

                  <h3 className="font-display text-base font-bold text-[#F6F8FC] group-hover:text-[#F4A12F] transition-colors">
                    {feat.title}
                  </h3>
                  <p className="text-sm text-[#9FB0C7] leading-relaxed">{feat.desc}</p>
                </div>

                <div className="inline-flex items-center gap-1.5 self-start text-xs font-semibold px-2.5 py-1 rounded-full rv-badge-green">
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
      className="relative scroll-mt-16 w-full py-20 sm:py-24 px-4 sm:px-6 lg:px-8 bg-[#0E1729] border-t border-[#293A54]"
    >
      <div className="max-w-7xl mx-auto space-y-12">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2.5">
            <div className="text-xs font-display font-bold tracking-[0.18em] text-[#F4A12F] uppercase">
              Flight Academy &amp; Controls
            </div>
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#F6F8FC]">
              HOW TO PLAY
            </h2>
            <p className="text-sm sm:text-base text-[#9FB0C7] max-w-2xl">
              Go from hangar assembly to orbital combat in four quick steps.
            </p>
          </div>

          <button
            type="button"
            onClick={onScrollToModes}
            className="inline-flex items-center gap-2 self-start lg:self-auto px-4 py-2.5 rounded-xl rv-btn-blue text-xs tracking-wide"
          >
            <Layers className="w-4 h-4 text-[#2789D8]" /> Pick First Mission →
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
                  <div className="inline-flex items-center px-3 py-1 rounded-full rv-badge-orange font-display text-xs font-bold">
                    STEP {item.step}
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#F6F8FC]">{item.title}</h3>
                  <p className="text-sm text-[#9FB0C7] leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Flight Controls Reference Card */}
          <div className="lg:col-span-4 rv-card rounded-2xl p-6 flex flex-col justify-between gap-5">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-display font-bold tracking-wider text-[#F4A12F]">
                <Gauge className="w-4 h-4 text-[#F4A12F]" /> FLIGHT CONTROLS
              </div>
              <h3 className="font-display text-lg font-bold text-[#F6F8FC]">
                Instant Pilot Reference
              </h3>
              <p className="text-xs text-[#9FB0C7]">
                Consistent across Third-Person Flight, First-Person Cockpit Simulator, Space Racing, and Online Multiplayer.
              </p>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between p-3 rounded-xl bg-[#0B1220] border border-[#293A54]">
                <span className="text-[#F6F8FC] font-semibold">Move &amp; Steer</span>
                <div className="flex items-center gap-1 font-mono font-bold text-[#F6F8FC]">
                  <kbd className="px-2 py-0.5 rounded bg-[#131F33] border border-[#293A54]">W</kbd>
                  <kbd className="px-2 py-0.5 rounded bg-[#131F33] border border-[#293A54]">A</kbd>
                  <kbd className="px-2 py-0.5 rounded bg-[#131F33] border border-[#293A54]">S</kbd>
                  <kbd className="px-2 py-0.5 rounded bg-[#131F33] border border-[#293A54]">D</kbd>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-[#0B1220] border border-[#293A54]">
                <span className="text-[#F6F8FC] font-semibold">Fire Weapons</span>
                <kbd className="px-3 py-0.5 rounded bg-[#131F33] border border-[#293A54] font-mono font-bold text-[#F6F8FC]">
                  SPACEBAR
                </kbd>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-[#0B1220] border border-[#293A54]">
                <span className="text-[#F6F8FC] font-semibold">Afterburner Boost</span>
                <kbd className="px-3 py-0.5 rounded bg-[#131F33] border border-[#293A54] font-mono font-bold text-[#F6F8FC]">
                  SHIFT
                </kbd>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-[#0B1220] border border-[#293A54]">
                <span className="text-[#F6F8FC] font-semibold">Pause / Menu</span>
                <kbd className="px-3 py-0.5 rounded bg-[#131F33] border border-[#293A54] font-mono font-bold text-[#F6F8FC]">
                  ESC
                </kbd>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-[#F6F8FC] rv-badge-blue rounded-xl px-3.5 py-2.5">
              <Sparkles className="w-4 h-4 text-[#2789D8] shrink-0" />
              <span>Tip: Trigger Boost (Shift) to outrun incoming enemy barrages and hit race gates faster.</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
