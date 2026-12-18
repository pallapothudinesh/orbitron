import React, { useState } from 'react';
import { ArrowLeft, Gauge, Monitor, RotateCcw, Volume2 } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { GraphicsQuality } from '../types/game';

const QUALITY_OPTIONS: Array<{ value: GraphicsQuality; label: string; hint: string }> = [
  { value: 'low', label: 'LOW', hint: '1x DPR, shadows off, fastest FPS' },
  { value: 'medium', label: 'MEDIUM', hint: '1.5x max DPR, basic shadows' },
  { value: 'high', label: 'HIGH', hint: '2x max DPR, soft shadows & full detail' },
];

export const SettingsScreen: React.FC<{ onBack?: () => void }> = ({ onBack }) => {
  const settings = useGameStore((s) => s.settings);
  const effectiveQuality = useGameStore((s) => s.effectiveQuality);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const resetAllProgress = useGameStore((s) => s.resetAllProgress);
  const setScreen = useGameStore((s) => s.setScreen);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleBack = () => {
    if (onBack) onBack();
    else setScreen('menu');
  };

  return (
    <div className="w-full h-full flex flex-col bg-[#040610] overflow-hidden">
      <header className="flex items-center gap-3 px-5 py-3.5 border-b border-cyan-500/20 bg-slate-950/85 backdrop-blur-md">
        <button
          onClick={handleBack}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-cyan-400 text-slate-200 text-sm transition"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <div>
          <h1 className="font-display text-xl font-bold tracking-wider text-cyan-400 neon-text-blue">
            SYSTEM SETTINGS
          </h1>
          <p className="text-xs text-slate-400">Configure audio, graphics quality, and gameplay options</p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
        <div className="max-w-2xl mx-auto space-y-5">
          {/* Audio */}
          <section className="glass-panel rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2 text-cyan-400 font-display text-sm font-bold">
              <Volume2 className="w-4 h-4" /> AUDIO CONTROLS
            </div>

            {(
              [
                ['Master Volume', 'masterVolume'],
                ['Space Music Volume', 'musicVolume'],
                ['SFX & Engine Volume', 'sfxVolume'],
              ] as const
            ).map(([label, key]) => (
              <div key={key} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-200">{label}</span>
                  <span className="text-cyan-300 font-mono">{Math.round(settings[key] * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings[key]}
                  onChange={(e) => updateSettings({ [key]: parseFloat(e.target.value) })}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>
            ))}
          </section>

          {/* Visuals */}
          <section className="glass-panel rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2 text-purple-400 font-display text-sm font-bold">
              <Monitor className="w-4 h-4" /> GRAPHICS & CAMERA
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-white">Graphics Quality</div>
                <div className="text-xs text-slate-400">
                  {QUALITY_OPTIONS.find((opt) => opt.value === settings.graphicsQuality)?.hint}
                </div>
              </div>
              <div className="flex gap-2">
                {QUALITY_OPTIONS.map((q) => (
                  <button
                    key={q.value}
                    onClick={() => updateSettings({ graphicsQuality: q.value })}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase border transition ${
                      settings.graphicsQuality === q.value
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                        : 'bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-500'
                    }`}
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between cursor-pointer pt-3 border-t border-slate-800 gap-4">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Gauge className="w-4 h-4 text-cyan-400" />
                  <span>Auto Performance Scaling</span>
                  {settings.autoPerformance && (
                    <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/40 text-[10px] font-mono uppercase text-cyan-300">
                      Active: {effectiveQuality}
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-400">
                  Automatically steps quality down if FPS drops, up to your selected preset
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.autoPerformance}
                onChange={(e) => updateSettings({ autoPerformance: e.target.checked })}
                className="w-5 h-5 accent-cyan-400 shrink-0"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer pt-2 border-t border-slate-800">
              <div>
                <div className="text-sm font-semibold text-white">Camera Shake</div>
                <div className="text-xs text-slate-400">Impact feedback during explosions and hits</div>
              </div>
              <input
                type="checkbox"
                checked={settings.cameraShake}
                onChange={(e) => updateSettings({ cameraShake: e.target.checked })}
                className="w-5 h-5 accent-cyan-400"
              />
            </label>
          </section>

          {/* Save Data */}
          <section className="glass-panel rounded-2xl p-5 flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold text-white">Reset Campaign & Garage Data</div>
              <div className="text-xs text-slate-400">Clears credits, upgrades, missions, and custom builds</div>
            </div>
            {!confirmReset ? (
              <button
                onClick={() => setConfirmReset(true)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-950/80 border border-red-500/40 text-red-300 hover:bg-red-900/60 text-xs font-bold transition"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Save
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    resetAllProgress();
                    setConfirmReset(false);
                  }}
                  className="px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold"
                >
                  Confirm Reset
                </button>
                <button
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-2 rounded-lg bg-slate-800 text-slate-300 text-xs"
                >
                  Cancel
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
