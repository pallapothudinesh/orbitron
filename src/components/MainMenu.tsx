import React from 'react';
import {
  Coins,
  Compass,
  Layers,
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
import { getCosmicTemplateById } from '../data/cosmicTemplates';
import { GAME_MODES, getGameModeById } from '../data/gameModes';
import { useGameStore } from '../store/useGameStore';
import { RocketPreviewCanvas } from '../three/RocketPreviewCanvas';

export const MainMenu: React.FC = () => {
  const coins = useGameStore((s) => s.coins);
  const highScore = useGameStore((s) => s.highScore);
  const completedModeIds = useGameStore((s) => s.completedModeIds);
  const selectedModeId = useGameStore((s) => s.selectedModeId);
  const activeTemplateId = useGameStore((s) => s.activeTemplateId);
  const activeRocket = useGameStore((s) => s.getActiveRocket());
  const setScreen = useGameStore((s) => s.setScreen);
  const startGameMode = useGameStore((s) => s.startGameMode);

  const activeMode = getGameModeById(selectedModeId);
  const activeTemplate = getCosmicTemplateById(activeTemplateId);
  const isCosmicTheme = activeTemplate !== null;

  const handlePlay = () => {
    AudioManager.unlock();
    AudioManager.startMusic();
    setScreen('missions');
  };

  return (
    <div
      className={`relative w-full h-full overflow-hidden ${isCosmicTheme ? '' : 'bg-[#040610]'}`}
      style={isCosmicTheme ? { backgroundColor: activeTemplate.palette.background } : undefined}
    >
      {/* LIVE 3D ROCKET & SPACE BACKDROP */}
      <div className="absolute inset-0 z-0">
        <RocketPreviewCanvas
          rocket={activeRocket}
          interactive={false}
          environment={activeMode.environment}
        />
      </div>

      {/* FUTURISTIC / EDITORIAL VIGNETTE */}
      {isCosmicTheme ? (
        <div
          className="absolute inset-0 z-10 pointer-events-none"
          style={{
            background: `linear-gradient(to right, ${activeTemplate.palette.background}EB 0%, ${activeTemplate.palette.background}80 48%, ${activeTemplate.palette.background}24 100%)`,
          }}
        />
      ) : (
        <div className="absolute inset-0 z-10 bg-gradient-to-r from-[#040610]/90 via-[#040610]/45 to-transparent pointer-events-none" />
      )}

      {/* UI FOREGROUND */}
      <div className="relative z-20 h-full flex flex-col justify-between p-6 md:p-10 max-w-7xl mx-auto">
        {/* TOP STATUS BAR */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={
                isCosmicTheme
                  ? 'w-10 h-10 rounded-md border border-[var(--ct-border-strong)] bg-[var(--ct-surface)] flex items-center justify-center'
                  : 'w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-purple-600 flex items-center justify-center shadow-[0_0_20px_rgba(0,240,255,0.5)]'
              }
            >
              <Rocket
                className={`w-5 h-5 ${isCosmicTheme ? 'text-[var(--ct-fg)]' : 'text-slate-950'}`}
              />
            </div>
            <div>
              <div
                className={`font-display text-xs tracking-[0.3em] ${
                  isCosmicTheme ? 'text-[var(--ct-muted)]' : 'text-cyan-400'
                }`}
              >
                GALACTIC COMBAT SIMULATOR
              </div>
              <div className={`text-xs ${isCosmicTheme ? 'text-[var(--ct-muted)]' : 'text-slate-400'}`}>
                Active Craft:{' '}
                <span
                  className={`font-semibold ${isCosmicTheme ? 'text-[var(--ct-fg)]' : 'text-white'}`}
                >
                  {activeRocket.name}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              className={`flex items-center gap-2 px-4 py-2 glass-panel font-bold text-sm ${
                isCosmicTheme ? 'rounded-md text-[var(--ct-fg)]' : 'rounded-xl text-amber-300'
              }`}
            >
              <Coins className="w-4 h-4" /> {coins.toLocaleString()} Credits
            </div>
            <div
              className={`flex items-center gap-2 px-4 py-2 glass-panel font-bold text-sm ${
                isCosmicTheme ? 'rounded-md text-[var(--ct-fg)]' : 'rounded-xl text-cyan-300'
              }`}
            >
              <Trophy className="w-4 h-4" /> Best: {highScore.toLocaleString()}
            </div>
          </div>
        </div>

        {/* CENTER TITLE & MENU NAVIGATION */}
        <div className="my-auto max-w-2xl space-y-5">
          <div>
            <h1
              className={
                isCosmicTheme
                  ? 'inline-block w-fit font-display text-3xl sm:text-5xl md:text-6xl font-black tracking-wider text-[var(--ct-fg)] pr-1 [text-shadow:0_2px_18px_rgba(0,0,0,0.85)]'
                  : 'inline-block w-fit font-display text-3xl sm:text-5xl md:text-6xl font-black tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-white to-purple-400 [filter:drop-shadow(0_0_18px_rgba(0,240,255,0.55))] pr-1'
              }
            >
              ROCKETVERSE
            </h1>
            <p
              className={`max-w-md text-sm sm:text-base mt-2 ${
                isCosmicTheme ? 'text-[var(--ct-muted)]' : 'text-slate-300'
              }`}
            >
              Build, customize, upgrade, and pilot your 3D starfighter across deep space combat sectors.
            </p>
          </div>

          <nav className="max-w-md space-y-2">
            <button
              onClick={handlePlay}
              className={
                isCosmicTheme
                  ? 'w-full flex items-center justify-between px-6 py-3.5 rounded-md border border-[var(--ct-border-strong)] font-display font-black text-lg tracking-wider transition transform hover:translate-x-1 hover:opacity-95 shadow-[0_12px_28px_rgba(0,0,0,0.6)]'
                  : 'w-full flex items-center justify-between px-6 py-4 rounded-2xl bg-gradient-to-r from-cyan-500 via-sky-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-display font-black text-lg tracking-wider shadow-[0_0_28px_rgba(0,240,255,0.45)] transition transform hover:translate-x-1'
              }
              style={
                isCosmicTheme
                  ? {
                      backgroundColor: activeTemplate.palette.primary,
                      color: activeTemplate.palette.background,
                    }
                  : undefined
              }
            >
              <span className="flex items-center gap-3">
                <Play className="w-5 h-5 fill-current" /> PLAY GAME
              </span>
              <span
                className={
                  isCosmicTheme
                    ? 'text-xs font-sans font-bold px-2.5 py-0.5 rounded-sm border border-current/25 opacity-80'
                    : 'text-xs font-sans font-bold px-2.5 py-0.5 rounded-full bg-slate-950/25'
                }
              >
                8 GAME MODES
              </span>
            </button>

            <button
              onClick={() => {
                AudioManager.unlock();
                AudioManager.startMusic();
                startGameMode(activeMode.id, false);
              }}
              className={`w-full flex items-center justify-between px-4 py-2.5 glass-panel text-xs font-display font-bold tracking-wider transition ${
                isCosmicTheme
                  ? 'rounded-md hover:border-[var(--ct-border-strong)] text-[var(--ct-fg)]'
                  : 'rounded-xl hover:border-cyan-400 text-cyan-300'
              }`}
            >
              <span>QUICK LAUNCH: {activeMode.title}</span>
              <span
                className={`text-[11px] ${
                  isCosmicTheme ? 'text-[var(--ct-muted)]' : 'text-slate-400'
                }`}
              >
                {activeMode.subtitle}
              </span>
            </button>

            <button
              onClick={() => {
                AudioManager.unlock();
                setScreen('multiplayer');
              }}
              className={
                isCosmicTheme
                  ? 'w-full flex items-center justify-between px-5 py-3 rounded-md glass-panel border-[var(--ct-border-strong)] hover:border-[var(--ct-fg)] text-[var(--ct-fg)] font-display font-black text-sm tracking-wider transition transform hover:translate-x-1'
                  : 'w-full flex items-center justify-between px-5 py-3.5 rounded-2xl bg-gradient-to-r from-purple-600/90 via-fuchsia-600/90 to-indigo-600/90 hover:from-purple-500 hover:to-indigo-500 border border-purple-400/50 text-white font-display font-black text-sm tracking-wider shadow-[0_0_24px_rgba(168,85,247,0.35)] transition transform hover:translate-x-1'
              }
            >
              <span className="flex items-center gap-3">
                <Users className="w-5 h-5" /> MULTIPLAYER
              </span>
              <span
                className={
                  isCosmicTheme
                    ? 'text-[11px] font-sans font-bold px-2.5 py-0.5 rounded-sm border border-[var(--ct-border)] text-[var(--ct-muted)]'
                    : 'text-[11px] font-sans font-bold px-2.5 py-0.5 rounded-full bg-slate-950/35 text-purple-100'
                }
              >
                CO-OP &amp; ONLINE
              </span>
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                onClick={() => {
                  AudioManager.unlock();
                  setScreen('lab');
                }}
                className={`flex items-center gap-3 px-4 py-3 glass-panel-purple font-display text-xs tracking-wider font-bold transition transform hover:translate-x-0.5 ${
                  isCosmicTheme
                    ? 'rounded-md hover:border-[var(--ct-border-strong)] text-[var(--ct-fg)]'
                    : 'rounded-xl hover:border-purple-400 text-white'
                }`}
              >
                <Sparkles
                  className={`w-4 h-4 ${isCosmicTheme ? 'text-[var(--ct-muted)]' : 'text-purple-400'}`}
                />{' '}
                CUSTOMIZE ROCKET
              </button>

              <button
                onClick={() => {
                  AudioManager.unlock();
                  setScreen('garage');
                }}
                className={`flex items-center gap-3 px-4 py-3 glass-panel font-display text-xs tracking-wider font-bold transition transform hover:translate-x-0.5 ${
                  isCosmicTheme
                    ? 'rounded-md hover:border-[var(--ct-border-strong)] text-[var(--ct-fg)]'
                    : 'rounded-xl hover:border-cyan-400 text-white'
                }`}
              >
                <Rocket
                  className={`w-4 h-4 ${isCosmicTheme ? 'text-[var(--ct-muted)]' : 'text-cyan-400'}`}
                />{' '}
                ROCKET GARAGE
              </button>

              <button
                onClick={() => {
                  AudioManager.unlock();
                  setScreen('upgrades');
                }}
                className={`flex items-center gap-3 px-4 py-3 glass-panel font-display text-xs tracking-wider font-bold transition transform hover:translate-x-0.5 ${
                  isCosmicTheme
                    ? 'rounded-md hover:border-[var(--ct-border-strong)] text-[var(--ct-fg)]'
                    : 'rounded-xl hover:border-orange-400 text-white'
                }`}
              >
                <Zap
                  className={`w-4 h-4 ${isCosmicTheme ? 'text-[var(--ct-muted)]' : 'text-orange-400'}`}
                />{' '}
                UPGRADES
              </button>

              <button
                onClick={() => {
                  AudioManager.unlock();
                  setScreen('missions');
                }}
                className={`flex items-center gap-3 px-4 py-3 glass-panel font-display text-xs tracking-wider font-bold transition transform hover:translate-x-0.5 ${
                  isCosmicTheme
                    ? 'rounded-md hover:border-[var(--ct-border-strong)] text-[var(--ct-fg)]'
                    : 'rounded-xl hover:border-cyan-400 text-white'
                }`}
              >
                <Compass
                  className={`w-4 h-4 ${isCosmicTheme ? 'text-[var(--ct-muted)]' : 'text-emerald-400'}`}
                />{' '}
                MISSIONS
              </button>
            </div>

            <button
              onClick={() => {
                AudioManager.unlock();
                setScreen('templates');
              }}
              className={
                isCosmicTheme
                  ? 'w-full flex items-center justify-between px-4 py-2.5 rounded-md glass-panel border-[var(--ct-border-strong)] hover:border-[var(--ct-fg)] text-[var(--ct-fg)] font-display text-xs tracking-wider font-bold transition transform hover:translate-x-0.5'
                  : 'w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-[#0B0A08]/85 border border-[#E8E1CC]/25 hover:border-[#E8E1CC]/65 text-[#E8E1CC] font-display text-xs tracking-wider font-bold transition transform hover:translate-x-0.5'
              }
            >
              <span className="flex items-center gap-2.5">
                <Layers
                  className={`w-4 h-4 ${isCosmicTheme ? 'text-[var(--ct-fg)]' : 'text-[#E8E1CC]'}`}
                />{' '}
                COSMIC TEMPLATES
              </span>
              {activeTemplate ? (
                <span className="text-[10px] font-sans font-semibold px-2 py-0.5 rounded-sm border border-[var(--ct-border-strong)] bg-[var(--ct-surface)] text-[var(--ct-fg)] tracking-widest uppercase">
                  {activeTemplate.name}
                </span>
              ) : (
                <span className="text-[10px] font-sans font-semibold px-2 py-0.5 rounded-sm border border-[#E8E1CC]/20 text-[#8A867D] tracking-widest uppercase">
                  7 THEMES
                </span>
              )}
            </button>

            <button
              onClick={() => {
                AudioManager.unlock();
                setScreen('settings');
              }}
              className={
                isCosmicTheme
                  ? 'w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-md glass-panel border-[var(--ct-border)] hover:border-[var(--ct-border-strong)] text-[var(--ct-muted)] hover:text-[var(--ct-fg)] font-display text-xs tracking-widest font-bold transition'
                  : 'w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700/80 hover:border-slate-500 text-slate-300 hover:text-white font-display text-xs tracking-widest font-bold transition'
              }
            >
              <Settings className="w-4 h-4" /> SETTINGS
            </button>
          </nav>
        </div>

        {/* BOTTOM FLIGHT CONTROLS GUIDE */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div
            className={`glass-panel px-4 py-2.5 flex flex-wrap items-center gap-4 text-xs ${
              isCosmicTheme ? 'rounded-md text-[var(--ct-fg)]' : 'rounded-xl text-slate-300'
            }`}
          >
            <span
              className={`font-display font-bold flex items-center gap-1.5 ${
                isCosmicTheme ? 'text-[var(--ct-fg)]' : 'text-cyan-400'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" /> FLIGHT CONTROLS:
            </span>
            <span>
              <kbd
                className={
                  isCosmicTheme
                    ? 'px-1.5 py-0.5 rounded-sm bg-[var(--ct-surface)] border border-[var(--ct-border)] text-[var(--ct-fg)]'
                    : 'px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600 text-white'
                }
              >
                W A S D
              </kbd>{' '}
              /{' '}
              <kbd
                className={
                  isCosmicTheme
                    ? 'px-1.5 py-0.5 rounded-sm bg-[var(--ct-surface)] border border-[var(--ct-border)] text-[var(--ct-fg)]'
                    : 'px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600 text-white'
                }
              >
                ARROWS
              </kbd>{' '}
              Fly
            </span>
            <span>
              <kbd
                className={
                  isCosmicTheme
                    ? 'px-1.5 py-0.5 rounded-sm bg-[var(--ct-surface)] border border-[var(--ct-border)] text-[var(--ct-fg)]'
                    : 'px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600 text-white'
                }
              >
                SPACE
              </kbd>{' '}
              Shoot
            </span>
            <span>
              <kbd
                className={
                  isCosmicTheme
                    ? 'px-1.5 py-0.5 rounded-sm bg-[var(--ct-surface)] border border-[var(--ct-border)] text-[var(--ct-fg)]'
                    : 'px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600 text-white'
                }
              >
                SHIFT
              </kbd>{' '}
              Boost
            </span>
            <span>
              <kbd
                className={
                  isCosmicTheme
                    ? 'px-1.5 py-0.5 rounded-sm bg-[var(--ct-surface)] border border-[var(--ct-border)] text-[var(--ct-fg)]'
                    : 'px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600 text-white'
                }
              >
                ESC
              </kbd>{' '}
              Pause
            </span>
          </div>

          <div className={`text-xs ${isCosmicTheme ? 'text-[var(--ct-muted)]' : 'text-slate-500'}`}>
            Modes Cleared: {completedModeIds.length} / {GAME_MODES.length}
          </div>
        </div>
      </div>
    </div>
  );
};
