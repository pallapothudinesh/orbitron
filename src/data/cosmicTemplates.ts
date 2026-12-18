import { CosmicTemplateCategory, CosmicTemplateId } from '../types/game';

export interface CosmicTemplateConfig {
  id: CosmicTemplateId;
  name: string;
  category: CosmicTemplateCategory;
  subtitle: string;
  description: string;
  plateLabel: string;
  palette: {
    background: string;
    primary: string;
    accent: string;
    surface: string;
  };
  swatches: [string, string, string, string];
  fonts: {
    display: string;
    body: string;
  };
}

export const COSMIC_TEMPLATES: CosmicTemplateConfig[] = [
  {
    id: 'celestial_swallows',
    name: 'CELESTIAL SWALLOWS',
    category: 'Vintage Astronomical',
    subtitle: 'Woodcut Twin Swallows & Starlit Grain',
    description:
      'Hand-carved linocut twin celestial swallows with star-etched eyes, solar petal rays, and distressed ivory print on matte starlit obsidian.',
    plateLabel: 'PLATE 00 · AVIARY',
    palette: {
      background: '#080808',
      primary: '#E8E1CC',
      accent: '#8A867D',
      surface: '#202020',
    },
    swatches: ['#080808', '#E8E1CC', '#8A867D', '#202020'],
    fonts: {
      display: "'Cinzel', serif",
      body: "'Cormorant Garamond', Georgia, serif",
    },
  },
  {
    id: 'celestial_emblem',
    name: 'CELESTIAL EMBLEM',
    category: 'Vintage Astronomical',
    subtitle: 'Symmetrical Meridian Rings & Star Flares',
    description:
      'Museum-grade obsidian folio engraved with sweeping crescent arcs, meridian rings, and stippled star grain in warm ivory.',
    plateLabel: 'PLATE I · MERIDIAN',
    palette: {
      background: '#080808',
      primary: '#E8E1CC',
      accent: '#8A867D',
      surface: '#202020',
    },
    swatches: ['#080808', '#E8E1CC', '#8A867D', '#202020'],
    fonts: {
      display: "'Cinzel', serif",
      body: "'Cormorant Garamond', Georgia, serif",
    },
  },
  {
    id: 'ancient_cosmos',
    name: 'ANCIENT COSMOS',
    category: 'Vintage Astronomical',
    subtitle: 'Copernican Astrolabe & Ecliptic Charts',
    description:
      'Aged-parchment brass astrolabe geometry with graduated degree ticks, ecliptic intersections, and classical lunar phases.',
    plateLabel: 'PLATE II · ASTROLABE',
    palette: {
      background: '#090806',
      primary: '#DFD3B8',
      accent: '#8C7F66',
      surface: '#1F1B15',
    },
    swatches: ['#090806', '#DFD3B8', '#8C7F66', '#1F1B15'],
    fonts: {
      display: "'Cinzel', serif",
      body: "'Cormorant Garamond', Georgia, serif",
    },
  },
  {
    id: 'solar_ornament',
    name: 'SOLAR ORNAMENT',
    category: 'Solar & Geometric',
    subtitle: 'Radiant Solar Disc & Sacred Cusps',
    description:
      'Luminous ivory-gold solar coronas alternating straight and undulating rays inside crisp architectural orbital geometry.',
    plateLabel: 'PLATE III · HELIOS',
    palette: {
      background: '#0A0805',
      primary: '#F2E5C6',
      accent: '#C9A96E',
      surface: '#241D13',
    },
    swatches: ['#0A0805', '#F2E5C6', '#C9A96E', '#241D13'],
    fonts: {
      display: "'Cinzel', serif",
      body: "'Rajdhani', sans-serif",
    },
  },
  {
    id: 'galactic_monochrome',
    name: 'GALACTIC MONOCHROME',
    category: 'Minimal Monochrome',
    subtitle: 'Stark Eclipse Rings & Spiral Clusters',
    description:
      'High-contrast monochrome observatory edition pairing stark eclipse geometry with disciplined technical sans typography.',
    plateLabel: 'PLATE IV · ECLIPSE',
    palette: {
      background: '#050505',
      primary: '#F4F4F0',
      accent: '#888884',
      surface: '#1A1A1A',
    },
    swatches: ['#050505', '#F4F4F0', '#888884', '#1A1A1A'],
    fonts: {
      display: "'Space Grotesk', sans-serif",
      body: "'Rajdhani', sans-serif",
    },
  },
  {
    id: 'cosmic_engraving',
    name: 'COSMIC ENGRAVING',
    category: 'Vintage Astronomical',
    subtitle: 'Copperplate Rings & Constellation Atlas',
    description:
      'Intaglio copperplate cosmos etched with fine planetary cross-hatching, cratered crescent moons, and star-chart lines.',
    plateLabel: 'PLATE V · INTAGLIO',
    palette: {
      background: '#0B0A08',
      primary: '#E4DEC9',
      accent: '#7E796D',
      surface: '#211F1A',
    },
    swatches: ['#0B0A08', '#E4DEC9', '#7E796D', '#211F1A'],
    fonts: {
      display: "'Cormorant Garamond', Georgia, serif",
      body: "'Cormorant Garamond', Georgia, serif",
    },
  },
  {
    id: 'modern_celestial',
    name: 'MODERN CELESTIAL',
    category: 'Minimal Monochrome',
    subtitle: 'Fine-Line Orbits & Precision Telemetry',
    description:
      'Contemporary gallery minimalism uniting fine-line elliptical orbits, orbital node markers, and clean Swiss-grotesk poise.',
    plateLabel: 'PLATE VI · ORBITAL',
    palette: {
      background: '#070709',
      primary: '#EAE4D5',
      accent: '#8E8A82',
      surface: '#1C1C20',
    },
    swatches: ['#070709', '#EAE4D5', '#8E8A82', '#1C1C20'],
    fonts: {
      display: "'Space Grotesk', sans-serif",
      body: "'Space Grotesk', sans-serif",
    },
  },
];

const COSMIC_TEMPLATE_MAP: Record<CosmicTemplateId, CosmicTemplateConfig> = COSMIC_TEMPLATES.reduce(
  (acc, template) => {
    acc[template.id] = template;
    return acc;
  },
  {} as Record<CosmicTemplateId, CosmicTemplateConfig>
);

export function isValidCosmicTemplateId(value: unknown): value is CosmicTemplateId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(COSMIC_TEMPLATE_MAP, value);
}

export function getCosmicTemplateById(
  id: CosmicTemplateId | string | null | undefined
): CosmicTemplateConfig | null {
  if (!id || !isValidCosmicTemplateId(id)) return null;
  return COSMIC_TEMPLATE_MAP[id];
}
