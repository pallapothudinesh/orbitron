import React from 'react';
import {
  Coins,
  Compass,
  Play,
  Rocket,
  Settings,
  Sparkles,
  Trophy,
  Users,
  Wrench,
  Zap,
} from 'lucide-react';
import { AudioManager } from '../audio/AudioManager';
import { GAME_MODES, getGameModeById } from '../data/gameModes';
import { useGameStore } from '../store/useGameStore';
import { RocketPreviewCanvas } from '../three/RocketPreviewCanvas';
import { OrbitronLogo, OrbitronWordmark } from './OrbitronLogo';

export const MainMenu: React.FC = () => {
  const coins = useGameStore((s) => s.coins);
  const highScore = useGameStore((s) => s.highScore);
  const completedModeIds = useGameStore((s) => s.completedModeIds);
  const selectedModeId = useGameStore((s) => s.selectedModeId);
  const activeRocket = useGameStore((s) => s.getActiveRocket());
  const setScreen = useGameStore((s) => s.setScreen);
  const startGameMode = useGameStore((s) => s.startGameMode);

  const activeMode = getGameModeById(selectedModeId);

  const handlePlay = () => {
    AudioManager.unlock();
    AudioManager.startMusic();
    setScreen('missions');
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-gradient-to-br from-[#0B1220] via-[#0E1729] to-[#0B1220] text-[#F6F8FC]">
      {/* LIVE 3D ROCKET ON DEEP SPACE NAVY */}
      <div className="absolute inset-0 z-0">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 74% 48%, rgba(39,137,216,0.2), transparent 48%), radial-gradient(circle at 80% 76%, rgba(244,161,47,0.14), transparent 36%)',
          }}
        />
        <div className="hidden lg:block absolute inset-y-0 right-0 w-[62%] pointer-events-none">
          <RocketPreviewCanvas
            rocket={activeRocket}
            interactive={false}
            lightBackdrop={false}
            transparent={true}
            environment={activeMode.environment}
          />
        </div>
      </div>

      {/* SUBTLE LEFT READABILITY SCRIM */}
      <div className="absolute inset-y-0 left-0 w-1/2 z-10 bg-gradient-to-r from-[#0B1220]/90 via-[#0B1220]/55 to-transparent pointer-events-none" />

      {/* UI FOREGROUND */}
      <div className="relative z-20 h-full flex flex-col justify-between p-6 md:p-10 max-w-7xl mx-auto">
        {/* TOP STATUS BAR */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setScreen('home')}
              className="group focus:outline-none"
              title="Back to Website Home"
            >
              <OrbitronLogo size="sm" className="group-hover:border-[#F4A12F] transition" />
            </button>
            <div>
              <div className="font-display text-xs font-bold tracking-[0.2em] text-[#F4A12F]">
                COMMAND HUB
              </div>
              <div className="text-xs text-[#657386]">
                Active Craft: <span className="font-display text-[#F6F8FC] font-semibold">{activeRocket.name}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setScreen('home')}
              className="px-3.5 py-2 rounded-xl rv-btn-secondary text-xs tracking-wider"
            >
              ← WEBSITE HOME
            </button>
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl rv-badge-orange font-display font-bold text-sm">
              <Coins className="w-4 h-4 text-[#F4A12F]" /> {coins.toLocaleString()} Credits
            </div>
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#131F33] border border-[#293A54] text-[#F6F8FC] font-display font-bold text-sm">
              <Trophy className="w-4 h-4 text-[#2789D8]" /> Best: {highScore.toLocaleString()}
            </div>
          </div>
        </div>

        {/* CENTER TITLE & MENU NAVIGATION */}
        <div className="my-auto max-w-2xl space-y-6">
          <div>
            <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight">
              <OrbitronWordmark className="tracking-tight" />
            </h1>
            <p className="max-w-md text-[#9FB0C7] text-sm sm:text-base mt-2">
              EXPLORE BEYOND. PLAY BEYOND. Build, customize, upgrade, and pilot your 3D starfighter across deep space sectors.
            </p>
          </div>

          <nav className="max-w-md space-y-2.5">
            <button
              onClick={handlePlay}
              className="w-full flex items-center justify-between px-6 py-4 rounded-2xl rv-btn-primary text-base sm:text-lg tracking-wider transform hover:translate-x-1"
            >
              <span className="flex items-center gap-3 font-display font-bold">
                <Play className="w-5 h-5 fill-current" /> PLAY GAME
              </span>
              <span className="text-xs font-sans font-semibold px-2.5 py-0.5 rounded-full bg-[#0B1220]/20 text-[#0B1220]">
                8 GAME MODES
              </span>
            </button>

            <button
              onClick={() => {
                AudioManager.unlock();
                AudioManager.startMusic();
                startGameMode(activeMode.id, false);
              }}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl rv-card hover:border-[#F4A12F] text-xs text-[#F6F8FC] font-semibold tracking-wider transition"
            >
              <span className="font-display font-bold">QUICK LAUNCH: {activeMode.title}</span>
              <span className="text-[11px] font-sans font-medium text-[#657386]">
                {activeMode.subtitle}
              </span>
            </button>

            <button
              onClick={() => {
                AudioManager.unlock();
                setScreen('multiplayer');
              }}
              className="w-full flex items-center justify-between px-5 py-3.5 rounded-2xl rv-btn-blue text-sm tracking-wider transition transform hover:translate-x-1"
            >
              <span className="flex items-center gap-3 font-display font-bold">
                <Users className="w-5 h-5 text-[#2789D8]" /> MULTIPLAYER
              </span>
              <span className="text-[11px] font-sans font-semibold px-2.5 py-0.5 rounded-full bg-[#0B1220]/70 text-[#F6F8FC] border border-[#293A54]">
                CO-OP &amp; ONLINE
              </span>
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                onClick={() => {
                  AudioManager.unlock();
                  setScreen('lab');
                }}
                className="flex items-center gap-3 px-4 py-3.5 rounded-xl rv-card hover:border-[#F4A12F] text-[#F6F8FC] text-xs tracking-wider font-semibold transition"
              >
                <Sparkles className="w-4 h-4 text-[#F4A12F]" /> CUSTOMIZE ROCKET
              </button>

              <button
                onClick={() => {
                  AudioManager.unlock();
                  setScreen('garage');
                }}
                className="flex items-center gap-3 px-4 py-3.5 rounded-xl rv-card hover:border-[#F4A12F] text-[#F6F8FC] text-xs tracking-wider font-semibold transition"
              >
                <Rocket className="w-4 h-4 text-[#F4A12F]" /> ROCKET GARAGE
              </button>

              <button
                onClick={() => {
                  AudioManager.unlock();
                  setScreen('upgrades');
                }}
                className="flex items-center gap-3 px-4 py-3.5 rounded-xl rv-card hover:border-[#2789D8] text-[#F6F8FC] text-xs tracking-wider font-semibold transition"
              >
                <Zap className="w-4 h-4 text-[#2789D8]" /> UPGRADES
              </button>

              <button
                onClick={() => {
                  AudioManager.unlock();
                  setScreen('missions');
                }}
                className="flex items-center gap-3 px-4 py-3.5 rounded-xl rv-card hover:border-[#2789D8] text-[#F6F8FC] text-xs tracking-wider font-semibold transition"
              >
                <Compass className="w-4 h-4 text-emerald-400" /> MISSIONS
              </button>
            </div>

            <button
              onClick={() => {
                AudioManager.unlock();
                setScreen('explorer');
              }}
              className="w-full flex items-center justify-between px-5 py-3 rounded-2xl rv-btn-outline-accent text-xs tracking-wider"
            >
              <span className="flex items-center gap-2.5">
                <Compass className="w-4 h-4 text-[#F4A12F]" /> SPACE EXPLORER (NASA 3D MUSEUM)
              </span>
              <span className="text-[10px] font-display font-bold px-2 py-0.5 rounded-full bg-[#0B1220] text-[#F4A12F] border border-[#293A54]">
                61 CRAFT
              </span>
            </button>

            <button
              onClick={() => {
                AudioManager.unlock();
                setScreen('settings');
              }}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl rv-btn-secondary text-xs tracking-widest"
            >
              <Settings className="w-4 h-4" /> SETTINGS
            </button>
          </nav>
        </div>

        {/* BOTTOM FLIGHT CONTROLS GUIDE */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="rv-card rounded-xl px-4 py-2.5 flex flex-wrap items-center gap-4 text-xs text-[#9FB0C7]">
            <span className="font-display text-[#F6F8FC] font-bold flex items-center gap-1.5">
              <Wrench className="w-3.5 h-3.5 text-[#F4A12F]" /> FLIGHT CONTROLS:
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-[#0B1220] border border-[#293A54] text-[#F6F8FC]">W A S D</kbd> /{' '}
              <kbd className="px-1.5 py-0.5 rounded bg-[#0B1220] border border-[#293A54] text-[#F6F8FC]">ARROWS</kbd> Fly
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-[#0B1220] border border-[#293A54] text-[#F6F8FC]">SPACE</kbd> Shoot
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-[#0B1220] border border-[#293A54] text-[#F6F8FC]">SHIFT</kbd> Boost
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-[#0B1220] border border-[#293A54] text-[#F6F8FC]">ESC</kbd> Pause
            </span>
          </div>

          <div className="font-display text-xs font-semibold text-[#657386]">
            Modes Cleared: <span className="text-[#F6F8FC]">{completedModeIds.length} / {GAME_MODES.length}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
