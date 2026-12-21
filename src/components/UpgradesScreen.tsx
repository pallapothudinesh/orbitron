import React from 'react';
import { ArrowLeft, BatteryCharging, Coins, Flame, Gauge, Heart, Shield, Zap } from 'lucide-react';
import { UPGRADE_DEFINITIONS, getUpgradeCost } from '../data/presets';
import { useGameStore } from '../store/useGameStore';
import { UpgradeKey } from '../types/game';

const ICON_MAP: Record<UpgradeKey, React.ReactNode> = {
  speed: <Gauge className="w-5 h-5 text-blue-700" />,
  enginePower: <Flame className="w-5 h-5 text-[#D97706]" />,
  shieldStrength: <Shield className="w-5 h-5 text-indigo-700" />,
  fireRate: <Zap className="w-5 h-5 text-[#D97706]" />,
  weaponDamage: <Zap className="w-5 h-5 text-red-600" />,
  energyCapacity: <BatteryCharging className="w-5 h-5 text-sky-700" />,
  maxHealth: <Heart className="w-5 h-5 text-emerald-700" />,
};

export const UpgradesScreen: React.FC = () => {
  const coins = useGameStore((s) => s.coins);
  const upgrades = useGameStore((s) => s.upgrades);
  const purchaseUpgrade = useGameStore((s) => s.purchaseUpgrade);
  const goBackToHub = useGameStore((s) => s.goBackToHub);

  return (
    <div className="w-full h-full flex flex-col bg-[#F7F9FC] text-[#172033] overflow-hidden">
      <header className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[#E1E7EF] bg-[#FFFFFF]">
        <div className="flex items-center gap-3">
          <button
            onClick={goBackToHub}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl rv-btn-secondary text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <div>
            <h1 className="font-display text-xl font-bold tracking-tight text-[#172033]">
              ROCKET UPGRADES
            </h1>
            <p className="text-xs text-[#687386]">
              Invest earned credits into permanent ship core enhancements
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFF1DD] border border-[#F39A32]/40 text-[#D97706] font-bold text-sm">
          <Coins className="w-4 h-4 text-[#F39A32]" /> {coins.toLocaleString()} Credits
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-5">
          {UPGRADE_DEFINITIONS.map((def) => {
            const level = upgrades[def.key];
            const maxed = level >= def.maxLevel;
            const cost = getUpgradeCost(def.baseCost, level);
            const canAfford = coins >= cost;

            return (
              <div
                key={def.key}
                className="rv-card rv-card-hover rounded-2xl p-6 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 rounded-xl bg-[#F1F4F8] border border-[#E1E7EF]">
                      {ICON_MAP[def.key]}
                    </div>
                    <div>
                      <h3 className="font-display text-base font-bold text-[#172033]">
                        {def.name}
                      </h3>
                      <p className="text-xs text-[#687386] mt-0.5">{def.description}</p>
                      <span className="inline-block mt-2 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#DCEBFF] text-blue-800">
                        {def.unitLabel} / level
                      </span>
                    </div>
                  </div>
                  <div className="text-right font-display text-xs text-[#687386] shrink-0">
                    LVL <span className="text-[#172033] text-sm font-bold">{level}</span>/{def.maxLevel}
                  </div>
                </div>

                {/* Level Pips */}
                <div className="flex items-center gap-2">
                  {Array.from({ length: def.maxLevel }, (_, idx) => (
                    <div
                      key={idx}
                      className={`h-2 flex-1 rounded-full transition-all ${
                        idx < level
                          ? 'bg-gradient-to-r from-[#F39A32] to-[#E5B45B]'
                          : 'bg-[#EEF2F7]'
                      }`}
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-[#687386]">
                    {maxed ? 'System at Maximum Capacity' : `Next Level Cost: ${cost} Credits`}
                  </span>
                  <button
                    disabled={maxed || !canAfford}
                    onClick={() => purchaseUpgrade(def.key)}
                    className={`px-4 py-2 rounded-xl font-display font-bold text-xs tracking-wide transition ${
                      maxed
                        ? 'bg-emerald-50 border border-emerald-200 text-emerald-700 cursor-default'
                        : canAfford
                        ? 'rv-btn-primary'
                        : 'bg-[#EEF2F7] text-[#94a3b8] border border-[#E1E7EF] cursor-not-allowed'
                    }`}
                  >
                    {maxed ? 'MAXED OUT' : `UPGRADE (${cost})`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
