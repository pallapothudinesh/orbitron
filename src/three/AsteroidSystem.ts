import * as THREE from 'three';
import {
  getAncientAsteroidColorTexture,
  getAsteroidColorTexture,
  getAsteroidNormalTexture,
  getAsteroidRoughnessTexture,
  getMetallicAsteroidColorTexture,
  getMetallicAsteroidRoughnessTexture,
} from './proceduralTextures';

export type AsteroidCategory =
  | 'small_meteorite'
  | 'medium_asteroid'
  | 'large_asteroid'
  | 'ancient_asteroid'
  | 'broken_asteroid'
  | 'metallic_asteroid';

export const ASTEROID_CATEGORIES: readonly AsteroidCategory[] = [
  'small_meteorite',
  'medium_asteroid',
  'large_asteroid',
  'ancient_asteroid',
  'broken_asteroid',
  'metallic_asteroid',
] as const;

export const ASTEROID_VARIANTS_PER_CATEGORY = 3;

export interface AsteroidCategoryConfig {
  category: AsteroidCategory;
  baseRadius: number;
  hpMultiplier: number;
  bonusCredits: number;
  colorTint: string;
  roughness: number;
  metalness: number;
  normalScale: number;
}

export const ASTEROID_CATEGORY_CONFIGS: Record<AsteroidCategory, AsteroidCategoryConfig> = {
  small_meteorite: {
    category: 'small_meteorite',
    baseRadius: 0.85,
    hpMultiplier: 0.65,
    bonusCredits: 2,
    colorTint: '#a89f97',
    roughness: 0.88,
    metalness: 0.14,
    normalScale: 1.25,
  },
  medium_asteroid: {
    category: 'medium_asteroid',
    baseRadius: 1.35,
    hpMultiplier: 1.0,
    bonusCredits: 4,
    colorTint: '#9a938b',
    roughness: 0.92,
    metalness: 0.08,
    normalScale: 1.35,
  },
  large_asteroid: {
    category: 'large_asteroid',
    baseRadius: 2.0,
    hpMultiplier: 2.2,
    bonusCredits: 10,
    colorTint: '#8e8881',
    roughness: 0.94,
    metalness: 0.08,
    normalScale: 1.45,
  },
  ancient_asteroid: {
    category: 'ancient_asteroid',
    baseRadius: 1.65,
    hpMultiplier: 1.85,
    bonusCredits: 12,
    colorTint: '#b0aba4',
    roughness: 0.9,
    metalness: 0.16,
    normalScale: 1.5,
  },
  broken_asteroid: {
    category: 'broken_asteroid',
    baseRadius: 1.4,
    hpMultiplier: 0.9,
    bonusCredits: 6,
    colorTint: '#9e9790',
    roughness: 0.84,
    metalness: 0.18,
    normalScale: 1.3,
  },
  metallic_asteroid: {
    category: 'metallic_asteroid',
    baseRadius: 1.28,
    hpMultiplier: 1.5,
    bonusCredits: 25,
    colorTint: '#d6dde6',
    roughness: 0.52,
    metalness: 0.78,
    normalScale: 1.2,
  },
};

export interface AsteroidResources {
  geometries: Record<AsteroidCategory, [THREE.BufferGeometry, THREE.BufferGeometry, THREE.BufferGeometry]>;
  materials: Record<AsteroidCategory, THREE.MeshStandardMaterial>;
  rockFragmentGeo: THREE.BufferGeometry;
  rockFragmentMat: THREE.MeshStandardMaterial;
  allGeometries: THREE.BufferGeometry[];
  allMaterials: THREE.Material[];
}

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

function hash3(ix: number, iy: number, iz: number, seed: number): number {
  let h = (ix * 374761393 + iy * 668265263 + iz * 2147483647 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

function noise3(x: number, y: number, z: number, seed: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const z0 = Math.floor(z);
  const fx = smoothstep(x - x0);
  const fy = smoothstep(y - y0);
  const fz = smoothstep(z - z0);

  const n000 = hash3(x0, y0, z0, seed);
  const n100 = hash3(x0 + 1, y0, z0, seed);
  const n010 = hash3(x0, y0 + 1, z0, seed);
  const n110 = hash3(x0 + 1, y0 + 1, z0, seed);
  const n001 = hash3(x0, y0, z0 + 1, seed);
  const n101 = hash3(x0 + 1, y0, z0 + 1, seed);
  const n011 = hash3(x0, y0 + 1, z0 + 1, seed);
  const n111 = hash3(x0 + 1, y0 + 1, z0 + 1, seed);

  const nx00 = n000 + (n100 - n000) * fx;
  const nx10 = n010 + (n110 - n010) * fx;
  const nx01 = n001 + (n101 - n001) * fx;
  const nx11 = n011 + (n111 - n011) * fx;

  const nxy0 = nx00 + (nx10 - nx00) * fy;
  const nxy1 = nx01 + (nx11 - nx01) * fy;

  return (nxy0 + (nxy1 - nxy0) * fz) * 2 - 1;
}

function fbm3(x: number, y: number, z: number, octaves: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += noise3(x * freq, y * freq, z * freq, seed + i * 97) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.05;
  }
  return sum / norm;
}

function ridged3(x: number, y: number, z: number, octaves: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    const n = noise3(x * freq, y * freq, z * freq, seed + i * 131);
    const r = 1 - Math.abs(n);
    sum += r * r * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.1;
  }
  return sum / norm;
}

interface CraterDef {
  dx: number;
  dy: number;
  dz: number;
  angRadius: number;
  depth: number;
  rimHeight: number;
}

interface FracturePlane {
  nx: number;
  ny: number;
  nz: number;
  dist: number;
  roughness: number;
}

interface CategoryShapeSpec {
  detail: number;
  baseRadius: number;
  macroAmp: number;
  macroFreq: number;
  ridgeAmp: number;
  ridgeFreq: number;
  protrusionAmp: number;
  craterCount: number;
  craterScale: number;
  fracturePlanes: number;
  smoothness: number;
  axesPool: readonly [number, number, number][];
}

const CATEGORY_SPECS: Record<AsteroidCategory, CategoryShapeSpec> = {
  small_meteorite: {
    detail: 2,
    baseRadius: 0.85,
    macroAmp: 0.28,
    macroFreq: 2.1,
    ridgeAmp: 0.26,
    ridgeFreq: 3.4,
    protrusionAmp: 0.22,
    craterCount: 4,
    craterScale: 0.85,
    fracturePlanes: 1,
    smoothness: 0.34,
    axesPool: [
      [1.26, 0.78, 0.94],
      [0.82, 1.24, 0.88],
      [1.14, 0.86, 1.22],
    ],
  },
  medium_asteroid: {
    detail: 3,
    baseRadius: 1.35,
    macroAmp: 0.26,
    macroFreq: 1.75,
    ridgeAmp: 0.2,
    ridgeFreq: 2.8,
    protrusionAmp: 0.16,
    craterCount: 6,
    craterScale: 1.0,
    fracturePlanes: 0,
    smoothness: 0.62,
    axesPool: [
      [1.32, 0.8, 0.96],
      [0.88, 1.22, 1.08],
      [1.16, 0.74, 1.28],
    ],
  },
  large_asteroid: {
    detail: 3,
    baseRadius: 2.0,
    macroAmp: 0.3,
    macroFreq: 1.5,
    ridgeAmp: 0.22,
    ridgeFreq: 2.5,
    protrusionAmp: 0.2,
    craterCount: 8,
    craterScale: 1.15,
    fracturePlanes: 1,
    smoothness: 0.66,
    axesPool: [
      [1.36, 0.76, 1.04],
      [0.92, 1.28, 0.86],
      [1.2, 0.84, 1.3],
    ],
  },
  ancient_asteroid: {
    detail: 3,
    baseRadius: 1.65,
    macroAmp: 0.28,
    macroFreq: 1.65,
    ridgeAmp: 0.3,
    ridgeFreq: 3.1,
    protrusionAmp: 0.24,
    craterCount: 11,
    craterScale: 1.1,
    fracturePlanes: 1,
    smoothness: 0.54,
    axesPool: [
      [1.42, 0.72, 0.9],
      [0.8, 1.34, 0.98],
      [1.18, 0.7, 1.36],
    ],
  },
  broken_asteroid: {
    detail: 2,
    baseRadius: 1.4,
    macroAmp: 0.22,
    macroFreq: 1.9,
    ridgeAmp: 0.28,
    ridgeFreq: 3.3,
    protrusionAmp: 0.24,
    craterCount: 3,
    craterScale: 0.8,
    fracturePlanes: 3,
    smoothness: 0.24,
    axesPool: [
      [1.34, 0.78, 0.92],
      [0.9, 1.28, 0.82],
      [1.22, 0.72, 1.26],
    ],
  },
  metallic_asteroid: {
    detail: 3,
    baseRadius: 1.28,
    macroAmp: 0.24,
    macroFreq: 1.85,
    ridgeAmp: 0.32,
    ridgeFreq: 3.2,
    protrusionAmp: 0.26,
    craterCount: 4,
    craterScale: 0.78,
    fracturePlanes: 2,
    smoothness: 0.36,
    axesPool: [
      [1.24, 0.84, 1.02],
      [0.86, 1.2, 0.95],
      [1.12, 0.82, 1.26],
    ],
  },
};

function generateCraters(rand: () => number, count: number, scale: number): CraterDef[] {
  const craters: CraterDef[] = [];
  for (let i = 0; i < count; i++) {
    const theta = rand() * Math.PI * 2;
    const z = rand() * 2 - 1;
    const r = Math.sqrt(Math.max(0, 1 - z * z));
    craters.push({
      dx: r * Math.cos(theta),
      dy: r * Math.sin(theta),
      dz: z,
      angRadius: (0.24 + Math.pow(rand(), 1.4) * 0.36) * scale,
      depth: 0.12 + rand() * 0.16,
      rimHeight: 0.045 + rand() * 0.06,
    });
  }
  return craters;
}

function generateFracturePlanes(rand: () => number, count: number): FracturePlane[] {
  const planes: FracturePlane[] = [];
  for (let i = 0; i < count; i++) {
    const theta = rand() * Math.PI * 2;
    const z = rand() * 2 - 1;
    const r = Math.sqrt(Math.max(0, 1 - z * z));
    planes.push({
      nx: r * Math.cos(theta),
      ny: r * Math.sin(theta),
      nz: z,
      dist: 0.42 + rand() * 0.28,
      roughness: 0.05 + rand() * 0.05,
    });
  }
  return planes;
}

/**
 * Computes blended face/smooth vertex normals keyed by original unit direction
 * so there are zero normal seams and crisp triplanar UVs with no polar stretching.
 */
function finalizeDisplacedAsteroidGeometry(
  baseGeo: THREE.BufferGeometry,
  origDirs: Float32Array,
  smoothness: number
): THREE.BufferGeometry {
  const posAttr = baseGeo.getAttribute('position') as THREE.BufferAttribute;
  const count = posAttr.count;
  const normals = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  const faceNormals = new Float32Array(count * 3);
  const accumMap = new Map<string, [number, number, number]>();

  const v0 = new THREE.Vector3();
  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const fn = new THREE.Vector3();

  const keyFor = (i: number): string => {
    const ox = Math.round(origDirs[i * 3] * 1000);
    const oy = Math.round(origDirs[i * 3 + 1] * 1000);
    const oz = Math.round(origDirs[i * 3 + 2] * 1000);
    return `${ox},${oy},${oz}`;
  };

  for (let i = 0; i < count; i += 3) {
    v0.fromBufferAttribute(posAttr, i);
    v1.fromBufferAttribute(posAttr, i + 1);
    v2.fromBufferAttribute(posAttr, i + 2);
    e1.subVectors(v1, v0);
    e2.subVectors(v2, v0);
    fn.crossVectors(e1, e2).normalize();

    const ax = Math.abs(fn.x);
    const ay = Math.abs(fn.y);
    const az = Math.abs(fn.z);

    for (let k = 0; k < 3; k++) {
      const idx = i + k;
      faceNormals[idx * 3] = fn.x;
      faceNormals[idx * 3 + 1] = fn.y;
      faceNormals[idx * 3 + 2] = fn.z;

      const key = keyFor(idx);
      const prev = accumMap.get(key);
      if (prev) {
        prev[0] += fn.x;
        prev[1] += fn.y;
        prev[2] += fn.z;
      } else {
        accumMap.set(key, [fn.x, fn.y, fn.z]);
      }

      // Dominant-axis triplanar UV projection per triangle prevents pole pinching & seams
      const px = posAttr.getX(idx);
      const py = posAttr.getY(idx);
      const pz = posAttr.getZ(idx);
      if (ax >= ay && ax >= az) {
        uvs[idx * 2] = pz * 0.32 + 0.5;
        uvs[idx * 2 + 1] = py * 0.32 + 0.5;
      } else if (ay >= ax && ay >= az) {
        uvs[idx * 2] = px * 0.32 + 0.5;
        uvs[idx * 2 + 1] = pz * 0.32 + 0.5;
      } else {
        uvs[idx * 2] = px * 0.32 + 0.5;
        uvs[idx * 2 + 1] = py * 0.32 + 0.5;
      }
    }
  }

  for (let i = 0; i < count; i++) {
    const acc = accumMap.get(keyFor(i))!;
    const sLen = Math.hypot(acc[0], acc[1], acc[2]) || 1;
    const sx = acc[0] / sLen;
    const sy = acc[1] / sLen;
    const sz = acc[2] / sLen;

    const fx = faceNormals[i * 3];
    const fy = faceNormals[i * 3 + 1];
    const fz = faceNormals[i * 3 + 2];

    const nx = fx + (sx - fx) * smoothness;
    const ny = fy + (sy - fy) * smoothness;
    const nz = fz + (sz - fz) * smoothness;
    const nLen = Math.hypot(nx, ny, nz) || 1;

    normals[i * 3] = nx / nLen;
    normals[i * 3 + 1] = ny / nLen;
    normals[i * 3 + 2] = nz / nLen;
  }

  baseGeo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  baseGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  baseGeo.computeBoundingBox();
  baseGeo.computeBoundingSphere();
  return baseGeo;
}

/**
 * Builds a single deterministic procedural displaced asteroid BufferGeometry
 * with 3D FBM, ridged fractures, rimmed impact craters, asymmetric elongation,
 * sharp protrusions, and optional planar cleavage cuts.
 */
export function createAsteroidGeometryVariant(
  category: AsteroidCategory,
  variantIndex: number
): THREE.BufferGeometry {
  const spec = CATEGORY_SPECS[category];
  const catIdx = ASTEROID_CATEGORIES.indexOf(category);
  const seed = 9101 + catIdx * 7919 + variantIndex * 104729;
  const rand = mulberry32(seed);

  const geo = new THREE.IcosahedronGeometry(1, spec.detail);
  const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
  const count = posAttr.count;
  const origDirs = new Float32Array(count * 3);

  const craters = generateCraters(rand, spec.craterCount, spec.craterScale);
  const planes = generateFracturePlanes(rand, spec.fracturePlanes);
  const axes = spec.axesPool[variantIndex % spec.axesPool.length];
  const taperX = (rand() - 0.5) * 0.28;
  const taperY = (rand() - 0.5) * 0.24;
  const twistAngle = (rand() - 0.5) * 0.55;

  for (let i = 0; i < count; i++) {
    const ux = posAttr.getX(i);
    const uy = posAttr.getY(i);
    const uz = posAttr.getZ(i);
    const invLen = 1 / (Math.hypot(ux, uy, uz) || 1);
    const nx = ux * invLen;
    const ny = uy * invLen;
    const nz = uz * invLen;

    origDirs[i * 3] = nx;
    origDirs[i * 3 + 1] = ny;
    origDirs[i * 3 + 2] = nz;

    // Domain warp for organic craggy rock silhouette
    const warpX = fbm3(nx * 1.4, ny * 1.4, nz * 1.4, 2, seed + 17) * 0.35;
    const warpY = fbm3(nx * 1.4 + 4.1, ny * 1.4, nz * 1.4, 2, seed + 31) * 0.35;
    const warpZ = fbm3(nx * 1.4, ny * 1.4 + 7.3, nz * 1.4, 2, seed + 53) * 0.35;

    const wx = nx + warpX;
    const wy = ny + warpY;
    const wz = nz + warpZ;

    const macro = fbm3(wx * spec.macroFreq, wy * spec.macroFreq, wz * spec.macroFreq, 4, seed + 101);
    const ridge = ridged3(wx * spec.ridgeFreq, wy * spec.ridgeFreq, wz * spec.ridgeFreq, 3, seed + 211);
    const spikeRaw = ridged3(nx * 4.2, ny * 4.2, nz * 4.2, 2, seed + 313);
    const protrusion = Math.pow(Math.max(0, spikeRaw - 0.42) * 1.72, 2.0) * spec.protrusionAmp;

    // Carved impact craters with raised ejecta rims
    let craterDisp = 0;
    for (let c = 0; c < craters.length; c++) {
      const cr = craters[c];
      const dot = Math.max(-1, Math.min(1, nx * cr.dx + ny * cr.dy + nz * cr.dz));
      const ang = Math.acos(dot);
      const t = ang / cr.angRadius;
      if (t < 1.32) {
        if (t < 0.78) {
          const bowl = 1 - (t / 0.78) * (t / 0.78);
          craterDisp -= bowl * cr.depth;
        } else {
          const rimT = 1 - Math.abs(t - 0.95) / 0.3;
          if (rimT > 0) {
            craterDisp += rimT * rimT * cr.rimHeight;
          }
        }
      }
    }

    let r = 1.0 + macro * spec.macroAmp + (ridge - 0.42) * spec.ridgeAmp + protrusion + craterDisp;
    r = Math.max(0.45, r) * spec.baseRadius;

    let px = nx * r * axes[0];
    let py = ny * r * axes[1];
    let pz = nz * r * axes[2];

    // Asymmetric taper & twist so silhouettes never look spherical or symmetrical
    px *= 1 + ny * taperX;
    py *= 1 + nz * taperY;
    const tw = py * twistAngle * 0.4;
    const cosT = Math.cos(tw);
    const sinT = Math.sin(tw);
    const rx = px * cosT - pz * sinT;
    const rz = px * sinT + pz * cosT;
    px = rx;
    pz = rz;

    // Planar cleavage slices (cleaved rock faces with rough fracture relief)
    for (let p = 0; p < planes.length; p++) {
      const pl = planes[p];
      const limit = pl.dist * spec.baseRadius;
      const proj = px * pl.nx + py * pl.ny + pz * pl.nz;
      if (proj > limit) {
        const rough = fbm3(px * 3.5, py * 3.5, pz * 3.5, 2, seed + 509 + p * 37) * pl.roughness * spec.baseRadius;
        const delta = proj - (limit + rough);
        if (delta > 0) {
          px -= pl.nx * delta;
          py -= pl.ny * delta;
          pz -= pl.nz * delta;
        }
      }
    }

    posAttr.setXYZ(i, px, py, pz);
  }

  return finalizeDisplacedAsteroidGeometry(geo, origDirs, spec.smoothness);
}

/**
 * Generates a sharp jagged rock shard BufferGeometry for asteroid destruction fragments.
 */
export function createRockFragmentGeometry(seed = 4049): THREE.BufferGeometry {
  const rand = mulberry32(seed);
  const geo = new THREE.IcosahedronGeometry(0.42, 1);
  const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
  const count = posAttr.count;
  const origDirs = new Float32Array(count * 3);
  const planes = generateFracturePlanes(rand, 3);

  for (let i = 0; i < count; i++) {
    const ux = posAttr.getX(i);
    const uy = posAttr.getY(i);
    const uz = posAttr.getZ(i);
    const invLen = 1 / (Math.hypot(ux, uy, uz) || 1);
    const nx = ux * invLen;
    const ny = uy * invLen;
    const nz = uz * invLen;

    origDirs[i * 3] = nx;
    origDirs[i * 3 + 1] = ny;
    origDirs[i * 3 + 2] = nz;

    const ridge = ridged3(nx * 2.9, ny * 2.9, nz * 2.9, 2, seed + 71);
    const n = fbm3(nx * 2.2, ny * 2.2, nz * 2.2, 2, seed + 19);
    const r = 0.42 * (0.78 + ridge * 0.48 + n * 0.24);

    let px = nx * r * 1.42;
    let py = ny * r * 0.64;
    let pz = nz * r * 0.92;

    for (let p = 0; p < planes.length; p++) {
      const pl = planes[p];
      const limit = pl.dist * 0.36;
      const proj = px * pl.nx + py * pl.ny + pz * pl.nz;
      if (proj > limit) {
        const delta = proj - limit;
        px -= pl.nx * delta;
        py -= pl.ny * delta;
        pz -= pl.nz * delta;
      }
    }

    posAttr.setXYZ(i, px, py, pz);
  }

  return finalizeDisplacedAsteroidGeometry(geo, origDirs, 0.2);
}

/**
 * Creates all 18 pre-built asteroid BufferGeometry variations (6 categories x 3 variants),
 * category PBR materials using realistic geological maps, and jagged rockFragmentGeo/Mat.
 */
export function createAsteroidResources(): AsteroidResources {
  const stoneColor = getAsteroidColorTexture();
  const stoneNormal = getAsteroidNormalTexture();
  const stoneRoughness = getAsteroidRoughnessTexture();
  const ancientColor = getAncientAsteroidColorTexture();
  const metallicColor = getMetallicAsteroidColorTexture();
  const metallicRoughness = getMetallicAsteroidRoughnessTexture();

  const allGeometries: THREE.BufferGeometry[] = [];
  const allMaterials: THREE.Material[] = [];

  const geometries = {} as Record<
    AsteroidCategory,
    [THREE.BufferGeometry, THREE.BufferGeometry, THREE.BufferGeometry]
  >;
  const materials = {} as Record<AsteroidCategory, THREE.MeshStandardMaterial>;

  for (const category of ASTEROID_CATEGORIES) {
    const g0 = createAsteroidGeometryVariant(category, 0);
    const g1 = createAsteroidGeometryVariant(category, 1);
    const g2 = createAsteroidGeometryVariant(category, 2);
    geometries[category] = [g0, g1, g2];
    allGeometries.push(g0, g1, g2);

    const cfg = ASTEROID_CATEGORY_CONFIGS[category];
    const map =
      category === 'metallic_asteroid'
        ? metallicColor
        : category === 'ancient_asteroid'
        ? ancientColor
        : stoneColor;
    const roughnessMap =
      category === 'metallic_asteroid' ? metallicRoughness : stoneRoughness;

    const mat = new THREE.MeshStandardMaterial({
      map,
      normalMap: stoneNormal,
      normalScale: new THREE.Vector2(cfg.normalScale, cfg.normalScale),
      roughnessMap,
      color: cfg.colorTint,
      roughness: cfg.roughness,
      metalness: cfg.metalness,
    });
    materials[category] = mat;
    allMaterials.push(mat);
  }

  const rockFragmentGeo = createRockFragmentGeometry();
  const rockFragmentMat = new THREE.MeshStandardMaterial({
    map: stoneColor,
    normalMap: stoneNormal,
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughnessMap: stoneRoughness,
    color: '#a39b93',
    roughness: 0.9,
    metalness: 0.14,
  });

  allGeometries.push(rockFragmentGeo);
  allMaterials.push(rockFragmentMat);

  return {
    geometries,
    materials,
    rockFragmentGeo,
    rockFragmentMat,
    allGeometries,
    allMaterials,
  };
}

/**
 * Disposes all GPU geometries and materials created by createAsteroidResources.
 */
export function disposeAsteroidResources(res: AsteroidResources): void {
  for (let i = 0; i < res.allGeometries.length; i++) {
    res.allGeometries[i].dispose();
  }
  for (let i = 0; i < res.allMaterials.length; i++) {
    res.allMaterials[i].dispose();
  }
}
