import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Eye,
  Flame,
  Paintbrush,
  RotateCcw,
  Rocket,
  Save,
  Sparkles,
  Wrench,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { AudioManager } from '../audio/AudioManager';
import { ROCKET_COLOR_PRESETS, computeRocketStats } from '../data/presets';
import { useGameStore } from '../store/useGameStore';
import { RocketPreviewCanvas } from '../three/RocketPreviewCanvas';
import {
  BodyLength,
  BodyMaterial,
  BodyShape,
  EngineType,
  FlameColor,
  NoseType,
  WeaponType,
  WingType,
} from '../types/game';

type LabTab = 'body' | 'color' | 'engine' | 'wings' | 'nose' | 'weapon' | 'effects';

const TABS: Array<{ id: LabTab; label: string; icon: React.ReactNode }> = [
  { id: 'body', label: 'Body', icon: <Rocket className="w-4 h-4" /> },
  { id: 'color', label: 'Colours', icon: <Paintbrush className="w-4 h-4" /> },
  { id: 'engine', label: 'Engines', icon: <Flame className="w-4 h-4" /> },
  { id: 'wings', label: 'Wings', icon: <Wrench className="w-4 h-4" /> },
  { id: 'nose', label: 'Nose', icon: <Rocket className="w-4 h-4 rotate-45" /> },
  { id: 'weapon', label: 'Weapons', icon: <Zap className="w-4 h-4" /> },
  { id: 'effects', label: 'Effects', icon: <Sparkles className="w-4 h-4" /> },
];

export const CustomizationLab: React.FC = () => {
  const draftRocket = useGameStore((s) => s.draftRocket);
  const setDraftRocket = useGameStore((s) => s.setDraftRocket);
  const resetDraftRocket = useGameStore((s) => s.resetDraftRocket);
  const saveCustomRocket = useGameStore((s) => s.saveCustomRocket);
  const setScreen = useGameStore((s) => s.setScreen);

  const [activeTab, setActiveTab] = useState<LabTab>('body');
  const [previewBoost, setPreviewBoost] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [previewMode, setPreviewMode] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const controlsRef = useRef<OrbitControlsImpl>(null);

  const stats = useMemo(() => computeRocketStats(draftRocket), [draftRocket]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const handleZoom = (factor: number) => {
    const ctrl = controlsRef.current;
    if (!ctrl) return;
    const cam = ctrl.object;
    const dir = cam.position.clone().sub(ctrl.target);
    const nextLen = Math.min(10.5, Math.max(2.8, dir.length() * factor));
    dir.setLength(nextLen);
    cam.position.copy(ctrl.target).add(dir);
    ctrl.update();
  };

  const handleSave = (equip: boolean) => {
    const saved = saveCustomRocket(equip);
    showToast(equip ? `Saved & equipped "${saved.name}"!` : `Saved "${saved.name}" to Garage!`);
  };

  const OptionButton: React.FC<{
    selected: boolean;
    label: string;
    sub?: string;
    onClick: () => void;
  }> = ({ selected, label, sub, onClick }) => (
    <button
      onClick={() => {
        AudioManager.playUiClick();
        onClick();
      }}
      className={`text-left px-3.5 py-2.5 rounded-lg border transition-all ${
        selected
          ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-[0_0_16px_rgba(0,240,255,0.25)]'
          : 'bg-slate-900/70 border-slate-700/70 text-slate-300 hover:border-cyan-500/50 hover:bg-slate-800/80'
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="font-semibold text-sm">{label}</span>
        {selected && <Check className="w-4 h-4 text-cyan-400" />}
      </div>
      {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
    </button>
  );

  return (
    <div className="relative w-full h-full flex flex-col bg-[#040610] overflow-hidden">
      {/* TOP BAR */}
      <header className="z-20 flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-cyan-500/20 bg-slate-950/80 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setScreen('menu')}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-cyan-400 text-slate-200 text-sm transition"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <div>
            <h1 className="font-display text-lg md:text-xl font-bold tracking-wider text-cyan-400 neon-text-blue">
              ROCKET CUSTOMIZATION LAB
            </h1>
            <p className="text-xs text-slate-400">
              Real-time 3D engineering bay — drag to rotate, scroll to zoom
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={draftRocket.name}
            maxLength={24}
            onChange={(e) => setDraftRocket({ name: e.target.value })}
            placeholder="Name your rocket..."
            className="px-3 py-1.5 rounded-lg bg-slate-900 border border-cyan-500/35 text-sm text-white focus:outline-none focus:border-cyan-400 w-44"
          />
          <button
            onClick={() => {
              AudioManager.playUiClick();
              setPreviewMode((p) => !p);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium border transition ${
              previewMode
                ? 'bg-purple-500/25 border-purple-400 text-purple-200'
                : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-purple-400'
            }`}
          >
            <Eye className="w-4 h-4" /> {previewMode ? 'Edit Mode' : 'Preview'}
          </button>
          <button
            onClick={resetDraftRocket}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-orange-400 text-slate-300 text-sm transition"
          >
            <RotateCcw className="w-4 h-4" /> Reset
          </button>
          <button
            onClick={() => handleSave(false)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-purple-600/80 hover:bg-purple-500 text-white text-sm font-semibold transition shadow-[0_0_15px_rgba(168,85,247,0.35)]"
          >
            <Save className="w-4 h-4" /> Save
          </button>
          <button
            onClick={() => handleSave(true)}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-sm transition shadow-[0_0_18px_rgba(0,240,255,0.45)]"
          >
            <Check className="w-4 h-4" /> Save & Equip
          </button>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* LIVE 3D PREVIEW STAGE */}
        <div className="relative flex-1 min-h-[320px]">
          <RocketPreviewCanvas
            rocket={draftRocket}
            boosting={previewBoost}
            autoRotate={autoRotate}
            interactive={true}
            controlsRef={controlsRef}
          />

          {/* Viewport Overlay Controls */}
          <div className="absolute bottom-4 left-4 flex flex-wrap items-center gap-2 z-10">
            <button
              onClick={() => handleZoom(0.8)}
              className="p-2 rounded-lg glass-panel text-cyan-300 hover:text-white transition"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={() => handleZoom(1.25)}
              className="p-2 rounded-lg glass-panel text-cyan-300 hover:text-white transition"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={() => setAutoRotate((r) => !r)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                autoRotate
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                  : 'glass-panel text-slate-300'
              }`}
            >
              {autoRotate ? 'Auto-Rotate: ON' : 'Auto-Rotate: OFF'}
            </button>
            <button
              onClick={() => setPreviewBoost((b) => !b)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                previewBoost
                  ? 'bg-orange-500/25 border-orange-400 text-orange-300 shadow-[0_0_15px_rgba(255,107,0,0.4)]'
                  : 'glass-panel text-slate-300 hover:border-orange-400'
              }`}
            >
              {previewBoost ? 'Afterburner: MAX' : 'Test Afterburners'}
            </button>
          </div>

          {/* Live Stats Overlay */}
          <div className="absolute top-4 left-4 w-56 glass-panel rounded-xl p-3.5 z-10 pointer-events-none">
            <div className="font-display text-xs tracking-widest text-cyan-400 mb-2">
              {draftRocket.name || 'UNNAMED CRAFT'}
            </div>
            {(
              [
                ['Speed', stats.speed, 'bg-cyan-400'],
                ['Armor', stats.armor, 'bg-emerald-400'],
                ['Firepower', stats.firepower, 'bg-orange-400'],
                ['Handling', stats.handling, 'bg-purple-400'],
              ] as const
            ).map(([label, val, barColor]) => (
              <div key={label} className="mb-1.5 last:mb-0">
                <div className="flex justify-between text-[11px] text-slate-300">
                  <span>{label}</span>
                  <span className="font-bold">{val}</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div className={`h-full ${barColor} transition-all duration-300`} style={{ width: `${val}%` }} />
                </div>
              </div>
            ))}
          </div>

          {toast && (
            <div className="absolute top-4 right-4 z-20 px-4 py-2 rounded-lg bg-emerald-500/20 border border-emerald-400 text-emerald-200 text-sm font-semibold shadow-lg">
              {toast}
            </div>
          )}
        </div>

        {/* CUSTOMIZATION CONTROLS SIDEBAR */}
        {!previewMode && (
          <aside className="w-full lg:w-[410px] border-t lg:border-t-0 lg:border-l border-cyan-500/20 bg-slate-950/90 backdrop-blur-xl flex flex-col max-h-[50vh] lg:max-h-full">
            {/* Category Tabs */}
            <div className="grid grid-cols-4 sm:grid-cols-7 lg:grid-cols-4 gap-1.5 p-3 border-b border-slate-800">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => {
                    AudioManager.playUiClick();
                    setActiveTab(tab.id);
                  }}
                  className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-lg text-xs font-semibold transition border ${
                    activeTab === tab.id
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 shadow-[0_0_12px_rgba(0,240,255,0.2)]'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            {/* Tab Options */}
            <div className="flex-1 overflow-y-auto p-4 space-y-5 custom-scrollbar">
              {activeTab === 'body' && (
                <>
                  <div>
                    <h3 className="font-display text-xs tracking-wider text-cyan-400 mb-2">BODY SHAPE</h3>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          ['sleek', 'Sleek Interceptor', 'High speed & low drag'],
                          ['military', 'Military Stealth', 'Angular armored chassis'],
                          ['futuristic', 'Futuristic Aero', 'Blended wing fuselage'],
                          ['heavy', 'Heavy Dreadnought', 'Reinforced side pods'],
                        ] as Array<[BodyShape, string, string]>
                      ).map(([val, label, sub]) => (
                        <OptionButton
                          key={val}
                          selected={draftRocket.bodyShape === val}
                          label={label}
                          sub={sub}
                          onClick={() => setDraftRocket({ bodyShape: val })}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-display text-xs tracking-wider text-cyan-400 mb-2">BODY LENGTH</h3>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          ['short', 'Short', 'Agile'],
                          ['standard', 'Standard', 'Balanced'],
                          ['long', 'Long', 'Armored'],
                        ] as Array<[BodyLength, string, string]>
                      ).map(([val, label, sub]) => (
                        <OptionButton
                          key={val}
                          selected={draftRocket.bodyLength === val}
                          label={label}
                          sub={sub}
                          onClick={() => setDraftRocket({ bodyLength: val })}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-display text-xs tracking-wider text-cyan-400 mb-2">HULL MATERIAL</h3>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          ['metallic', 'Brushed Titanium', 'Classic alloy sheen'],
                          ['matte', 'Stealth Matte', 'Low-reflectivity coat'],
                          ['chrome', 'Mirror Chrome', 'High-gloss alloy'],
                          ['carbon', 'Carbon Weave', 'Composite micro-weave'],
                        ] as Array<[BodyMaterial, string, string]>
                      ).map(([val, label, sub]) => (
                        <OptionButton
                          key={val}
                          selected={draftRocket.bodyMaterial === val}
                          label={label}
                          sub={sub}
                          onClick={() => setDraftRocket({ bodyMaterial: val })}
                        />
                      ))}
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'color' && (
                <>
                  <div>
                    <h3 className="font-display text-xs tracking-wider text-cyan-400 mb-2">PRESET LIVERIES</h3>
                    <div className="grid grid-cols-2 gap-2">
                      {ROCKET_COLOR_PRESETS.map((preset) => (
                        <button
                          key={preset.name}
                          onClick={() => {
                            AudioManager.playUiClick();
                            setDraftRocket({ color: preset.hex, accentColor: preset.accent });
                          }}
                          className={`flex items-center gap-3 p-2.5 rounded-lg border transition ${
                            draftRocket.color.toLowerCase() === preset.hex.toLowerCase()
                              ? 'border-cyan-400 bg-cyan-500/15'
                              : 'border-slate-700/80 bg-slate-900/70 hover:border-slate-500'
                          }`}
                        >
                          <span
                            className="w-6 h-6 rounded-full border border-white/30 shadow-inner"
                            style={{ backgroundColor: preset.hex }}
                          />
                          <span className="text-sm font-semibold text-slate-200">{preset.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <label className="flex flex-col gap-1.5 p-3 rounded-lg bg-slate-900/70 border border-slate-700">
                      <span className="text-xs font-semibold text-slate-300">Custom Hull Colour</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={draftRocket.color}
                          onChange={(e) => setDraftRocket({ color: e.target.value })}
                          className="w-10 h-8 rounded cursor-pointer bg-transparent border-0"
                        />
                        <span className="text-xs font-mono text-slate-400">{draftRocket.color}</span>
                      </div>
                    </label>
                    <label className="flex flex-col gap-1.5 p-3 rounded-lg bg-slate-900/70 border border-slate-700">
                      <span className="text-xs font-semibold text-slate-300">Neon Accent Trim</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={draftRocket.accentColor}
                          onChange={(e) => setDraftRocket({ accentColor: e.target.value })}
                          className="w-10 h-8 rounded cursor-pointer bg-transparent border-0"
                        />
                        <span className="text-xs font-mono text-slate-400">{draftRocket.accentColor}</span>
                      </div>
                    </label>
                  </div>
                </>
              )}

              {activeTab === 'engine' && (
                <div>
                  <h3 className="font-display text-xs tracking-wider text-cyan-400 mb-2">PROPULSION SYSTEM</h3>
                  <div className="grid grid-cols-1 gap-2">
                    {(
                      [
                        ['single', 'Single Core Thruster', 'Lightweight & nimble single bell nozzle'],
                        ['twin', 'Twin Vector Engines', 'Balanced dual-nozzle orbital drive'],
                        ['triple', 'Triple Cluster Array', 'Tri-engine thrust cluster for heavy lift'],
                        ['high_power', 'High-Power Superbell', 'Massive high-thrust thermal nozzle'],
                        ['futuristic', 'Futuristic Ion Halo', 'Tri-core engine with suspended ion ring'],
                      ] as Array<[EngineType, string, string]>
                    ).map(([val, label, sub]) => (
                      <OptionButton
                        key={val}
                        selected={draftRocket.engineType === val}
                        label={label}
                        sub={sub}
                        onClick={() => setDraftRocket({ engineType: val })}
                      />
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'wings' && (
                <div>
                  <h3 className="font-display text-xs tracking-wider text-cyan-400 mb-2">WING & STABILIZER GEOMETRY</h3>
                  <div className="grid grid-cols-1 gap-2">
                    {(
                      [
                        ['standard', 'Standard Stabilizers', 'Classic swept wings with dorsal fin'],
                        ['wide', 'Wide Heavy Wings', 'Extended wingspan for extra stability'],
                        ['aerodynamic', 'Aerodynamic Delta', 'Swept combat delta with twin tail fins'],
                        ['futuristic', 'Futuristic X-Foils', 'Split upper/lower wings with energy tips'],
                      ] as Array<[WingType, string, string]>
                    ).map(([val, label, sub]) => (
                      <OptionButton
                        key={val}
                        selected={draftRocket.wingType === val}
                        label={label}
                        sub={sub}
                        onClick={() => setDraftRocket({ wingType: val })}
                      />
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'nose' && (
                <div>
                  <h3 className="font-display text-xs tracking-wider text-cyan-400 mb-2">NOSE CONE PROFILE</h3>
                  <div className="grid grid-cols-1 gap-2">
                    {(
                      [
                        ['sharp', 'Sharp Interceptor Cone', 'Needle-tipped supersonic nose cone'],
                        ['rounded', 'Rounded Orbital Cap', 'Reinforced blunt nose with sensor beacon'],
                        ['aerodynamic', 'Aerodynamic Needle', 'Multi-stage tapered hull with sensor ring'],
                      ] as Array<[NoseType, string, string]>
                    ).map(([val, label, sub]) => (
                      <OptionButton
                        key={val}
                        selected={draftRocket.noseType === val}
                        label={label}
                        sub={sub}
                        onClick={() => setDraftRocket({ noseType: val })}
                      />
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'weapon' && (
                <div>
                  <h3 className="font-display text-xs tracking-wider text-cyan-400 mb-2">ARMAMENT LOADOUT</h3>
                  <div className="grid grid-cols-1 gap-2">
                    {(
                      [
                        ['laser', 'Laser Cannon', 'Rapid-fire precision cyan laser rail'],
                        ['dual_laser', 'Dual Laser Guns', 'Twin wingtip laser cannons for wide fire'],
                        ['plasma', 'Plasma Cannon', 'Heavy high-impact green plasma launchers'],
                        ['energy_blaster', 'Energy Blasters', 'Triple-spread violet energy pulse array'],
                      ] as Array<[WeaponType, string, string]>
                    ).map(([val, label, sub]) => (
                      <OptionButton
                        key={val}
                        selected={draftRocket.weaponType === val}
                        label={label}
                        sub={sub}
                        onClick={() => setDraftRocket({ weaponType: val })}
                      />
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'effects' && (
                <div className="space-y-4">
                  <div>
                    <h3 className="font-display text-xs tracking-wider text-cyan-400 mb-2">ENGINE FLAME PLASMA</h3>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          ['blue', 'Blue Plasma', 'Ion cyan'],
                          ['orange', 'Orange Fire', 'Solar flare'],
                          ['purple', 'Purple Void', 'Dark matter'],
                        ] as Array<[FlameColor, string, string]>
                      ).map(([val, label, sub]) => (
                        <OptionButton
                          key={val}
                          selected={draftRocket.flameColor === val}
                          label={label}
                          sub={sub}
                          onClick={() => setDraftRocket({ flameColor: val })}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h3 className="font-display text-xs tracking-wider text-cyan-400">SPECIAL FX MODULES</h3>
                    <label className="flex items-center justify-between p-3 rounded-lg bg-slate-900/70 border border-slate-700 cursor-pointer">
                      <div>
                        <div className="text-sm font-semibold text-white">Exhaust Particle Trails</div>
                        <div className="text-xs text-slate-400">Dynamic glowing exhaust trail stream</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={draftRocket.particleTrails}
                        onChange={(e) => setDraftRocket({ particleTrails: e.target.checked })}
                        className="w-5 h-5 accent-cyan-400"
                      />
                    </label>
                    <label className="flex items-center justify-between p-3 rounded-lg bg-slate-900/70 border border-slate-700 cursor-pointer">
                      <div>
                        <div className="text-sm font-semibold text-white">Energy Shield Aura</div>
                        <div className="text-xs text-slate-400">Shimmering geodesic deflector field</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={draftRocket.energyAura}
                        onChange={(e) => setDraftRocket({ energyAura: e.target.checked })}
                        className="w-5 h-5 accent-purple-400"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};
