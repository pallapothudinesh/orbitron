import React from 'react';
import { Play, Rocket } from 'lucide-react';
import { OrbitronLogo, OrbitronWordmark } from '../OrbitronLogo';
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
      className="relative scroll-mt-16 w-full py-24 sm:py-28 px-4 sm:px-6 lg:px-8 overflow-hidden bg-gradient-to-b from-[#0B1220] via-[#0E1729] to-[#0B1220] border-t border-[#293A54]"
    >
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at 50% 108%, rgba(244, 161, 47, 0.22), rgba(39, 137, 216, 0.16) 44%, transparent 74%)',
        }}
      />

      <svg
        viewBox="0 0 1200 320"
        className="absolute inset-0 w-full h-full pointer-events-none opacity-80"
        preserveAspectRatio="xMidYMax slice"
      >
        <circle cx="600" cy="640" r="440" fill="none" stroke="#F4A12F" strokeOpacity="0.32" strokeWidth="1.5" />
        <ellipse cx="600" cy="300" rx="510" ry="62" fill="none" stroke="#2789D8" strokeOpacity="0.35" strokeWidth="1.2" strokeDasharray="6 6" />
      </svg>

      <div className="relative z-10 max-w-4xl mx-auto text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full rv-badge-orange text-xs font-display font-bold tracking-[0.14em] uppercase">
          <Rocket className="w-3.5 h-3.5 text-[#F4A12F]" />
          Launch Clearance Ready
        </div>

        <h2 className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-[#F6F8FC]">
          THE GALAXY IS WAITING.
        </h2>

        <p className="text-base sm:text-xl text-[#9FB0C7] font-medium">
          Your rocket. Your mission. Explore beyond. Play beyond.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-3">
          <button
            type="button"
            onClick={onPlayNow}
            className="flex items-center gap-3 px-9 py-4 rounded-xl text-sm sm:text-base tracking-wider rv-btn-primary transform hover:-translate-y-0.5"
          >
            <Play className="w-5 h-5 fill-current" />
            PLAY NOW
          </button>

          <button
            type="button"
            onClick={onOpenMissionSelect}
            className="px-6 py-4 rounded-xl text-xs sm:text-sm tracking-wide rv-btn-blue"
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
      className="w-full bg-[#0B1220] border-t border-[#293A54] py-12 px-4 sm:px-6 lg:px-8"
    >
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => onNavigateSection('hero')}
            className="flex items-center gap-3 text-left group"
          >
            <OrbitronLogo
              size="md"
              className="group-hover:border-[#F4A12F] transition"
            />
            <div>
              <div className="text-base font-bold">
                <OrbitronWordmark />
              </div>
              <div className="text-xs text-[#657386]">
                EXPLORE BEYOND. PLAY BEYOND. • 3D Space Combat &amp; Co-Op
              </div>
            </div>
          </button>

          <nav className="flex flex-wrap gap-x-6 gap-y-2 font-display text-sm font-medium text-[#F6F8FC]/85">
            <button type="button" onClick={() => onNavigateSection('hero')} className="hover:text-[#F4A12F] transition">
              Home
            </button>
            <button type="button" onClick={() => onNavigateSection('modes')} className="hover:text-[#F4A12F] transition">
              Game Modes
            </button>
            <button type="button" onClick={() => onNavigateSection('customize')} className="hover:text-[#F4A12F] transition">
              Customize
            </button>
            <button type="button" onClick={() => onNavigateSection('features')} className="hover:text-[#F4A12F] transition">
              Features
            </button>
            <button type="button" onClick={() => onNavigateSection('multiplayer')} className="hover:text-[#F4A12F] transition">
              Multiplayer
            </button>
            <button type="button" onClick={() => onNavigateSection('how-to-play')} className="hover:text-[#F4A12F] transition">
              About
            </button>
            <button type="button" onClick={() => onOpenDoc('contact')} className="hover:text-[#2789D8] transition">
              Contact
            </button>
            <button type="button" onClick={() => onOpenDoc('privacy')} className="hover:text-[#2789D8] transition">
              Privacy Policy
            </button>
            <button type="button" onClick={() => onOpenDoc('terms')} className="hover:text-[#2789D8] transition">
              Terms and Conditions
            </button>
          </nav>
        </div>

        <div className="pt-6 border-t border-[#293A54] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#657386]">
          <div>© 2026 ORBITRON. All rights reserved.</div>
          <div>Built with React, Three.js, React Three Fiber &amp; WebGL</div>
        </div>
      </div>
    </footer>
  );
};
