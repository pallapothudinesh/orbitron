import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Coins,
  Flame,
  Maximize2,
  Paintbrush,
  Rocket,
  RotateCcw,
  Shield,
  Sparkles,
  Wrench,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { AudioManager } from '../../audio/AudioManager';
import {
  ROCKET_COLOR_PRESETS,
  UPGRADE_DEFINITIONS,
  computeRocketStats,
  getUpgradeCost,
} from '../../data/presets';
import { useGameStore } from '../../store/useGameStore';
import { RocketPreviewCanvas } from '../../three/RocketPreviewCanvas';
import {
  BodyLength,
  BodyMaterial,
  BodyShape,
  EngineType,
  FlameColor,
  NoseType,
  UpgradeKey,
  WeaponType,
  WingType,
} from '../../types/game';
import { useInViewport } from './useInViewport';

type CategoryKey = 'body' | 'color' | 'engine' | 'wings' | 'nose' | 'effects' | 'equipment';

const CATEGORIES: Array<{ id: CategoryKey; label: string; sub: string; icon: React.ReactNode }> = [
  { id: 'body', label: 'Rocket Body', sub: 'Hull, size & alloy', icon: <Rocket className="w-4 h-4" /> },
  { id: 'color', label: 'Rocket Colours', sub: 'Liveries & custom paint', icon: <Paintbrush className="w-4 h-4" /> },
  { id: 'engine', label: 'Engine', sub: 'Standard to futuristic', icon: <Flame className="w-4 h-4" /> },
  { id: 'wings', label: 'Wings', sub: 'Aerodynamic stabilizers', icon: <Wrench className="w-4 h-4" /> },
  { id: 'nose', label: 'Nose Cone', sub: 'Forward fairing profile', icon: <Rocket className="w-4 h-4 rotate-45" /> },
  { id: 'effects', label: 'Engine Effects', sub: 'Exhaust flame & trails', icon: <Sparkles className="w-4 h-4" /> },
  { id: 'equipment', label: 'Weapons, Armour & Shields', sub: 'Combat loadout & upgrades', icon: <Shield className="w-4 h-4" /> },
];

const UPGRADE_KEYS_EQUIPMENT: UpgradeKey[] = [
  'shieldStrength',
  'maxHealth',
  'weaponDamage',
  'speed',
  'enginePower',
];

export const RocketCustomizationSection: React.FC<{
  onOpenFullLab: () => void;
  onOpenGarage: () => void;
}> = ({ onOpenFullLab, onOpenGarage }) => {
  const [sectionRef, inView] = useInViewport<HTMLElement>('140px');
  const controlsRef = useRef<OrbitControlsImpl>(null);

  const draftRocket = useGameStore((s) => s.draftRocket);
  const coins = useGameStore((s) => s.coins);
  const upgrades = useGameStore((s) => s.upgrades);
  const effectiveQuality = useGameStore((s) => s.effectiveQuality);
  const setDraftRocket = useGameStore((s) => s.setDraftRocket);
  const resetDraftRocket = useGameStore((s) => s.resetDraftRocket);
  const saveCustomRocket = useGameStore((s) => s.saveCustomRocket);
  const purchaseUpgrade = useGameStore((s) => s.purchaseUpgrade);

  const [activeCategory, setActiveCategory] = useState<CategoryKey>('body');
  const [autoRotate, setAutoRotate] = useState(true);
  const [boosting, setBoosting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const stats = useMemo(() => computeRocketStats(draftRocket), [draftRocket]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const handleApplyAndEquip = () => {
    const saved = saveCustomRocket(true);
    AudioManager.playPickup();
    showToast(`"${saved.name}" saved & equipped for all missions!`);
  };

  const handleReset = () => {
    AudioManager.playUiClick();
    resetDraftRocket();
    showToast('Customization reset to factory specification.');
  };

  const handleZoom = (factor: number) => {
    const ctrl = controlsRef.current;
    if (!ctrl) return;
    ctrl.object.position.multiplyScalar(factor);
    ctrl.update();
  };

  const optionCardClass = (selected: boolean) =>
    selected
      ? 'bg-[#F4A12F]/14 border-[#F4A12F] text-[#F6F8FC] shadow-[0_0_16px_rgba(244,161,47,0.16)]'
      : 'bg-[#0B1220] border-[#293A54] text-[#9FB0C7] hover:border-[#2789D8] hover:text-[#F6F8FC]';

  return (
    <section
      id="customize"
      ref={sectionRef}
      className="relative scroll-mt-16 w-full py-20 sm:py-24 px-4 sm:px-6 lg:px-8 bg-[#0B1220] border-t border-[#293A54]"
    >
      <div className="max-w-7xl mx-auto space-y-10">
        {/* Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2.5">
            <div className="text-xs font-display font-bold tracking-[0.18em] text-[#F4A12F] uppercase">
              Aerospace Engineering Dashboard
            </div>
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#F6F8FC]">
              BUILD YOUR LEGEND
            </h2>
            <p className="text-sm sm:text-base text-[#9FB0C7] max-w-2xl">
              Design your rocket. Choose your technology. Every change updates the live 3D spacecraft model and carries straight into gameplay.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl rv-badge-orange font-display text-xs font-bold">
              <Coins className="w-4 h-4 text-[#F4A12F]" /> {coins.toLocaleString()} Credits
            </div>
            <button
              type="button"
              onClick={onOpenGarage}
              className="px-4 py-2 rounded-xl rv-btn-secondary text-xs"
            >
              Open Hangar Garage
            </button>
            <button
              type="button"
              onClick={onOpenFullLab}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl rv-btn-blue text-xs"
            >
              <Maximize2 className="w-3.5 h-3.5 text-[#2789D8]" /> Full-Screen Lab
            </button>
          </div>
        </div>

        {/* 3-Column ORBITRON Aerospace Studio */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* LEFT: Categories Panel */}
          <div className="lg:col-span-3 rv-card rounded-2xl p-4 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <div className="px-2 py-1 text-[11px] font-display font-bold tracking-wider text-[#657386] uppercase">
                Customization Modules
              </div>
              {CATEGORIES.map((cat) => {
                const active = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      AudioManager.playUiClick();
                      setActiveCategory(cat.id);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border text-left transition ${
                      active
                        ? 'bg-[#F4A12F]/14 border-[#F4A12F] text-[#F6F8FC]'
                        : 'bg-[#0B1220] border-[#293A54] text-[#9FB0C7] hover:border-[#2789D8] hover:text-[#F6F8FC]'
                    }`}
                  >
                    <span
                      className={`p-2 rounded-lg shrink-0 ${
                        active ? 'bg-[#F4A12F] text-[#0B1220]' : 'bg-[#131F33] text-[#2789D8]'
                      }`}
                    >
                      {cat.icon}
                    </span>
                    <div className="min-w-0">
                      <div className="font-display text-xs font-bold text-[#F6F8FC] truncate">
                        {cat.label}
                      </div>
                      <div className="text-[11px] text-[#657386] truncate">{cat.sub}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Craft Name + Apply / Reset */}
            <div className="pt-4 border-t border-[#293A54] space-y-2.5">
              <div>
                <label
                  htmlFor="landing-rocket-name"
                  className="block text-[11px] font-semibold text-[#657386] mb-1 uppercase tracking-wider"
                >
                  Craft Designation
                </label>
                <input
                  id="landing-rocket-name"
                  type="text"
                  maxLength={24}
                  value={draftRocket.name}
                  onChange={(e) => setDraftRocket({ name: e.target.value })}
                  placeholder="Rocket Name..."
                  className="w-full px-3 py-2 rounded-xl bg-[#0B1220] border border-[#293A54] focus:border-[#2789D8] focus:outline-none text-sm text-[#F6F8FC] font-semibold"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleApplyAndEquip}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs tracking-wider rv-btn-primary"
                >
                  <Check className="w-4 h-4" /> APPLY &amp; EQUIP
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="flex items-center justify-center gap-1 px-3 py-2.5 rounded-xl rv-btn-secondary text-xs"
                  title="Reset customization"
                >
                  <RotateCcw className="w-4 h-4" /> Reset
                </button>
              </div>
            </div>
          </div>

          {/* CENTER: Deep Space Navy 3D Preview Bay */}
          <div className="lg:col-span-5 relative min-h-[390px] sm:min-h-[480px] rounded-2xl overflow-hidden bg-[#0E1729] border border-[#293A54] shadow-[inset_0_2px_20px_rgba(4,9,20,0.6)] flex flex-col">
            <div className="relative flex-1 min-h-[330px]">
              {inView ? (
                <RocketPreviewCanvas
                  rocket={draftRocket}
                  boosting={boosting}
                  autoRotate={autoRotate}
                  interactive={true}
                  lightBackdrop={false}
                  controlsRef={controlsRef}
                  quality={effectiveQuality}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-[#0B1220] text-xs font-display font-semibold tracking-wider text-[#657386]">
                  INITIALIZING ORBITRON 3D HANGAR...
                </div>
              )}

              {/* Telemetry Spec Card */}
              <div className="absolute top-3 left-3 w-48 sm:w-52 rounded-xl bg-[#131F33]/92 backdrop-blur-md border border-[#293A54] shadow-lg p-3 pointer-events-none">
                <div className="font-display text-xs font-bold text-[#F6F8FC] truncate mb-2">
                  {draftRocket.name || 'CUSTOM CRAFT'}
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
                    <div className="flex justify-between text-[11px] text-[#9FB0C7]">
                      <span>{label}</span>
                      <span className="font-display font-bold text-[#F6F8FC]">{val}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#0B1220] border border-[#293A54]/60 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#2789D8] to-[#F4A12F] transition-all duration-300"
                        style={{ width: `${val}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {toast && (
                <div className="absolute top-3 right-3 z-20 px-3 py-1.5 rounded-xl rv-badge-green text-xs font-semibold shadow-md max-w-[220px]">
                  {toast}
                </div>
              )}

              {/* Viewport Controls */}
              <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 z-10">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleZoom(0.82)}
                    className="p-2 rounded-lg bg-[#131F33] border border-[#293A54] hover:border-[#2789D8] text-[#F6F8FC] shadow-sm transition"
                    title="Zoom In"
                    aria-label="Zoom In"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleZoom(1.22)}
                    className="p-2 rounded-lg bg-[#131F33] border border-[#293A54] hover:border-[#2789D8] text-[#F6F8FC] shadow-sm transition"
                    title="Zoom Out"
                    aria-label="Zoom Out"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setAutoRotate((r) => !r)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border shadow-sm transition ${
                      autoRotate
                        ? 'rv-badge-blue'
                        : 'bg-[#131F33] border-[#293A54] text-[#657386]'
                    }`}
                  >
                    Auto-Rotate: {autoRotate ? 'ON' : 'OFF'}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setBoosting((b) => !b)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border shadow-sm transition ${
                    boosting
                      ? 'bg-[#F4A12F] border-[#F4A12F] text-[#0B1220]'
                      : 'bg-[#131F33] border-[#293A54] text-[#F6F8FC] hover:border-[#F4A12F]'
                  }`}
                >
                  {boosting ? 'Afterburner: MAX' : 'Test Thrusters'}
                </button>
              </div>
            </div>

            <div className="px-4 py-2.5 border-t border-[#293A54] bg-[#131F33] flex items-center justify-between text-[11px] text-[#657386]">
              <span>Interactive 3D Studio — Drag to rotate, scroll to zoom</span>
              <span className="font-display text-[#F4A12F] font-bold uppercase">{draftRocket.bodyMaterial}</span>
            </div>
          </div>

          {/* RIGHT: Options & Specs Panel */}
          <div className="lg:col-span-4 rv-card rounded-2xl p-5 flex flex-col justify-between max-h-[560px] overflow-y-auto custom-scrollbar">
            <div className="space-y-4">
              {activeCategory === 'body' && (
                <>
                  <div>
                    <h3 className="font-display text-xs font-bold tracking-wider text-[#2789D8] uppercase mb-2.5">
                      Body Architecture
                    </h3>
                    <div className="grid grid-cols-2 gap-2.5">
                      {(
                        [
                          ['sleek', 'Sleek Interceptor', 'High velocity & low drag'],
                          ['military', 'Military Stealth', 'Angular armored fuselage'],
                          ['futuristic', 'Futuristic Aero', 'Split-wing orbital frame'],
                          ['heavy', 'Heavy Dreadnought', 'Reinforced plating'],
                        ] as Array<[BodyShape, string, string]>
                      ).map(([val, label, desc]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setDraftRocket({ bodyShape: val })}
                          className={`p-3 rounded-xl border text-left transition ${optionCardClass(
                            draftRocket.bodyShape === val
                          )}`}
                        >
                          <div className="text-xs font-bold text-[#F6F8FC]">{label}</div>
                          <div className="text-[11px] text-[#657386] mt-0.5">{desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-display text-xs font-bold tracking-wider text-[#2789D8] uppercase mb-2">
                      Fuselage Length
                    </h3>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          ['short', 'Short', 'Agile'],
                          ['standard', 'Standard', 'Balanced'],
                          ['long', 'Long', 'Extended'],
                        ] as Array<[BodyLength, string, string]>
                      ).map(([val, label, sub]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setDraftRocket({ bodyLength: val })}
                          className={`p-2.5 rounded-xl border text-center transition ${optionCardClass(
                            draftRocket.bodyLength === val
                          )}`}
                        >
                          <div className="text-xs font-bold text-[#F6F8FC]">{label}</div>
                          <div className="text-[10px] text-[#657386]">{sub}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-display text-xs font-bold tracking-wider text-[#2789D8] uppercase mb-2">
                      Surface Material
                    </h3>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          ['metallic', 'Brushed Titanium'],
                          ['matte', 'Stealth Matte'],
                          ['chrome', 'Mirror Chrome'],
                          ['carbon', 'Carbon Weave'],
                        ] as Array<[BodyMaterial, string]>
                      ).map(([val, label]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setDraftRocket({ bodyMaterial: val })}
                          className={`p-2.5 rounded-xl border text-xs font-semibold transition ${optionCardClass(
                            draftRocket.bodyMaterial === val
                          )}`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {activeCategory === 'color' && (
                <>
                  <div>
                    <h3 className="font-display text-xs font-bold tracking-wider text-[#2789D8] uppercase mb-2.5">
                      Aerospace Livery Presets
                    </h3>
                    <div className="grid grid-cols-3 gap-2">
                      {ROCKET_COLOR_PRESETS.map((c) => {
                        const selected = draftRocket.color.toLowerCase() === c.hex.toLowerCase();
                        return (
                          <button
                            key={c.name}
                            type="button"
                            onClick={() =>
                              setDraftRocket({ color: c.hex, accentColor: c.accent })
                            }
                            className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition ${optionCardClass(
                              selected
                            )}`}
                          >
                            <span
                              className="w-4 h-4 rounded-full shrink-0 border border-[#293A54]"
                              style={{ backgroundColor: c.hex }}
                            />
                            <span className="text-[11px] font-semibold truncate">{c.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <label className="p-3 rounded-xl bg-[#0B1220] border border-[#293A54] block">
                      <span className="text-[11px] font-medium text-[#657386] block mb-1.5">Custom Hull Colour</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={draftRocket.color}
                          onChange={(e) => setDraftRocket({ color: e.target.value })}
                          className="w-9 h-7 rounded bg-transparent cursor-pointer border border-[#293A54]"
                        />
                        <span className="text-xs font-mono text-[#F6F8FC]">{draftRocket.color}</span>
                      </div>
                    </label>
                    <label className="p-3 rounded-xl bg-[#0B1220] border border-[#293A54] block">
                      <span className="text-[11px] font-medium text-[#657386] block mb-1.5">Accent Trim</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={draftRocket.accentColor}
                          onChange={(e) => setDraftRocket({ accentColor: e.target.value })}
                          className="w-9 h-7 rounded bg-transparent cursor-pointer border border-[#293A54]"
                        />
                        <span className="text-xs font-mono text-[#F6F8FC]">
                          {draftRocket.accentColor}
                        </span>
                      </div>
                    </label>
                  </div>
                </>
              )}

              {activeCategory === 'engine' && (
                <div className="space-y-2.5">
                  <h3 className="font-display text-xs font-bold tracking-wider text-[#2789D8] uppercase mb-2">
                    Propulsion Configuration
                  </h3>
                  {(
                    [
                      ['single', 'Standard Single Core', 'Lightweight precision single thruster nozzle'],
                      ['twin', 'Twin Vector Thrusters', 'Balanced dual-nozzle orbital propulsion'],
                      ['triple', 'Advanced Triple Cluster', 'Three-engine heavy thrust array'],
                      ['high_power', 'High-Performance Superbell', 'Overdriven high-output thermal nozzle'],
                      ['futuristic', 'Futuristic Ion Halo', 'Tri-core engine with suspended plasma ring'],
                    ] as Array<[EngineType, string, string]>
                  ).map(([val, label, desc]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setDraftRocket({ engineType: val })}
                      className={`w-full p-3 rounded-xl border text-left transition ${optionCardClass(
                        draftRocket.engineType === val
                      )}`}
                    >
                      <div className="text-xs font-bold text-[#F6F8FC]">{label}</div>
                      <div className="text-[11px] text-[#657386] mt-0.5">{desc}</div>
                    </button>
                  ))}
                </div>
              )}

              {activeCategory === 'wings' && (
                <div className="space-y-2.5">
                  <h3 className="font-display text-xs font-bold tracking-wider text-[#2789D8] uppercase mb-2">
                    Wing &amp; Stabilizer Design
                  </h3>
                  {(
                    [
                      ['standard', 'Standard Wings', 'Classic swept aerospace stabilizers'],
                      ['wide', 'Advanced Wide Wings', 'Extended wingspan for high roll stability'],
                      ['aerodynamic', 'Aerodynamic Delta', 'Sleek combat delta fins with twin tails'],
                      ['futuristic', 'Futuristic X-Foils', 'Split upper/lower interceptor wings with glowing tips'],
                    ] as Array<[WingType, string, string]>
                  ).map(([val, label, desc]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setDraftRocket({ wingType: val })}
                      className={`w-full p-3 rounded-xl border text-left transition ${optionCardClass(
                        draftRocket.wingType === val
                      )}`}
                    >
                      <div className="text-xs font-bold text-[#F6F8FC]">{label}</div>
                      <div className="text-[11px] text-[#657386] mt-0.5">{desc}</div>
                    </button>
                  ))}
                </div>
              )}

              {activeCategory === 'nose' && (
                <div className="space-y-2.5">
                  <h3 className="font-display text-xs font-bold tracking-wider text-[#2789D8] uppercase mb-2">
                    Nose Cone Fairing
                  </h3>
                  {(
                    [
                      ['rounded', 'Classic Nose Cone', 'Reinforced dome heat-shield cap'],
                      ['sharp', 'Sharp Aerodynamic Nose', 'Needle-point high-speed penetrator'],
                      ['aerodynamic', 'Advanced Futuristic Nose', 'Faceted stealth fairing with sensor tip'],
                    ] as Array<[NoseType, string, string]>
                  ).map(([val, label, desc]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setDraftRocket({ noseType: val })}
                      className={`w-full p-3 rounded-xl border text-left transition ${optionCardClass(
                        draftRocket.noseType === val
                      )}`}
                    >
                      <div className="text-xs font-bold text-[#F6F8FC]">{label}</div>
                      <div className="text-[11px] text-[#657386] mt-0.5">{desc}</div>
                    </button>
                  ))}
                </div>
              )}

              {activeCategory === 'effects' && (
                <div className="space-y-4">
                  <div>
                    <h3 className="font-display text-xs font-bold tracking-wider text-[#2789D8] uppercase mb-2">
                      Exhaust Plasma Signature
                    </h3>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          ['blue', 'Blue Exhaust', '#2789D8'],
                          ['orange', 'Orange Exhaust', '#F4A12F'],
                          ['purple', 'Purple Exhaust', '#9333ea'],
                        ] as Array<[FlameColor, string, string]>
                      ).map(([val, label, colorHex]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setDraftRocket({ flameColor: val })}
                          className={`p-3 rounded-xl border text-center transition ${optionCardClass(
                            draftRocket.flameColor === val
                          )}`}
                        >
                          <span
                            className="w-5 h-5 rounded-full mx-auto block mb-1.5"
                            style={{ backgroundColor: colorHex }}
                          />
                          <div className="text-[11px] font-bold">{label}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <h3 className="font-display text-xs font-bold tracking-wider text-[#2789D8] uppercase">
                      Particle &amp; Shield FX
                    </h3>
                    <label className="flex items-center justify-between p-3 rounded-xl bg-[#0B1220] border border-[#293A54] cursor-pointer">
                      <div>
                        <div className="text-xs font-bold text-[#F6F8FC]">Exhaust Particle Trails</div>
                        <div className="text-[11px] text-[#657386]">Dynamic glowing exhaust plume</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={draftRocket.particleTrails}
                        onChange={(e) => setDraftRocket({ particleTrails: e.target.checked })}
                        className="w-4 h-4 accent-[#F4A12F]"
                      />
                    </label>
                    <label className="flex items-center justify-between p-3 rounded-xl bg-[#0B1220] border border-[#293A54] cursor-pointer">
                      <div>
                        <div className="text-xs font-bold text-[#F6F8FC]">Energy Shield Aura</div>
                        <div className="text-[11px] text-[#657386]">Geodesic deflector field shell</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={draftRocket.energyAura}
                        onChange={(e) => setDraftRocket({ energyAura: e.target.checked })}
                        className="w-4 h-4 accent-[#F4A12F]"
                      />
                    </label>
                  </div>
                </div>
              )}

              {activeCategory === 'equipment' && (
                <div className="space-y-4">
                  <div>
                    <h3 className="font-display text-xs font-bold tracking-wider text-[#2789D8] uppercase mb-2">
                      Weapon Systems
                    </h3>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          ['laser', 'Laser Cannon', 'Rapid pulse beam'],
                          ['dual_laser', 'Dual Lasers', 'Twin synchronized'],
                          ['plasma', 'Plasma Cannon', 'Heavy impact bolts'],
                          ['energy_blaster', 'Energy Blasters', 'Triple spread array'],
                        ] as Array<[WeaponType, string, string]>
                      ).map(([val, label, sub]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setDraftRocket({ weaponType: val })}
                          className={`p-2.5 rounded-xl border text-left transition ${optionCardClass(
                            draftRocket.weaponType === val
                          )}`}
                        >
                          <div className="text-xs font-bold text-[#F6F8FC]">{label}</div>
                          <div className="text-[10px] text-[#657386]">{sub}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-display text-xs font-bold tracking-wider text-[#2789D8] uppercase mb-2">
                      Armour, Shields &amp; Upgrades
                    </h3>
                    <div className="space-y-2">
                      {UPGRADE_KEYS_EQUIPMENT.map((key) => {
                        const def = UPGRADE_DEFINITIONS.find((d) => d.key === key);
                        if (!def) return null;
                        const level = upgrades[key];
                        const maxed = level >= def.maxLevel;
                        const cost = getUpgradeCost(def.baseCost, level);
                        const canAfford = coins >= cost;
                        return (
                          <div
                            key={key}
                            className="p-2.5 rounded-xl bg-[#0B1220] border border-[#293A54] flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#F6F8FC] flex items-center gap-1.5">
                                <Zap className="w-3.5 h-3.5 text-[#F4A12F]" />
                                <span className="truncate">{def.name}</span>
                                <span className="text-[10px] font-display text-[#657386]">
                                  L{level}/{def.maxLevel}
                                </span>
                              </div>
                              <div className="text-[10px] text-[#657386]">{def.unitLabel} / lvl</div>
                            </div>
                            <button
                              type="button"
                              disabled={maxed || !canAfford}
                              onClick={() => {
                                if (purchaseUpgrade(key)) {
                                  showToast(`${def.name} upgraded to LVL ${level + 1}!`);
                                }
                              }}
                              className={`px-2.5 py-1.5 rounded-lg text-[10px] font-semibold shrink-0 transition ${
                                maxed
                                  ? 'rv-badge-green'
                                  : canAfford
                                  ? 'rv-btn-primary'
                                  : 'bg-[#131F33] border border-[#293A54] text-[#657386] cursor-not-allowed'
                              }`}
                            >
                              {maxed ? 'MAX' : `${cost} CR`}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-[#293A54] text-[11px] text-[#657386] flex flex-wrap gap-x-3 gap-y-1">
              <span>
                Engine: <strong className="font-display text-[#F6F8FC] uppercase">{draftRocket.engineType}</strong>
              </span>
              <span>
                Wings: <strong className="font-display text-[#F6F8FC] uppercase">{draftRocket.wingType}</strong>
              </span>
              <span>
                Weapon: <strong className="font-display text-[#F6F8FC] uppercase">{draftRocket.weaponType}</strong>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
