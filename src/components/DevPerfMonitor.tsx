/// <reference types="vite/client" />
import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../store/useGameStore';

interface PerformanceMemory {
  usedJSHeapSize: number;
  totalJSHeapSize: number;
  jsHeapSizeLimit: number;
}

interface DevPerfSnapshot {
  fps: number;
  frameTimeMs: number;
  maxFrameTimeMs: number;
  drawCalls: number;
  triangles: number;
  renderedObjects: number;
  geometries: number;
  textures: number;
  dpr: number;
  shadowsEnabled: boolean;
  usedMemoryMb: number | null;
  limitMemoryMb: number | null;
}

const INITIAL_SNAPSHOT: DevPerfSnapshot = {
  fps: 0,
  frameTimeMs: 0,
  maxFrameTimeMs: 0,
  drawCalls: 0,
  triangles: 0,
  renderedObjects: 0,
  geometries: 0,
  textures: 0,
  dpr: 1,
  shadowsEnabled: false,
  usedMemoryMb: null,
  limitMemoryMb: null,
};

let currentSnapshot: DevPerfSnapshot = { ...INITIAL_SNAPSHOT };
let isMonitorExpanded = true;
const listeners = new Set<() => void>();

function publishSnapshot(next: DevPerfSnapshot): void {
  currentSnapshot = next;
  listeners.forEach((listener) => listener());
}

function subscribePerf(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getPerfSnapshot(): DevPerfSnapshot {
  return currentSnapshot;
}

export const DevPerfTracker: React.FC = () => {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);

  const lastTimestampRef = useRef(0);
  const sampleElapsedRef = useRef(0);
  const sampleFramesRef = useRef(0);
  const maxFrameMsRef = useRef(0);
  const visibleObjectCountRef = useRef(0);

  const countVisitor = useRef((obj: THREE.Object3D) => {
    if (!obj.visible) return;
    if ((obj as THREE.InstancedMesh).isInstancedMesh) {
      visibleObjectCountRef.current += (obj as THREE.InstancedMesh).count;
    } else if (
      (obj as THREE.Mesh).isMesh ||
      (obj as THREE.Points).isPoints ||
      (obj as THREE.Line).isLine
    ) {
      visibleObjectCountRef.current += 1;
    }
  });

  useFrame(() => {
    const now = performance.now();
    if (lastTimestampRef.current === 0) {
      lastTimestampRef.current = now;
      return;
    }

    const frameDeltaMs = now - lastTimestampRef.current;
    lastTimestampRef.current = now;
    if (frameDeltaMs <= 0 || frameDeltaMs > 1000) {
      return;
    }

    sampleFramesRef.current += 1;
    sampleElapsedRef.current += frameDeltaMs;
    if (frameDeltaMs > maxFrameMsRef.current) {
      maxFrameMsRef.current = frameDeltaMs;
    }

    if (sampleElapsedRef.current < 450) return;

    const fps = Math.round((sampleFramesRef.current * 1000) / sampleElapsedRef.current);
    const frameTimeMs = sampleElapsedRef.current / sampleFramesRef.current;
    const maxFrameTimeMs = maxFrameMsRef.current;

    let renderedObjects = 0;
    if (isMonitorExpanded) {
      visibleObjectCountRef.current = 0;
      scene.traverse(countVisitor.current);
      renderedObjects = visibleObjectCountRef.current;
    }

    const perfMem = (performance as Performance & { memory?: PerformanceMemory }).memory;
    const usedMemoryMb = perfMem ? perfMem.usedJSHeapSize / 1048576 : null;
    const limitMemoryMb = perfMem ? perfMem.jsHeapSizeLimit / 1048576 : null;

    publishSnapshot({
      fps,
      frameTimeMs,
      maxFrameTimeMs,
      drawCalls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
      renderedObjects,
      geometries: gl.info.memory.geometries,
      textures: gl.info.memory.textures,
      dpr: gl.getPixelRatio(),
      shadowsEnabled: gl.shadowMap.enabled,
      usedMemoryMb,
      limitMemoryMb,
    });

    sampleFramesRef.current = 0;
    sampleElapsedRef.current = 0;
    maxFrameMsRef.current = 0;
  });

  return null;
};

export const DevPerfMonitorOverlay: React.FC = () => {
  const stats = useSyncExternalStore(subscribePerf, getPerfSnapshot, getPerfSnapshot);
  const graphicsQuality = useGameStore((s) => s.settings.graphicsQuality);
  const autoPerformance = useGameStore((s) => s.settings.autoPerformance);
  const effectiveQuality = useGameStore((s) => s.effectiveQuality);
  const [expanded, setExpanded] = useState(true);

  useEffect(() => {
    isMonitorExpanded = expanded;
  }, [expanded]);

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'F9') {
        setExpanded((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (!import.meta.env.DEV) return null;

  const fpsColor =
    stats.fps >= 55 ? 'text-emerald-400' : stats.fps >= 38 ? 'text-amber-300' : 'text-red-400';

  return (
    <div className="pointer-events-auto fixed bottom-16 right-4 md:right-6 z-50 font-mono text-[11px] select-none">
      <div className="rounded-xl bg-slate-950/88 border border-cyan-500/35 backdrop-blur-md shadow-xl overflow-hidden min-w-[210px]">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="w-full flex items-center justify-between gap-3 px-3 py-1.5 bg-slate-900/80 hover:bg-slate-800/80 text-slate-200 transition"
          title="Toggle Dev Performance Monitor (F9)"
        >
          <span className="text-[10px] font-bold tracking-wider text-cyan-400">DEV PERF [F9]</span>
          <span className={`font-bold ${fpsColor}`}>
            {stats.fps} FPS ({stats.frameTimeMs.toFixed(1)}ms)
          </span>
        </button>

        {expanded && (
          <div className="px-3 py-2 space-y-1 text-slate-300 border-t border-slate-800/90">
            <div className="flex justify-between gap-4">
              <span className="text-slate-400">Frame Spike</span>
              <span className="text-white">{stats.maxFrameTimeMs.toFixed(1)} ms</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-400">Draw Calls</span>
              <span className="text-cyan-300">{stats.drawCalls}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-400">Triangles</span>
              <span className="text-white">{stats.triangles.toLocaleString()}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-400">Rendered Obj</span>
              <span className="text-white">{stats.renderedObjects.toLocaleString()}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-400">Geo / Tex</span>
              <span className="text-purple-300">
                {stats.geometries} / {stats.textures}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-400">JS Heap</span>
              <span className="text-white">
                {stats.usedMemoryMb !== null
                  ? `${stats.usedMemoryMb.toFixed(1)} / ${stats.limitMemoryMb?.toFixed(0)} MB`
                  : 'N/A'}
              </span>
            </div>
            <div className="flex justify-between gap-4 pt-1 border-t border-slate-800/80 text-[10px]">
              <span className="text-slate-400">
                Quality: <span className="uppercase text-cyan-300">{effectiveQuality}</span>
                {autoPerformance && effectiveQuality !== graphicsQuality
                  ? ` (cap ${graphicsQuality})`
                  : ''}
              </span>
              <span className="text-slate-400">
                DPR {stats.dpr.toFixed(2)} • {stats.shadowsEnabled ? 'SHD' : 'NO-SHD'}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
