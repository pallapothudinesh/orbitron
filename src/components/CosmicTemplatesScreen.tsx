import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Compass,
  Eye,
  Play,
  Rocket,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { AudioManager } from '../audio/AudioManager';
import {
  COSMIC_TEMPLATES,
  CosmicTemplateConfig,
  getCosmicTemplateById,
} from '../data/cosmicTemplates';
import { useGameStore } from '../store/useGameStore';
import { CosmicTemplateCategory, CosmicTemplateId } from '../types/game';
import { CosmicTemplateArtwork } from './CosmicTemplateArtwork';

type FilterCategory = 'All' | CosmicTemplateCategory;

const CATEGORIES: FilterCategory[] = [
  'All',
  'Vintage Astronomical',
  'Solar & Geometric',
  'Minimal Monochrome',
];

const SWATCH_LABELS = ['Background', 'Primary', 'Accent', 'Surface'] as const;

function formatFontName(fontStack: string): string {
  const primary = fontStack.split(',')[0] ?? fontStack;
  return primary.replace(/['"]/g, '').trim();
}

interface TemplatePreviewModalProps {
  template: CosmicTemplateConfig;
  isCurrentlyActive: boolean;
  onClose: () => void;
  onApply: (id: CosmicTemplateId) => void;
}

const TemplatePreviewModal: React.FC<TemplatePreviewModalProps> = ({
  template,
  isCurrentlyActive,
  onClose,
  onApply,
}) => {
  const { palette, fonts } = template;
  const hairline = `${palette.primary}33`;
  const hairlineStrong = `${palette.primary}70`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Preview ${template.name}`}
      className="fixed inset-0 z-50 flex flex-col overflow-hidden"
      style={{
        backgroundColor: palette.background,
        color: palette.primary,
        fontFamily: fonts.body,
      }}
    >
      {/* Background Grain & Oversized Subtle Celestial Watermark */}
      <div className="pointer-events-none absolute inset-0 cosmic-grain-overlay opacity-25" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -bottom-24 w-[680px] h-[680px] opacity-[0.14]"
      >
        <CosmicTemplateArtwork
          templateId={template.id}
          className="w-full h-full"
          showGrain={false}
          transparentBg
          animate
        />
      </div>

      {/* Modal Header */}
      <header
        className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-6 md:px-10 py-4 border-b backdrop-blur-md"
        style={{
          borderColor: hairline,
          backgroundColor: `${palette.background}D8`,
        }}
      >
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2.5 text-[11px] tracking-[0.22em] uppercase">
            <span
              className="px-2 py-0.5 rounded-sm border font-semibold"
              style={{
                borderColor: hairlineStrong,
                backgroundColor: palette.surface,
                color: palette.primary,
              }}
            >
              {isCurrentlyActive ? 'ACTIVE TEMPLATE' : 'PREVIEW MODE · NOT APPLIED'}
            </span>
            <span style={{ color: palette.accent }}>{template.plateLabel}</span>
            <span style={{ color: palette.accent }}>·</span>
            <span style={{ color: palette.accent }}>{template.category}</span>
          </div>
          <h2
            className="text-2xl md:text-3xl font-bold tracking-[0.08em]"
            style={{ fontFamily: fonts.display, color: palette.primary }}
          >
            {template.name}
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              AudioManager.playUiClick();
              onClose();
            }}
            className="flex items-center gap-2 px-4 py-2 rounded-sm border text-xs font-semibold tracking-[0.14em] uppercase transition hover:opacity-90"
            style={{
              borderColor: hairlineStrong,
              backgroundColor: palette.surface,
              color: palette.primary,
            }}
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Return to Gallery
          </button>
          <button
            type="button"
            onClick={() => onApply(template.id)}
            className="flex items-center gap-2 px-5 py-2 rounded-sm text-xs font-bold tracking-[0.16em] uppercase transition hover:opacity-90"
            style={{
              backgroundColor: palette.primary,
              color: palette.background,
            }}
          >
            <Check className="w-3.5 h-3.5" /> Apply Template
          </button>
        </div>
      </header>

      {/* Modal Scrollable Specimen Body */}
      <div className="relative z-10 flex-1 overflow-y-auto custom-scrollbar px-6 md:px-10 py-6">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Upper Specimen: Large Plate Artwork + Typography & Palette */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Framed Plate */}
            <div
              className="lg:col-span-5 rounded-md border p-4 flex flex-col justify-between"
              style={{
                borderColor: hairline,
                backgroundColor: `${palette.surface}99`,
              }}
            >
              <div className="flex items-center justify-between text-[10px] tracking-[0.22em] uppercase mb-3">
                <span style={{ color: palette.accent }}>{template.plateLabel}</span>
                <span style={{ color: palette.accent }}>ENGRAVED SPECIMEN</span>
              </div>
              <div
                className="relative aspect-square w-full max-h-[340px] mx-auto rounded-sm border overflow-hidden"
                style={{ borderColor: hairline, backgroundColor: palette.background }}
              >
                <CosmicTemplateArtwork
                  templateId={template.id}
                  className="w-full h-full"
                  showGrain
                  animate
                />
              </div>
              <p
                className="mt-3 text-xs leading-relaxed"
                style={{ color: palette.accent, fontFamily: fonts.body }}
              >
                {template.subtitle}
              </p>
            </div>

            {/* Typography & Palette Specimen */}
            <div
              className="lg:col-span-7 rounded-md border p-6 flex flex-col justify-between gap-6"
              style={{
                borderColor: hairline,
                backgroundColor: `${palette.surface}88`,
              }}
            >
              <div className="space-y-4">
                <div
                  className="text-[10px] tracking-[0.24em] uppercase pb-2 border-b"
                  style={{ color: palette.accent, borderColor: hairline }}
                >
                  TYPOGRAPHY &amp; COLOUR SPECIMEN
                </div>

                <div>
                  <div
                    className="text-[11px] uppercase tracking-[0.18em] mb-1"
                    style={{ color: palette.accent }}
                  >
                    Display Face — {formatFontName(fonts.display)}
                  </div>
                  <div
                    className="text-3xl sm:text-4xl font-bold tracking-[0.06em]"
                    style={{ fontFamily: fonts.display, color: palette.primary }}
                  >
                    ROCKETVERSE · ASTRA
                  </div>
                  <div
                    className="text-sm tracking-[0.22em] mt-1 opacity-75"
                    style={{ fontFamily: fonts.display }}
                  >
                    AA BB CC DD EE FF · 0123456789
                  </div>
                </div>

                <div className="pt-2">
                  <div
                    className="text-[11px] uppercase tracking-[0.18em] mb-1"
                    style={{ color: palette.accent }}
                  >
                    Editorial Body Face — {formatFontName(fonts.body)}
                  </div>
                  <p
                    className="text-base sm:text-lg leading-relaxed opacity-90"
                    style={{ fontFamily: fonts.body, color: palette.primary }}
                  >
                    {template.description}
                  </p>
                </div>
              </div>

              {/* 4-Swatch Colour Specimen */}
              <div className="space-y-2.5">
                <div
                  className="text-[10px] tracking-[0.22em] uppercase"
                  style={{ color: palette.accent }}
                >
                  CALIBRATED PALETTE
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {template.swatches.map((hex, index) => (
                    <div
                      key={`${template.id}-specimen-${hex}`}
                      className="rounded-sm border p-2"
                      style={{
                        borderColor: hairline,
                        backgroundColor: palette.background,
                      }}
                    >
                      <div
                        className="w-full h-10 rounded-[2px] border mb-2"
                        style={{ backgroundColor: hex, borderColor: hairline }}
                      />
                      <div
                        className="text-[10px] uppercase tracking-[0.16em]"
                        style={{ color: palette.accent }}
                      >
                        {SWATCH_LABELS[index] ?? 'Tone'}
                      </div>
                      <div
                        className="text-xs font-mono font-semibold"
                        style={{ color: palette.primary }}
                      >
                        {hex}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Lower Section: Live Styled Mini-Previews of ROCKETVERSE Sections */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3
                className="text-xs tracking-[0.24em] uppercase font-semibold"
                style={{ color: palette.accent }}
              >
                LIVE ROCKETVERSE UI SPECIMENS
              </h3>
              <span className="text-[11px]" style={{ color: palette.accent }}>
                Rendered in {template.name} palette &amp; typography
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* 1. Main Menu Hero Mini-Preview */}
              <div
                className="rounded-md border p-5 flex flex-col justify-between gap-4"
                style={{
                  borderColor: hairline,
                  background: `linear-gradient(155deg, ${palette.surface}, ${palette.background})`,
                }}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span
                      className="text-[10px] tracking-[0.22em] uppercase"
                      style={{ color: palette.accent }}
                    >
                      MAIN MENU HERO
                    </span>
                    <Sparkles className="w-3.5 h-3.5" style={{ color: palette.accent }} />
                  </div>
                  <div
                    className="text-2xl font-bold tracking-[0.06em]"
                    style={{ fontFamily: fonts.display, color: palette.primary }}
                  >
                    ROCKETVERSE
                  </div>
                  <p
                    className="text-xs leading-relaxed opacity-85"
                    style={{ fontFamily: fonts.body, color: palette.primary }}
                  >
                    Command your custom starfighter across orbital battlefields and uncharted nebulae.
                  </p>
                </div>
                <div className="space-y-2">
                  <div
                    className="flex items-center justify-between px-3 py-2 rounded-sm text-xs font-bold tracking-[0.14em] uppercase"
                    style={{
                      backgroundColor: palette.primary,
                      color: palette.background,
                      fontFamily: fonts.display,
                    }}
                  >
                    <span className="flex items-center gap-1.5">
                      <Play className="w-3 h-3 fill-current" /> PLAY GAME
                    </span>
                    <span className="text-[10px] opacity-80">8 MODES</span>
                  </div>
                  <div
                    className="px-3 py-1.5 rounded-sm border text-[11px] tracking-[0.12em] uppercase text-center"
                    style={{
                      borderColor: hairline,
                      color: palette.primary,
                      fontFamily: fonts.display,
                    }}
                  >
                    COSMIC TEMPLATES
                  </div>
                </div>
              </div>

              {/* 2. Mission Card Mini-Preview */}
              <div
                className="rounded-md border p-5 flex flex-col justify-between gap-4"
                style={{
                  borderColor: hairline,
                  background: `linear-gradient(155deg, ${palette.surface}, ${palette.background})`,
                }}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span
                      className="text-[10px] tracking-[0.22em] uppercase flex items-center gap-1.5"
                      style={{ color: palette.accent }}
                    >
                      <Compass className="w-3.5 h-3.5" /> MISSION CARD
                    </span>
                    <span
                      className="text-[10px] px-2 py-0.5 rounded-sm border uppercase tracking-[0.14em]"
                      style={{ borderColor: hairline, color: palette.primary }}
                    >
                      COMMANDER
                    </span>
                  </div>
                  <div
                    className="text-lg font-bold tracking-[0.06em]"
                    style={{ fontFamily: fonts.display, color: palette.primary }}
                  >
                    GALAXY WAR · SECTOR IV
                  </div>
                  <p
                    className="text-xs leading-relaxed opacity-85"
                    style={{ fontFamily: fonts.body, color: palette.primary }}
                  >
                    Intercept heavy vanguard squadrons through orbital debris fields.
                  </p>
                </div>
                <div className="space-y-2.5">
                  <div
                    className="flex items-center justify-between text-[11px] pt-2 border-t"
                    style={{ borderColor: hairline, color: palette.accent }}
                  >
                    <span>3 Combat Waves</span>
                    <span>+450 Credits</span>
                  </div>
                  <div
                    className="px-3 py-1.5 rounded-sm border text-[11px] font-semibold tracking-[0.14em] uppercase text-center"
                    style={{
                      borderColor: hairlineStrong,
                      backgroundColor: palette.background,
                      color: palette.primary,
                      fontFamily: fonts.display,
                    }}
                  >
                    LAUNCH MISSION
                  </div>
                </div>
              </div>

              {/* 3. Rocket Garage Card Mini-Preview */}
              <div
                className="rounded-md border p-5 flex flex-col justify-between gap-4"
                style={{
                  borderColor: hairline,
                  background: `linear-gradient(155deg, ${palette.surface}, ${palette.background})`,
                }}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span
                      className="text-[10px] tracking-[0.22em] uppercase flex items-center gap-1.5"
                      style={{ color: palette.accent }}
                    >
                      <Rocket className="w-3.5 h-3.5" /> ROCKET GARAGE
                    </span>
                    <span
                      className="text-[10px] px-2 py-0.5 rounded-sm font-bold uppercase tracking-[0.14em]"
                      style={{
                        backgroundColor: palette.primary,
                        color: palette.background,
                      }}
                    >
                      EQUIPPED
                    </span>
                  </div>
                  <div
                    className="text-lg font-bold tracking-[0.06em]"
                    style={{ fontFamily: fonts.display, color: palette.primary }}
                  >
                    VANGUARD X1
                  </div>
                  <div className="text-xs" style={{ color: palette.accent }}>
                    Sleek Chassis · Dual Laser · Carbon Alloy
                  </div>
                </div>
                <div className="space-y-2">
                  {[
                    { label: 'THRUST', pct: '84%' },
                    { label: 'SHIELDING', pct: '72%' },
                    { label: 'ORDNANCE', pct: '90%' },
                  ].map((stat) => (
                    <div key={stat.label} className="space-y-1">
                      <div className="flex justify-between text-[10px] tracking-[0.16em]">
                        <span style={{ color: palette.accent }}>{stat.label}</span>
                        <span style={{ color: palette.primary }}>{stat.pct}</span>
                      </div>
                      <div
                        className="h-1.5 w-full rounded-[1px] overflow-hidden"
                        style={{ backgroundColor: palette.background }}
                      >
                        <div
                          className="h-full"
                          style={{
                            width: stat.pct,
                            backgroundColor: palette.primary,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const CosmicTemplatesScreen: React.FC = () => {
  const activeTemplateId = useGameStore((s) => s.activeTemplateId);
  const setActiveTemplate = useGameStore((s) => s.setActiveTemplate);
  const setScreen = useGameStore((s) => s.setScreen);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<FilterCategory>('All');
  const [previewTemplateId, setPreviewTemplateId] = useState<CosmicTemplateId | null>(null);

  const activeTemplate = getCosmicTemplateById(activeTemplateId);
  const previewTemplate = getCosmicTemplateById(previewTemplateId);

  useEffect(() => {
    if (!previewTemplateId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPreviewTemplateId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewTemplateId]);

  const filteredTemplates = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return COSMIC_TEMPLATES.filter((template) => {
      if (selectedCategory !== 'All' && template.category !== selectedCategory) {
        return false;
      }
      if (!query) return true;
      return (
        template.name.toLowerCase().includes(query) ||
        template.category.toLowerCase().includes(query) ||
        template.subtitle.toLowerCase().includes(query) ||
        template.description.toLowerCase().includes(query) ||
        template.plateLabel.toLowerCase().includes(query)
      );
    });
  }, [searchQuery, selectedCategory]);

  const handleApplyFromModal = (id: CosmicTemplateId) => {
    setActiveTemplate(id);
    setPreviewTemplateId(null);
  };

  const isOriginalTheme = activeTemplateId === null;
  const pageBg = activeTemplate ? activeTemplate.palette.background : '#080808';
  const pageFg = activeTemplate ? activeTemplate.palette.primary : '#E8E1CC';
  const pageMuted = activeTemplate ? activeTemplate.palette.accent : '#8A867D';
  const pageSurface = activeTemplate ? activeTemplate.palette.surface : '#202020';

  return (
    <div
      className="relative w-full h-full flex flex-col overflow-hidden"
      style={{ backgroundColor: pageBg, color: pageFg }}
    >
      {/* Subtle grain when viewing in original mode (CosmicBackdropLayer supplies grain when a template is active) */}
      {isOriginalTheme && (
        <div className="pointer-events-none absolute inset-0 cosmic-grain-overlay opacity-20" />
      )}

      {/* FOREGROUND GALLERY SHELL (z-20 sits cleanly above CosmicBackdropLayer z-[15]) */}
      <div className="relative z-20 flex-1 flex flex-col min-h-0">
        {/* HEADER */}
        <header
          className="flex flex-wrap items-center justify-between gap-4 px-6 md:px-10 py-4 border-b border-[#E8E1CC]/20 backdrop-blur-md"
          style={{ backgroundColor: `${pageBg}CC` }}
        >
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => {
                AudioManager.playUiClick();
                setScreen('menu');
              }}
              className="flex items-center gap-2 px-3.5 py-2 rounded-sm border border-[#E8E1CC]/25 hover:border-[#E8E1CC]/70 text-xs font-semibold tracking-[0.14em] uppercase transition"
              style={{ backgroundColor: pageSurface, color: pageFg }}
            >
              <ArrowLeft className="w-4 h-4" /> Back to Main Menu
            </button>
            <div>
              <div
                className="text-[10px] tracking-[0.26em] uppercase"
                style={{ color: pageMuted }}
              >
                OBSERVATORY ARCHIVE · VISUAL THEMES
              </div>
              <h1
                className="text-xl sm:text-2xl font-bold tracking-[0.08em]"
                style={{
                  fontFamily: activeTemplate?.fonts.display ?? "'Cinzel', serif",
                  color: pageFg,
                }}
              >
                COSMIC TEMPLATES
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Active Template Status Badge */}
            <div
              data-testid="active-template-badge"
              className="flex items-center gap-2.5 px-3.5 py-2 rounded-sm border border-[#E8E1CC]/25 text-xs tracking-[0.1em] uppercase"
              style={{ backgroundColor: `${pageSurface}D9` }}
            >
              <span
                className="w-2 h-2 rounded-full border border-white/30"
                style={{
                  backgroundColor: activeTemplate ? activeTemplate.palette.primary : '#00f0ff',
                }}
              />
              <span style={{ color: pageMuted }}>Theme:</span>
              <span className="font-semibold" style={{ color: pageFg }}>
                {activeTemplate ? activeTemplate.name : 'Original ROCKETVERSE'}
              </span>
            </div>

            {/* Restore Original Button */}
            <button
              type="button"
              disabled={isOriginalTheme}
              onClick={() => setActiveTemplate(null)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-sm border text-xs font-semibold tracking-[0.14em] uppercase transition ${
                isOriginalTheme
                  ? 'border-[#E8E1CC]/15 opacity-45 cursor-not-allowed'
                  : 'border-[#E8E1CC]/45 hover:bg-[#E8E1CC] hover:text-[#080808]'
              }`}
              style={{
                backgroundColor: isOriginalTheme ? 'transparent' : pageSurface,
                color: isOriginalTheme ? pageMuted : pageFg,
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" /> Restore Original
            </button>
          </div>
        </header>

        {/* FILTER & SEARCH BAR */}
        <div className="px-6 md:px-10 py-5 border-b border-[#E8E1CC]/15">
          <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Search Input */}
            <div className="relative w-full lg:max-w-sm">
              <Search
                className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: pageMuted }}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search templates, plates, or styles..."
                aria-label="Search cosmic templates"
                className="w-full pl-10 pr-9 py-2 rounded-sm border border-[#E8E1CC]/20 focus:border-[#E8E1CC]/65 focus:outline-none text-sm transition placeholder:opacity-60"
                style={{
                  backgroundColor: `${pageSurface}CC`,
                  color: pageFg,
                }}
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 opacity-70 hover:opacity-100"
                  style={{ color: pageFg }}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap items-center gap-2">
              {CATEGORIES.map((category) => {
                const active = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => {
                      AudioManager.playUiClick();
                      setSelectedCategory(category);
                    }}
                    className={`px-3.5 py-1.5 rounded-sm border text-xs tracking-[0.12em] uppercase transition ${
                      active
                        ? 'font-bold border-[#E8E1CC]'
                        : 'border-[#E8E1CC]/20 hover:border-[#E8E1CC]/55'
                    }`}
                    style={
                      active
                        ? { backgroundColor: pageFg, color: pageBg }
                        : { backgroundColor: `${pageSurface}99`, color: pageMuted }
                    }
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* TEMPLATE GALLERY GRID */}
        <div className="flex-1 overflow-y-auto custom-scrollbar px-6 md:px-10 py-6">
          <div className="max-w-7xl mx-auto">
            {filteredTemplates.length === 0 ? (
              <div className="rounded-md border border-[#E8E1CC]/20 p-10 text-center space-y-3 bg-[#101010]/70">
                <p className="text-base" style={{ color: pageFg }}>
                  No cosmic templates match your current filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('All');
                  }}
                  className="px-4 py-2 rounded-sm border border-[#E8E1CC]/40 hover:border-[#E8E1CC] text-xs uppercase tracking-[0.14em]"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 pb-4">
                {filteredTemplates.map((template) => {
                  const isSelected = activeTemplateId === template.id;
                  const { palette, fonts } = template;
                  return (
                    <article
                      key={template.id}
                      data-template-card={template.id}
                      className={`group relative flex flex-col rounded-md overflow-hidden border transition-all duration-300 hover:-translate-y-0.5 ${
                        isSelected
                          ? 'border-[#E8E1CC]/85 shadow-[0_0_0_1px_rgba(232,225,204,0.35),0_20px_48px_rgba(0,0,0,0.8)]'
                          : 'border-[#E8E1CC]/20 hover:border-[#E8E1CC]/60 hover:shadow-[0_18px_40px_rgba(0,0,0,0.75)]'
                      }`}
                      style={{
                        background: `linear-gradient(180deg, ${palette.background} 0%, ${palette.surface} 100%)`,
                      }}
                    >
                      {/* Artwork Preview Area */}
                      <div className="relative h-56 border-b border-[#E8E1CC]/20 overflow-hidden bg-black">
                        <CosmicTemplateArtwork
                          templateId={template.id}
                          className="w-full h-full transition-transform duration-700 group-hover:scale-[1.03]"
                          showGrain
                          animate
                        />

                        {/* Plate Label */}
                        <span
                          className="absolute top-3 left-3 px-2 py-0.5 rounded-sm border border-[#E8E1CC]/20 text-[10px] tracking-[0.2em] uppercase backdrop-blur-sm"
                          style={{
                            backgroundColor: `${palette.background}CC`,
                            color: palette.primary,
                          }}
                        >
                          {template.plateLabel}
                        </span>

                        {/* Selected Badge */}
                        {isSelected && (
                          <span
                            className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-sm text-[10px] font-bold tracking-[0.16em] uppercase"
                            style={{
                              backgroundColor: palette.primary,
                              color: palette.background,
                            }}
                          >
                            <Check className="w-3 h-3" /> Selected
                          </span>
                        )}
                      </div>

                      {/* Editorial Card Body */}
                      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                        <div className="space-y-2">
                          <div
                            className="text-[10px] tracking-[0.22em] uppercase font-semibold"
                            style={{ color: palette.accent }}
                          >
                            {template.category}
                          </div>

                          <h2
                            className="text-xl font-bold tracking-[0.06em]"
                            style={{
                              fontFamily: fonts.display,
                              color: palette.primary,
                            }}
                          >
                            {template.name}
                          </h2>

                          <p
                            className="text-sm leading-relaxed opacity-85"
                            style={{
                              fontFamily: fonts.body,
                              color: palette.primary,
                            }}
                          >
                            {template.description}
                          </p>
                        </div>

                        <div className="space-y-4">
                          {/* 4-Swatch Colour Palette */}
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-1.5">
                              {template.swatches.map((hex) => (
                                <span
                                  key={`${template.id}-${hex}`}
                                  title={hex}
                                  className="w-6 h-4 rounded-[2px] border border-[#E8E1CC]/25"
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </div>
                            <span
                              className="text-[10px] tracking-[0.14em] uppercase truncate"
                              style={{ color: palette.accent }}
                            >
                              {formatFontName(fonts.display)}
                            </span>
                          </div>

                          {/* Card Actions */}
                          <div className="pt-3 border-t border-[#E8E1CC]/15 flex items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => {
                                AudioManager.playUiClick();
                                setPreviewTemplateId(template.id);
                              }}
                              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-sm border border-[#E8E1CC]/25 hover:border-[#E8E1CC]/75 text-xs font-semibold tracking-[0.14em] uppercase transition"
                              style={{
                                backgroundColor: `${palette.background}AA`,
                                color: palette.primary,
                              }}
                            >
                              <Eye className="w-3.5 h-3.5" /> Preview
                            </button>

                            <button
                              type="button"
                              onClick={() => setActiveTemplate(template.id)}
                              className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-sm text-xs font-bold tracking-[0.14em] uppercase transition ${
                                isSelected
                                  ? 'border border-[#E8E1CC]/50 opacity-85'
                                  : 'hover:opacity-90'
                              }`}
                              style={
                                isSelected
                                  ? {
                                      backgroundColor: palette.surface,
                                      color: palette.primary,
                                    }
                                  : {
                                      backgroundColor: palette.primary,
                                      color: palette.background,
                                    }
                              }
                            >
                              {isSelected ? (
                                <>
                                  <Check className="w-3.5 h-3.5" /> Applied
                                </>
                              ) : (
                                'Apply Template'
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* FULL-SCREEN TEMPLATE PREVIEW MODAL */}
      {previewTemplate && (
        <TemplatePreviewModal
          template={previewTemplate}
          isCurrentlyActive={activeTemplateId === previewTemplate.id}
          onClose={() => setPreviewTemplateId(null)}
          onApply={handleApplyFromModal}
        />
      )}
    </div>
  );
};
