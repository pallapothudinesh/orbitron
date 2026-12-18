import React from 'react';
import { ArrowLeft, CheckCircle2, Coins, Play, ShieldAlert, Skull, Sparkles } from 'lucide-react';
import { ENVIRONMENT_META, MISSIONS, PRESET_ROCKETS } from '../data/presets';
import { useGameStore } from '../store/useGameStore';

export const MissionsScreen: React.FC = () => {
  const completedMissionIds = useGameStore((s) => s.completedMissionIds);
  const startMission = useGameStore((s) => s.startMission);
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
              SPACE MISSIONS
            </h1>
            <p className="text-xs text-slate-400">
              Select a galactic operation — complete missions for bonus credits & fleet unlocks
            </p>
          </div>
        </div>

        <div className="text-xs text-cyan-300 font-semibold px-3 py-1.5 rounded-lg glass-panel">
          Completed: {completedMissionIds.length} / {MISSIONS.length}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
        <div className="max-w-5xl mx-auto space-y-4">
          {MISSIONS.map((mission) => {
            const completed = completedMissionIds.includes(mission.id);
            const envMeta = ENVIRONMENT_META[mission.environment];
            const unlockRocket = mission.rewardUnlockRocketId
              ? PRESET_ROCKETS.find((r) => r.id === mission.rewardUnlockRocketId)
              : null;

            return (
              <div
                key={mission.id}
                className="glass-panel rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 hover:border-cyan-400/55 transition"
              >
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-display text-xs font-bold px-2.5 py-1 rounded-md bg-cyan-500/20 border border-cyan-400/50 text-cyan-300">
                      LEVEL {mission.level}
                    </span>
                    <span className="text-xs px-2.5 py-1 rounded-md bg-purple-500/20 border border-purple-400/40 text-purple-300 font-semibold">
                      {envMeta.name}
                    </span>
                    <span className="text-xs px-2.5 py-1 rounded-md bg-slate-800 text-slate-300 font-semibold">
                      Difficulty: {mission.difficulty}
                    </span>
                    {mission.defendStation && (
                      <span className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-md bg-sky-500/20 text-sky-300 border border-sky-400/40">
                        <ShieldAlert className="w-3.5 h-3.5" /> Station Defense
                      </span>
                    )}
                    {mission.hasBoss && (
                      <span className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-md bg-red-500/20 text-red-300 border border-red-400/40">
                        <Skull className="w-3.5 h-3.5" /> Boss Encounter
                      </span>
                    )}
                    {completed && (
                      <span className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> CLEARED
                      </span>
                    )}
                  </div>

                  <div>
                    <h2 className="font-display text-xl font-bold text-white">
                      {mission.title}{' '}
                      <span className="text-sm font-normal text-slate-400">— {mission.subtitle}</span>
                    </h2>
                    <p className="text-sm text-slate-300 mt-1">{mission.description}</p>
                  </div>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-400 pt-1">
                    {mission.objectives.map((obj, idx) => (
                      <span key={idx}>• {obj}</span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-row md:flex-col items-center md:items-end justify-between w-full md:w-auto gap-3 border-t md:border-t-0 pt-3 md:pt-0 border-slate-800">
                  <div className="text-left md:text-right space-y-1">
                    <div className="flex items-center md:justify-end gap-1.5 text-amber-300 font-bold text-sm">
                      <Coins className="w-4 h-4" /> +{mission.rewardCoins} Credits
                    </div>
                    {unlockRocket && (
                      <div className="flex items-center md:justify-end gap-1 text-xs text-purple-300">
                        <Sparkles className="w-3.5 h-3.5" /> Unlocks: {unlockRocket.name}
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => startMission(mission.id)}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-display font-bold text-sm shadow-[0_0_20px_rgba(0,240,255,0.4)] transition"
                  >
                    <Play className="w-4 h-4 fill-current" /> LAUNCH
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
