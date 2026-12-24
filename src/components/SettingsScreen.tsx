import React, { useState } from 'react';
import { ArrowLeft, Gauge, Monitor, RotateCcw, Volume2 } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { GraphicsQuality } from '../types/game';
import { OrbitronLogo } from './OrbitronLogo';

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
  const goBackToHub = useGameStore((s) => s.goBackToHub);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleBack = () => {
    if (onBack) onBack();
    else goBackToHub();
  };

  return (
    <div className="w-full h-full flex flex-col bg-[#0B1220] text-[#F6F8FC] overflow-hidden">
      <header className="flex items-center gap-3 px-5 py-3.5 border-b border-[#293A54] bg-[#0B1220]">
        <OrbitronLogo size="sm" />
        <button
          onClick={handleBack}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl rv-btn-secondary text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <div>
          <h1 className="font-display text-xl font-bold tracking-tight text-[#F6F8FC]">
            SYSTEM SETTINGS
          </h1>
          <p className="text-xs text-[#9FB0C7]">
            Configure audio, graphics quality, and gameplay options
          </p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
        <div className="max-w-2xl mx-auto space-y-5">
          {/* Audio */}
          <section className="rv-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-[#F4A12F] font-display text-sm font-bold">
              <Volume2 className="w-4 h-4 text-[#F4A12F]" /> AUDIO CONTROLS
            </div>

            {(
              [
                ['Master Volume', 'masterVolume'],
                ['Space Music Volume', 'musicVolume'],
                ['SFX & Engine Volume', 'sfxVolume'],
              ] as const
            ).map(([label, key]) => (
              <div key={key} className="space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span className="text-[#F6F8FC] font-medium">{label}</span>
                  <span className="font-display text-[#F4A12F] font-bold">
                    {Math.round(settings[key] * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings[key]}
                  onChange={(e) => updateSettings({ [key]: parseFloat(e.target.value) })}
                  className="w-full accent-[#F4A12F] cursor-pointer"
                />
              </div>
            ))}
          </section>

          {/* Visuals */}
          <section className="rv-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-[#2789D8] font-display text-sm font-bold">
              <Monitor className="w-4 h-4 text-[#2789D8]" /> GRAPHICS &amp; CAMERA
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-[#F6F8FC]">Graphics Quality</div>
                <div className="text-xs text-[#9FB0C7]">
                  {QUALITY_OPTIONS.find((opt) => opt.value === settings.graphicsQuality)?.hint}
                </div>
              </div>
              <div className="flex gap-2">
                {QUALITY_OPTIONS.map((q) => (
                  <button
                    key={q.value}
                    onClick={() => updateSettings({ graphicsQuality: q.value })}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold uppercase border transition ${
                      settings.graphicsQuality === q.value
                        ? 'rv-badge-orange'
                        : 'bg-[#0B1220] border-[#293A54] text-[#9FB0C7] hover:text-[#F6F8FC] hover:border-[#2789D8]'
                    }`}
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between cursor-pointer pt-3 border-t border-[#293A54] gap-4">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-[#F6F8FC]">
                  <Gauge className="w-4 h-4 text-[#F4A12F]" />
                  <span>Auto Performance Scaling</span>
                  {settings.autoPerformance && (
                    <span className="px-2 py-0.5 rounded-full rv-badge-blue text-[10px] font-display font-bold uppercase">
                      Active: {effectiveQuality}
                    </span>
                  )}
                </div>
                <div className="text-xs text-[#9FB0C7]">
                  Automatically steps quality down if FPS drops, up to your selected preset
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.autoPerformance}
                onChange={(e) => updateSettings({ autoPerformance: e.target.checked })}
                className="w-5 h-5 accent-[#F4A12F] shrink-0"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer pt-3 border-t border-[#293A54]">
              <div>
                <div className="text-sm font-semibold text-[#F6F8FC]">Camera Shake</div>
                <div className="text-xs text-[#9FB0C7]">
                  Impact feedback during explosions and hits
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.cameraShake}
                onChange={(e) => updateSettings({ cameraShake: e.target.checked })}
                className="w-5 h-5 accent-[#F4A12F]"
              />
            </label>
          </section>

          {/* Save Data */}
          <section className="rv-card rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-[#F6F8FC]">
                Reset Campaign &amp; Garage Data
              </div>
              <div className="text-xs text-[#9FB0C7]">
                Clears credits, upgrades, missions, and custom builds
              </div>
            </div>
            {!confirmReset ? (
              <button
                onClick={() => setConfirmReset(true)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-950/70 border border-red-500/40 text-red-300 hover:bg-red-900/70 text-xs font-bold transition shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Save
              </button>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => {
                    resetAllProgress();
                    setConfirmReset(false);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
                >
                  Confirm Reset
                </button>
                <button
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-2 rounded-xl rv-btn-secondary text-xs font-semibold"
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
