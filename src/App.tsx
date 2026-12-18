/// <reference types="vite/client" />
import React, { Suspense, useEffect, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { CosmicBackdropLayer } from './components/CosmicBackdropLayer';
import { CosmicTemplatesScreen } from './components/CosmicTemplatesScreen';
import { CustomizationLab } from './components/CustomizationLab';
import { GameHud } from './components/GameHud';
import { MainMenu } from './components/MainMenu';
import { MultiplayerHud } from './components/MultiplayerHud';
import { MultiplayerLobby } from './components/MultiplayerLobby';
import { MultiplayerMenu } from './components/MultiplayerMenu';
import { RocketGarage } from './components/RocketGarage';
import { SelectMissionScreen } from './components/SelectMissionScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { UpgradesScreen } from './components/UpgradesScreen';
import { useGameStore } from './store/useGameStore';
import { useMultiplayerStore } from './store/useMultiplayerStore';
import { GameScene } from './three/GameScene';
import { MultiplayerScene } from './three/MultiplayerScene';
import { GraphicsQuality } from './types/game';

const DevPerfTracker = import.meta.env.DEV
  ? React.lazy(() =>
      import('./components/DevPerfMonitor').then((m) => ({ default: m.DevPerfTracker }))
    )
  : null;

const DevPerfMonitorOverlay = import.meta.env.DEV
  ? React.lazy(() =>
      import('./components/DevPerfMonitor').then((m) => ({ default: m.DevPerfMonitorOverlay }))
    )
  : null;

const QUALITY_RANK: Record<GraphicsQuality, number> = {
  low: 0,
  medium: 1,
  high: 2,
};

const QUALITY_BY_RANK: GraphicsQuality[] = ['low', 'medium', 'high'];

const AutoPerformanceController: React.FC = () => {
  const autoPerformance = useGameStore((s) => s.settings.autoPerformance);
  const maxQuality = useGameStore((s) => s.settings.graphicsQuality);
  const effectiveQuality = useGameStore((s) => s.effectiveQuality);
  const playPhase = useGameStore((s) => s.playPhase);
  const setEffectiveQuality = useGameStore((s) => s.setEffectiveQuality);
  const inMultiplayerMatch = useMultiplayerStore((s) => s.inMultiplayerMatch);

  const lastTimeRef = useRef(0);
  const warmupRef = useRef(1.5);
  const sampleElapsedRef = useRef(0);
  const sampleFramesRef = useRef(0);
  const lowFpsTimeRef = useRef(0);
  const highFpsTimeRef = useRef(0);

  useEffect(() => {
    lastTimeRef.current = 0;
    warmupRef.current = 1.5;
    sampleElapsedRef.current = 0;
    sampleFramesRef.current = 0;
    lowFpsTimeRef.current = 0;
    highFpsTimeRef.current = 0;
  }, [autoPerformance, maxQuality, playPhase, inMultiplayerMatch]);

  useFrame(() => {
    if (!autoPerformance || (!inMultiplayerMatch && playPhase !== 'active')) return;
    if (typeof document !== 'undefined' && document.hidden) {
      lastTimeRef.current = 0;
      return;
    }

    const now = performance.now();
    if (lastTimeRef.current === 0) {
      lastTimeRef.current = now;
      return;
    }

    const deltaSec = (now - lastTimeRef.current) * 0.001;
    lastTimeRef.current = now;
    if (deltaSec <= 0 || deltaSec > 0.5) return;

    if (warmupRef.current > 0) {
      warmupRef.current -= deltaSec;
      return;
    }

    sampleFramesRef.current += 1;
    sampleElapsedRef.current += deltaSec;

    if (sampleElapsedRef.current < 0.5) return;

    const fps = sampleFramesRef.current / sampleElapsedRef.current;
    const elapsed = sampleElapsedRef.current;
    sampleFramesRef.current = 0;
    sampleElapsedRef.current = 0;

    const currentRank = QUALITY_RANK[effectiveQuality];
    const maxRank = QUALITY_RANK[maxQuality];

    if (fps < 40) {
      lowFpsTimeRef.current += elapsed;
      highFpsTimeRef.current = 0;
      if (lowFpsTimeRef.current >= 2.0 && currentRank > 0) {
        lowFpsTimeRef.current = 0;
        warmupRef.current = 1.0;
        setEffectiveQuality(QUALITY_BY_RANK[currentRank - 1]);
      }
    } else if (fps >= 55) {
      highFpsTimeRef.current += elapsed;
      lowFpsTimeRef.current = 0;
      if (highFpsTimeRef.current >= 5.0 && currentRank < maxRank) {
        highFpsTimeRef.current = 0;
        warmupRef.current = 1.0;
        setEffectiveQuality(QUALITY_BY_RANK[currentRank + 1]);
      }
    } else {
      lowFpsTimeRef.current = Math.max(0, lowFpsTimeRef.current - elapsed * 0.5);
      highFpsTimeRef.current = Math.max(0, highFpsTimeRef.current - elapsed * 0.5);
    }
  });

  return null;
};

export const App: React.FC = () => {
  const screen = useGameStore((s) => s.screen);
  const activeTemplateId = useGameStore((s) => s.activeTemplateId);
  const effectiveQuality = useGameStore((s) => s.effectiveQuality);
  const inMultiplayerMatch = useMultiplayerStore((s) => s.inMultiplayerMatch);

  const showCosmicTheme = screen !== 'playing' && activeTemplateId !== null;

  useEffect(() => {
    const root = document.documentElement;
    if (showCosmicTheme && activeTemplateId) {
      root.dataset.cosmicTemplate = activeTemplateId;
    } else {
      delete root.dataset.cosmicTemplate;
    }
    return () => {
      delete root.dataset.cosmicTemplate;
    };
  }, [showCosmicTheme, activeTemplateId]);

  const canvasDpr: number | [number, number] =
    effectiveQuality === 'low' ? 1 : effectiveQuality === 'medium' ? [1, 1.5] : [1, 2];
  const canvasShadows: boolean | 'basic' =
    effectiveQuality === 'low' ? false : effectiveQuality === 'medium' ? 'basic' : true;

  return (
    <div
      className={`w-screen h-screen overflow-hidden ${
        showCosmicTheme ? 'bg-[var(--ct-bg)] text-[var(--ct-fg)]' : 'bg-[#040610] text-slate-100'
      }`}
    >
      {showCosmicTheme && <CosmicBackdropLayer />}
      {screen === 'menu' && <MainMenu />}
      {screen === 'templates' && <CosmicTemplatesScreen />}
      {screen === 'multiplayer' && <MultiplayerMenu />}
      {screen === 'lobby' && <MultiplayerLobby />}
      {screen === 'lab' && <CustomizationLab />}
      {screen === 'garage' && <RocketGarage />}
      {screen === 'upgrades' && <UpgradesScreen />}
      {screen === 'missions' && <SelectMissionScreen />}
      {screen === 'settings' && <SettingsScreen />}

      {screen === 'playing' && (
        <div className="relative w-full h-full">
          <Canvas
            shadows={canvasShadows}
            dpr={canvasDpr}
            camera={{ position: [0, 6.2, 15.2], fov: 55, near: 0.1, far: 450 }}
            gl={{ antialias: effectiveQuality !== 'low', powerPreference: 'high-performance' }}
            className="w-full h-full"
          >
            {inMultiplayerMatch ? <MultiplayerScene /> : <GameScene />}
            <AutoPerformanceController />
            {import.meta.env.DEV && DevPerfTracker && (
              <Suspense fallback={null}>
                <DevPerfTracker />
              </Suspense>
            )}
          </Canvas>
          {inMultiplayerMatch ? <MultiplayerHud /> : <GameHud />}
          {import.meta.env.DEV && DevPerfMonitorOverlay && (
            <Suspense fallback={null}>
              <DevPerfMonitorOverlay />
            </Suspense>
          )}
        </div>
      )}
    </div>
  );
};

export default App;
