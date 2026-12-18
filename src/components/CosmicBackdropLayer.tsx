import React from 'react';
import { getCosmicTemplateById } from '../data/cosmicTemplates';
import { useGameStore } from '../store/useGameStore';
import { CosmicTemplateArtwork } from './CosmicTemplateArtwork';

// Deterministic full-viewport star-speckle field (Halton-like prime distribution)
const BACKDROP_SPECKLES: Array<{ x: number; y: number; r: number; o: number }> = Array.from(
  { length: 135 },
  (_, i) => {
    const x = Number((((i * 197 + 43) % 1200) + ((i * 13) % 7) * 0.14).toFixed(1));
    const y = Number((((i * 313 + 71) % 800) + ((i * 17) % 5) * 0.18).toFixed(1));
    const r = i % 17 === 0 ? 1.5 : i % 6 === 0 ? 1.0 : 0.65;
    const o = i % 17 === 0 ? 0.85 : i % 4 === 0 ? 0.55 : 0.32;
    return { x, y, r, o };
  }
);

export const CosmicBackdropLayer: React.FC = () => {
  const screen = useGameStore((s) => s.screen);
  const activeTemplateId = useGameStore((s) => s.activeTemplateId);

  if (screen === 'playing' || !activeTemplateId) {
    return null;
  }

  const template = getCosmicTemplateById(activeTemplateId);
  if (!template) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      data-cosmic-backdrop={template.id}
      className="fixed inset-0 z-[15] pointer-events-none overflow-hidden select-none"
    >
      {/* Fine engraved grain texture */}
      <div className="absolute inset-0 cosmic-grain-overlay" />

      {/* Viewport-wide star-speckle dust */}
      <svg
        viewBox="0 0 1200 800"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full opacity-[0.26]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <g fill={template.palette.primary}>
          {BACKDROP_SPECKLES.map((speck, idx) => (
            <circle
              key={idx}
              cx={speck.x}
              cy={speck.y}
              r={speck.r}
              opacity={speck.o}
              fill={idx % 9 === 0 ? template.palette.accent : template.palette.primary}
            />
          ))}
        </g>
      </svg>

      {/* Oversized subtle template emblem backdrop */}
      <div
        className="absolute inset-0 flex items-center justify-end md:pr-[4vw] opacity-[0.26]"
        style={{
          maskImage: 'radial-gradient(circle at 65% 50%, black 32%, transparent 82%)',
          WebkitMaskImage: 'radial-gradient(circle at 65% 50%, black 32%, transparent 82%)',
        }}
      >
        <CosmicTemplateArtwork
          templateId={template.id}
          className="w-[108vmin] h-[108vmin] max-w-[1040px] max-h-[1040px]"
          showGrain={false}
          transparentBg
          animate
        />
      </div>
    </div>
  );
};
