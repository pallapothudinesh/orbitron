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
    <div className="relative w-full h-full overflow-hidden bg-gradient-to-br from-[#FFFFFF] via-[#F7F9FC] to-[#EEF2F7] text-[#172033]">
      {/* LIVE 3D ROCKET ON LIGHT AEROSPACE BACKDROP */}
      <div className="absolute inset-0 z-0">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 74% 48%, rgba(220,235,255,0.9), transparent 48%), radial-gradient(circle at 80% 76%, rgba(255,241,221,0.8), transparent 36%)',
          }}
        />
        <div className="hidden lg:block absolute inset-y-0 right-0 w-[62%] pointer-events-none">
          <RocketPreviewCanvas
            rocket={activeRocket}
            interactive={false}
            lightBackdrop={true}
            transparent={true}
            environment={activeMode.environment}
          />
        </div>
      </div>

      {/* SUBTLE LEFT READABILITY SCRIM */}
      <div className="absolute inset-y-0 left-0 w-1/2 z-10 bg-gradient-to-r from-[#FFFFFF]/80 to-transparent pointer-events-none" />

      {/* UI FOREGROUND */}
      <div className="relative z-20 h-full flex flex-col justify-between p-6 md:p-10 max-w-7xl mx-auto">
        {/* TOP STATUS BAR */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setScreen('home')}
              className="w-10 h-10 rounded-xl bg-[#FFF1DD] border border-[#F39A32]/40 flex items-center justify-center text-[#172033] hover:border-[#D97706] transition"
              title="Back to Website Home"
            >
              <Rocket className="w-5 h-5 text-[#D97706]" />
            </button>
            <div>
              <div className="font-display text-xs font-bold tracking-[0.2em] text-[#D97706]">
                COMMAND HUB
              </div>
              <div className="text-xs text-[#687386]">
                Active Craft: <span className="text-[#172033] font-semibold">{activeRocket.name}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setScreen('home')}
              className="px-3.5 py-2 rounded-xl rv-btn-secondary text-xs font-display font-bold tracking-wider"
            >
              ← WEBSITE HOME
            </button>
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFF1DD] border border-[#F39A32]/40 text-[#D97706] font-bold text-sm">
              <Coins className="w-4 h-4 text-[#F39A32]" /> {coins.toLocaleString()} Credits
            </div>
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFFFFF] border border-[#E1E7EF] text-[#172033] font-bold text-sm shadow-sm">
              <Trophy className="w-4 h-4 text-[#F39A32]" /> Best: {highScore.toLocaleString()}
            </div>
          </div>
        </div>

        {/* CENTER TITLE & MENU NAVIGATION */}
        <div className="my-auto max-w-2xl space-y-6">
          <div>
            <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-[#172033]">
              ROCKET<span className="text-[#F39A32]">VERSE</span>
            </h1>
            <p className="max-w-md text-[#687386] text-sm sm:text-base mt-2">
              Build, customize, upgrade, and pilot your 3D starfighter across deep space combat sectors.
            </p>
          </div>

          <nav className="max-w-md space-y-2.5">
            <button
              onClick={handlePlay}
              className="w-full flex items-center justify-between px-6 py-4 rounded-2xl rv-btn-primary font-display font-bold text-lg tracking-wider transform hover:translate-x-1"
            >
              <span className="flex items-center gap-3">
                <Play className="w-5 h-5 fill-current" /> PLAY GAME
              </span>
              <span className="text-xs font-sans font-bold px-2.5 py-0.5 rounded-full bg-white/25 text-white">
                8 GAME MODES
              </span>
            </button>

            <button
              onClick={() => {
                AudioManager.unlock();
                AudioManager.startMusic();
                startGameMode(activeMode.id, false);
              }}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl rv-card hover:border-[#F39A32] text-xs text-[#172033] font-display font-bold tracking-wider transition"
            >
              <span>QUICK LAUNCH: {activeMode.title}</span>
              <span className="text-[11px] font-sans font-medium text-[#687386]">
                {activeMode.subtitle}
              </span>
            </button>

            <button
              onClick={() => {
                AudioManager.unlock();
                setScreen('multiplayer');
              }}
              className="w-full flex items-center justify-between px-5 py-3.5 rounded-2xl bg-[#DCEBFF] hover:bg-[#c7e0ff] border border-[#BFDBFE] text-[#172033] font-display font-bold text-sm tracking-wider transition transform hover:translate-x-1"
            >
              <span className="flex items-center gap-3">
                <Users className="w-5 h-5 text-blue-700" /> MULTIPLAYER
              </span>
              <span className="text-[11px] font-sans font-bold px-2.5 py-0.5 rounded-full bg-white text-blue-800">
                CO-OP &amp; ONLINE
              </span>
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                onClick={() => {
                  AudioManager.unlock();
                  setScreen('lab');
                }}
                className="flex items-center gap-3 px-4 py-3.5 rounded-xl rv-card hover:border-[#F39A32] text-[#172033] font-display text-xs tracking-wider font-bold transition"
              >
                <Sparkles className="w-4 h-4 text-[#F39A32]" /> CUSTOMIZE ROCKET
              </button>

              <button
                onClick={() => {
                  AudioManager.unlock();
                  setScreen('garage');
                }}
                className="flex items-center gap-3 px-4 py-3.5 rounded-xl rv-card hover:border-[#F39A32] text-[#172033] font-display text-xs tracking-wider font-bold transition"
              >
                <Rocket className="w-4 h-4 text-[#F39A32]" /> ROCKET GARAGE
              </button>

              <button
                onClick={() => {
                  AudioManager.unlock();
                  setScreen('upgrades');
                }}
                className="flex items-center gap-3 px-4 py-3.5 rounded-xl rv-card hover:border-[#F39A32] text-[#172033] font-display text-xs tracking-wider font-bold transition"
              >
                <Zap className="w-4 h-4 text-[#D97706]" /> UPGRADES
              </button>

              <button
                onClick={() => {
                  AudioManager.unlock();
                  setScreen('missions');
                }}
                className="flex items-center gap-3 px-4 py-3.5 rounded-xl rv-card hover:border-[#F39A32] text-[#172033] font-display text-xs tracking-wider font-bold transition"
              >
                <Compass className="w-4 h-4 text-emerald-700" /> MISSIONS
              </button>
            </div>

            <button
              onClick={() => {
                AudioManager.unlock();
                setScreen('explorer');
              }}
              className="w-full flex items-center justify-between px-5 py-3 rounded-2xl rv-btn-outline-accent font-display font-bold text-xs tracking-wider"
            >
              <span className="flex items-center gap-2.5">
                <Compass className="w-4 h-4 text-[#D97706]" /> SPACE EXPLORER (NASA 3D MUSEUM)
              </span>
              <span className="text-[10px] font-sans font-bold px-2 py-0.5 rounded-full bg-white text-[#D97706]">
                18 REAL CRAFT
              </span>
            </button>

            <button
              onClick={() => {
                AudioManager.unlock();
                setScreen('settings');
              }}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl rv-btn-secondary font-display text-xs tracking-widest font-bold"
            >
              <Settings className="w-4 h-4" /> SETTINGS
            </button>
          </nav>
        </div>

        {/* BOTTOM FLIGHT CONTROLS GUIDE */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="rv-card rounded-xl px-4 py-2.5 flex flex-wrap items-center gap-4 text-xs text-[#687386]">
            <span className="font-display text-[#172033] font-bold flex items-center gap-1.5">
              <Wrench className="w-3.5 h-3.5 text-[#F39A32]" /> FLIGHT CONTROLS:
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-[#F7F9FC] border border-[#CBD5E1] text-[#172033]">W A S D</kbd> /{' '}
              <kbd className="px-1.5 py-0.5 rounded bg-[#F7F9FC] border border-[#CBD5E1] text-[#172033]">ARROWS</kbd> Fly
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-[#F7F9FC] border border-[#CBD5E1] text-[#172033]">SPACE</kbd> Shoot
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-[#F7F9FC] border border-[#CBD5E1] text-[#172033]">SHIFT</kbd> Boost
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-[#F7F9FC] border border-[#CBD5E1] text-[#172033]">ESC</kbd> Pause
            </span>
          </div>

          <div className="text-xs font-semibold text-[#687386]">
            Modes Cleared: {completedModeIds.length} / {GAME_MODES.length}
          </div>
        </div>
      </div>
    </div>
  );
};
