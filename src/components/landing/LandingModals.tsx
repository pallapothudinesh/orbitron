import React from 'react';
import { Coins, Rocket, Shield, Sparkles, Trophy, User, Wrench, X, Zap } from 'lucide-react';
import { GAME_MODES } from '../../data/gameModes';
import { useGameStore } from '../../store/useGameStore';
import { useMultiplayerStore } from '../../store/useMultiplayerStore';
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#172033]/40 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Pilot Profile"
    >
      <div className="w-full max-w-md bg-[#FFFFFF] border border-[#E1E7EF] shadow-2xl rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-[#E1E7EF] pb-3.5">
          <div className="flex items-center gap-2.5">
            <span className="p-2.5 rounded-xl bg-[#FFF1DD] text-[#D97706]">
              <User className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-display text-base font-bold text-[#172033]">{username}</h3>
              <p className="text-xs text-[#687386]">Active Pilot Dossier (Local Save)</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg border border-[#E1E7EF] text-[#687386] hover:text-[#172033] hover:bg-[#F7F9FC]"
            aria-label="Close Profile"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-[#F7F9FC] border border-[#E1E7EF]">
            <div className="text-[#687386] flex items-center gap-1.5 mb-1">
              <Rocket className="w-3.5 h-3.5 text-[#F39A32]" /> Active Craft
            </div>
            <div className="font-bold text-[#172033] truncate">{activeRocket.name}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F7F9FC] border border-[#E1E7EF]">
            <div className="text-[#687386] flex items-center gap-1.5 mb-1">
              <Coins className="w-3.5 h-3.5 text-[#F39A32]" /> Credits
            </div>
            <div className="font-bold text-[#172033]">{coins.toLocaleString()}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F7F9FC] border border-[#E1E7EF]">
            <div className="text-[#687386] flex items-center gap-1.5 mb-1">
              <Trophy className="w-3.5 h-3.5 text-[#D97706]" /> High Score
            </div>
            <div className="font-bold text-[#172033]">{highScore.toLocaleString()}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F7F9FC] border border-[#E1E7EF]">
            <div className="text-[#687386] flex items-center gap-1.5 mb-1">
              <Sparkles className="w-3.5 h-3.5 text-[#F39A32]" /> Progress
            </div>
            <div className="font-bold text-[#172033]">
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
            className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl rv-btn-secondary text-xs font-bold"
          >
            <Wrench className="w-3.5 h-3.5 text-[#F39A32]" /> Rocket Garage
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenUpgrades();
            }}
            className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl rv-btn-secondary text-xs font-bold"
          >
            <Zap className="w-3.5 h-3.5 text-[#F39A32]" /> Upgrades
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenMenu();
          }}
          className="w-full py-3 rounded-xl font-display text-xs font-bold tracking-wider rv-btn-primary"
        >
          OPEN GAME COMMAND MENU
        </button>
      </div>
    </div>
  );
};

const DOC_CONTENT: Record<FooterDocKey, { title: string; body: string[] }> = {
  contact: {
    title: 'Contact Mission Control',
    body: [
      'ROCKETVERSE runs locally in your browser with an optional local WebSocket multiplayer server (`npm run server` on port 8080).',
      'For bug reports or development feedback, open Settings -> System Settings or launch Dev Performance Monitor in development mode to inspect telemetry.',
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    body: [
      'ROCKETVERSE stores your saved rockets, credits, upgrades, and audio/graphics preferences locally in your browser via `localStorage` (`rocketverse_save_v1`).',
      'Online Multiplayer stores your chosen pilot callsign, rocket loadout, and match statistics solely on the connected game server session so friends can view your craft in the lobby.',
    ],
  },
  terms: {
    title: 'Terms and Conditions',
    body: [
      'ROCKETVERSE is an interactive 3D WebGL space shooter and customization platform provided for gameplay and creative spacecraft design.',
      'All in-game credits, upgrades, mission completions, and custom rocket builds exist solely within the ROCKETVERSE game save environment.',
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#172033]/40 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={doc.title}
    >
      <div className="w-full max-w-lg bg-[#FFFFFF] border border-[#E1E7EF] shadow-2xl rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-[#E1E7EF] pb-3">
          <div className="flex items-center gap-2 text-[#172033] font-display text-base font-bold">
            <Shield className="w-4 h-4 text-[#F39A32]" /> {doc.title}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg border border-[#E1E7EF] text-[#687386] hover:text-[#172033] hover:bg-[#F7F9FC]"
            aria-label="Close Dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="space-y-3 text-sm text-[#687386] leading-relaxed">
          {doc.body.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
        </div>
        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl rv-btn-primary text-xs font-display font-bold tracking-wider"
          >
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
};
