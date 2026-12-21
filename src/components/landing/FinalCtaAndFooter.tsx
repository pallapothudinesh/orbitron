import React from 'react';
import { Play, Rocket } from 'lucide-react';
import { LandingSectionId } from './LandingNavbar';

export type FooterDocKey = 'contact' | 'privacy' | 'terms';

interface FinalCtaSectionProps {
  onPlayNow: () => void;
  onOpenMissionSelect: () => void;
}

export const FinalCtaSection: React.FC<FinalCtaSectionProps> = ({
  onPlayNow,
  onOpenMissionSelect,
}) => {
  return (
    <section
      id="cta"
      className="relative scroll-mt-16 w-full py-24 sm:py-28 px-4 sm:px-6 lg:px-8 overflow-hidden bg-gradient-to-b from-[#FFFFFF] via-[#F7F9FC] to-[#EEF2F7] border-t border-[#E1E7EF]"
    >
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at 50% 108%, rgba(255, 241, 221, 0.9), rgba(220, 235, 255, 0.4) 42%, transparent 74%)',
        }}
      />

      <svg
        viewBox="0 0 1200 320"
        className="absolute inset-0 w-full h-full pointer-events-none opacity-80"
        preserveAspectRatio="xMidYMax slice"
      >
        <circle cx="600" cy="640" r="440" fill="none" stroke="#F39A32" strokeOpacity="0.28" strokeWidth="1.5" />
        <ellipse cx="600" cy="300" rx="510" ry="62" fill="none" stroke="#C7CED8" strokeOpacity="0.65" strokeWidth="1.2" strokeDasharray="6 6" />
      </svg>

      <div className="relative z-10 max-w-4xl mx-auto text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#F39A32]/35 bg-[#FFF1DD] text-xs font-display font-bold tracking-[0.14em] text-[#D97706] uppercase">
          <Rocket className="w-3.5 h-3.5 text-[#F39A32]" />
          Launch Clearance Ready
        </div>

        <h2 className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-[#172033]">
          THE GALAXY IS WAITING.
        </h2>

        <p className="text-base sm:text-xl text-[#687386] font-medium">
          Your rocket. Your mission. Your universe.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-3">
          <button
            type="button"
            onClick={onPlayNow}
            className="flex items-center gap-3 px-9 py-4 rounded-xl font-display text-sm sm:text-base font-bold tracking-wider rv-btn-primary transform hover:-translate-y-0.5"
          >
            <Play className="w-5 h-5 fill-current" />
            PLAY NOW
          </button>

          <button
            type="button"
            onClick={onOpenMissionSelect}
            className="px-6 py-4 rounded-xl font-display text-xs sm:text-sm font-bold tracking-wide rv-btn-secondary"
          >
            Browse All 8 Modes
          </button>
        </div>
      </div>
    </section>
  );
};

interface LandingFooterProps {
  onNavigateSection: (id: LandingSectionId) => void;
  onOpenDoc: (doc: FooterDocKey) => void;
}

export const LandingFooter: React.FC<LandingFooterProps> = ({
  onNavigateSection,
  onOpenDoc,
}) => {
  return (
    <footer
      id="footer"
      className="w-full bg-[#FFFFFF] border-t border-[#E1E7EF] py-12 px-4 sm:px-6 lg:px-8"
    >
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => onNavigateSection('hero')}
            className="flex items-center gap-2.5 text-left group"
          >
            <span className="flex items-center justify-center w-9 h-9 rounded-xl bg-[#FFF1DD] border border-[#F39A32]/40 text-[#172033]">
              <Rocket className="w-4 h-4" />
            </span>
            <div>
              <div className="font-display text-base font-bold tracking-[0.08em] text-[#172033]">
                ROCKET<span className="text-[#F39A32]">VERSE</span>
              </div>
              <div className="text-xs text-[#687386]">
                3D Space Combat, Customization &amp; Online Co-Op
              </div>
            </div>
          </button>

          <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-[#172033]">
            <button type="button" onClick={() => onNavigateSection('hero')} className="hover:text-[#F39A32] transition">
              Home
            </button>
            <button type="button" onClick={() => onNavigateSection('modes')} className="hover:text-[#F39A32] transition">
              Game Modes
            </button>
            <button type="button" onClick={() => onNavigateSection('customize')} className="hover:text-[#F39A32] transition">
              Customize
            </button>
            <button type="button" onClick={() => onNavigateSection('features')} className="hover:text-[#F39A32] transition">
              Features
            </button>
            <button type="button" onClick={() => onNavigateSection('multiplayer')} className="hover:text-[#F39A32] transition">
              Multiplayer
            </button>
            <button type="button" onClick={() => onNavigateSection('how-to-play')} className="hover:text-[#F39A32] transition">
              About
            </button>
            <button type="button" onClick={() => onOpenDoc('contact')} className="hover:text-[#F39A32] transition">
              Contact
            </button>
            <button type="button" onClick={() => onOpenDoc('privacy')} className="hover:text-[#F39A32] transition">
              Privacy Policy
            </button>
            <button type="button" onClick={() => onOpenDoc('terms')} className="hover:text-[#F39A32] transition">
              Terms and Conditions
            </button>
          </nav>
        </div>

        <div className="pt-6 border-t border-[#E1E7EF] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#687386]">
          <div>© 2026 ROCKETVERSE. All rights reserved.</div>
          <div>Built with React, Three.js, React Three Fiber &amp; WebGL</div>
        </div>
      </div>
    </footer>
  );
};
