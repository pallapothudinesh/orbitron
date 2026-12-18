import React, { useId } from 'react';
import { getCosmicTemplateById } from '../data/cosmicTemplates';
import { CosmicTemplateId } from '../types/game';

export interface CosmicTemplateArtworkProps {
  templateId: CosmicTemplateId;
  className?: string;
  showGrain?: boolean;
  animate?: boolean;
  transparentBg?: boolean;
}

interface Palette {
  background: string;
  primary: string;
  accent: string;
  surface: string;
}

interface ArtworkSubProps {
  uid: string;
  palette: Palette;
  animate: boolean;
  transparentBg: boolean;
}

const DEG_TO_RAD = Math.PI / 180;

function polar(cx: number, cy: number, r: number, deg: number): [number, number] {
  const rad = deg * DEG_TO_RAD;
  return [
    Number((cx + r * Math.cos(rad)).toFixed(2)),
    Number((cy + r * Math.sin(rad)).toFixed(2)),
  ];
}

function starFlarePath(cx: number, cy: number, outerR: number, innerR: number): string {
  return [
    `M ${cx} ${cy - outerR}`,
    `Q ${cx + innerR} ${cy - innerR} ${cx + outerR} ${cy}`,
    `Q ${cx + innerR} ${cy + innerR} ${cx} ${cy + outerR}`,
    `Q ${cx - innerR} ${cy + innerR} ${cx - outerR} ${cy}`,
    `Q ${cx - innerR} ${cy - innerR} ${cx} ${cy - outerR} Z`,
  ].join(' ');
}

// Deterministic stipple / grain field across a 400x400 plate (golden-angle distribution)
const GRAIN_SPECKLES: Array<{ x: number; y: number; r: number; o: number }> = Array.from(
  { length: 220 },
  (_, i) => {
    const angle = i * 2.399963229728653;
    const radius = 16 + Math.sqrt((i + 0.5) / 220) * 184;
    const x = Number((200 + Math.cos(angle) * radius).toFixed(1));
    const y = Number((200 + Math.sin(angle) * radius).toFixed(1));
    const r = i % 19 === 0 ? 1.35 : i % 7 === 0 ? 0.9 : 0.55;
    const o = i % 19 === 0 ? 0.85 : i % 5 === 0 ? 0.52 : 0.28;
    return { x, y, r, o };
  }
);

// ---------------------------------------------------------------------------
// 1. CELESTIAL EMBLEM — Symmetrical Meridian Rings, Crescents & Star Flares
// ---------------------------------------------------------------------------
const MERIDIAN_STIPPLES: Array<{ x: number; y: number; r: number; o: number }> = Array.from(
  { length: 140 },
  (_, i) => {
    const theta = (i * 137.508) * DEG_TO_RAD;
    const ring = 64 + ((i * 29) % 92);
    return {
      x: Number((200 + Math.cos(theta) * ring).toFixed(1)),
      y: Number((200 + Math.sin(theta) * ring).toFixed(1)),
      r: i % 11 === 0 ? 1.1 : 0.55,
      o: i % 4 === 0 ? 0.65 : 0.3,
    };
  }
);

const CelestialEmblemSvg: React.FC<ArtworkSubProps> = ({ uid, palette, transparentBg }) => {
  const clipCenterId = `${uid}-ce-center`;
  const gradBgId = `${uid}-ce-bg`;

  return (
    <>
      <defs>
        <radialGradient id={gradBgId} cx="50%" cy="50%" r="65%">
          <stop offset="0%" stopColor={palette.surface} stopOpacity="0.85" />
          <stop offset="65%" stopColor={palette.background} stopOpacity="0.98" />
          <stop offset="100%" stopColor="#040404" stopOpacity="1" />
        </radialGradient>
        <clipPath id={clipCenterId}>
          <circle cx="200" cy="200" r="40" />
        </clipPath>
      </defs>

      {!transparentBg && <rect width="400" height="400" fill={`url(#${gradBgId})`} />}

      {/* Corner folio alignment marks */}
      <g stroke={palette.accent} strokeWidth="0.7" opacity="0.5">
        <path d="M 24 44 L 24 24 L 44 24" fill="none" />
        <path d="M 356 24 L 376 24 L 376 44" fill="none" />
        <path d="M 24 356 L 24 376 L 44 376" fill="none" />
        <path d="M 356 376 L 376 376 L 376 356" fill="none" />
      </g>

      {/* Fine stippled star-grain ring */}
      <g fill={palette.primary}>
        {MERIDIAN_STIPPLES.map((dot, idx) => (
          <circle key={idx} cx={dot.x} cy={dot.y} r={dot.r} opacity={dot.o} />
        ))}
      </g>

      {/* Outer celestial degree stipple ticks */}
      <g stroke={palette.accent} strokeWidth="0.75" opacity="0.65">
        {Array.from({ length: 72 }, (_, i) => {
          const deg = i * 5;
          const [x1, y1] = polar(200, 200, 162, deg);
          const [x2, y2] = polar(200, 200, i % 6 === 0 ? 170 : 166, deg);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />;
        })}
      </g>

      {/* Engraved meridian rings & axis hairlines */}
      <g fill="none" stroke={palette.primary}>
        <circle cx="200" cy="200" r="154" strokeWidth="1.05" opacity="0.78" />
        <circle cx="200" cy="200" r="145" strokeWidth="0.55" strokeDasharray="2 3.5" opacity="0.6" />
        <circle cx="200" cy="200" r="110" strokeWidth="0.7" opacity="0.45" />
        <circle cx="200" cy="200" r="66" strokeWidth="0.8" opacity="0.6" />
        <line x1="200" y1="30" x2="200" y2="370" strokeWidth="0.6" opacity="0.42" />
        <line x1="30" y1="200" x2="370" y2="200" strokeWidth="0.6" opacity="0.42" />
      </g>

      {/* Symmetrical longitudinal meridian arcs */}
      <g fill="none" stroke={palette.accent} strokeWidth="0.8" opacity="0.68">
        <path d="M 200 46 C 148 110 148 290 200 354" />
        <path d="M 200 46 C 252 110 252 290 200 354" />
        <path d="M 200 46 C 98 114 98 286 200 354" />
        <path d="M 200 46 C 302 114 302 286 200 354" />
        <path d="M 80 142 Q 200 172 320 142" />
        <path d="M 80 258 Q 200 228 320 258" />
      </g>

      {/* Sweeping symmetrical crescent arcs (left & right + polar horns) */}
      <g>
        <path
          d="M 146 92 A 116 116 0 0 0 146 308 A 90 106 0 0 1 146 92 Z"
          fill={palette.primary}
          fillOpacity="0.9"
          stroke={palette.primary}
          strokeWidth="0.7"
        />
        <path
          d="M 254 92 A 116 116 0 0 1 254 308 A 90 106 0 0 0 254 92 Z"
          fill={palette.primary}
          fillOpacity="0.9"
          stroke={palette.primary}
          strokeWidth="0.7"
        />
        <path
          d="M 164 88 A 42 42 0 0 0 236 88 A 50 32 0 0 1 164 88 Z"
          fill={palette.accent}
          fillOpacity="0.78"
        />
        <path
          d="M 164 312 A 42 42 0 0 1 236 312 A 50 32 0 0 0 164 312 Z"
          fill={palette.accent}
          fillOpacity="0.78"
        />
      </g>

      {/* Central abstract planetary sphere with engraved latitude hatching */}
      <g>
        <circle
          cx="200"
          cy="200"
          r="40"
          fill={palette.surface}
          stroke={palette.primary}
          strokeWidth="1.2"
        />
        <g clipPath={`url(#${clipCenterId})`}>
          <path
            d="M 200 160 A 40 40 0 0 0 200 240 A 22 40 0 0 1 200 160 Z"
            fill={palette.primary}
            fillOpacity="0.88"
          />
          {[-28, -18, -9, 0, 9, 18, 28].map((dy) => (
            <line
              key={dy}
              x1="158"
              y1={200 + dy}
              x2="242"
              y2={200 + dy}
              stroke={palette.background}
              strokeWidth="0.65"
              opacity="0.55"
            />
          ))}
        </g>
        <circle cx="200" cy="200" r="46" fill="none" stroke={palette.primary} strokeWidth="0.6" opacity="0.55" />
      </g>

      {/* Four orbiting planetary spheres on diagonal meridian quadrants */}
      {[
        { x: 118, y: 118, r: 9 },
        { x: 282, y: 118, r: 9 },
        { x: 118, y: 282, r: 9 },
        { x: 282, y: 282, r: 9 },
      ].map((p, idx) => (
        <g key={idx}>
          <circle cx={p.x} cy={p.y} r={p.r + 4} fill="none" stroke={palette.accent} strokeWidth="0.6" opacity="0.6" />
          <circle cx={p.x} cy={p.y} r={p.r} fill={palette.background} stroke={palette.primary} strokeWidth="1" />
          <path
            d={`M ${p.x} ${p.y - p.r} A ${p.r} ${p.r} 0 0 1 ${p.x} ${p.y + p.r} A ${p.r * 0.45} ${p.r} 0 0 0 ${p.x} ${p.y - p.r} Z`}
            fill={palette.primary}
          />
        </g>
      ))}

      {/* Crisp 4-point star flares */}
      <g fill={palette.primary}>
        <path d={starFlarePath(200, 46, 13, 2.2)} />
        <path d={starFlarePath(200, 354, 13, 2.2)} />
        <path d={starFlarePath(46, 200, 11, 1.9)} />
        <path d={starFlarePath(354, 200, 11, 1.9)} />
        <path d={starFlarePath(200, 130, 6.5, 1.1)} opacity="0.9" />
        <path d={starFlarePath(200, 270, 6.5, 1.1)} opacity="0.9" />
      </g>
    </>
  );
};

// ---------------------------------------------------------------------------
// 2. ANCIENT COSMOS — Copernican/Ptolemaic Astrolabe, Degree Ticks & Moons
// ---------------------------------------------------------------------------
const ZODIAC_GLYPH_PATHS = [
  'M -4 -3 Q 0 3 4 -3 M 0 0 L 0 5',
  'M -4 -4 L 0 2 L 4 -4 M -3 4 L 3 4',
  'M -4 -3 L 4 -3 M -4 3 L 4 3 M -2 -3 L -2 3 M 2 -3 L 2 3',
  'M -4 -1 A 3 3 0 1 1 0 2 M 4 1 A 3 3 0 1 1 0 -2',
  'M -4 2 A 3 3 0 1 1 1 -2 L 4 3',
  'M -4 -3 L -4 3 M 0 -3 L 0 3 M 4 -3 L 4 2 Q 4 5 1 4',
  'M -5 3 L 5 3 M -4 0 Q 0 -5 4 0',
  'M -4 -3 L -4 3 M 0 -3 L 0 3 M 0 0 L 4 3 L 5 1',
  'M -4 4 L 4 -4 M 0 -4 L 4 -4 L 4 0 M -2 -1 L 1 2',
  'M -4 -3 L -1 3 L 2 -2 A 2.5 2.5 0 1 1 4 3',
  'M -5 -2 L -2 0 L 0 -2 L 2 0 L 5 -2 M -5 2 L -2 4 L 0 2 L 2 4 L 5 2',
  'M -3 -4 Q 1 0 -3 4 M 3 -4 Q -1 0 3 4 M -4 0 L 4 0',
];

const AncientCosmosSvg: React.FC<ArtworkSubProps> = ({ uid, palette, transparentBg }) => {
  const gradId = `${uid}-ac-bg`;

  return (
    <>
      <defs>
        <radialGradient id={gradId} cx="50%" cy="50%" r="68%">
          <stop offset="0%" stopColor={palette.surface} stopOpacity="0.9" />
          <stop offset="70%" stopColor={palette.background} stopOpacity="0.98" />
          <stop offset="100%" stopColor="#050403" stopOpacity="1" />
        </radialGradient>
      </defs>

      {!transparentBg && <rect width="400" height="400" fill={`url(#${gradId})`} />}

      {/* Astrolabe outer mater ring & suspension throne crown */}
      <g fill="none" stroke={palette.primary}>
        <path
          d="M 184 32 C 184 18 216 18 216 32 L 210 38 L 190 38 Z"
          strokeWidth="1"
          fill={palette.surface}
        />
        <circle cx="200" cy="20" r="6" strokeWidth="1" />
        <circle cx="200" cy="200" r="168" strokeWidth="1.25" opacity="0.9" />
        <circle cx="200" cy="200" r="154" strokeWidth="0.7" opacity="0.7" />
        <circle cx="200" cy="200" r="132" strokeWidth="0.9" opacity="0.82" />
      </g>

      {/* Graduated 360-degree astrolabe tick marks (72 ticks at 5 deg intervals) */}
      <g stroke={palette.primary}>
        {Array.from({ length: 72 }, (_, i) => {
          const deg = i * 5;
          const isMajor = i % 6 === 0;
          const isMid = i % 3 === 0;
          const innerR = isMajor ? 154 : isMid ? 158 : 162;
          const [x1, y1] = polar(200, 200, innerR, deg);
          const [x2, y2] = polar(200, 200, 168, deg);
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              strokeWidth={isMajor ? 1.1 : 0.6}
              opacity={isMajor ? 0.92 : 0.55}
            />
          );
        })}
      </g>

      {/* Aged-parchment style 12 zodiac sectors & engraved zodiacal glyphs */}
      <g>
        {Array.from({ length: 12 }, (_, i) => {
          const startDeg = i * 30 - 90;
          const endDeg = startDeg + 30;
          const midDeg = startDeg + 15;
          const [ox1, oy1] = polar(200, 200, 154, startDeg);
          const [ox2, oy2] = polar(200, 200, 154, endDeg);
          const [ix2, iy2] = polar(200, 200, 132, endDeg);
          const [ix1, iy1] = polar(200, 200, 132, startDeg);
          const [gx, gy] = polar(200, 200, 143, midDeg);
          return (
            <g key={i}>
              <path
                d={`M ${ox1} ${oy1} A 154 154 0 0 1 ${ox2} ${oy2} L ${ix2} ${iy2} A 132 132 0 0 0 ${ix1} ${iy1} Z`}
                fill={palette.primary}
                fillOpacity={i % 2 === 0 ? 0.08 : 0.02}
                stroke={palette.accent}
                strokeWidth="0.65"
              />
              <g transform={`translate(${gx}, ${gy}) rotate(${midDeg + 90})`}>
                <path
                  d={ZODIAC_GLYPH_PATHS[i]}
                  fill="none"
                  stroke={palette.primary}
                  strokeWidth="0.95"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.88"
                />
              </g>
            </g>
          );
        })}
      </g>

      {/* Ptolemaic concentric tympan & off-center Copernican ecliptic intersections */}
      <g fill="none">
        <circle cx="200" cy="200" r="106" stroke={palette.accent} strokeWidth="0.8" opacity="0.7" />
        <circle cx="200" cy="200" r="74" stroke={palette.accent} strokeWidth="0.7" strokeDasharray="3 3" opacity="0.65" />
        <circle cx="200" cy="200" r="42" stroke={palette.primary} strokeWidth="0.75" opacity="0.75" />

        {/* Almucantar altitude arcs */}
        <circle cx="200" cy="176" r="88" stroke={palette.primary} strokeWidth="1.35" opacity="0.9" />
        <circle cx="200" cy="176" r="76" stroke={palette.accent} strokeWidth="0.7" opacity="0.65" />
        <circle cx="200" cy="222" r="64" stroke={palette.accent} strokeWidth="0.65" opacity="0.48" />

        {/* Crosshair meridian & horizon */}
        <line x1="68" y1="200" x2="332" y2="200" stroke={palette.accent} strokeWidth="0.7" opacity="0.6" />
        <line x1="200" y1="68" x2="200" y2="332" stroke={palette.accent} strokeWidth="0.7" opacity="0.6" />
      </g>

      {/* Epicycle loop & astrolabe rete star-pointers */}
      <g>
        <circle cx="256" cy="152" r="17" fill="none" stroke={palette.primary} strokeWidth="0.8" opacity="0.8" />
        <circle cx="268" cy="140" r="3.2" fill={palette.primary} />
        <circle cx="136" cy="178" r="2.6" fill={palette.primary} />
        {/* Flame-like astrolabe star pointers */}
        <path
          d="M 142 126 Q 154 134 150 144 Q 140 138 142 126 Z"
          fill={palette.primary}
          opacity="0.85"
        />
        <path
          d="M 262 246 Q 248 238 250 226 Q 262 232 262 246 Z"
          fill={palette.primary}
          opacity="0.85"
        />
        <path
          d="M 160 264 Q 168 252 176 258 Q 166 266 160 264 Z"
          fill={palette.accent}
        />
      </g>

      {/* Diagonal sighting Alidade bar across central pivot */}
      <g transform="rotate(-34 200 200)">
        <path
          d="M 76 196 L 188 195 L 200 190 L 212 195 L 324 196 L 332 200 L 324 204 L 212 205 L 200 210 L 188 205 L 76 204 L 68 200 Z"
          fill={palette.surface}
          fillOpacity="0.85"
          stroke={palette.primary}
          strokeWidth="0.9"
        />
        <line x1="88" y1="200" x2="312" y2="200" stroke={palette.accent} strokeWidth="0.6" />
        <circle cx="200" cy="200" r="8" fill={palette.background} stroke={palette.primary} strokeWidth="1.2" />
        <circle cx="200" cy="200" r="2.5" fill={palette.primary} />
      </g>

      {/* Four small drawn lunar phases in outer corner medallions */}
      {[
        { x: 48, y: 48, phase: 'waxing' },
        { x: 352, y: 48, phase: 'quarter' },
        { x: 48, y: 352, phase: 'full' },
        { x: 352, y: 352, phase: 'waning' },
      ].map((m, idx) => (
        <g key={idx}>
          <circle cx={m.x} cy={m.y} r="18" fill={palette.background} stroke={palette.accent} strokeWidth="0.7" opacity="0.8" />
          <circle cx={m.x} cy={m.y} r="10" fill="none" stroke={palette.primary} strokeWidth="0.8" />
          {m.phase === 'waxing' && (
            <path
              d={`M ${m.x} ${m.y - 10} A 10 10 0 0 1 ${m.x} ${m.y + 10} A 5 10 0 0 0 ${m.x} ${m.y - 10} Z`}
              fill={palette.primary}
            />
          )}
          {m.phase === 'quarter' && (
            <path d={`M ${m.x} ${m.y - 10} A 10 10 0 0 1 ${m.x} ${m.y + 10} Z`} fill={palette.primary} />
          )}
          {m.phase === 'full' && (
            <circle cx={m.x} cy={m.y} r="8" fill={palette.primary} fillOpacity="0.85" />
          )}
          {m.phase === 'waning' && (
            <path
              d={`M ${m.x} ${m.y - 10} A 10 10 0 0 0 ${m.x} ${m.y + 10} A 5 10 0 0 1 ${m.x} ${m.y - 10} Z`}
              fill={palette.primary}
            />
          )}
        </g>
      ))}
    </>
  );
};

// ---------------------------------------------------------------------------
// 3. SOLAR ORNAMENT — 24 Alternating Straight & Undulating Rays, Sacred Geometry
// ---------------------------------------------------------------------------
const SolarOrnamentSvg: React.FC<ArtworkSubProps> = ({ uid, palette, transparentBg }) => {
  const bgGradId = `${uid}-so-bg`;
  const coreGradId = `${uid}-so-core`;

  return (
    <>
      <defs>
        <radialGradient id={bgGradId} cx="50%" cy="50%" r="62%">
          <stop offset="0%" stopColor={palette.surface} stopOpacity="0.95" />
          <stop offset="55%" stopColor={palette.background} stopOpacity="0.98" />
          <stop offset="100%" stopColor="#050402" stopOpacity="1" />
        </radialGradient>
        <radialGradient id={coreGradId} cx="45%" cy="42%" r="60%">
          <stop offset="0%" stopColor={palette.primary} />
          <stop offset="68%" stopColor={palette.accent} />
          <stop offset="100%" stopColor={palette.surface} />
        </radialGradient>
      </defs>

      {!transparentBg && <rect width="400" height="400" fill={`url(#${bgGradId})`} />}

      {/* Outer concentric framing rings & 12-pointed sacred polygon */}
      <g fill="none">
        <circle cx="200" cy="200" r="172" stroke={palette.accent} strokeWidth="0.7" opacity="0.55" />
        <circle cx="200" cy="200" r="160" stroke={palette.primary} strokeWidth="1.05" opacity="0.75" />
        <circle cx="200" cy="200" r="118" stroke={palette.accent} strokeWidth="0.6" strokeDasharray="2 4" opacity="0.5" />

        {/* Two rotated inscribed hexagons forming sacred dodecagram */}
        {[0, 30].map((rot) => {
          const pts = Array.from({ length: 6 }, (_, i) => polar(200, 200, 158, i * 60 + rot).join(',')).join(' ');
          return (
            <polygon
              key={rot}
              points={pts}
              stroke={palette.accent}
              strokeWidth="0.7"
              opacity="0.46"
            />
          );
        })}

        {/* Sacred seed-of-life interlocking petals around solar disc */}
        {Array.from({ length: 6 }, (_, i) => {
          const [cx, cy] = polar(200, 200, 40, i * 60);
          return (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r="40"
              stroke={palette.accent}
              strokeWidth="0.65"
              opacity="0.42"
            />
          );
        })}
      </g>

      {/* 24 Alternating Straight & Undulating Solar Rays */}
      <g>
        {Array.from({ length: 24 }, (_, i) => {
          const angle = i * 15;
          if (i % 2 === 0) {
            // Straight tapered lanceolate ray with engraved central spine
            return (
              <g key={i} transform={`rotate(${angle} 200 200)`}>
                <path
                  d="M 200 46 L 204.5 148 L 200 155 L 195.5 148 Z"
                  fill={palette.primary}
                  fillOpacity="0.88"
                />
                <line
                  x1="200"
                  y1="52"
                  x2="200"
                  y2="148"
                  stroke={palette.background}
                  strokeWidth="0.65"
                  opacity="0.6"
                />
              </g>
            );
          }
          // Undulating flame-like sinuous ray
          return (
            <g key={i} transform={`rotate(${angle} 200 200)`}>
              <path
                d="M 200 62 C 209 86 191 106 204 128 C 207 136 202 146 200 152 C 196 144 198 134 194 126 C 183 106 201 86 200 62 Z"
                fill={palette.accent}
                fillOpacity="0.82"
                stroke={palette.primary}
                strokeWidth="0.45"
                strokeOpacity="0.5"
              />
            </g>
          );
        })}
      </g>

      {/* Warm ivory-gold orbital cusps at cardinal & diagonal points */}
      {[0, 90, 180, 270].map((deg) => (
        <g key={deg} transform={`rotate(${deg} 200 200)`}>
          <path
            d="M 184 26 Q 200 38 216 26 Q 204 18 200 10 Q 196 18 184 26 Z"
            fill={palette.primary}
            stroke={palette.accent}
            strokeWidth="0.7"
          />
          <circle cx="200" cy="24" r="2.2" fill={palette.background} />
        </g>
      ))}
      {[45, 135, 225, 315].map((deg) => (
        <g key={deg} transform={`rotate(${deg} 200 200)`}>
          <path
            d="M 195 28 L 200 18 L 205 28 L 200 34 Z"
            fill={palette.accent}
            stroke={palette.primary}
            strokeWidth="0.6"
          />
        </g>
      ))}

      {/* Central radiant solar disc */}
      <g>
        <circle cx="200" cy="200" r="46" fill={palette.background} stroke={palette.accent} strokeWidth="1" />
        <circle cx="200" cy="200" r="39" fill={`url(#${coreGradId})`} stroke={palette.primary} strokeWidth="1.2" />
        <circle cx="200" cy="200" r="28" fill="none" stroke={palette.background} strokeWidth="0.75" opacity="0.55" />
        <circle cx="200" cy="200" r="14" fill="none" stroke={palette.background} strokeWidth="0.7" opacity="0.45" />
        <path d={starFlarePath(200, 200, 11, 2.2)} fill={palette.background} opacity="0.82" />
      </g>
    </>
  );
};

// ---------------------------------------------------------------------------
// 4. GALACTIC MONOCHROME — High-Contrast Spiral Brushstrokes & Eclipse Rings
// ---------------------------------------------------------------------------
function buildSpiralArmPath(startAngleDeg: number, turns: number, widthScale: number): string {
  const steps = 42;
  const outerPts: string[] = [];
  const innerPts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const theta = (startAngleDeg + t * turns * 360) * DEG_TO_RAD;
    const baseR = 46 + t * 124;
    const thickness = Math.sin(t * Math.PI) * 14 * widthScale + (1 - t) * 3;
    const rOut = baseR + thickness * 0.55;
    const rIn = Math.max(40, baseR - thickness * 0.45);
    outerPts.push(`${(200 + Math.cos(theta) * rOut).toFixed(1)} ${(200 + Math.sin(theta) * rOut).toFixed(1)}`);
    innerPts.unshift(`${(200 + Math.cos(theta) * rIn).toFixed(1)} ${(200 + Math.sin(theta) * rIn).toFixed(1)}`);
  }
  return `M ${outerPts.join(' L ')} L ${innerPts.join(' L ')} Z`;
}

function buildSpiralLinePath(startAngleDeg: number, turns: number, radiusOffset: number): string {
  const steps = 40;
  const pts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const theta = (startAngleDeg + t * turns * 360) * DEG_TO_RAD;
    const r = 46 + t * 124 + radiusOffset * Math.sin(t * Math.PI);
    pts.push(`${i === 0 ? 'M' : 'L'} ${(200 + Math.cos(theta) * r).toFixed(1)} ${(200 + Math.sin(theta) * r).toFixed(1)}`);
  }
  return pts.join(' ');
}

const GALACTIC_ARMS = [
  buildSpiralArmPath(18, 0.72, 1.0),
  buildSpiralArmPath(198, 0.72, 1.0),
  buildSpiralArmPath(82, 0.55, 0.48),
  buildSpiralArmPath(262, 0.55, 0.48),
];

const GALACTIC_HAIRLINES = [
  buildSpiralLinePath(12, 0.76, 8),
  buildSpiralLinePath(26, 0.68, -6),
  buildSpiralLinePath(192, 0.76, 8),
  buildSpiralLinePath(206, 0.68, -6),
];

const GALACTIC_STARS: Array<{ x: number; y: number; r: number; flare?: boolean }> = Array.from(
  { length: 48 },
  (_, i) => {
    const arm = i % 2 === 0 ? 18 : 198;
    const t = ((i * 19) % 100) / 100;
    const jitterAngle = ((i % 7) - 3) * 5;
    const theta = (arm + t * 255 + jitterAngle) * DEG_TO_RAD;
    const r = 52 + t * 118 + ((i % 5) - 2) * 4.5;
    return {
      x: Number((200 + Math.cos(theta) * r).toFixed(1)),
      y: Number((200 + Math.sin(theta) * r).toFixed(1)),
      r: i % 8 === 0 ? 2.1 : i % 3 === 0 ? 1.3 : 0.8,
      flare: i % 11 === 0,
    };
  }
);

const GalacticMonochromeSvg: React.FC<ArtworkSubProps> = ({ uid, palette, transparentBg }) => {
  const coronaGradId = `${uid}-gm-corona`;

  return (
    <>
      <defs>
        <radialGradient id={coronaGradId} cx="50%" cy="50%" r="55%">
          <stop offset="28%" stopColor={palette.primary} stopOpacity="0.85" />
          <stop offset="52%" stopColor={palette.accent} stopOpacity="0.22" />
          <stop offset="100%" stopColor={palette.background} stopOpacity="0" />
        </radialGradient>
      </defs>

      {!transparentBg && <rect width="400" height="400" fill={palette.background} />}

      {/* Subtle architectural observatory framing lines */}
      <g stroke={palette.accent} strokeWidth="0.6" opacity="0.45">
        <circle cx="200" cy="200" r="172" fill="none" />
        <circle cx="200" cy="200" r="136" fill="none" strokeDasharray="6 6" />
        <line x1="200" y1="16" x2="200" y2="384" />
        <line x1="16" y1="200" x2="384" y2="200" />
        <line x1="58" y1="342" x2="342" y2="58" strokeDasharray="2 5" />
      </g>

      {/* High-contrast spiral galaxy brushstroke arcs */}
      <g>
        <path d={GALACTIC_ARMS[2]} fill={palette.accent} fillOpacity="0.32" />
        <path d={GALACTIC_ARMS[3]} fill={palette.accent} fillOpacity="0.32" />
        <path d={GALACTIC_ARMS[0]} fill={palette.primary} fillOpacity="0.86" />
        <path d={GALACTIC_ARMS[1]} fill={palette.primary} fillOpacity="0.86" />
        {GALACTIC_HAIRLINES.map((d, idx) => (
          <path
            key={idx}
            d={d}
            fill="none"
            stroke={palette.primary}
            strokeWidth="0.75"
            opacity="0.55"
          />
        ))}
      </g>

      {/* Stark star clusters along spiral arms */}
      <g fill={palette.primary}>
        {GALACTIC_STARS.map((st, idx) =>
          st.flare ? (
            <path key={idx} d={starFlarePath(st.x, st.y, 7, 1.1)} />
          ) : (
            <circle key={idx} cx={st.x} cy={st.y} r={st.r} opacity="0.92" />
          )
        )}
      </g>

      {/* Architectural eclipse ring composition */}
      <g>
        <circle cx="200" cy="200" r="90" fill={`url(#${coronaGradId})`} />
        <circle cx="200" cy="200" r="46" fill="none" stroke={palette.primary} strokeWidth="2.2" />
        <circle cx="200" cy="200" r="43" fill={palette.background} />
        <circle cx="200" cy="200" r="56" fill="none" stroke={palette.primary} strokeWidth="0.75" opacity="0.7" />
        {/* Diamond-ring eclipse flare at upper right limb */}
        <path d={starFlarePath(232, 168, 18, 2.4)} fill={palette.primary} />
        <circle cx="232" cy="168" r="4.5" fill={palette.primary} />
      </g>
    </>
  );
};

// ---------------------------------------------------------------------------
// 5. COSMIC ENGRAVING — Copperplate Ringed Planet, Cratered Moon & Star Chart
// ---------------------------------------------------------------------------
const ENGRAVING_CRATERS = [
  { cx: 312, cy: 78, rx: 4.5, ry: 3.4, rot: -20 },
  { cx: 324, cy: 96, rx: 6.2, ry: 5.0, rot: 12 },
  { cx: 315, cy: 114, rx: 3.8, ry: 2.9, rot: -15 },
  { cx: 298, cy: 69, rx: 3.0, ry: 2.4, rot: 8 },
  { cx: 328, cy: 116, rx: 2.6, ry: 2.1, rot: 25 },
  { cx: 304, cy: 126, rx: 4.2, ry: 3.2, rot: -8 },
  { cx: 332, cy: 86, rx: 2.2, ry: 1.8, rot: 0 },
];

const CONSTELLATION_A: Array<[number, number, number]> = [
  [54, 72, 2.8],
  [84, 58, 2.1],
  [114, 74, 3.2],
  [104, 108, 2.4],
  [140, 122, 2.6],
  [162, 96, 1.9],
];

const CONSTELLATION_B: Array<[number, number, number]> = [
  [254, 316, 2.5],
  [288, 294, 3.1],
  [324, 308, 2.2],
  [308, 342, 2.8],
  [346, 336, 2.0],
];

const CosmicEngravingSvg: React.FC<ArtworkSubProps> = ({ uid, palette, transparentBg }) => {
  const planetClipId = `${uid}-ceg-planet`;
  const moonClipId = `${uid}-ceg-moon`;
  const backRingClipId = `${uid}-ceg-backring`;
  const frontRingClipId = `${uid}-ceg-frontring`;

  return (
    <>
      <defs>
        <clipPath id={planetClipId}>
          <circle cx="176" cy="222" r="54" />
        </clipPath>
        <clipPath id={moonClipId}>
          <path d="M 304 62 A 38 38 0 1 1 286 130 A 30 34 0 1 0 304 62 Z" />
        </clipPath>
        <clipPath id={backRingClipId}>
          <rect x="0" y="0" width="400" height="222" />
        </clipPath>
        <clipPath id={frontRingClipId}>
          <rect x="0" y="222" width="400" height="178" />
        </clipPath>
      </defs>

      {!transparentBg && <rect width="400" height="400" fill={palette.background} />}

      {/* Copperplate folio border & marginal ticks */}
      <g fill="none" stroke={palette.accent} opacity="0.62">
        <rect x="18" y="18" width="364" height="364" strokeWidth="0.9" />
        <rect x="23" y="23" width="354" height="354" strokeWidth="0.45" />
        {Array.from({ length: 11 }, (_, i) => {
          const x = 40 + i * 32;
          return <line key={i} x1={x} y1="377" x2={x} y2="382" strokeWidth="0.7" />;
        })}
      </g>

      {/* Constellation connect-the-dots chart */}
      <g>
        <polyline
          points={CONSTELLATION_A.map(([x, y]) => `${x},${y}`).join(' ')}
          fill="none"
          stroke={palette.accent}
          strokeWidth="0.8"
          strokeDasharray="3 3"
          opacity="0.8"
        />
        <path
          d={`M ${CONSTELLATION_B[0][0]},${CONSTELLATION_B[0][1]} L ${CONSTELLATION_B[1][0]},${CONSTELLATION_B[1][1]} L ${CONSTELLATION_B[2][0]},${CONSTELLATION_B[2][1]} L ${CONSTELLATION_B[3][0]},${CONSTELLATION_B[3][1]} L ${CONSTELLATION_B[1][0]},${CONSTELLATION_B[1][1]} M ${CONSTELLATION_B[2][0]},${CONSTELLATION_B[2][1]} L ${CONSTELLATION_B[4][0]},${CONSTELLATION_B[4][1]}`}
          fill="none"
          stroke={palette.accent}
          strokeWidth="0.8"
          strokeDasharray="3 3"
          opacity="0.8"
        />
        {[...CONSTELLATION_A, ...CONSTELLATION_B].map(([x, y, r], idx) => (
          <g key={idx}>
            <circle cx={x} cy={y} r={r + 3} fill="none" stroke={palette.accent} strokeWidth="0.5" opacity="0.65" />
            <circle cx={x} cy={y} r={r} fill={palette.primary} />
          </g>
        ))}
      </g>

      {/* Back half of ringed planet's tilted ring system */}
      <g transform="rotate(-22 176 222)" clipPath={`url(#${backRingClipId})`}>
        {[128, 120, 112, 98, 90, 82].map((rx, idx) => (
          <ellipse
            key={idx}
            cx="176"
            cy="222"
            rx={rx}
            ry={rx * 0.25}
            fill="none"
            stroke={idx === 2 || idx === 3 ? palette.accent : palette.primary}
            strokeWidth={idx === 0 || idx === 4 ? 1.15 : 0.7}
            opacity={idx === 2 ? 0.5 : 0.85}
          />
        ))}
      </g>

      {/* Copperplate engraved ringed planet with fine cross-hatching lines */}
      <g>
        <circle cx="176" cy="222" r="54" fill={palette.surface} stroke={palette.primary} strokeWidth="1.2" />
        <g clipPath={`url(#${planetClipId})`}>
          {/* Illuminated upper-left crescent */}
          <path
            d="M 134 176 A 54 54 0 0 1 224 188 A 66 56 0 0 0 134 264 A 54 54 0 0 1 134 176 Z"
            fill={palette.primary}
            fillOpacity="0.22"
          />
          {/* Curved planetary latitude engraving bands */}
          {[-40, -30, -20, -10, 0, 10, 20, 30, 40].map((dy, idx) => (
            <path
              key={idx}
              d={`M 118 ${222 + dy} Q 176 ${222 + dy + 12} 234 ${222 + dy}`}
              fill="none"
              stroke={palette.primary}
              strokeWidth={idx % 2 === 0 ? 0.75 : 0.5}
              opacity={0.72}
            />
          ))}
          {/* Fine diagonal intaglio shadow cross-hatching on lower-right night hemisphere */}
          {Array.from({ length: 18 }, (_, i) => {
            const offset = i * 6.5;
            return (
              <line
                key={`h1-${i}`}
                x1={142 + offset}
                y1="176"
                x2={108 + offset}
                y2="282"
                stroke={palette.background}
                strokeWidth="0.7"
                opacity="0.72"
              />
            );
          })}
          {Array.from({ length: 14 }, (_, i) => {
            const offset = i * 7;
            return (
              <line
                key={`h2-${i}`}
                x1={164 + offset}
                y1="196"
                x2={212 + offset}
                y2="282"
                stroke={palette.primary}
                strokeWidth="0.45"
                opacity="0.34"
              />
            );
          })}
        </g>
        <circle cx="176" cy="222" r="54" fill="none" stroke={palette.primary} strokeWidth="1.25" />
      </g>

      {/* Front half of planetary rings */}
      <g transform="rotate(-22 176 222)" clipPath={`url(#${frontRingClipId})`}>
        {[128, 120, 112, 98, 90, 82].map((rx, idx) => (
          <ellipse
            key={idx}
            cx="176"
            cy="222"
            rx={rx}
            ry={rx * 0.25}
            fill="none"
            stroke={idx === 2 || idx === 3 ? palette.accent : palette.primary}
            strokeWidth={idx === 0 || idx === 4 ? 1.25 : 0.75}
            opacity={idx === 2 ? 0.55 : 0.92}
          />
        ))}
      </g>

      {/* Detailed cratered crescent moon in upper right */}
      <g>
        <circle cx="304" cy="98" r="38" fill="none" stroke={palette.accent} strokeWidth="0.45" strokeDasharray="1.5 3.5" opacity="0.55" />
        <path
          d="M 304 62 A 38 38 0 1 1 286 130 A 30 34 0 1 0 304 62 Z"
          fill={palette.primary}
          fillOpacity="0.88"
          stroke={palette.primary}
          strokeWidth="0.9"
        />
        <g clipPath={`url(#${moonClipId})`}>
          {/* Terminator fine engraving hachures */}
          {Array.from({ length: 14 }, (_, i) => (
            <line
              key={i}
              x1="286"
              y1={64 + i * 5}
              x2="306"
              y2={68 + i * 5}
              stroke={palette.background}
              strokeWidth="0.5"
              opacity="0.35"
            />
          ))}
          {/* Lunar craters with rim highlight and shadow crescent */}
          {ENGRAVING_CRATERS.map((c, idx) => (
            <g key={idx} transform={`rotate(${c.rot} ${c.cx} ${c.cy})`}>
              <ellipse
                cx={c.cx}
                cy={c.cy}
                rx={c.rx}
                ry={c.ry}
                fill={palette.accent}
                fillOpacity="0.35"
                stroke={palette.background}
                strokeWidth="0.7"
              />
              <ellipse
                cx={c.cx - 0.6}
                cy={c.cy + 0.4}
                rx={c.rx * 0.62}
                ry={c.ry * 0.58}
                fill={palette.background}
                fillOpacity="0.38"
              />
            </g>
          ))}
        </g>
      </g>
    </>
  );
};

// ---------------------------------------------------------------------------
// 6. MODERN CELESTIAL — Minimalist Geometric Ellipses & Rotating Outer Ring
// ---------------------------------------------------------------------------
const ModernCelestialSvg: React.FC<ArtworkSubProps> = ({ uid, palette, animate, transparentBg }) => {
  const gradId = `${uid}-mc-bg`;

  return (
    <>
      <defs>
        <radialGradient id={gradId} cx="50%" cy="50%" r="65%">
          <stop offset="0%" stopColor={palette.surface} stopOpacity="0.75" />
          <stop offset="70%" stopColor={palette.background} stopOpacity="0.98" />
          <stop offset="100%" stopColor="#040406" stopOpacity="1" />
        </radialGradient>
      </defs>

      {!transparentBg && <rect width="400" height="400" fill={`url(#${gradId})`} />}

      {/* Minimalist Swiss-grid crosshairs & corner calibration pips */}
      <g stroke={palette.accent} strokeWidth="0.55" opacity="0.42">
        <line x1="200" y1="24" x2="200" y2="376" strokeDasharray="2 6" />
        <line x1="24" y1="200" x2="376" y2="200" strokeDasharray="2 6" />
        <path d="M 32 32 L 42 32 M 32 32 L 32 42" fill="none" />
        <path d="M 368 32 L 358 32 M 368 32 L 368 42" fill="none" />
        <path d="M 32 368 L 42 368 M 32 368 L 32 358" fill="none" />
        <path d="M 368 368 L 358 368 M 368 368 L 368 358" fill="none" />
      </g>

      {/* Stationary intersecting minimalist geometric ellipses */}
      <g fill="none">
        <ellipse
          cx="200"
          cy="200"
          rx="142"
          ry="52"
          transform="rotate(-28 200 200)"
          stroke={palette.primary}
          strokeWidth="0.95"
          opacity="0.86"
        />
        <ellipse
          cx="200"
          cy="200"
          rx="142"
          ry="52"
          transform="rotate(28 200 200)"
          stroke={palette.primary}
          strokeWidth="0.85"
          opacity="0.68"
        />
        <ellipse
          cx="200"
          cy="200"
          rx="132"
          ry="40"
          transform="rotate(86 200 200)"
          stroke={palette.accent}
          strokeWidth="0.75"
          opacity="0.75"
        />
        <circle cx="200" cy="200" r="88" stroke={palette.accent} strokeWidth="0.55" opacity="0.45" />
        <circle cx="200" cy="200" r="32" stroke={palette.primary} strokeWidth="0.85" opacity="0.75" />
      </g>

      {/* Subtle orbital node markers along the elliptical intersections */}
      <g>
        {/* Node 1 on -28 deg ellipse */}
        <g transform="rotate(-28 200 200)">
          <circle cx="342" cy="200" r="5" fill={palette.background} stroke={palette.primary} strokeWidth="1.2" />
          <circle cx="342" cy="200" r="1.8" fill={palette.primary} />
          <circle cx="78" cy="176" r="3.5" fill={palette.primary} />
        </g>
        {/* Node 2 on +28 deg ellipse */}
        <g transform="rotate(28 200 200)">
          <circle cx="58" cy="200" r="5" fill={palette.background} stroke={palette.primary} strokeWidth="1.2" />
          <circle cx="316" cy="228" r="3" fill={palette.accent} />
        </g>
        {/* Node 3 on 86 deg ellipse */}
        <g transform="rotate(86 200 200)">
          <circle cx="68" cy="200" r="4" fill={palette.background} stroke={palette.accent} strokeWidth="1.1" />
          <circle cx="332" cy="200" r="2.5" fill={palette.primary} />
        </g>
        {/* Central core & precision inner node */}
        <circle cx="200" cy="200" r="13" fill="none" stroke={palette.accent} strokeWidth="0.6" />
        <circle cx="200" cy="200" r="5.5" fill={palette.primary} />
        <circle cx="232" cy="200" r="2.8" fill={palette.primary} />
      </g>

      {/* Outer orbital ring ONLY with clean CSS slow rotation */}
      <g
        className={animate ? 'motion-safe:animate-[spin_60s_linear_infinite]' : undefined}
        style={{ transformOrigin: '200px 200px' }}
      >
        <circle
          cx="200"
          cy="200"
          r="164"
          fill="none"
          stroke={palette.primary}
          strokeWidth="0.85"
          strokeDasharray="18 8 3 8"
          opacity="0.72"
        />
        <circle
          cx="200"
          cy="200"
          r="156"
          fill="none"
          stroke={palette.accent}
          strokeWidth="0.45"
          opacity="0.45"
        />
        {/* Cardinal ticks on rotating outer ring */}
        {[0, 90, 180, 270].map((deg) => {
          const [x1, y1] = polar(200, 200, 158, deg);
          const [x2, y2] = polar(200, 200, 170, deg);
          return (
            <line
              key={deg}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={palette.primary}
              strokeWidth="1"
              opacity="0.8"
            />
          );
        })}
        {/* Two opposing orbital satellite markers */}
        <circle cx="200" cy="36" r="4" fill={palette.background} stroke={palette.primary} strokeWidth="1.2" />
        <circle cx="200" cy="364" r="2.6" fill={palette.primary} />
      </g>
    </>
  );
};

// ---------------------------------------------------------------------------
// PUBLIC COMPONENT
// ---------------------------------------------------------------------------
export const CosmicTemplateArtwork: React.FC<CosmicTemplateArtworkProps> = ({
  templateId,
  className = 'w-full h-full',
  showGrain = true,
  animate = true,
  transparentBg = false,
}) => {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const template = getCosmicTemplateById(templateId);

  const palette: Palette = template?.palette ?? {
    background: '#080808',
    primary: '#E8E1CC',
    accent: '#8A867D',
    surface: '#202020',
  };

  if (templateId === 'celestial_swallows') {
    return (
      <div
        className={`relative overflow-hidden flex items-center justify-center ${className}`}
        style={{
          backgroundColor: transparentBg ? 'transparent' : palette.background,
        }}
        role="img"
        aria-label="CELESTIAL SWALLOWS woodcut emblem"
      >
        <img
          src="/templates/celestial-swallows.jpg"
          alt="Celestial Swallows woodcut emblem"
          draggable={false}
          className="w-full h-full object-cover select-none mix-blend-lighten"
          style={{
            maskImage: 'radial-gradient(circle at 50% 50%, black 48%, transparent 88%)',
            WebkitMaskImage: 'radial-gradient(circle at 50% 50%, black 48%, transparent 88%)',
          }}
        />
        {!transparentBg && (
          <svg
            viewBox="0 0 400 400"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            <g stroke={palette.accent} strokeWidth="0.7" opacity="0.45" fill="none">
              <path d="M 24 44 L 24 24 L 44 24" />
              <path d="M 356 24 L 376 24 L 376 44" />
              <path d="M 24 356 L 24 376 L 44 376" />
              <path d="M 356 376 L 376 376 L 376 356" />
            </g>
          </svg>
        )}
      </div>
    );
  }

  const renderArtwork = () => {
    switch (templateId) {
      case 'celestial_emblem':
        return (
          <CelestialEmblemSvg
            uid={uid}
            palette={palette}
            animate={animate}
            transparentBg={transparentBg}
          />
        );
      case 'ancient_cosmos':
        return (
          <AncientCosmosSvg
            uid={uid}
            palette={palette}
            animate={animate}
            transparentBg={transparentBg}
          />
        );
      case 'solar_ornament':
        return (
          <SolarOrnamentSvg
            uid={uid}
            palette={palette}
            animate={animate}
            transparentBg={transparentBg}
          />
        );
      case 'galactic_monochrome':
        return (
          <GalacticMonochromeSvg
            uid={uid}
            palette={palette}
            animate={animate}
            transparentBg={transparentBg}
          />
        );
      case 'cosmic_engraving':
        return (
          <CosmicEngravingSvg
            uid={uid}
            palette={palette}
            animate={animate}
            transparentBg={transparentBg}
          />
        );
      case 'modern_celestial':
        return (
          <ModernCelestialSvg
            uid={uid}
            palette={palette}
            animate={animate}
            transparentBg={transparentBg}
          />
        );
    }
  };

  return (
    <svg
      viewBox="0 0 400 400"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label={template ? `${template.name} astronomical engraving` : 'Cosmic template artwork'}
    >
      {renderArtwork()}

      {/* Fine white star-like grain speckles */}
      {showGrain && (
        <g fill={palette.primary} pointerEvents="none">
          {GRAIN_SPECKLES.map((speck, idx) => (
            <circle key={idx} cx={speck.x} cy={speck.y} r={speck.r} opacity={speck.o} />
          ))}
        </g>
      )}
    </svg>
  );
};
