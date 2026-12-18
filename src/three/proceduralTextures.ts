import * as THREE from 'three';

let cachedHullBump: THREE.CanvasTexture | null = null;
let cachedHullOverlay: THREE.CanvasTexture | null = null;
let cachedHullRoughness: THREE.CanvasTexture | null = null;
let cachedCarbonBump: THREE.CanvasTexture | null = null;
let cachedCarbonColor: THREE.CanvasTexture | null = null;
let cachedAerospaceDecal: THREE.CanvasTexture | null = null;
let cachedNozzleThermal: THREE.CanvasTexture | null = null;
let cachedCockpitHud: THREE.CanvasTexture | null = null;
let cachedPlumeTexture: THREE.CanvasTexture | null = null;
let cachedRockBump: THREE.CanvasTexture | null = null;
let cachedAsteroidColor: THREE.CanvasTexture | null = null;
let cachedAsteroidNormal: THREE.CanvasTexture | null = null;
let cachedAsteroidRoughness: THREE.CanvasTexture | null = null;
let cachedMetallicAsteroidColor: THREE.CanvasTexture | null = null;
let cachedMetallicAsteroidRoughness: THREE.CanvasTexture | null = null;
let cachedAncientAsteroidColor: THREE.CanvasTexture | null = null;
let cachedEnemyArmorColor: THREE.CanvasTexture | null = null;
let cachedEnemyArmorRoughness: THREE.CanvasTexture | null = null;
let cachedPlanetTexture: THREE.CanvasTexture | null = null;
let cachedPlanetNormal: THREE.CanvasTexture | null = null;
let cachedPlanetRoughness: THREE.CanvasTexture | null = null;
let cachedPlanetCloud: THREE.CanvasTexture | null = null;
let cachedSolarFlare: THREE.CanvasTexture | null = null;
let cachedGlowSprite: THREE.CanvasTexture | null = null;

// Deterministic PRNG so procedural aerospace & geological textures look identical across reloads
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2D(ix: number, iy: number, seed: number): number {
  let h = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function tileableValueNoise(u: number, v: number, period: number, seed: number): number {
  const x = u * period;
  const y = v * period;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = smoothstep(x - x0);
  const fy = smoothstep(y - y0);

  const ix0 = ((x0 % period) + period) % period;
  const iy0 = ((y0 % period) + period) % period;
  const ix1 = (ix0 + 1) % period;
  const iy1 = (iy0 + 1) % period;

  const n00 = hash2D(ix0, iy0, seed);
  const n10 = hash2D(ix1, iy0, seed);
  const n01 = hash2D(ix0, iy1, seed);
  const n11 = hash2D(ix1, iy1, seed);

  const nx0 = n00 + (n10 - n00) * fx;
  const nx1 = n01 + (n11 - n01) * fx;
  return nx0 + (nx1 - nx0) * fy;
}

function tileableFbm(u: number, v: number, basePeriod: number, octaves: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let period = basePeriod;
  for (let o = 0; o < octaves; o++) {
    sum += tileableValueNoise(u, v, period, seed + o * 97) * amp;
    norm += amp;
    amp *= 0.5;
    period *= 2;
  }
  return sum / norm;
}

function tileableRidged(u: number, v: number, basePeriod: number, octaves: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let period = basePeriod;
  for (let o = 0; o < octaves; o++) {
    const n = tileableValueNoise(u, v, period, seed + o * 131) * 2 - 1;
    const ridge = 1 - Math.abs(n);
    sum += ridge * ridge * amp;
    norm += amp;
    amp *= 0.5;
    period *= 2;
  }
  return sum / norm;
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor: boolean
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function drawRivet(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.fillStyle = '#22262e';
  ctx.beginPath();
  ctx.arc(x, y, r + 0.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#d4dae3';
  ctx.beginPath();
  ctx.arc(x - 0.3, y - 0.3, r * 0.72, 0, Math.PI * 2);
  ctx.fill();
}

export function getHullPanelTexture(): THREE.CanvasTexture {
  if (cachedHullBump) return cachedHullBump;
  const rand = mulberry32(1337);
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#848484';
  ctx.fillRect(0, 0, size, size);

  const panels = [
    [0, 0, 128, 128, '#8c8c8c'],
    [128, 0, 256, 128, '#7e7e7e'],
    [384, 0, 128, 128, '#888888'],
    [0, 128, 192, 128, '#808080'],
    [192, 128, 128, 128, '#8d8d8d'],
    [320, 128, 192, 128, '#7b7b7b'],
    [0, 256, 128, 128, '#8a8a8a'],
    [128, 256, 128, 128, '#7c7c7c'],
    [256, 256, 256, 128, '#858585'],
    [0, 384, 256, 128, '#7d7d7d'],
    [256, 384, 128, 128, '#8b8b8b'],
    [384, 384, 128, 128, '#818181'],
  ] as const;

  for (const [x, y, w, h, col] of panels) {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
  }

  // Directional brushed aerospace alloy micro-grain
  for (let i = 0; i < 950; i++) {
    const y = rand() * size;
    const x = rand() * size;
    const len = 24 + rand() * 96;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,0,0.055)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y);
    ctx.stroke();
  }

  // Fine surface scratches & micrometeoroid nicks
  for (let i = 0; i < 110; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const angle = (rand() - 0.5) * 0.45;
    const len = 10 + rand() * 34;
    ctx.strokeStyle = rand() > 0.35 ? 'rgba(20,20,20,0.22)' : 'rgba(240,240,240,0.14)';
    ctx.lineWidth = 0.8 + rand() * 0.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    ctx.stroke();
  }

  // Recessed panel seams with subtle machined bevel highlights
  ctx.lineWidth = 3;
  for (const [x, y, w, h] of panels) {
    ctx.strokeStyle = '#2d2d2d';
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
    ctx.lineWidth = 3;
  }

  // Recessed service access hatches
  const hatches = [
    [164, 36, 76, 54],
    [356, 162, 88, 58],
    [42, 294, 58, 52],
    [292, 412, 64, 64],
  ] as const;
  for (const [hx, hy, hw, hh] of hatches) {
    ctx.fillStyle = '#757575';
    ctx.fillRect(hx, hy, hw, hh);
    ctx.strokeStyle = '#262626';
    ctx.lineWidth = 2;
    ctx.strokeRect(hx, hy, hw, hh);
    ctx.fillStyle = '#3d3d3d';
    ctx.fillRect(hx + hw * 0.35, hy + 4, hw * 0.3, 5);
  }

  // Countersunk perimeter rivets along major panel seams
  for (const [x, y, w, h] of panels) {
    for (let rx = x + 12; rx <= x + w - 12; rx += 24) {
      drawRivet(ctx, rx, y + 7, 1.8);
      drawRivet(ctx, rx, y + h - 7, 1.8);
    }
    for (let ry = y + 20; ry <= y + h - 20; ry += 24) {
      drawRivet(ctx, x + 7, ry, 1.8);
      drawRivet(ctx, x + w - 7, ry, 1.8);
    }
  }

  cachedHullBump = configureTexture(canvas, 2, 2, false);
  return cachedHullBump;
}

export function getHullOverlayTexture(): THREE.CanvasTexture {
  if (cachedHullOverlay) return cachedHullOverlay;
  const rand = mulberry32(4242);
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Neutral bright base preserves user-chosen RocketConfig color accurately
  ctx.fillStyle = '#f6f8fb';
  ctx.fillRect(0, 0, size, size);

  const panels = [
    [0, 0, 128, 128, '#ffffff'],
    [128, 0, 256, 128, '#eef2f6'],
    [384, 0, 128, 128, '#f8fafc'],
    [0, 128, 192, 128, '#f1f5f9'],
    [192, 128, 128, 128, '#ffffff'],
    [320, 128, 192, 128, '#e8eef5'],
    [0, 256, 128, 128, '#f8fafc'],
    [128, 256, 128, 128, '#edf2f7'],
    [256, 256, 256, 128, '#f4f7fb'],
    [0, 384, 256, 128, '#eff4f9'],
    [256, 384, 128, 128, '#ffffff'],
    [384, 384, 128, 128, '#edf2f7'],
  ] as const;

  for (const [x, y, w, h, col] of panels) {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);

    // Subtle ambient occlusion along panel boundaries
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.24)';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  }

  // Subtle aerospace micro-wear & atmospheric re-entry streaks
  for (let i = 0; i < 460; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 14 + rand() * 58;
    ctx.strokeStyle = rand() > 0.35 ? 'rgba(30, 41, 59, 0.06)' : 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (rand() - 0.5) * 1.6);
    ctx.stroke();
  }

  // Faint grime smudges around service hatches
  for (let i = 0; i < 18; i++) {
    const gx = rand() * size;
    const gy = rand() * size;
    const gr = 12 + rand() * 26;
    const grad = ctx.createRadialGradient(gx, gy, 1, gx, gy, gr);
    grad.addColorStop(0, 'rgba(30, 41, 59, 0.08)');
    grad.addColorStop(1, 'rgba(30, 41, 59, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fill();
  }

  cachedHullOverlay = configureTexture(canvas, 2, 2, true);
  return cachedHullOverlay;
}

export function getHullRoughnessTexture(): THREE.CanvasTexture {
  if (cachedHullRoughness) return cachedHullRoughness;
  const rand = mulberry32(7777);
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#c8c8c8';
  ctx.fillRect(0, 0, size, size);

  // Subtle satin/semi-gloss variance per plate
  for (let y = 0; y < size; y += 128) {
    for (let x = 0; x < size; x += 128) {
      const shade = Math.floor(178 + rand() * 52);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(x, y, 128, 128);
    }
  }

  // Brushed roughness streaks and edge polish scratches
  for (let i = 0; i < 780; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 18 + rand() * 70;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(55,55,55,0.15)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (rand() - 0.5) * 1.5);
    ctx.stroke();
  }

  // Matte dust/soot inside panel seams
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  for (let i = 0; i <= size; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  cachedHullRoughness = configureTexture(canvas, 2, 2, false);
  return cachedHullRoughness;
}

export function getEnemyArmorTexture(): THREE.CanvasTexture {
  if (cachedEnemyArmorColor) return cachedEnemyArmorColor;
  const rand = mulberry32(6401);
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Neutral dark gunmetal/slate modulation so material tint colors shine accurately
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, size, size);

  const plates = [
    [0, 0, 192, 128, '#dde5ef'],
    [192, 0, 160, 128, '#b8c3d1'],
    [352, 0, 160, 128, '#cfd8e3'],
    [0, 128, 128, 192, '#b5c0cf'],
    [128, 128, 256, 192, '#e2e8f0'],
    [384, 128, 128, 192, '#c3cddb'],
    [0, 320, 256, 192, '#cfd8e3'],
    [256, 320, 128, 192, '#b0bccb'],
    [384, 320, 128, 192, '#dce3ec'],
  ] as const;

  for (const [x, y, w, h, col] of plates) {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
  }

  // Subtle amber-orange tactical stripe & hazard accent strip
  ctx.fillStyle = 'rgba(245, 158, 11, 0.35)';
  ctx.fillRect(16, 110, 160, 8);
  ctx.fillRect(280, 304, 180, 6);

  // Scratches, carbon scoring & micro-chipped armor edges
  for (let i = 0; i < 360; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 10 + rand() * 44;
    const ang = (rand() - 0.5) * 0.6;
    ctx.strokeStyle = rand() > 0.4 ? 'rgba(15, 23, 42, 0.22)' : 'rgba(248, 250, 252, 0.24)';
    ctx.lineWidth = 0.8 + rand() * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  // Rivets on corners
  for (const [x, y, w, h] of plates) {
    for (const rx of [x + 10, x + w - 10]) {
      for (const ry of [y + 10, y + h - 10]) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.6)';
        ctx.beginPath();
        ctx.arc(rx, ry, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  cachedEnemyArmorColor = configureTexture(canvas, 1, 1, true);
  return cachedEnemyArmorColor;
}

export function getEnemyArmorRoughnessTexture(): THREE.CanvasTexture {
  if (cachedEnemyArmorRoughness) return cachedEnemyArmorRoughness;
  const rand = mulberry32(6409);
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#686868';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 128) {
    for (let x = 0; x < size; x += 128) {
      const s = Math.floor(82 + rand() * 64);
      ctx.fillStyle = `rgb(${s},${s},${s})`;
      ctx.fillRect(x, y, 128, 128);
    }
  }

  // Bright bare-metal scratches (low roughness = dark pixel)
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 12 + rand() * 52;
    ctx.strokeStyle = rand() > 0.35 ? 'rgba(30,30,30,0.45)' : 'rgba(210,210,210,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (rand() - 0.5) * 3);
    ctx.stroke();
  }

  cachedEnemyArmorRoughness = configureTexture(canvas, 1, 1, false);
  return cachedEnemyArmorRoughness;
}

export function getCarbonTexture(): THREE.CanvasTexture {
  if (cachedCarbonBump) return cachedCarbonBump;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#404040';
  ctx.fillRect(0, 0, size, size);

  const cell = 8;
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const ix = (x / cell) | 0;
      const iy = (y / cell) | 0;
      const phase = (ix + iy) % 4;
      const bright = phase < 2;
      ctx.fillStyle = bright ? '#b8b8b8' : '#2d2d2d';
      ctx.fillRect(x, y, cell - 1, cell - 1);
      ctx.fillStyle = bright ? '#787878' : '#4a4a4a';
      ctx.fillRect(x + 1, y + 1, cell - 3, cell - 3);
    }
  }

  cachedCarbonBump = configureTexture(canvas, 8, 8, false);
  return cachedCarbonBump;
}

export function getCarbonColorTexture(): THREE.CanvasTexture {
  if (cachedCarbonColor) return cachedCarbonColor;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#242933';
  ctx.fillRect(0, 0, size, size);

  const cell = 8;
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const ix = (x / cell) | 0;
      const iy = (y / cell) | 0;
      const phase = (ix + iy) % 4;
      ctx.fillStyle = phase < 2 ? '#c9d1dc' : '#7b8494';
      ctx.fillRect(x, y, cell - 1, cell - 1);
    }
  }

  cachedCarbonColor = configureTexture(canvas, 8, 8, true);
  return cachedCarbonColor;
}

export function getAerospaceDecalTexture(): THREE.CanvasTexture {
  if (cachedAerospaceDecal) return cachedAerospaceDecal;
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, w, h);

  // Diagonal hazard chevron stripe across top band
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, 58);
  ctx.clip();
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 0, w, 58);
  ctx.fillStyle = '#0f172a';
  for (let x = -64; x < w + 64; x += 42) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 22, 0);
    ctx.lineTo(x - 10, 58);
    ctx.lineTo(x - 32, 58);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Crisp aerospace warning & maintenance stencils
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 26px monospace';
  ctx.fillText('CAUTION // HIGH TEMP EXHAUST', 24, 108);

  ctx.fillStyle = '#ef4444';
  ctx.fillRect(24, 134, 142, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 21px monospace';
  ctx.fillText('NO STEP', 48, 159);

  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 3;
  ctx.strokeRect(184, 134, 148, 34);
  ctx.fillStyle = '#fca5a5';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('RCS PORT', 208, 158);

  // Alignment crosshair & section code
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(440, 148, 22, 0, Math.PI * 2);
  ctx.moveTo(410, 148);
  ctx.lineTo(470, 148);
  ctx.moveTo(440, 118);
  ctx.lineTo(440, 178);
  ctx.stroke();

  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('SEC-04 // AERO-FRAME // 74.2 kPa', 24, 214);

  // Subtle stencil edge wear & micro-scratches
  const rand = mulberry32(9001);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
  for (let i = 0; i < 180; i++) {
    ctx.fillRect(rand() * w, rand() * h, 2 + rand() * 5, 1 + rand() * 2);
  }

  cachedAerospaceDecal = configureTexture(canvas, 1, 1, true);
  return cachedAerospaceDecal;
}

export function getNozzleThermalTexture(): THREE.CanvasTexture {
  if (cachedNozzleThermal) return cachedNozzleThermal;
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#334155');
  grad.addColorStop(0.45, '#475569');
  grad.addColorStop(0.75, '#3b4d6b');
  grad.addColorStop(0.92, '#78563a');
  grad.addColorStop(1, '#27272a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  for (let x = 0; x < w; x += 8) {
    ctx.fillStyle = x % 16 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.28)';
    ctx.fillRect(x, 0, 3, h);
  }

  for (const y of [48, 128, 204]) {
    ctx.fillStyle = 'rgba(15,23,42,0.55)';
    ctx.fillRect(0, y, w, 3);
    ctx.fillStyle = 'rgba(226,232,240,0.18)';
    ctx.fillRect(0, y + 3, w, 1);
  }

  cachedNozzleThermal = configureTexture(canvas, 1, 1, true);
  return cachedNozzleThermal;
}

export function getCockpitHudTexture(): THREE.CanvasTexture {
  if (cachedCockpitHud) return cachedCockpitHud;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;

  ctx.beginPath();
  ctx.arc(128, 128, 72, -0.4, Math.PI + 0.4);
  ctx.stroke();

  for (let y = 64; y <= 192; y += 24) {
    const w = y === 128 ? 52 : 28;
    ctx.beginPath();
    ctx.moveTo(128 - w, y);
    ctx.lineTo(128 - 14, y);
    ctx.moveTo(128 + 14, y);
    ctx.lineTo(128 + w, y);
    ctx.stroke();
  }

  ctx.strokeStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(128, 128, 6, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#38bdf8';
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(20, 64 + i * 22, 16 + (i % 3) * 6, 8);
    ctx.fillRect(216 - (i % 2) * 8, 64 + i * 22, 18 + (i % 2) * 8, 8);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedCockpitHud = tex;
  return cachedCockpitHud;
}

export function getPlumeTexture(): THREE.CanvasTexture {
  if (cachedPlumeTexture) return cachedPlumeTexture;
  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  const vert = ctx.createLinearGradient(0, h, 0, 0);
  vert.addColorStop(0, 'rgba(255,255,255,1)');
  vert.addColorStop(0.22, 'rgba(255,255,255,0.92)');
  vert.addColorStop(0.55, 'rgba(255,255,255,0.52)');
  vert.addColorStop(0.85, 'rgba(255,255,255,0.16)');
  vert.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = vert;
  ctx.fillRect(0, 0, w, h);

  ctx.globalCompositeOperation = 'lighter';
  for (const [cy, ry, alpha] of [
    [h - 42, 18, 0.72],
    [h - 104, 16, 0.45],
    [h - 164, 14, 0.25],
  ] as const) {
    const g = ctx.createRadialGradient(w / 2, cy, 2, w / 2, cy, ry * 2.2);
    g.addColorStop(0, `rgba(255,255,255,${alpha})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, cy - ry * 2, w, ry * 4);
  }
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedPlumeTexture = tex;
  return cachedPlumeTexture;
}

interface GeologicalField {
  size: number;
  height: Float32Array;
  cracks: Float32Array;
  craters: Float32Array;
  rims: Float32Array;
  mineral: Float32Array;
  ore: Float32Array;
}

let cachedRockField: GeologicalField | null = null;

function getGeologicalField(): GeologicalField {
  if (cachedRockField) return cachedRockField;

  const size = 256;
  const total = size * size;
  const height = new Float32Array(total);
  const cracks = new Float32Array(total);
  const craters = new Float32Array(total);
  const rims = new Float32Array(total);
  const mineral = new Float32Array(total);
  const ore = new Float32Array(total);

  const rand = mulberry32(5512);
  const craterList: Array<{ u: number; v: number; r: number; depth: number }> = [];
  for (let i = 0; i < 34; i++) {
    craterList.push({
      u: rand(),
      v: rand(),
      r: 0.032 + Math.pow(rand(), 1.7) * 0.11,
      depth: 0.16 + rand() * 0.28,
    });
  }

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = y * size + x;

      const macro = tileableFbm(u, v, 4, 4, 101);
      const grain = tileableFbm(u, v, 16, 3, 211);
      const ridge = tileableRidged(u, v, 6, 3, 307);
      const fissure = Math.pow(tileableRidged(u, v, 5, 3, 419), 3.4);
      const minNoise = tileableFbm(u, v, 5, 3, 523);
      const oreVein = Math.pow(tileableRidged(u, v, 4, 3, 617), 4.2);

      let craterAccum = 0;
      let rimAccum = 0;
      for (let c = 0; c < craterList.length; c++) {
        const cr = craterList[c];
        let du = Math.abs(u - cr.u);
        let dv = Math.abs(v - cr.v);
        if (du > 0.5) du = 1 - du;
        if (dv > 0.5) dv = 1 - dv;
        const dist = Math.sqrt(du * du + dv * dv) / cr.r;
        if (dist < 1.35) {
          if (dist < 0.78) {
            const bowl = 1 - (dist / 0.78) * (dist / 0.78);
            craterAccum += bowl * cr.depth;
          } else {
            const rimT = 1 - Math.abs(dist - 0.94) / 0.26;
            if (rimT > 0) rimAccum += rimT * rimT * cr.depth * 0.55;
          }
        }
      }

      const h = clamp01(0.48 + (macro - 0.5) * 0.42 + (grain - 0.5) * 0.16 + (ridge - 0.4) * 0.18 - fissure * 0.34 - craterAccum + rimAccum);
      height[idx] = h;
      cracks[idx] = clamp01(fissure * 1.45);
      craters[idx] = clamp01(craterAccum * 2.2);
      rims[idx] = clamp01(rimAccum * 3.0);
      mineral[idx] = minNoise;
      ore[idx] = clamp01(oreVein * 2.1);
    }
  }

  cachedRockField = { size, height, cracks, craters, rims, mineral, ore };
  return cachedRockField;
}

function buildNormalCanvasFromHeight(size: number, height: Float32Array, strength: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;

      const hL = height[y * size + xm];
      const hR = height[y * size + xp];
      const hU = height[ym * size + x];
      const hD = height[yp * size + x];

      const dx = (hL - hR) * strength;
      const dy = (hU - hD) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);

      const off = (y * size + x) * 4;
      d[off] = Math.round((dx * invLen * 0.5 + 0.5) * 255);
      d[off + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
      d[off + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      d[off + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

export function getAsteroidColorTexture(): THREE.CanvasTexture {
  if (cachedAsteroidColor) return cachedAsteroidColor;
  const field = getGeologicalField();
  const { size, height, cracks, craters, rims, mineral } = field;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  for (let i = 0; i < size * size; i++) {
    const h = height[i];
    const crack = cracks[i];
    const cr = craters[i];
    const rim = rims[i];
    const min = mineral[i];

    // Dark basalt grey stone blended with warm brownish-ochre mineral deposits
    const brownMix = clamp01((min - 0.42) * 2.2);
    let r = 64 + h * 48 + brownMix * 36;
    let g = 65 + h * 45 + brownMix * 18;
    let b = 69 + h * 40 - brownMix * 4;

    // Impact scars / brighter chipped rock on crater rims
    r += rim * 34;
    g += rim * 31;
    b += rim * 28;

    // Dusty dark regolith in crater floors & fracture cracks
    const dust = clamp01(crack * 0.85 + cr * 0.55);
    r = r * (1 - dust) + 34 * dust;
    g = g * (1 - dust) + 32 * dust;
    b = b * (1 - dust) + 31 * dust;

    const off = i * 4;
    d[off] = Math.max(0, Math.min(255, Math.round(r)));
    d[off + 1] = Math.max(0, Math.min(255, Math.round(g)));
    d[off + 2] = Math.max(0, Math.min(255, Math.round(b)));
    d[off + 3] = 255;
  }

  ctx.putImageData(img, 0, 0);
  cachedAsteroidColor = configureTexture(canvas, 2, 2, true);
  return cachedAsteroidColor;
}

export function getAsteroidNormalTexture(): THREE.CanvasTexture {
  if (cachedAsteroidNormal) return cachedAsteroidNormal;
  const field = getGeologicalField();
  const canvas = buildNormalCanvasFromHeight(field.size, field.height, 4.6);
  cachedAsteroidNormal = configureTexture(canvas, 2, 2, false);
  return cachedAsteroidNormal;
}

export function getAsteroidRoughnessTexture(): THREE.CanvasTexture {
  if (cachedAsteroidRoughness) return cachedAsteroidRoughness;
  const field = getGeologicalField();
  const { size, height, cracks, craters, mineral } = field;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  for (let i = 0; i < size * size; i++) {
    // High roughness in dusty cracks & craters, slightly lower on cleaved stone faces
    const rough = clamp01(0.78 + cracks[i] * 0.2 + craters[i] * 0.14 - (height[i] - 0.5) * 0.16 - (mineral[i] > 0.7 ? 0.12 : 0));
    const v = Math.round(rough * 255);
    const off = i * 4;
    d[off] = v;
    d[off + 1] = v;
    d[off + 2] = v;
    d[off + 3] = 255;
  }

  ctx.putImageData(img, 0, 0);
  cachedAsteroidRoughness = configureTexture(canvas, 2, 2, false);
  return cachedAsteroidRoughness;
}

export function getMetallicAsteroidColorTexture(): THREE.CanvasTexture {
  if (cachedMetallicAsteroidColor) return cachedMetallicAsteroidColor;
  const field = getGeologicalField();
  const { size, height, cracks, rims, ore, mineral } = field;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  for (let i = 0; i < size * size; i++) {
    const h = height[i];
    const vein = ore[i];
    const crack = cracks[i];
    const copperTint = mineral[i] > 0.55 ? 1 : 0;

    // Dark charcoal iron-nickel rock matrix
    let r = 46 + h * 36;
    let g = 50 + h * 38;
    let b = 58 + h * 42;

    // Gleaming silver-cobalt or oxidized copper-amber metallic ore veins
    const oreR = copperTint ? 186 : 158;
    const oreG = copperTint ? 122 : 172;
    const oreB = copperTint ? 68 : 196;

    r = r * (1 - vein) + oreR * vein + rims[i] * 22;
    g = g * (1 - vein) + oreG * vein + rims[i] * 22;
    b = b * (1 - vein) + oreB * vein + rims[i] * 24;

    r *= 1 - crack * 0.45;
    g *= 1 - crack * 0.45;
    b *= 1 - crack * 0.45;

    const off = i * 4;
    d[off] = Math.max(0, Math.min(255, Math.round(r)));
    d[off + 1] = Math.max(0, Math.min(255, Math.round(g)));
    d[off + 2] = Math.max(0, Math.min(255, Math.round(b)));
    d[off + 3] = 255;
  }

  ctx.putImageData(img, 0, 0);
  cachedMetallicAsteroidColor = configureTexture(canvas, 2, 2, true);
  return cachedMetallicAsteroidColor;
}

export function getMetallicAsteroidRoughnessTexture(): THREE.CanvasTexture {
  if (cachedMetallicAsteroidRoughness) return cachedMetallicAsteroidRoughness;
  const field = getGeologicalField();
  const { size, cracks, ore } = field;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  for (let i = 0; i < size * size; i++) {
    // Low roughness along exposed ore veins (0.24), rougher stone matrix (0.72)
    const rough = clamp01(0.72 - ore[i] * 0.48 + cracks[i] * 0.22);
    const v = Math.round(rough * 255);
    const off = i * 4;
    d[off] = v;
    d[off + 1] = v;
    d[off + 2] = v;
    d[off + 3] = 255;
  }

  ctx.putImageData(img, 0, 0);
  cachedMetallicAsteroidRoughness = configureTexture(canvas, 2, 2, false);
  return cachedMetallicAsteroidRoughness;
}

export function getAncientAsteroidColorTexture(): THREE.CanvasTexture {
  if (cachedAncientAsteroidColor) return cachedAncientAsteroidColor;
  const field = getGeologicalField();
  const { size, height, cracks, craters, rims, mineral } = field;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  for (let i = 0; i < size * size; i++) {
    const h = height[i];
    const crack = cracks[i];
    const min = mineral[i];

    // Weathered deep slate-obsidian with subtle dusty mineral & cold teal-iron patina
    let r = 46 + h * 38 + min * 18;
    let g = 50 + h * 40 + (1 - min) * 12;
    let b = 56 + h * 44 + (1 - min) * 16;

    r += rims[i] * 26;
    g += rims[i] * 24;
    b += rims[i] * 22;

    // Rusty-amber dusty sediment inside ancient craters and fissures
    const sediment = clamp01(crack * 0.75 + craters[i] * 0.6);
    r = r * (1 - sediment) + 64 * sediment;
    g = g * (1 - sediment) + 50 * sediment;
    b = b * (1 - sediment) + 42 * sediment;

    const off = i * 4;
    d[off] = Math.max(0, Math.min(255, Math.round(r)));
    d[off + 1] = Math.max(0, Math.min(255, Math.round(g)));
    d[off + 2] = Math.max(0, Math.min(255, Math.round(b)));
    d[off + 3] = 255;
  }

  ctx.putImageData(img, 0, 0);
  cachedAncientAsteroidColor = configureTexture(canvas, 2, 2, true);
  return cachedAncientAsteroidColor;
}

export function getAsteroidTexture(): THREE.CanvasTexture {
  if (cachedRockBump) return cachedRockBump;
  const field = getGeologicalField();
  const { size, height } = field;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  for (let i = 0; i < size * size; i++) {
    const v = Math.round(height[i] * 255);
    const off = i * 4;
    d[off] = v;
    d[off + 1] = v;
    d[off + 2] = v;
    d[off + 3] = 255;
  }

  ctx.putImageData(img, 0, 0);
  cachedRockBump = configureTexture(canvas, 2, 2, false);
  return cachedRockBump;
}

let cachedPlanetHeight: { w: number; h: number; data: Float32Array } | null = null;

function getPlanetHeightField(): { w: number; h: number; data: Float32Array } {
  if (cachedPlanetHeight) return cachedPlanetHeight;
  const w = 512;
  const h = 256;
  const data = new Float32Array(w * h);

  const rand = mulberry32(8192);
  const craters: Array<{ u: number; v: number; r: number; depth: number }> = [];
  for (let i = 0; i < 65; i++) {
    craters.push({
      u: rand(),
      v: 0.1 + rand() * 0.8,
      r: 0.015 + Math.pow(rand(), 2.0) * 0.075,
      depth: 0.14 + rand() * 0.25,
    });
  }

  for (let y = 0; y < h; y++) {
    const v = y / h;
    const latScale = Math.max(0.25, Math.sin(v * Math.PI));
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const idx = y * w + x;

      const continent = tileableFbm(u, v, 3, 4, 701);
      const detail = tileableFbm(u, v, 14, 3, 733);
      const canyon = Math.pow(tileableRidged(u, v, 5, 3, 773), 3.6);

      let craterMod = 0;
      for (let c = 0; c < craters.length; c++) {
        const cr = craters[c];
        let du = Math.abs(u - cr.u);
        if (du > 0.5) du = 1 - du;
        du *= latScale;
        const dv = v - cr.v;
        const dist = Math.sqrt(du * du + dv * dv) / cr.r;
        if (dist < 1.35) {
          if (dist < 0.78) {
            const bowl = 1 - (dist / 0.78) * (dist / 0.78);
            craterMod -= bowl * cr.depth;
          } else {
            const rimT = 1 - Math.abs(dist - 0.94) / 0.25;
            if (rimT > 0) craterMod += rimT * rimT * cr.depth * 0.65;
          }
        }
      }

      data[idx] = clamp01(0.46 + (continent - 0.5) * 0.55 + (detail - 0.5) * 0.18 - canyon * 0.22 + craterMod);
    }
  }

  cachedPlanetHeight = { w, h, data };
  return cachedPlanetHeight;
}

export function getPlanetTexture(): THREE.CanvasTexture {
  if (cachedPlanetTexture) return cachedPlanetTexture;
  const { w, h, data } = getPlanetHeightField();
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const d = img.data;

  for (let y = 0; y < h; y++) {
    const v = y / h;
    const polar = Math.pow(Math.abs(v - 0.5) * 2, 3.2);
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const idx = y * w + x;
      const elev = data[idx];
      const dustWisp = tileableFbm(u + 0.13, v * 1.8, 4, 3, 881);

      // Deep indigo-cobalt mare basins -> slate highlands -> warm dusty mineral ridges
      let r: number;
      let g: number;
      let b: number;
      if (elev < 0.4) {
        const t = elev / 0.4;
        r = 14 + t * 24;
        g = 24 + t * 34;
        b = 46 + t * 44;
      } else if (elev < 0.66) {
        const t = (elev - 0.4) / 0.26;
        r = 38 + t * 46;
        g = 58 + t * 42;
        b = 90 + t * 26;
      } else {
        const t = (elev - 0.66) / 0.34;
        r = 84 + t * 58;
        g = 100 + t * 38;
        b = 116 + t * 22;
      }

      // Thin atmospheric teal/amber dust haze bands
      const haze = clamp01((dustWisp - 0.52) * 1.7) * 0.24;
      r = r * (1 - haze) + 125 * haze;
      g = g * (1 - haze) + 165 * haze;
      b = b * (1 - haze) + 195 * haze;

      // Subtle polar ice / frost cap
      r = r * (1 - polar * 0.45) + 185 * (polar * 0.45);
      g = g * (1 - polar * 0.45) + 205 * (polar * 0.45);
      b = b * (1 - polar * 0.45) + 225 * (polar * 0.45);

      const off = idx * 4;
      d[off] = Math.max(0, Math.min(255, Math.round(r)));
      d[off + 1] = Math.max(0, Math.min(255, Math.round(g)));
      d[off + 2] = Math.max(0, Math.min(255, Math.round(b)));
      d[off + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  cachedPlanetTexture = tex;
  return cachedPlanetTexture;
}

export function getPlanetNormalTexture(): THREE.CanvasTexture {
  if (cachedPlanetNormal) return cachedPlanetNormal;
  const { w, h, data } = getPlanetHeightField();
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const d = img.data;
  const strength = 4.2;

  for (let y = 0; y < h; y++) {
    const ym = Math.max(0, y - 1);
    const yp = Math.min(h - 1, y + 1);
    for (let x = 0; x < w; x++) {
      const xm = (x - 1 + w) % w;
      const xp = (x + 1) % w;

      const dx = (data[y * w + xm] - data[y * w + xp]) * strength;
      const dy = (data[ym * w + x] - data[yp * w + x]) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);

      const off = (y * w + x) * 4;
      d[off] = Math.round((dx * invLen * 0.5 + 0.5) * 255);
      d[off + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
      d[off + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      d[off + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  cachedPlanetNormal = tex;
  return cachedPlanetNormal;
}

export function getPlanetRoughnessTexture(): THREE.CanvasTexture {
  if (cachedPlanetRoughness) return cachedPlanetRoughness;
  const { w, h, data } = getPlanetHeightField();
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const d = img.data;

  for (let i = 0; i < w * h; i++) {
    // Basins slightly smoother, rocky highlands & crater rims matte
    const rough = clamp01(0.58 + data[i] * 0.36);
    const v = Math.round(rough * 255);
    const off = i * 4;
    d[off] = v;
    d[off + 1] = v;
    d[off + 2] = v;
    d[off + 3] = 255;
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  cachedPlanetRoughness = tex;
  return cachedPlanetRoughness;
}

export function getPlanetCloudTexture(): THREE.CanvasTexture {
  if (cachedPlanetCloud) return cachedPlanetCloud;
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const d = img.data;

  for (let y = 0; y < h; y++) {
    const v = y / h;
    // Polar taper so swirling bands stay natural near poles
    const latEnv = Math.pow(Math.sin(v * Math.PI), 0.45);
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const warp = tileableFbm(u * 1.0, v * 1.4, 3, 3, 919);
      const bands = tileableFbm((u + warp * 0.14) % 1, v * 2.2, 4, 4, 941);
      const wisps = tileableRidged((u + warp * 0.08) % 1, v * 1.8, 5, 3, 977);
      const density = clamp01(((bands * 0.7 + wisps * 0.3) - 0.44) * 2.35) * latEnv;

      const off = (y * w + x) * 4;
      d[off] = 248;
      d[off + 1] = 244;
      d[off + 2] = 236;
      d[off + 3] = Math.round(density * 215);
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  cachedPlanetCloud = tex;
  return cachedPlanetCloud;
}

export function getSolarFlareTexture(): THREE.CanvasTexture {
  if (cachedSolarFlare) return cachedSolarFlare;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const cx = size * 0.5;
  const cy = size * 0.5;

  // Soft outer corona & golden-amber halo
  const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, size * 0.5);
  halo.addColorStop(0, 'rgba(255, 248, 225, 1)');
  halo.addColorStop(0.14, 'rgba(255, 224, 160, 0.88)');
  halo.addColorStop(0.34, 'rgba(233, 155, 50, 0.36)');
  halo.addColorStop(0.65, 'rgba(233, 155, 50, 0.08)');
  halo.addColorStop(1, 'rgba(233, 155, 50, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);

  // Subtle anisotropic solar diffraction rays
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalCompositeOperation = 'lighter';
  const rayAngles = [0, Math.PI * 0.5, Math.PI * 0.25, -Math.PI * 0.25, 0.42, -0.68];
  for (let i = 0; i < rayAngles.length; i++) {
    ctx.save();
    ctx.rotate(rayAngles[i]);
    const len = i < 2 ? size * 0.48 : size * 0.34;
    const thickness = i < 2 ? 4.5 : 2.5;
    const rayGrad = ctx.createLinearGradient(-len, 0, len, 0);
    rayGrad.addColorStop(0, 'rgba(233, 155, 50, 0)');
    rayGrad.addColorStop(0.38, 'rgba(255, 224, 160, 0.14)');
    rayGrad.addColorStop(0.5, 'rgba(255, 244, 214, 0.32)');
    rayGrad.addColorStop(0.62, 'rgba(255, 224, 160, 0.14)');
    rayGrad.addColorStop(1, 'rgba(233, 155, 50, 0)');
    ctx.fillStyle = rayGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, len, thickness, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedSolarFlare = tex;
  return cachedSolarFlare;
}

export function getGlowSpriteTexture(): THREE.CanvasTexture {
  if (cachedGlowSprite) return cachedGlowSprite;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.62)');
  grad.addColorStop(0.65, 'rgba(255, 255, 255, 0.14)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedGlowSprite = tex;
  return cachedGlowSprite;
}

/**
 * Generates a lightweight zero-network procedural PMREM environment render target for
 * crisp metallic, chrome, and clearcoat cockpit canopy reflections.
 * Caller owns disposal of the returned WebGLRenderTarget.
 */
export function createStudioSpaceEnvMap(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#070d1e');

  const panelGeo = new THREE.PlaneGeometry(1, 1);
  const topMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#e0f2fe').multiplyScalar(2.6), side: THREE.DoubleSide });
  const sideCyanMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#38bdf8').multiplyScalar(2.0), side: THREE.DoubleSide });
  const rimPurpleMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#a855f7').multiplyScalar(1.6), side: THREE.DoubleSide });
  const warmMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fef3c7').multiplyScalar(1.3), side: THREE.DoubleSide });

  const topStrip = new THREE.Mesh(panelGeo, topMat);
  topStrip.position.set(0, 8, 2);
  topStrip.rotation.x = Math.PI / 2;
  topStrip.scale.set(18, 6, 1);

  const keyPanel = new THREE.Mesh(panelGeo, sideCyanMat);
  keyPanel.position.set(8, 3, 6);
  keyPanel.lookAt(0, 0, 0);
  keyPanel.scale.set(10, 8, 1);

  const rimPanel = new THREE.Mesh(panelGeo, rimPurpleMat);
  rimPanel.position.set(-8, -1, -6);
  rimPanel.lookAt(0, 0, 0);
  rimPanel.scale.set(12, 6, 1);

  const floorBounce = new THREE.Mesh(panelGeo, warmMat);
  floorBounce.position.set(0, -8, 0);
  floorBounce.rotation.x = -Math.PI / 2;
  floorBounce.scale.set(14, 14, 1);

  envScene.add(topStrip, keyPanel, rimPanel, floorBounce);
  const renderTarget = pmrem.fromScene(envScene, 0.04);

  panelGeo.dispose();
  topMat.dispose();
  sideCyanMat.dispose();
  rimPurpleMat.dispose();
  warmMat.dispose();
  pmrem.dispose();

  return renderTarget;
}

export function disposeProceduralTextures(): void {
  const list = [
    cachedHullBump,
    cachedHullOverlay,
    cachedHullRoughness,
    cachedCarbonBump,
    cachedCarbonColor,
    cachedAerospaceDecal,
    cachedNozzleThermal,
    cachedCockpitHud,
    cachedPlumeTexture,
    cachedRockBump,
    cachedAsteroidColor,
    cachedAsteroidNormal,
    cachedAsteroidRoughness,
    cachedMetallicAsteroidColor,
    cachedMetallicAsteroidRoughness,
    cachedAncientAsteroidColor,
    cachedEnemyArmorColor,
    cachedEnemyArmorRoughness,
    cachedPlanetTexture,
    cachedPlanetNormal,
    cachedPlanetRoughness,
    cachedPlanetCloud,
    cachedSolarFlare,
    cachedGlowSprite,
  ];
  for (const tex of list) {
    tex?.dispose();
  }
  cachedHullBump = null;
  cachedHullOverlay = null;
  cachedHullRoughness = null;
  cachedCarbonBump = null;
  cachedCarbonColor = null;
  cachedAerospaceDecal = null;
  cachedNozzleThermal = null;
  cachedCockpitHud = null;
  cachedPlumeTexture = null;
  cachedRockBump = null;
  cachedAsteroidColor = null;
  cachedAsteroidNormal = null;
  cachedAsteroidRoughness = null;
  cachedMetallicAsteroidColor = null;
  cachedMetallicAsteroidRoughness = null;
  cachedAncientAsteroidColor = null;
  cachedEnemyArmorColor = null;
  cachedEnemyArmorRoughness = null;
  cachedPlanetTexture = null;
  cachedPlanetNormal = null;
  cachedPlanetRoughness = null;
  cachedPlanetCloud = null;
  cachedSolarFlare = null;
  cachedGlowSprite = null;
  cachedRockField = null;
  cachedPlanetHeight = null;
}
