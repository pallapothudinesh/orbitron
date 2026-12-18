import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ENVIRONMENT_META } from '../data/presets';
import { EnvironmentType, GraphicsQuality } from '../types/game';
import {
  createAsteroidResources,
  disposeAsteroidResources,
} from './AsteroidSystem';
import {
  getGlowSpriteTexture,
  getPlanetCloudTexture,
  getPlanetNormalTexture,
  getPlanetRoughnessTexture,
  getPlanetTexture,
  getSolarFlareTexture,
} from './proceduralTextures';

interface SpaceEnvironmentProps {
  environment: EnvironmentType;
  quality?: GraphicsQuality;
  highQuality?: boolean;
  speedMultiplier?: number;
  speedMultiplierRef?: React.MutableRefObject<number>;
  stationHealthRatio?: number;
  stationHealthRatioRef?: React.MutableRefObject<number>;
  showStation?: boolean;
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
}

const MAX_BG_STARS = 2400;
const MAX_SPEED_STARS = 420;
const MAX_GALAXY_POINTS = 900;
const ROCK_VARIANTS = 4;
const MAX_ROCKS_PER_VARIANT = 10;
const ROCK_STRIDE = 12;

const BG_STAR_COUNTS: Record<GraphicsQuality, number> = {
  low: 700,
  medium: 1400,
  high: 2400,
};

const SPEED_STAR_COUNTS: Record<GraphicsQuality, number> = {
  low: 120,
  medium: 240,
  high: 420,
};

const GALAXY_COUNTS: Record<GraphicsQuality, number> = {
  low: 300,
  medium: 550,
  high: 900,
};

const STATION_COLOR_OK = new THREE.Color('#E99B32');
const STATION_COLOR_CRIT = new THREE.Color('#ef4444');
const COSMIC_BRONZE_COLOR = new THREE.Color('#332719');
const SOLAR_ORANGE_COLOR = new THREE.Color('#E99B32');

const BG_STAR_PALETTE = [
  new THREE.Color('#ffffff'),
  new THREE.Color('#FFE0A0'),
  new THREE.Color('#ffd494'),
  new THREE.Color('#e5ded2'),
];

const PLANET_PALETTES: Record<
  EnvironmentType,
  {
    surface: string;
    cloud: string;
    halo: string;
    outerDust: string;
    ring: string;
  }
> = {
  planetary_orbit: {
    surface: '#7b7d80',
    cloud: '#f4eee4',
    halo: '#d4a66a',
    outerDust: '#9c8f7e',
    ring: '#9b8c7a',
  },
  deep_space: {
    surface: '#6e6b66',
    cloud: '#f4eee4',
    halo: '#a39480',
    outerDust: '#94897b',
    ring: '#9b8c7a',
  },
  alien_planet: {
    surface: '#5d7e70',
    cloud: '#e5ece8',
    halo: '#7aa191',
    outerDust: '#8b9990',
    ring: '#7b9488',
  },
  nebula_galaxy: {
    surface: '#726773',
    cloud: '#f4eee4',
    halo: '#b59886',
    outerDust: '#96877c',
    ring: '#9b8c7a',
  },
  asteroid_belt: {
    surface: '#947c5f',
    cloud: '#f4eee4',
    halo: '#E99B32',
    outerDust: '#E99B32',
    ring: '#9b8c7a',
  },
  space_station_zone: {
    surface: '#6e6b66',
    cloud: '#f4eee4',
    halo: '#a39480',
    outerDust: '#94897b',
    ring: '#9b8c7a',
  },
};

function createNebulaCloudTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  // Layered soft asymmetric cloud lobes for realistic cosmic dust rather than flat radial discs
  let seed = 314159;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 22; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = Math.pow(rand(), 0.85) * (size * 0.24);
    const cx = size * 0.5 + Math.cos(angle) * dist;
    const cy = size * 0.5 + Math.sin(angle) * dist * 0.72;
    const r = size * (0.14 + rand() * 0.22);
    const alpha = 0.09 + rand() * 0.14;
    const grad = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
    grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
    grad.addColorStop(0.45, `rgba(255, 238, 212, ${alpha * 0.5})`);
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle dark cosmic dust lanes carving texture through the cloud
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 7; i++) {
    const cx = size * (0.25 + rand() * 0.5);
    const cy = size * (0.28 + rand() * 0.44);
    const r = size * (0.09 + rand() * 0.13);
    const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, r);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.38)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export const SpaceEnvironment: React.FC<SpaceEnvironmentProps> = ({
  environment,
  quality,
  highQuality = true,
  speedMultiplier = 1,
  speedMultiplierRef,
  stationHealthRatio = 1,
  stationHealthRatioRef,
  showStation = false,
  playerPosRef,
}) => {
  const effectiveQuality: GraphicsQuality = quality ?? (highQuality ? 'high' : 'medium');
  const theme = ENVIRONMENT_META[environment];

  const bgStarsRef = useRef<THREE.InstancedMesh>(null);
  const speedStarsRef = useRef<THREE.InstancedMesh>(null);
  const distantRockRefs = useRef<Array<THREE.InstancedMesh | null>>([]);
  const planetRef = useRef<THREE.Mesh>(null);
  const planetCloudRef = useRef<THREE.Mesh>(null);
  const sunLightRef = useRef<THREE.DirectionalLight>(null);
  const sunCoronaRef = useRef<THREE.Sprite>(null);
  const sunLensRef = useRef<THREE.Sprite>(null);
  const megaStructureRef = useRef<THREE.Group>(null);
  const stationRef = useRef<THREE.Group>(null);
  const stationRingMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const stationDomeMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const galaxyRef = useRef<THREE.Points>(null);
  const elapsedRef = useRef(0);

  const glowSprite = useMemo(() => getGlowSpriteTexture(), []);
  const planetTex = useMemo(() => getPlanetTexture(), []);
  const planetNormalTex = useMemo(() => getPlanetNormalTexture(), []);
  const planetRoughTex = useMemo(() => getPlanetRoughnessTexture(), []);
  const planetCloudTex = useMemo(() => getPlanetCloudTexture(), []);
  const solarFlareTex = useMemo(() => getSolarFlareTexture(), []);

  // Pre-allocated scratch Object3D for matrix updates (zero allocations in useFrame)
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Shared geometries & materials for InstancedMeshes and environment objects
  const resources = useMemo(() => {
    const bgStarGeo = new THREE.TetrahedronGeometry(0.55, 0);
    const bgStarMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      toneMapped: false,
    });

    const speedStarGeo = new THREE.BoxGeometry(0.075, 0.075, 1.8);
    const speedStarMat = new THREE.MeshBasicMaterial({
      color: '#FFE0A0',
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const asteroidRes = createAsteroidResources();
    const rockSlots = [
      {
        geo: asteroidRes.geometries.medium_asteroid[0],
        mat: asteroidRes.materials.medium_asteroid,
        baseScale: 1.15,
      },
      {
        geo: asteroidRes.geometries.large_asteroid[1],
        mat: asteroidRes.materials.large_asteroid,
        baseScale: 1.35,
      },
      {
        geo: asteroidRes.geometries.broken_asteroid[2],
        mat: asteroidRes.materials.broken_asteroid,
        baseScale: 1.2,
      },
      {
        geo: asteroidRes.geometries.metallic_asteroid[0],
        mat: asteroidRes.materials.metallic_asteroid,
        baseScale: 1.05,
      },
    ] as const;

    // Distant spiral galaxy BufferGeometry (max capacity, drawRange scaled by quality)
    const galaxyPos = new Float32Array(MAX_GALAXY_POINTS * 3);
    for (let i = 0; i < MAX_GALAXY_POINTS; i++) {
      const radius = Math.pow(Math.random(), 1.4) * 28;
      const branch = (i % 3) * ((Math.PI * 2) / 3);
      const spin = radius * 0.28;
      const angle = branch + spin + (Math.random() - 0.5) * 0.45;
      galaxyPos[i * 3] = Math.cos(angle) * radius;
      galaxyPos[i * 3 + 1] = (Math.random() - 0.5) * (2.5 - radius * 0.05);
      galaxyPos[i * 3 + 2] = Math.sin(angle) * radius;
    }
    const galaxyGeo = new THREE.BufferGeometry();
    galaxyGeo.setAttribute('position', new THREE.BufferAttribute(galaxyPos, 3));

    const galaxyMat = new THREE.PointsMaterial({
      map: glowSprite,
      size: 1.4,
      color: theme.nebulaSecondary,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const planetSphereGeo = new THREE.SphereGeometry(1, 64, 48);
    const planetMat = new THREE.MeshStandardMaterial({
      map: planetTex,
      normalMap: planetNormalTex,
      normalScale: new THREE.Vector2(1.2, 1.2),
      roughnessMap: planetRoughTex,
      roughness: 0.85,
      metalness: 0.06,
    });
    const planetCloudMat = new THREE.MeshStandardMaterial({
      map: planetCloudTex,
      transparent: true,
      opacity: 0.44,
      roughness: 0.92,
      metalness: 0.0,
      depthWrite: false,
    });
    const haloMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.18,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const outerDustHaloMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.07,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ringGeo = new THREE.RingGeometry(30, 48, 64);
    const ringMat = new THREE.MeshStandardMaterial({
      transparent: true,
      opacity: 0.34,
      roughness: 0.86,
      metalness: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    // Distant Solar Flare Sun core, corona & restrained lens glow
    const solarCoreGeo = new THREE.SphereGeometry(5.2, 24, 18);
    const solarCoreMat = new THREE.MeshBasicMaterial({
      color: '#FFE0A0',
      toneMapped: false,
    });
    const solarCoronaMat = new THREE.SpriteMaterial({
      map: solarFlareTex,
      color: '#E99B32',
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const solarLensMat = new THREE.SpriteMaterial({
      map: solarFlareTex,
      color: '#FFE0A0',
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const solarRayMat = new THREE.SpriteMaterial({
      map: solarFlareTex,
      color: '#E99B32',
      transparent: true,
      opacity: 0.11,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    // Distant orbital mega-structure ring silhouettes
    const megaRingGeo = new THREE.TorusGeometry(28, 0.68, 12, 72);
    const megaInnerRingGeo = new THREE.TorusGeometry(24.5, 0.32, 10, 64);
    const megaPylonGeo = new THREE.BoxGeometry(1.1, 7.2, 1.4);
    const megaBeaconGeo = new THREE.BoxGeometry(0.45, 0.45, 0.9);
    const megaSteelMat = new THREE.MeshStandardMaterial({
      color: '#1d1814',
      metalness: 0.9,
      roughness: 0.32,
    });
    const megaTrimMat = new THREE.MeshStandardMaterial({
      color: '#3a3026',
      metalness: 0.88,
      roughness: 0.28,
    });
    const megaBeaconAmberMat = new THREE.MeshBasicMaterial({ color: '#f59e0b' });
    const megaBeaconGoldMat = new THREE.MeshBasicMaterial({ color: '#FFE0A0' });

    // Station shared geometries & materials
    const stationCoreGeo = new THREE.CylinderGeometry(1.4, 1.4, 7.5, 16);
    const stationCoreMat = new THREE.MeshStandardMaterial({
      color: '#72685d',
      metalness: 0.88,
      roughness: 0.28,
    });
    const stationRingGeo = new THREE.TorusGeometry(4.8, 0.52, 16, 48);
    const stationRingMat = new THREE.MeshStandardMaterial({
      color: '#9c9286',
      metalness: 0.9,
      roughness: 0.24,
    });
    const stationAccentGeo = new THREE.TorusGeometry(4.8, 0.14, 12, 48);
    const stationSpokeGeo = new THREE.BoxGeometry(0.42, 0.42, 9.2);
    const stationClampGeo = new THREE.BoxGeometry(0.95, 1.2, 0.75);
    const stationSolarGeo = new THREE.BoxGeometry(4.2, 0.08, 1.8);
    const stationSolarMat = new THREE.MeshStandardMaterial({
      color: '#1d1a16',
      metalness: 0.92,
      roughness: 0.2,
    });
    const stationDomeGeo = new THREE.SphereGeometry(5.8, 22, 16);
    const stationAccentMat = new THREE.MeshBasicMaterial({ color: '#E99B32' });
    const stationDomeMat = new THREE.MeshBasicMaterial({
      color: '#E99B32',
      wireframe: true,
      transparent: true,
      opacity: 0.12,
    });
    stationRingMatRef.current = stationAccentMat;
    stationDomeMatRef.current = stationDomeMat;

    const nebulaTex = createNebulaCloudTexture();
    const nebulaPrimaryMat = new THREE.SpriteMaterial({
      map: nebulaTex,
      color: theme.nebulaPrimary,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const nebulaSecondaryMat = new THREE.SpriteMaterial({
      map: nebulaTex,
      color: theme.nebulaSecondary,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    return {
      bgStarGeo,
      bgStarMat,
      speedStarGeo,
      speedStarMat,
      asteroidRes,
      rockSlots,
      galaxyGeo,
      galaxyMat,
      planetSphereGeo,
      planetMat,
      planetCloudMat,
      haloMat,
      outerDustHaloMat,
      ringGeo,
      ringMat,
      solarCoreGeo,
      solarCoreMat,
      solarCoronaMat,
      solarLensMat,
      solarRayMat,
      megaRingGeo,
      megaInnerRingGeo,
      megaPylonGeo,
      megaBeaconGeo,
      megaSteelMat,
      megaTrimMat,
      megaBeaconAmberMat,
      megaBeaconGoldMat,
      stationCoreGeo,
      stationCoreMat,
      stationRingGeo,
      stationRingMat,
      stationAccentGeo,
      stationAccentMat,
      stationSpokeGeo,
      stationClampGeo,
      stationSolarGeo,
      stationSolarMat,
      stationDomeGeo,
      stationDomeMat,
      nebulaTex,
      nebulaPrimaryMat,
      nebulaSecondaryMat,
    };
    // Note: theme.nebulaSecondary / glowSprite / planet maps are updated via props/effects below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [glowSprite, planetTex, planetNormalTex, planetRoughTex, planetCloudTex, solarFlareTex]);

  // Dispose all explicitly created GPU geometries & materials on unmount
  useEffect(() => {
    return () => {
      resources.bgStarGeo.dispose();
      resources.bgStarMat.dispose();
      resources.speedStarGeo.dispose();
      resources.speedStarMat.dispose();
      disposeAsteroidResources(resources.asteroidRes);
      resources.galaxyGeo.dispose();
      resources.galaxyMat.dispose();
      resources.planetSphereGeo.dispose();
      resources.planetMat.dispose();
      resources.planetCloudMat.dispose();
      resources.haloMat.dispose();
      resources.outerDustHaloMat.dispose();
      resources.ringGeo.dispose();
      resources.ringMat.dispose();
      resources.solarCoreGeo.dispose();
      resources.solarCoreMat.dispose();
      resources.solarCoronaMat.dispose();
      resources.solarLensMat.dispose();
      resources.solarRayMat.dispose();
      resources.megaRingGeo.dispose();
      resources.megaInnerRingGeo.dispose();
      resources.megaPylonGeo.dispose();
      resources.megaBeaconGeo.dispose();
      resources.megaSteelMat.dispose();
      resources.megaTrimMat.dispose();
      resources.megaBeaconAmberMat.dispose();
      resources.megaBeaconGoldMat.dispose();
      resources.stationCoreGeo.dispose();
      resources.stationCoreMat.dispose();
      resources.stationRingGeo.dispose();
      resources.stationRingMat.dispose();
      resources.stationAccentGeo.dispose();
      resources.stationAccentMat.dispose();
      resources.stationSpokeGeo.dispose();
      resources.stationClampGeo.dispose();
      resources.stationSolarGeo.dispose();
      resources.stationSolarMat.dispose();
      resources.stationDomeGeo.dispose();
      resources.stationDomeMat.dispose();
      resources.nebulaTex.dispose();
      resources.nebulaPrimaryMat.dispose();
      resources.nebulaSecondaryMat.dispose();
    };
  }, [resources]);

  // Update dynamic colors on shared materials when environment changes
  useEffect(() => {
    resources.galaxyMat.color.set(theme.nebulaSecondary);
    // Realistic varied planetary palettes (never blue-washed, never uniform orange)
    const planetPalette = PLANET_PALETTES[environment];
    resources.planetMat.color.set(planetPalette.surface);
    resources.planetCloudMat.color.set(planetPalette.cloud);
    resources.haloMat.color.set(planetPalette.halo);
    resources.outerDustHaloMat.color.set(planetPalette.outerDust);
    resources.ringMat.color.set(planetPalette.ring);

    // Warm Solar Orange & Dark Cosmic Bronze nebula layers (no washed-out neon)
    const primaryOpacity = environment === 'nebula_galaxy' ? 0.22 : 0.14;
    const secondaryOpacity = environment === 'nebula_galaxy' ? 0.15 : 0.1;
    resources.nebulaPrimaryMat.color.set(theme.nebulaPrimary).lerp(COSMIC_BRONZE_COLOR, 0.35);
    resources.nebulaPrimaryMat.opacity = primaryOpacity;
    resources.nebulaSecondaryMat.color.set(theme.nebulaSecondary).lerp(SOLAR_ORANGE_COLOR, 0.25);
    resources.nebulaSecondaryMat.opacity = secondaryOpacity;
  }, [environment, theme, resources]);

  // Pre-allocated flat arrays for speed stars (x, y, z, scale)
  const speedStarState = useMemo(() => {
    const data = new Float32Array(MAX_SPEED_STARS * 4);
    for (let i = 0; i < MAX_SPEED_STARS; i++) {
      const base = i * 4;
      data[base] = (Math.random() - 0.5) * 90;
      data[base + 1] = (Math.random() - 0.5) * 55;
      data[base + 2] = -160 + Math.random() * 190;
      data[base + 3] = 0.65 + Math.random() * 0.85;
    }
    return data;
  }, []);

  // Populate distant starfield InstancedMesh once
  useEffect(() => {
    const mesh = bgStarsRef.current;
    if (!mesh) return;
    for (let i = 0; i < MAX_BG_STARS; i++) {
      const r = 135 + Math.random() * 215;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      dummy.position.set(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta),
        r * Math.cos(phi) - 60
      );
      dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
      const s = 0.55 + Math.random() * 1.1;
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, BG_STAR_PALETTE[i % BG_STAR_PALETTE.length]);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [dummy]);

  // Pre-allocated flat state for chaotic 3D distant rock variants (x, y, z, rx, ry, rz, vx, vy, vz, sx, sy, sz)
  const distantRockState = useMemo(
    () => new Float32Array(ROCK_VARIANTS * MAX_ROCKS_PER_VARIANT * ROCK_STRIDE),
    []
  );

  // Adjust active instance counts & draw ranges when quality or environment changes (no reallocations)
  const bgStarCount = BG_STAR_COUNTS[effectiveQuality];
  const speedStarCount = SPEED_STAR_COUNTS[effectiveQuality];
  const galaxyCount = GALAXY_COUNTS[effectiveQuality];
  const rocksPerVariant =
    effectiveQuality === 'low'
      ? environment === 'asteroid_belt'
        ? 4
        : 2
      : effectiveQuality === 'medium'
      ? environment === 'asteroid_belt'
        ? 7
        : 3
      : environment === 'asteroid_belt'
      ? 10
      : 4;

  useEffect(() => {
    if (bgStarsRef.current) {
      bgStarsRef.current.count = bgStarCount;
    }
  }, [bgStarCount]);

  useEffect(() => {
    if (speedStarsRef.current) {
      speedStarsRef.current.count = speedStarCount;
    }
  }, [speedStarCount]);

  useEffect(() => {
    resources.galaxyGeo.setDrawRange(0, galaxyCount);
  }, [resources, galaxyCount]);

  // Populate multi-variant irregular distant rock silhouettes in chaotic 3D depth
  useEffect(() => {
    for (let slot = 0; slot < ROCK_VARIANTS; slot++) {
      const mesh = distantRockRefs.current[slot];
      if (!mesh) continue;
      const baseScale = resources.rockSlots[slot].baseScale;
      mesh.count = rocksPerVariant;
      for (let i = 0; i < rocksPerVariant; i++) {
        const idx = (slot * MAX_ROCKS_PER_VARIANT + i) * ROCK_STRIDE;
        // Distribute naturally around the outer 3D space corridor without obscuring center gameplay lane
        const sideSign = Math.random() > 0.5 ? 1 : -1;
        const vertSign = Math.random() > 0.5 ? 1 : -1;
        const bandChoice = Math.random();
        const x =
          bandChoice > 0.45
            ? sideSign * (24 + Math.random() * 64)
            : (Math.random() - 0.5) * 140;
        const y =
          bandChoice > 0.45
            ? (Math.random() - 0.5) * 68
            : vertSign * (15 + Math.random() * 34);
        const z = -34 - Math.random() * 148;

        const rx = Math.random() * Math.PI * 2;
        const ry = Math.random() * Math.PI * 2;
        const rz = Math.random() * Math.PI * 2;
        const spinFactor = 0.08 + Math.random() * 0.28;
        const vx = (Math.random() - 0.5) * spinFactor;
        const vy = (Math.random() - 0.5) * spinFactor;
        const vz = (Math.random() - 0.5) * spinFactor * 0.7;

        const uniform = baseScale * (0.75 + Math.random() * 1.45);
        const sx = uniform * (0.85 + Math.random() * 0.45);
        const sy = uniform * (0.75 + Math.random() * 0.45);
        const sz = uniform * (0.85 + Math.random() * 0.45);

        distantRockState[idx] = x;
        distantRockState[idx + 1] = y;
        distantRockState[idx + 2] = z;
        distantRockState[idx + 3] = rx;
        distantRockState[idx + 4] = ry;
        distantRockState[idx + 5] = rz;
        distantRockState[idx + 6] = vx;
        distantRockState[idx + 7] = vy;
        distantRockState[idx + 8] = vz;
        distantRockState[idx + 9] = sx;
        distantRockState[idx + 10] = sy;
        distantRockState[idx + 11] = sz;

        dummy.position.set(x, y, z);
        dummy.rotation.set(rx, ry, rz);
        dummy.scale.set(sx, sy, sz);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  }, [environment, rocksPerVariant, dummy, distantRockState, resources]);

  // Nebula cloud placements (scaled by quality)
  const nebulaClouds = useMemo(() => {
    const all = [
      { pos: [-45, 22, -135] as [number, number, number], scale: 85, primary: true },
      { pos: [52, -16, -150] as [number, number, number], scale: 95, primary: false },
      { pos: [0, 35, -175] as [number, number, number], scale: 110, primary: true },
      { pos: [-65, -24, -120] as [number, number, number], scale: 70, primary: false },
    ];
    const limit = effectiveQuality === 'low' ? 2 : effectiveQuality === 'medium' ? 3 : 4;
    return all.slice(0, limit);
  }, [effectiveQuality]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    elapsedRef.current += dt;
    const activeSpeedMult = speedMultiplierRef ? speedMultiplierRef.current : speedMultiplier;

    const speedMesh = speedStarsRef.current;
    if (speedMesh) {
      const vel = 38 * activeSpeedMult;
      const streakZ = 1 + Math.max(0, activeSpeedMult - 1) * 1.1;
      for (let i = 0; i < speedStarCount; i++) {
        const base = i * 4;
        let z = speedStarState[base + 2] + vel * dt;
        if (z > 28) {
          z = -165;
          speedStarState[base] = (Math.random() - 0.5) * 90;
          speedStarState[base + 1] = (Math.random() - 0.5) * 55;
        }
        speedStarState[base + 2] = z;

        const sc = speedStarState[base + 3];
        dummy.position.set(speedStarState[base], speedStarState[base + 1], z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(sc, sc, sc * streakZ);
        dummy.updateMatrix();
        speedMesh.setMatrixAt(i, dummy.matrix);
      }
      speedMesh.instanceMatrix.needsUpdate = true;
    }

    // Varied 3-axis tumbling for distant irregular asteroid silhouettes (zero allocations)
    for (let slot = 0; slot < ROCK_VARIANTS; slot++) {
      const mesh = distantRockRefs.current[slot];
      if (!mesh) continue;
      for (let i = 0; i < rocksPerVariant; i++) {
        const idx = (slot * MAX_ROCKS_PER_VARIANT + i) * ROCK_STRIDE;
        const rx = (distantRockState[idx + 3] += distantRockState[idx + 6] * dt);
        const ry = (distantRockState[idx + 4] += distantRockState[idx + 7] * dt);
        const rz = (distantRockState[idx + 5] += distantRockState[idx + 8] * dt);
        dummy.position.set(
          distantRockState[idx],
          distantRockState[idx + 1],
          distantRockState[idx + 2]
        );
        dummy.rotation.set(rx, ry, rz);
        dummy.scale.set(
          distantRockState[idx + 9],
          distantRockState[idx + 10],
          distantRockState[idx + 11]
        );
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.count = rocksPerVariant;
      mesh.instanceMatrix.needsUpdate = true;
    }

    if (planetRef.current) {
      planetRef.current.rotation.y += dt * 0.028;
    }
    if (planetCloudRef.current) {
      planetCloudRef.current.rotation.y += dt * 0.048;
    }
    // Subtle dynamic solar light & corona response to player position (zero allocations)
    if (sunLightRef.current) {
      const px = playerPosRef?.current ? THREE.MathUtils.clamp(playerPosRef.current.x, -16, 16) : 0;
      const py = playerPosRef?.current ? THREE.MathUtils.clamp(playerPosRef.current.y, -10, 10) : 0;
      sunLightRef.current.position.set(72 - px * 0.5, 36 - py * 0.35, 38);
      const pulse = 2.55 + Math.sin(elapsedRef.current * 0.7) * 0.08 + Math.abs(px) * 0.012;
      sunLightRef.current.intensity = pulse;
    }
    if (sunCoronaRef.current) {
      const s = 48 + Math.sin(elapsedRef.current * 0.9) * 1.4;
      sunCoronaRef.current.scale.set(s, s, 1);
    }
    if (sunLensRef.current) {
      const px = playerPosRef?.current ? THREE.MathUtils.clamp(playerPosRef.current.x, -16, 16) : 0;
      const s = 84 + Math.cos(elapsedRef.current * 0.6) * 2.2;
      sunLensRef.current.scale.set(s, s * 0.75, 1);
      resources.solarLensMat.opacity = 0.2 + Math.min(0.08, Math.abs(px) * 0.004);
    }
    if (megaStructureRef.current) {
      megaStructureRef.current.rotation.z += dt * 0.015;
    }
    if (stationRef.current) {
      stationRef.current.rotation.y += dt * 0.14;
      const ratio = stationHealthRatioRef ? stationHealthRatioRef.current : stationHealthRatio;
      const targetColor = ratio > 0.35 ? STATION_COLOR_OK : STATION_COLOR_CRIT;
      if (stationRingMatRef.current) stationRingMatRef.current.color.copy(targetColor);
      if (stationDomeMatRef.current) stationDomeMatRef.current.color.copy(targetColor);
    }
    if (galaxyRef.current) {
      galaxyRef.current.rotation.y += dt * 0.03;
    }
  });

  const planetRadius = environment === 'planetary_orbit' ? 28 : 22;

  return (
    <group>
      <color attach="background" args={[theme.skyTop]} />
      <fog attach="fog" args={[theme.fogColor, 95, 290]} />

      {/* Dynamic Solar Flare PBR Lighting: Warm Golden Key + Dark Cosmic Bronze Fill + Solar Rim */}
      <ambientLight intensity={0.14} color="#332719" />
      <directionalLight
        ref={sunLightRef}
        position={[72, 36, 38]}
        intensity={2.6}
        color="#FFE0A0"
        castShadow={effectiveQuality !== 'low'}
        shadow-mapSize-width={effectiveQuality === 'high' ? 1024 : 512}
        shadow-mapSize-height={effectiveQuality === 'high' ? 1024 : 512}
      />
      <directionalLight position={[-48, -22, -48]} intensity={0.55} color="#332719" />
      <directionalLight position={[-44, 18, -56]} intensity={0.85} color="#E99B32" />
      <hemisphereLight args={['#E99B32', '#100E09', 0.24]} />

      {/* Distant Solar Flare Star (Core + Subtle Corona + Restrained Lens Glow) */}
      <group position={[78, 38, -230]}>
        <mesh geometry={resources.solarCoreGeo} material={resources.solarCoreMat} />
        <sprite ref={sunCoronaRef} scale={[48, 48, 1]} material={resources.solarCoronaMat} />
        {effectiveQuality !== 'low' && (
          <>
            <sprite ref={sunLensRef} scale={[84, 63, 1]} material={resources.solarLensMat} />
            <sprite position={[-18, -8, 12]} scale={[135, 48, 1]} material={resources.solarRayMat} />
          </>
        )}
      </group>

      {/* Distant Starfield (InstancedMesh - 1 draw call) */}
      <instancedMesh
        ref={bgStarsRef}
        args={[resources.bgStarGeo, resources.bgStarMat, MAX_BG_STARS]}
        frustumCulled={false}
      />

      {/* Parallax Speed Stars (InstancedMesh - 1 draw call) */}
      <instancedMesh
        ref={speedStarsRef}
        args={[resources.speedStarGeo, resources.speedStarMat, MAX_SPEED_STARS]}
        frustumCulled={false}
      />

      {/* Colorful Nebula Clouds */}
      {nebulaClouds.map((cloud, idx) => (
        <sprite
          key={idx}
          position={cloud.pos}
          scale={[cloud.scale, cloud.scale, 1]}
          material={cloud.primary ? resources.nebulaPrimaryMat : resources.nebulaSecondaryMat}
        />
      ))}

      {/* Distant Spiral Galaxy */}
      <group position={[-58, 36, -180]} rotation={[0.55, 0.3, -0.4]}>
        <points ref={galaxyRef} geometry={resources.galaxyGeo} material={resources.galaxyMat} />
      </group>

      {/* Environment Planet */}
      {(environment === 'planetary_orbit' ||
        environment === 'alien_planet' ||
        environment === 'deep_space' ||
        environment === 'nebula_galaxy') && (
        <group
          position={
            environment === 'alien_planet'
              ? [34, 14, -125]
              : environment === 'planetary_orbit'
              ? [-28, -12, -115]
              : [48, 24, -165]
          }
        >
          <mesh
            ref={planetRef}
            geometry={resources.planetSphereGeo}
            material={resources.planetMat}
            scale={planetRadius}
          />
          <mesh
            ref={planetCloudRef}
            geometry={resources.planetSphereGeo}
            material={resources.planetCloudMat}
            scale={planetRadius * 1.016}
          />
          <mesh
            geometry={resources.planetSphereGeo}
            material={resources.haloMat}
            scale={planetRadius * 1.046}
          />
          <mesh
            geometry={resources.planetSphereGeo}
            material={resources.outerDustHaloMat}
            scale={planetRadius * 1.105}
          />
          {(environment === 'planetary_orbit' || environment === 'alien_planet') && (
            <mesh
              rotation={[Math.PI / 2.4, 0.25, 0]}
              geometry={resources.ringGeo}
              material={resources.ringMat}
            />
          )}
        </group>
      )}

      {/* Distant Orbital Mega-Structure Ring Silhouette */}
      <group
        ref={megaStructureRef}
        position={[-44, 14, -172]}
        rotation={[0.45, -0.35, 0.22]}
        scale={environment === 'space_station_zone' ? 1.25 : 0.95}
      >
        <mesh geometry={resources.megaRingGeo} material={resources.megaSteelMat} />
        <mesh geometry={resources.megaInnerRingGeo} material={resources.megaTrimMat} />
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const ang = (i / 6) * Math.PI * 2;
          const r = 26.2;
          return (
            <group
              key={`mega-pylon-${i}`}
              position={[Math.cos(ang) * r, Math.sin(ang) * r, 0]}
              rotation={[0, 0, ang - Math.PI / 2]}
            >
              <mesh geometry={resources.megaPylonGeo} material={resources.megaTrimMat} />
              {effectiveQuality !== 'low' && (
                <mesh
                  geometry={resources.megaBeaconGeo}
                  material={i % 2 === 0 ? resources.megaBeaconGoldMat : resources.megaBeaconAmberMat}
                  position={[0, 3.85, 0]}
                />
              )}
            </group>
          );
        })}
      </group>

      {/* Multi-variant Irregular Displaced Distant Asteroid Silhouettes (4 InstancedMeshes) */}
      {resources.rockSlots.map((slot, idx) => (
        <instancedMesh
          key={`distant-rock-${idx}`}
          ref={(el) => {
            distantRockRefs.current[idx] = el;
          }}
          args={[slot.geo, slot.mat, MAX_ROCKS_PER_VARIANT]}
          frustumCulled={false}
        />
      ))}

      {/* ORBITAL SPACE STATION (for Space Station Zone & Level 4 Defense) */}
      {(environment === 'space_station_zone' || showStation) && (
        <group
          ref={stationRef}
          position={showStation ? [0, 3.5, 11] : [36, 12, -95]}
          scale={showStation ? 1.05 : 0.8}
        >
          <mesh geometry={resources.stationCoreGeo} material={resources.stationCoreMat} />
          <mesh
            rotation={[Math.PI / 2, 0, 0]}
            geometry={resources.stationRingGeo}
            material={resources.stationRingMat}
          />
          <mesh
            rotation={[Math.PI / 2, 0, 0]}
            geometry={resources.stationAccentGeo}
            material={resources.stationAccentMat}
          />
          <mesh geometry={resources.stationSpokeGeo} material={resources.stationCoreMat} />
          <mesh
            rotation={[0, Math.PI / 2, 0]}
            geometry={resources.stationSpokeGeo}
            material={resources.stationCoreMat}
          />
          {[0, 1, 2, 3].map((ci) => {
            const ang = (ci / 4) * Math.PI * 2;
            return (
              <mesh
                key={`st-clamp-${ci}`}
                geometry={resources.stationClampGeo}
                material={resources.stationRingMat}
                position={[Math.cos(ang) * 4.8, 0, Math.sin(ang) * 4.8]}
                rotation={[0, -ang, 0]}
              />
            );
          })}
          <mesh
            position={[-5.8, 0, 0]}
            geometry={resources.stationSolarGeo}
            material={resources.stationSolarMat}
          />
          <mesh
            position={[5.8, 0, 0]}
            geometry={resources.stationSolarGeo}
            material={resources.stationSolarMat}
          />
          {showStation && (
            <mesh geometry={resources.stationDomeGeo} material={resources.stationDomeMat} />
          )}
        </group>
      )}
    </group>
  );
};
