import React, { useEffect, useState } from 'react';
import { Menu, Play, Settings, User, X } from 'lucide-react';
import { AudioManager } from '../../audio/AudioManager';
import { OrbitronLogo, OrbitronWordmark } from '../OrbitronLogo';

export type LandingSectionId =
  | 'hero'
  | 'modes'
  | 'customize'
  | 'features'
  | 'multiplayer'
  | 'how-to-play';

interface LandingNavbarProps {
  activeSection: LandingSectionId;
  onNavigateSection: (id: LandingSectionId) => void;
  onOpenExplorer: () => void;
  onPlayNow: () => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
}

const NAV_ITEMS: Array<{ id: LandingSectionId; label: string }> = [
  { id: 'hero', label: 'Home' },
  { id: 'modes', label: 'Game Modes' },
  { id: 'customize', label: 'Customize Rocket' },
  { id: 'features', label: 'Features' },
  { id: 'multiplayer', label: 'Multiplayer' },
  { id: 'how-to-play', label: 'About' },
];

export const LandingNavbar: React.FC<LandingNavbarProps> = ({
  activeSection,
  onNavigateSection,
  onOpenExplorer,
  onPlayNow,
  onOpenProfile,
  onOpenSettings,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLinkClick = (id: LandingSectionId) => {
    AudioManager.playUiClick();
    setMobileOpen(false);
    onNavigateSection(id);
  };

  return (
    <header
      className={`sticky top-0 z-50 w-full border-b border-[#293A54] bg-[#0B1220]/90 backdrop-blur-md transition-shadow duration-200 ${
        scrolled ? 'shadow-[0_10px_30px_rgba(4,9,20,0.65)]' : ''
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Clickable Official ORBITRON Logo */}
        <button
          type="button"
          onClick={() => handleLinkClick('hero')}
          className="flex items-center gap-2.5 group focus:outline-none shrink-0"
          aria-label="ORBITRON Home"
        >
          <OrbitronLogo
            size="sm"
            className="group-hover:border-[#F4A12F] group-hover:shadow-[0_0_20px_rgba(244,161,47,0.3)] transition"
          />
          <OrbitronWordmark className="text-lg sm:text-xl font-bold" />
        </button>

        {/* Desktop Nav Links (Space Grotesk 500-600) */}
        <nav className="hidden lg:flex items-center gap-0.5" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleLinkClick(item.id)}
                className={`relative whitespace-nowrap px-3 py-2 font-display text-sm transition-colors rounded-lg ${
                  isActive
                    ? 'font-semibold text-[#F4A12F] bg-[#131F33]'
                    : 'font-medium text-[#F6F8FC]/85 hover:text-[#F6F8FC] hover:bg-[#131F33]/75'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute left-3 right-3 bottom-1 h-0.5 rounded-full bg-[#F4A12F]" />
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              AudioManager.playUiClick();
              onOpenExplorer();
            }}
            className="whitespace-nowrap px-3 py-2 font-display text-sm font-semibold rounded-lg rv-badge-blue hover:bg-[#2789D8]/28 hover:border-[#2789D8] transition ml-1"
          >
            Space Explorer
          </button>
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              AudioManager.playUiClick();
              onOpenProfile();
            }}
            className="p-2 rounded-lg border border-[#293A54] bg-[#131F33] text-[#F6F8FC] hover:text-[#2789D8] hover:border-[#2789D8] transition"
            title="Pilot Profile & Hangar"
            aria-label="Open Pilot Profile"
          >
            <User className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              AudioManager.playUiClick();
              onOpenSettings();
            }}
            className="p-2 rounded-lg border border-[#293A54] bg-[#131F33] text-[#F6F8FC] hover:text-[#2789D8] hover:border-[#2789D8] transition"
            title="System Settings"
            aria-label="Open Settings"
          >
            <Settings className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onPlayNow}
            className="hidden sm:inline-flex items-center gap-2 whitespace-nowrap shrink-0 px-5 py-2.5 rounded-xl text-xs tracking-wider rv-btn-primary"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            PLAY NOW
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="lg:hidden p-2 rounded-lg border border-[#293A54] bg-[#131F33] text-[#F6F8FC]"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#293A54] bg-[#0B1220] px-4 py-4 space-y-3 shadow-2xl">
          <div className="grid grid-cols-2 gap-2">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleLinkClick(item.id)}
                  className={`px-3 py-2.5 rounded-xl text-left font-display text-xs border transition ${
                    isActive
                      ? 'bg-[#131F33] border-[#F4A12F] text-[#F4A12F] font-semibold'
                      : 'bg-[#131F33] border-[#293A54] text-[#F6F8FC] font-medium hover:border-[#2789D8]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenExplorer();
            }}
            className="w-full py-2.5 rounded-xl rv-btn-blue text-xs"
          >
            Open NASA Space Explorer (61 Vehicles)
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onPlayNow();
            }}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-xs tracking-wider rv-btn-primary"
          >
            <Play className="w-4 h-4 fill-current" /> PLAY NOW
          </button>
        </div>
      )}
    </header>
  );
};
