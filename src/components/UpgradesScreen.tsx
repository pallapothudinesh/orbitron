import React from 'react';
import { ArrowLeft, BatteryCharging, Coins, Flame, Gauge, Heart, Shield, Zap } from 'lucide-react';
import { UPGRADE_DEFINITIONS, getUpgradeCost } from '../data/presets';
import { useGameStore } from '../store/useGameStore';
import { UpgradeKey } from '../types/game';

const ICON_MAP: Record<UpgradeKey, React.ReactNode> = {
  speed: <Gauge className="w-5 h-5 text-cyan-400" />,
  enginePower: <Flame className="w-5 h-5 text-orange-400" />,
  shieldStrength: <Shield className="w-5 h-5 text-purple-400" />,
  fireRate: <Zap className="w-5 h-5 text-yellow-400" />,
  weaponDamage: <Zap className="w-5 h-5 text-red-400" />,
  energyCapacity: <BatteryCharging className="w-5 h-5 text-sky-400" />,
  maxHealth: <Heart className="w-5 h-5 text-emerald-400" />,
};

export const UpgradesScreen: React.FC = () => {
  const coins = useGameStore((s) => s.coins);
  const upgrades = useGameStore((s) => s.upgrades);
  const purchaseUpgrade = useGameStore((s) => s.purchaseUpgrade);
  const setScreen = useGameStore((s) => s.setScreen);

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
              ROCKET UPGRADES
            </h1>
            <p className="text-xs text-slate-400">
              Invest earned credits into permanent ship core enhancements
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 px-4 py-1.5 rounded-lg glass-panel text-amber-300 font-bold text-sm">
          <Coins className="w-4 h-4" /> {coins.toLocaleString()} Credits
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-4">
          {UPGRADE_DEFINITIONS.map((def) => {
            const level = upgrades[def.key];
            const maxed = level >= def.maxLevel;
            const cost = getUpgradeCost(def.baseCost, level);
            const canAfford = coins >= cost;

            return (
              <div
                key={def.key}
                className="glass-panel rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-cyan-400/50 transition"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-700">
                      {ICON_MAP[def.key]}
                    </div>
                    <div>
                      <h3 className="font-display text-base font-bold text-white">{def.name}</h3>
                      <p className="text-xs text-slate-400 mt-0.5">{def.description}</p>
                      <span className="inline-block mt-1.5 text-[11px] font-semibold px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                        {def.unitLabel} / level
                      </span>
                    </div>
                  </div>
                  <div className="text-right font-display text-xs text-slate-400">
                    LVL <span className="text-white text-sm font-bold">{level}</span>/{def.maxLevel}
                  </div>
                </div>

                {/* Level Pips */}
                <div className="flex items-center gap-2">
                  {Array.from({ length: def.maxLevel }, (_, idx) => (
                    <div
                      key={idx}
                      className={`h-2 flex-1 rounded-full transition-all ${
                        idx < level
                          ? 'bg-gradient-to-r from-cyan-400 to-purple-500 shadow-[0_0_10px_rgba(0,240,255,0.5)]'
                          : 'bg-slate-800'
                      }`}
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-slate-400">
                    {maxed ? 'System at Maximum Capacity' : `Next Level Cost: ${cost} Credits`}
                  </span>
                  <button
                    disabled={maxed || !canAfford}
                    onClick={() => purchaseUpgrade(def.key)}
                    className={`px-4 py-2 rounded-xl font-bold text-xs tracking-wide transition ${
                      maxed
                        ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 cursor-default'
                        : canAfford
                        ? 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 shadow-[0_0_16px_rgba(0,240,255,0.35)]'
                        : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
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
