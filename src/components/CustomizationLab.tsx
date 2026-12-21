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
  const goBackToHub = useGameStore((s) => s.goBackToHub);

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
      className={`text-left px-3.5 py-2.5 rounded-xl border transition-all ${
        selected
          ? 'bg-[#FFF1DD] border-[#F39A32] text-[#172033]'
          : 'bg-[#F7F9FC] border-[#E1E7EF] text-[#172033] hover:border-[#F39A32]/60'
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="font-semibold text-sm">{label}</span>
        {selected && <Check className="w-4 h-4 text-[#D97706]" />}
      </div>
      {sub && <p className="text-xs text-[#687386] mt-0.5">{sub}</p>}
    </button>
  );

  return (
    <div className="relative w-full h-full flex flex-col bg-[#F7F9FC] text-[#172033] overflow-hidden">
      {/* TOP BAR */}
      <header className="z-20 flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-[#E1E7EF] bg-[#FFFFFF]">
        <div className="flex items-center gap-3">
          <button
            onClick={goBackToHub}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl rv-btn-secondary text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <div>
            <h1 className="font-display text-lg md:text-xl font-bold tracking-tight text-[#172033]">
              ROCKET CUSTOMIZATION LAB
            </h1>
            <p className="text-xs text-[#687386]">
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
            className="px-3 py-2 rounded-xl bg-[#F7F9FC] border border-[#E1E7EF] text-sm text-[#172033] focus:outline-none focus:border-[#F39A32] w-44 font-semibold"
          />
          <button
            onClick={() => {
              AudioManager.playUiClick();
              setPreviewMode((p) => !p);
            }}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium border transition ${
              previewMode
                ? 'bg-[#FFF1DD] border-[#F39A32] text-[#D97706]'
                : 'rv-btn-secondary'
            }`}
          >
            <Eye className="w-4 h-4" /> {previewMode ? 'Edit Mode' : 'Preview'}
          </button>
          <button
            onClick={resetDraftRocket}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl rv-btn-secondary text-sm font-medium"
          >
            <RotateCcw className="w-4 h-4" /> Reset
          </button>
          <button
            onClick={() => handleSave(false)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl rv-btn-outline-accent text-sm font-semibold"
          >
            <Save className="w-4 h-4" /> Save
          </button>
          <button
            onClick={() => handleSave(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl rv-btn-primary font-bold text-sm"
          >
            <Check className="w-4 h-4" /> Save &amp; Equip
          </button>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* LIVE 3D PREVIEW STAGE */}
        <div className="relative flex-1 min-h-[320px] bg-[#F1F4F8]">
          <RocketPreviewCanvas
            rocket={draftRocket}
            boosting={previewBoost}
            autoRotate={autoRotate}
            interactive={true}
            lightBackdrop={true}
            controlsRef={controlsRef}
          />

          {/* Viewport Overlay Controls */}
          <div className="absolute bottom-4 left-4 flex flex-wrap items-center gap-2 z-10">
            <button
              onClick={() => handleZoom(0.8)}
              className="p-2 rounded-lg bg-[#FFFFFF] border border-[#E1E7EF] hover:border-[#F39A32] text-[#172033] shadow-sm transition"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={() => handleZoom(1.25)}
              className="p-2 rounded-lg bg-[#FFFFFF] border border-[#E1E7EF] hover:border-[#F39A32] text-[#172033] shadow-sm transition"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={() => setAutoRotate((r) => !r)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border shadow-sm transition ${
                autoRotate
                  ? 'bg-[#FFF1DD] border-[#F39A32] text-[#D97706]'
                  : 'bg-[#FFFFFF] border-[#E1E7EF] text-[#687386]'
              }`}
            >
              {autoRotate ? 'Auto-Rotate: ON' : 'Auto-Rotate: OFF'}
            </button>
            <button
              onClick={() => setPreviewBoost((b) => !b)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border shadow-sm transition ${
                previewBoost
                  ? 'bg-[#F39A32] border-[#D97706] text-white'
                  : 'bg-[#FFFFFF] border-[#E1E7EF] text-[#172033] hover:border-[#F39A32]'
              }`}
            >
              {previewBoost ? 'Afterburner: MAX' : 'Test Afterburners'}
            </button>
          </div>

          {/* Live Stats Overlay */}
          <div className="absolute top-4 left-4 w-56 rv-card rounded-xl p-3.5 z-10 pointer-events-none">
            <div className="font-display text-xs font-bold tracking-wider text-[#172033] mb-2">
              {draftRocket.name || 'UNNAMED CRAFT'}
            </div>
            {(
              [
                ['Speed', stats.speed],
                ['Armor', stats.armor],
                ['Firepower', stats.firepower],
                ['Handling', stats.handling],
              ] as const
            ).map(([label, val]) => (
              <div key={label} className="mb-1.5 last:mb-0">
                <div className="flex justify-between text-[11px] text-[#687386]">
                  <span>{label}</span>
                  <span className="font-bold text-[#172033]">{val}</span>
                </div>
                <div className="h-1.5 rounded-full bg-[#EEF2F7] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#F39A32] to-[#E5B45B] transition-all duration-300"
                    style={{ width: `${val}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {toast && (
            <div className="absolute top-4 right-4 z-20 px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-sm font-semibold shadow-md">
              {toast}
            </div>
          )}
        </div>

        {/* CUSTOMIZATION CONTROLS SIDEBAR */}
        {!previewMode && (
          <aside className="w-full lg:w-[410px] border-t lg:border-t-0 lg:border-l border-[#E1E7EF] bg-[#FFFFFF] flex flex-col max-h-[50vh] lg:max-h-full">
            {/* Category Tabs */}
            <div className="grid grid-cols-4 sm:grid-cols-7 lg:grid-cols-4 gap-1.5 p-3 border-b border-[#E1E7EF] bg-[#F7F9FC]">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => {
                    AudioManager.playUiClick();
                    setActiveTab(tab.id);
                  }}
                  className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl text-xs font-semibold transition border ${
                    activeTab === tab.id
                      ? 'bg-[#FFF1DD] border-[#F39A32] text-[#D97706]'
                      : 'bg-[#FFFFFF] border-[#E1E7EF] text-[#687386] hover:text-[#172033]'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            {/* Tab Options */}
            <div className="flex-1 overflow-y-auto p-4 space-y-5 custom-scrollbar rv-light-scope">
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
