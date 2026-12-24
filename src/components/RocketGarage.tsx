import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, Coins, Edit3, Lock, Rocket, Trash2 } from 'lucide-react';
import { PRESET_ROCKETS, computeRocketStats } from '../data/presets';
import { useGameStore } from '../store/useGameStore';
import { RocketPreviewCanvas } from '../three/RocketPreviewCanvas';
import { OrbitronLogo } from './OrbitronLogo';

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
  const goBackToHub = useGameStore((s) => s.goBackToHub);

  const allRockets = useMemo(() => [...PRESET_ROCKETS, ...savedRockets], [savedRockets]);
  const [selectedId, setSelectedId] = useState<string>(activeRocketId);
  const selectedRocket = allRockets.find((r) => r.id === selectedId) || allRockets[0];
  const stats = useMemo(() => computeRocketStats(selectedRocket), [selectedRocket]);

  const isUnlocked = !selectedRocket.isPreset || unlockedRocketIds.includes(selectedRocket.id);
  const isEquipped = activeRocketId === selectedRocket.id;
  const cost = selectedRocket.unlockCost ?? 0;

  return (
    <div className="w-full h-full flex flex-col bg-[#0B1220] text-[#F6F8FC] overflow-hidden">
      <header className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[#293A54] bg-[#0B1220]">
        <div className="flex items-center gap-3">
          <OrbitronLogo size="sm" />
          <button
            onClick={goBackToHub}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl rv-btn-secondary text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <div>
            <h1 className="font-display text-xl font-bold tracking-tight text-[#F6F8FC]">
              ROCKET GARAGE
            </h1>
            <p className="text-xs text-[#9FB0C7]">
              Select, unlock, inspect, and deploy fleet &amp; custom-built spacecraft
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl rv-badge-orange font-display font-bold text-sm">
            <Coins className="w-4 h-4 text-[#F4A12F]" /> {coins.toLocaleString()} Credits
          </div>
          <button
            onClick={() => setScreen('lab')}
            className="px-4 py-2 rounded-xl rv-btn-primary text-xs tracking-wider"
          >
            + Build New Rocket
          </button>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* LEFT ROSTER */}
        <div className="w-full lg:w-[380px] border-b lg:border-b-0 lg:border-r border-[#293A54] bg-[#131F33] p-4 overflow-y-auto custom-scrollbar space-y-5 max-h-[42vh] lg:max-h-full">
          <div>
            <h2 className="font-display text-xs font-bold tracking-wider text-[#657386] uppercase mb-2.5">
              Fleet Prototypes ({PRESET_ROCKETS.length})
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
                        ? 'bg-[#F4A12F]/14 border-[#F4A12F]'
                        : 'bg-[#0B1220] border-[#293A54] hover:border-[#2789D8]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="w-4 h-8 rounded-full border border-[#293A54]"
                        style={{ backgroundColor: r.color }}
                      />
                      <div>
                        <div className="font-semibold text-[#F6F8FC] flex items-center gap-2">
                          {r.name}
                          {equipped && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full rv-badge-blue font-bold">
                              EQUIPPED
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#657386] capitalize">
                          {r.bodyShape} • {r.weaponType.replace('_', ' ')}
                        </div>
                      </div>
                    </div>
                    {!unlocked && (
                      <div className="flex items-center gap-1 font-display text-xs text-[#F4A12F] font-bold">
                        <Lock className="w-3.5 h-3.5" /> {r.unlockCost}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h2 className="font-display text-xs font-bold tracking-wider text-[#657386] uppercase mb-2.5">
              Custom Builds ({savedRockets.length})
            </h2>
            {savedRockets.length === 0 ? (
              <div className="p-4 rounded-xl border border-dashed border-[#293A54] bg-[#0B1220] text-center text-xs text-[#657386]">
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
                          ? 'bg-[#F4A12F]/14 border-[#F4A12F]'
                          : 'bg-[#0B1220] border-[#293A54] hover:border-[#2789D8]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="w-4 h-8 rounded-full border border-[#293A54]"
                          style={{ backgroundColor: r.color }}
                        />
                        <div>
                          <div className="font-semibold text-[#F6F8FC] flex items-center gap-2">
                            {r.name}
                            {equipped && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full rv-badge-blue font-bold">
                                EQUIPPED
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[#657386] capitalize">
                            Custom • {r.engineType.replace('_', ' ')} • {r.weaponType.replace('_', ' ')}
                          </div>
                        </div>
                      </div>
                      <Rocket className="w-4 h-4 text-[#F4A12F]" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT 3D VIEWER + ACTIONS */}
        <div className="relative flex-1 min-h-[340px] bg-[#0B1220]">
          <RocketPreviewCanvas
            rocket={selectedRocket}
            boosting={false}
            autoRotate={true}
            interactive={true}
            lightBackdrop={false}
          />

          <div className="absolute bottom-5 left-5 right-5 flex flex-col md:flex-row items-stretch md:items-end justify-between gap-4 pointer-events-none">
            <div className="rv-card rounded-2xl p-5 max-w-md pointer-events-auto">
              <h3 className="font-display text-lg font-bold text-[#F6F8FC]">
                {selectedRocket.name}
              </h3>
              <p className="text-xs text-[#9FB0C7] mt-1">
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
                  <div
                    key={lbl}
                    className="bg-[#0B1220] rounded-xl p-2 text-center border border-[#293A54]"
                  >
                    <div className="text-[10px] font-semibold text-[#657386]">{lbl}</div>
                    <div className="font-display text-sm font-bold text-[#F6F8FC]">{val}</div>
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
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl rv-btn-secondary text-sm"
                  >
                    <Edit3 className="w-4 h-4 text-[#F4A12F]" /> Edit in Lab
                  </button>
                  <button
                    onClick={() => {
                      deleteCustomRocket(selectedRocket.id);
                      setSelectedId('vanguard-x1');
                    }}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-950/70 border border-red-500/40 text-red-300 hover:bg-red-900/70 font-semibold text-sm transition"
                  >
                    <Trash2 className="w-4 h-4" /> Delete
                  </button>
                </>
              )}

              {!isUnlocked ? (
                <button
                  disabled={coins < cost}
                  onClick={() => unlockPresetRocket(selectedRocket.id)}
                  className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm transition ${
                    coins >= cost
                      ? 'rv-btn-primary'
                      : 'bg-[#131F33] text-[#657386] cursor-not-allowed border border-[#293A54]'
                  }`}
                >
                  <Lock className="w-4 h-4" /> Unlock ({cost} Credits)
                </button>
              ) : isEquipped ? (
                <button
                  onClick={() => setScreen('missions')}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl rv-badge-green font-semibold text-sm hover:brightness-110 transition"
                >
                  <Check className="w-4 h-4" /> Equipped — Select Mission
                </button>
              ) : (
                <button
                  onClick={() => equipRocket(selectedRocket.id)}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl rv-btn-primary text-sm"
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
