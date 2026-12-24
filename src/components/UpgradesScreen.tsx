import React from 'react';
import { ArrowLeft, BatteryCharging, Coins, Flame, Gauge, Heart, Shield, Zap } from 'lucide-react';
import { UPGRADE_DEFINITIONS, getUpgradeCost } from '../data/presets';
import { useGameStore } from '../store/useGameStore';
import { UpgradeKey } from '../types/game';
import { OrbitronLogo } from './OrbitronLogo';

const ICON_MAP: Record<UpgradeKey, React.ReactNode> = {
  speed: <Gauge className="w-5 h-5 text-[#2789D8]" />,
  enginePower: <Flame className="w-5 h-5 text-[#F4A12F]" />,
  shieldStrength: <Shield className="w-5 h-5 text-[#2789D8]" />,
  fireRate: <Zap className="w-5 h-5 text-[#F4A12F]" />,
  weaponDamage: <Zap className="w-5 h-5 text-red-400" />,
  energyCapacity: <BatteryCharging className="w-5 h-5 text-[#2789D8]" />,
  maxHealth: <Heart className="w-5 h-5 text-emerald-400" />,
};

export const UpgradesScreen: React.FC = () => {
  const coins = useGameStore((s) => s.coins);
  const upgrades = useGameStore((s) => s.upgrades);
  const purchaseUpgrade = useGameStore((s) => s.purchaseUpgrade);
  const goBackToHub = useGameStore((s) => s.goBackToHub);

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
              ROCKET UPGRADES
            </h1>
            <p className="text-xs text-[#9FB0C7]">
              Invest earned credits into permanent ship core enhancements
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 px-4 py-2 rounded-xl rv-badge-orange font-display font-bold text-sm">
          <Coins className="w-4 h-4 text-[#F4A12F]" /> {coins.toLocaleString()} Credits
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
                    <div className="p-2.5 rounded-xl bg-[#0B1220] border border-[#293A54]">
                      {ICON_MAP[def.key]}
                    </div>
                    <div>
                      <h3 className="font-display text-base font-bold text-[#F6F8FC]">
                        {def.name}
                      </h3>
                      <p className="text-xs text-[#9FB0C7] mt-0.5">{def.description}</p>
                      <span className="inline-block mt-2 text-[11px] font-semibold px-2.5 py-0.5 rounded-full rv-badge-blue">
                        {def.unitLabel} / level
                      </span>
                    </div>
                  </div>
                  <div className="text-right font-display text-xs text-[#657386] shrink-0">
                    LVL <span className="text-[#F6F8FC] text-sm font-bold">{level}</span>/{def.maxLevel}
                  </div>
                </div>

                {/* Level Pips */}
                <div className="flex items-center gap-2">
                  {Array.from({ length: def.maxLevel }, (_, idx) => (
                    <div
                      key={idx}
                      className={`h-2 flex-1 rounded-full transition-all ${
                        idx < level
                          ? 'bg-gradient-to-r from-[#2789D8] to-[#F4A12F]'
                          : 'bg-[#0B1220] border border-[#293A54]/60'
                      }`}
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-[#657386]">
                    {maxed ? 'System at Maximum Capacity' : `Next Level Cost: ${cost} Credits`}
                  </span>
                  <button
                    disabled={maxed || !canAfford}
                    onClick={() => purchaseUpgrade(def.key)}
                    className={`px-4 py-2 rounded-xl font-semibold text-xs tracking-wide transition ${
                      maxed
                        ? 'rv-badge-green cursor-default'
                        : canAfford
                        ? 'rv-btn-primary'
                        : 'bg-[#0B1220] text-[#657386] border border-[#293A54] cursor-not-allowed'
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
