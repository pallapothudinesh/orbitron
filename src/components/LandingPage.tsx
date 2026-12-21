import React, { useCallback, useEffect, useState } from 'react';
import { AudioManager } from '../audio/AudioManager';
import { useGameStore } from '../store/useGameStore';
import { GameModeId } from '../types/game';
import { FinalCtaSection, FooterDocKey, LandingFooter } from './landing/FinalCtaAndFooter';
import { GameFeaturesSection, HowToPlaySection } from './landing/GameFeaturesAndHowToPlay';
import { GameModesSection } from './landing/GameModesSection';
import { HeroSection } from './landing/HeroSection';
import { LandingNavbar, LandingSectionId } from './landing/LandingNavbar';
import { FooterDocModal, ProfileModal } from './landing/LandingModals';
import { MultiplayerSection } from './landing/MultiplayerSection';
import { RocketCustomizationSection } from './landing/RocketCustomizationSection';

const SECTION_IDS: LandingSectionId[] = [
  'hero',
  'modes',
  'customize',
  'features',
  'multiplayer',
  'how-to-play',
];

export const LandingPage: React.FC = () => {
  const selectedModeId = useGameStore((s) => s.selectedModeId);
  const startGameMode = useGameStore((s) => s.startGameMode);
  const setScreen = useGameStore((s) => s.setScreen);

  const [activeSection, setActiveSection] = useState<LandingSectionId>('hero');
  const [profileOpen, setProfileOpen] = useState(false);
  const [activeDoc, setActiveDoc] = useState<FooterDocKey | null>(null);

  const scrollToSection = useCallback((id: LandingSectionId) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setActiveSection(id);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const marker = window.scrollY + 140;
      let current: LandingSectionId = 'hero';
      for (const id of SECTION_IDS) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= marker) {
          current = id;
        }
      }
      setActiveSection((prev) => (prev === current ? prev : current));
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handlePlayNow = useCallback(() => {
    AudioManager.unlock();
    AudioManager.startMusic();
    startGameMode(selectedModeId, false);
  }, [selectedModeId, startGameMode]);

  const handlePlayMode = useCallback(
    (modeId: GameModeId) => {
      AudioManager.unlock();
      AudioManager.startMusic();
      startGameMode(modeId, false);
    },
    [startGameMode]
  );

  return (
    <div className="min-h-screen w-full bg-[#FFFFFF] text-[#172033] flex flex-col">
      <LandingNavbar
        activeSection={activeSection}
        onNavigateSection={scrollToSection}
        onOpenExplorer={() => setScreen('explorer')}
        onPlayNow={handlePlayNow}
        onOpenProfile={() => setProfileOpen(true)}
        onOpenSettings={() => setScreen('settings')}
      />

      <main className="flex-1 w-full">
        <HeroSection
          onPlayNow={handlePlayNow}
          onExploreModes={() => scrollToSection('modes')}
          onCustomizeRocket={() => scrollToSection('customize')}
          onOpenCommandHub={() => setScreen('menu')}
        />

        <GameModesSection
          onPlayMode={handlePlayMode}
          onOpenMissionSelect={() => setScreen('missions')}
        />

        <RocketCustomizationSection
          onOpenFullLab={() => setScreen('lab')}
          onOpenGarage={() => setScreen('garage')}
        />

        <GameFeaturesSection
          onPlayMode={handlePlayMode}
          onScrollToCustomize={() => scrollToSection('customize')}
          onOpenSettings={() => setScreen('settings')}
        />

        <MultiplayerSection
          onOpenMultiplayerHub={() => setScreen('multiplayer')}
          onOpenLobby={() => setScreen('lobby')}
        />

        <HowToPlaySection onScrollToModes={() => scrollToSection('modes')} />

        <FinalCtaSection
          onPlayNow={handlePlayNow}
          onOpenMissionSelect={() => setScreen('missions')}
        />
      </main>

      <LandingFooter
        onNavigateSection={scrollToSection}
        onOpenDoc={(doc) => setActiveDoc(doc)}
      />

      {profileOpen && (
        <ProfileModal
          onClose={() => setProfileOpen(false)}
          onOpenGarage={() => setScreen('garage')}
          onOpenUpgrades={() => setScreen('upgrades')}
          onOpenMenu={() => setScreen('menu')}
        />
      )}

      {activeDoc && <FooterDocModal docKey={activeDoc} onClose={() => setActiveDoc(null)} />}
    </div>
  );
};
