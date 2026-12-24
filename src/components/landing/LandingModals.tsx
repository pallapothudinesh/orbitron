import React from 'react';
import { Coins, Rocket, Shield, Sparkles, Trophy, Wrench, X, Zap } from 'lucide-react';
import { GAME_MODES } from '../../data/gameModes';
import { useGameStore } from '../../store/useGameStore';
import { useMultiplayerStore } from '../../store/useMultiplayerStore';
import { OrbitronLogo } from '../OrbitronLogo';
import { FooterDocKey } from './FinalCtaAndFooter';

export const ProfileModal: React.FC<{
  onClose: () => void;
  onOpenGarage: () => void;
  onOpenUpgrades: () => void;
  onOpenMenu: () => void;
}> = ({ onClose, onOpenGarage, onOpenUpgrades, onOpenMenu }) => {
  const coins = useGameStore((s) => s.coins);
  const highScore = useGameStore((s) => s.highScore);
  const completedModeIds = useGameStore((s) => s.completedModeIds);
  const savedRockets = useGameStore((s) => s.savedRockets);
  const activeRocket = useGameStore((s) => s.getActiveRocket());
  const username = useMultiplayerStore((s) => s.username);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1220]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Pilot Profile"
    >
      <div className="w-full max-w-md rv-card rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-[#293A54] pb-3.5">
          <div className="flex items-center gap-3">
            <OrbitronLogo size="sm" />
            <div>
              <h3 className="font-display text-base font-bold text-[#F6F8FC]">{username}</h3>
              <p className="text-xs text-[#657386]">ORBITRON Pilot Dossier (Local Save)</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg border border-[#293A54] bg-[#0B1220] text-[#9FB0C7] hover:text-[#F6F8FC] hover:border-[#2789D8] transition"
            aria-label="Close Profile"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-[#0B1220] border border-[#293A54]">
            <div className="text-[#657386] flex items-center gap-1.5 mb-1">
              <Rocket className="w-3.5 h-3.5 text-[#F4A12F]" /> Active Craft
            </div>
            <div className="font-display font-bold text-[#F6F8FC] truncate">{activeRocket.name}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#0B1220] border border-[#293A54]">
            <div className="text-[#657386] flex items-center gap-1.5 mb-1">
              <Coins className="w-3.5 h-3.5 text-[#F4A12F]" /> Credits
            </div>
            <div className="font-display font-bold text-[#F6F8FC]">{coins.toLocaleString()}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#0B1220] border border-[#293A54]">
            <div className="text-[#657386] flex items-center gap-1.5 mb-1">
              <Trophy className="w-3.5 h-3.5 text-[#2789D8]" /> High Score
            </div>
            <div className="font-display font-bold text-[#F6F8FC]">{highScore.toLocaleString()}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#0B1220] border border-[#293A54]">
            <div className="text-[#657386] flex items-center gap-1.5 mb-1">
              <Sparkles className="w-3.5 h-3.5 text-[#F4A12F]" /> Progress
            </div>
            <div className="font-display font-bold text-[#F6F8FC]">
              {completedModeIds.length}/{GAME_MODES.length} Modes • {savedRockets.length} Custom
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenGarage();
            }}
            className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl rv-btn-secondary text-xs"
          >
            <Wrench className="w-3.5 h-3.5 text-[#F4A12F]" /> Rocket Garage
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenUpgrades();
            }}
            className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl rv-btn-blue text-xs"
          >
            <Zap className="w-3.5 h-3.5 text-[#2789D8]" /> Upgrades
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenMenu();
          }}
          className="w-full py-3 rounded-xl text-xs tracking-wider rv-btn-primary"
        >
          OPEN GAME COMMAND MENU
        </button>
      </div>
    </div>
  );
};

const DOC_CONTENT: Record<FooterDocKey, { title: string; body: string[] }> = {
  contact: {
    title: 'Contact ORBITRON Mission Control',
    body: [
      'ORBITRON runs locally in your browser with an optional local WebSocket multiplayer server (`npm run server` on port 8080).',
      'For bug reports or development feedback, open Settings -> System Settings or launch Dev Performance Monitor in development mode to inspect telemetry.',
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    body: [
      'ORBITRON stores your saved rockets, credits, upgrades, and audio/graphics preferences locally in your browser via `localStorage` so your hangar builds persist across sessions.',
      'Online Multiplayer stores your chosen pilot callsign, rocket loadout, and match statistics solely on the connected game server session so friends can view your craft in the lobby.',
    ],
  },
  terms: {
    title: 'Terms and Conditions',
    body: [
      'ORBITRON is an interactive 3D WebGL space shooter and customization platform provided for gameplay and creative spacecraft design.',
      'All in-game credits, upgrades, mission completions, and custom rocket builds exist solely within the ORBITRON game save environment.',
    ],
  },
};

export const FooterDocModal: React.FC<{
  docKey: FooterDocKey;
  onClose: () => void;
}> = ({ docKey, onClose }) => {
  const doc = DOC_CONTENT[docKey];
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1220]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={doc.title}
    >
      <div className="w-full max-w-lg rv-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-[#293A54] pb-3">
          <div className="flex items-center gap-2.5 text-[#F6F8FC] font-display text-base font-bold">
            <Shield className="w-4 h-4 text-[#F4A12F]" /> {doc.title}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg border border-[#293A54] bg-[#0B1220] text-[#9FB0C7] hover:text-[#F6F8FC] hover:border-[#2789D8] transition"
            aria-label="Close Dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="space-y-3 text-sm text-[#9FB0C7] leading-relaxed">
          {doc.body.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
        </div>
        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl rv-btn-primary text-xs tracking-wider"
          >
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
};
