import React, { useEffect, useState } from 'react';
import { Menu, Play, Settings, User, X } from 'lucide-react';
import { AudioManager } from '../../audio/AudioManager';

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
      className={`sticky top-0 z-50 w-full border-b border-[#E1E7EF] bg-[#FFFFFF]/95 backdrop-blur-md transition-shadow duration-200 ${
        scrolled ? 'shadow-[0_6px_24px_rgba(23,32,51,0.07)]' : ''
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Clickable Logo */}
        <button
          type="button"
          onClick={() => handleLinkClick('hero')}
          className="flex items-center gap-2.5 group focus:outline-none shrink-0"
          aria-label="ROCKETVERSE Home"
        >
          <span className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-[#FFF1DD] border border-[#F39A32]/40 group-hover:border-[#D97706] transition">
            <svg
              viewBox="0 0 32 32"
              className="w-5 h-5 text-[#172033] group-hover:scale-105 transition-transform"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M16 3C19.8 7.4 21.5 12.6 21.5 18.5L25 22L22.5 25L18.5 23.2H13.5L9.5 25L7 22L10.5 18.5C10.5 12.6 12.2 7.4 16 3Z"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
              <circle cx="16" cy="13.5" r="2.2" fill="#F39A32" />
              <path
                d="M13.5 25.5L16 29.5L18.5 25.5"
                stroke="#F39A32"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="font-display text-lg sm:text-xl font-bold tracking-[0.08em] text-[#172033]">
            ROCKET<span className="text-[#F39A32]">VERSE</span>
          </span>
        </button>

        {/* Desktop Nav Links */}
        <nav className="hidden lg:flex items-center gap-0.5" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleLinkClick(item.id)}
                className={`relative whitespace-nowrap px-3 py-2 text-sm font-medium transition-colors rounded-lg ${
                  isActive
                    ? 'text-[#D97706] bg-[#FFF1DD]/70'
                    : 'text-[#172033] hover:text-[#F39A32] hover:bg-[#F7F9FC]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute left-3 right-3 bottom-1 h-0.5 rounded-full bg-[#F39A32]" />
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
            className="whitespace-nowrap px-3 py-2 text-sm font-semibold rounded-lg text-[#D97706] bg-[#FFF1DD]/80 hover:bg-[#FFF1DD] transition ml-1"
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
            className="p-2 rounded-lg border border-[#E1E7EF] bg-[#FFFFFF] text-[#172033] hover:text-[#F39A32] hover:border-[#F39A32]/60 hover:bg-[#FFF1DD]/40 transition"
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
            className="p-2 rounded-lg border border-[#E1E7EF] bg-[#FFFFFF] text-[#172033] hover:text-[#F39A32] hover:border-[#F39A32]/60 hover:bg-[#FFF1DD]/40 transition"
            title="System Settings"
            aria-label="Open Settings"
          >
            <Settings className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onPlayNow}
            className="hidden sm:inline-flex items-center gap-2 whitespace-nowrap shrink-0 px-5 py-2.5 rounded-xl font-display text-xs font-bold tracking-wider rv-btn-primary"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            PLAY NOW
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="lg:hidden p-2 rounded-lg border border-[#E1E7EF] bg-[#FFFFFF] text-[#172033]"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#E1E7EF] bg-[#FFFFFF] px-4 py-4 space-y-3 shadow-lg">
          <div className="grid grid-cols-2 gap-2">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleLinkClick(item.id)}
                  className={`px-3 py-2.5 rounded-xl text-left text-xs font-semibold border transition ${
                    isActive
                      ? 'bg-[#FFF1DD] border-[#F39A32] text-[#D97706]'
                      : 'bg-[#F7F9FC] border-[#E1E7EF] text-[#172033] hover:border-[#F39A32]/50'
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
            className="w-full py-2.5 rounded-xl rv-btn-outline-accent text-xs font-bold"
          >
            Open NASA Space Explorer (18 Vehicles)
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onPlayNow();
            }}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-display text-xs font-bold tracking-wider rv-btn-primary"
          >
            <Play className="w-4 h-4 fill-current" /> PLAY NOW
          </button>
        </div>
      )}
    </header>
  );
};
