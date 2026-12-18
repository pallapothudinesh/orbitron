import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, Coins, Edit3, Lock, Rocket, Trash2 } from 'lucide-react';
import { PRESET_ROCKETS, computeRocketStats } from '../data/presets';
import { useGameStore } from '../store/useGameStore';
import { RocketPreviewCanvas } from '../three/RocketPreviewCanvas';

export const RocketGarage: React.FC = () => {
  const coins = useGameStore((s) => s.coins);
  const unlockedRocketIds = useGameStore((s) => s.unlockedRocketIds);
  const savedRockets = useGameStore((s) => s.savedRockets);
  const activeRocketId = useGameStore((s) => s.activeRocketId);
  const equipRocket = useGameStore((s) => s.equipRocket);
  const unlockPresetRocket = useGameStore((s) => s.unlockPresetRocket);
  const deleteCustomRocket = useGameStore((s) => s.deleteCustomRocket);
  const loadRocketIntoDraft = useGameStore((s) => s.loadRocketIntoDraft);
  const setScreen = useGameStore((s) => s.setScreen);

  const allRockets = useMemo(() => [...PRESET_ROCKETS, ...savedRockets], [savedRockets]);
  const [selectedId, setSelectedId] = useState<string>(activeRocketId);
  const selectedRocket = allRockets.find((r) => r.id === selectedId) || allRockets[0];
  const stats = useMemo(() => computeRocketStats(selectedRocket), [selectedRocket]);

  const isUnlocked = !selectedRocket.isPreset || unlockedRocketIds.includes(selectedRocket.id);
  const isEquipped = activeRocketId === selectedRocket.id;
  const cost = selectedRocket.unlockCost ?? 0;

  return (
    <div className="w-full h-full flex flex-col bg-[#040610] overflow-hidden">
      <header className="flex items-center justify-between px-5 py-3.5 border-b border-cyan-500/20 bg-slate-950/85 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setScreen('menu')}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-cyan-400 text-slate-200 text-sm transition"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <div>
            <h1 className="font-display text-xl font-bold tracking-wider text-cyan-400 neon-text-blue">
              ROCKET GARAGE
            </h1>
            <p className="text-xs text-slate-400">
              Select, unlock, inspect, and deploy fleet & custom-built spacecraft
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg glass-panel text-amber-300 font-bold text-sm">
            <Coins className="w-4 h-4" /> {coins.toLocaleString()} Credits
          </div>
          <button
            onClick={() => setScreen('lab')}
            className="px-4 py-1.5 rounded-lg bg-purple-600/80 hover:bg-purple-500 text-white font-semibold text-sm transition"
          >
            + Build New Rocket
          </button>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* LEFT ROSTER */}
        <div className="w-full lg:w-[380px] border-b lg:border-b-0 lg:border-r border-cyan-500/20 bg-slate-950/85 p-4 overflow-y-auto custom-scrollbar space-y-5 max-h-[42vh] lg:max-h-full">
          <div>
            <h2 className="font-display text-xs tracking-widest text-cyan-400 mb-2.5">
              FLEET PROTOTYPES ({PRESET_ROCKETS.length})
            </h2>
            <div className="space-y-2">
              {PRESET_ROCKETS.map((r) => {
                const unlocked = unlockedRocketIds.includes(r.id);
                const equipped = activeRocketId === r.id;
                const activeSel = selectedRocket.id === r.id;
                return (
                  <button
                    key={r.id}
                    onClick={() => setSelectedId(r.id)}
                    className={`w-full text-left p-3 rounded-xl border transition flex items-center justify-between ${
                      activeSel
                        ? 'bg-cyan-500/20 border-cyan-400 shadow-[0_0_16px_rgba(0,240,255,0.2)]'
                        : 'bg-slate-900/70 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="w-4 h-8 rounded-full border border-white/25"
                        style={{ backgroundColor: r.color }}
                      />
                      <div>
                        <div className="font-semibold text-white flex items-center gap-2">
                          {r.name}
                          {equipped && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/25 text-cyan-300 border border-cyan-400/50">
                              EQUIPPED
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-400 capitalize">
                          {r.bodyShape} • {r.weaponType.replace('_', ' ')}
                        </div>
                      </div>
                    </div>
                    {!unlocked && (
                      <div className="flex items-center gap-1 text-xs text-amber-300 font-semibold">
                        <Lock className="w-3.5 h-3.5" /> {r.unlockCost}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h2 className="font-display text-xs tracking-widest text-purple-400 mb-2.5">
              CUSTOM BUILDS ({savedRockets.length})
            </h2>
            {savedRockets.length === 0 ? (
              <div className="p-4 rounded-xl border border-dashed border-slate-700 text-center text-xs text-slate-400">
                No custom rockets saved yet. Visit the Customization Lab to engineer your own!
              </div>
            ) : (
              <div className="space-y-2">
                {savedRockets.map((r) => {
                  const equipped = activeRocketId === r.id;
                  const activeSel = selectedRocket.id === r.id;
                  return (
                    <button
                      key={r.id}
                      onClick={() => setSelectedId(r.id)}
                      className={`w-full text-left p-3 rounded-xl border transition flex items-center justify-between ${
                        activeSel
                          ? 'bg-purple-500/20 border-purple-400 shadow-[0_0_16px_rgba(168,85,247,0.25)]'
                          : 'bg-slate-900/70 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="w-4 h-8 rounded-full border border-white/25"
                          style={{ backgroundColor: r.color }}
                        />
                        <div>
                          <div className="font-semibold text-white flex items-center gap-2">
                            {r.name}
                            {equipped && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/25 text-cyan-300 border border-cyan-400/50">
                                EQUIPPED
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-400 capitalize">
                            Custom • {r.engineType.replace('_', ' ')} • {r.weaponType.replace('_', ' ')}
                          </div>
                        </div>
                      </div>
                      <Rocket className="w-4 h-4 text-purple-300" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT 3D VIEWER + ACTIONS */}
        <div className="relative flex-1 min-h-[340px]">
          <RocketPreviewCanvas rocket={selectedRocket} boosting={false} autoRotate={true} interactive={true} />

          <div className="absolute bottom-5 left-5 right-5 flex flex-col md:flex-row items-stretch md:items-end justify-between gap-4 pointer-events-none">
            <div className="glass-panel rounded-2xl p-4 max-w-md pointer-events-auto">
              <h3 className="font-display text-lg font-bold text-white">{selectedRocket.name}</h3>
              <p className="text-xs text-slate-300 mt-1">
                {selectedRocket.description ||
                  `Custom ${selectedRocket.bodyShape} chassis equipped with ${selectedRocket.weaponType.replace('_', ' ')} and ${selectedRocket.engineType.replace('_', ' ')} thrusters.`}
              </p>

              <div className="grid grid-cols-4 gap-2 mt-3">
                {(
                  [
                    ['SPD', stats.speed],
                    ['ARM', stats.armor],
                    ['ATK', stats.firepower],
                    ['HND', stats.handling],
                  ] as const
                ).map(([lbl, val]) => (
                  <div key={lbl} className="bg-slate-900/80 rounded-lg p-2 text-center border border-slate-700/70">
                    <div className="text-[10px] text-slate-400">{lbl}</div>
                    <div className="font-display text-sm font-bold text-cyan-300">{val}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pointer-events-auto">
              {!selectedRocket.isPreset && (
                <>
                  <button
                    onClick={() => {
                      loadRocketIntoDraft(selectedRocket);
                      setScreen('lab');
                    }}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900/90 border border-cyan-500/40 text-cyan-300 hover:bg-slate-800 font-semibold text-sm transition"
                  >
                    <Edit3 className="w-4 h-4" /> Edit in Lab
                  </button>
                  <button
                    onClick={() => {
                      deleteCustomRocket(selectedRocket.id);
                      setSelectedId('vanguard-x1');
                    }}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-950/80 border border-red-500/40 text-red-300 hover:bg-red-900/60 font-semibold text-sm transition"
                  >
                    <Trash2 className="w-4 h-4" /> Delete
                  </button>
                </>
              )}

              {!isUnlocked ? (
                <button
                  disabled={coins < cost}
                  onClick={() => unlockPresetRocket(selectedRocket.id)}
                  className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm transition ${
                    coins >= cost
                      ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 hover:from-amber-400 hover:to-orange-500 shadow-[0_0_20px_rgba(255,107,0,0.4)]'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                  }`}
                >
                  <Lock className="w-4 h-4" /> Unlock ({cost} Credits)
                </button>
              ) : isEquipped ? (
                <button
                  onClick={() => setScreen('missions')}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400 text-emerald-300 font-bold text-sm"
                >
                  <Check className="w-4 h-4" /> Equipped — Select Mission
                </button>
              ) : (
                <button
                  onClick={() => equipRocket(selectedRocket.id)}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-sm shadow-[0_0_20px_rgba(0,240,255,0.4)] transition"
                >
                  <Check className="w-4 h-4" /> Equip Rocket
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
