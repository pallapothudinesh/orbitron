import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { FlameColor, RocketConfig } from '../types/game';
import {
  getAerospaceDecalTexture,
  getCarbonColorTexture,
  getCarbonTexture,
  getCockpitHudTexture,
  getGlowSpriteTexture,
  getHullOverlayTexture,
  getHullPanelTexture,
  getHullRoughnessTexture,
  getNozzleThermalTexture,
  getPlumeTexture,
} from './proceduralTextures';

export type RocketQuality = 'low' | 'medium' | 'high';

export interface RocketModelProps {
  config: RocketConfig;
  boosting?: boolean;
  throttle?: number;
  showExhaustParticles?: boolean;
  scale?: number;
  quality?: RocketQuality;
  engineActive?: boolean;
}

const FLAME_PALETTE: Record<FlameColor, { core: string; outer: string; light: string; throat: string }> = {
  blue: { core: '#f0faff', outer: '#0ea5e9', light: '#38bdf8', throat: '#00f0ff' },
  orange: { core: '#fffbeb', outer: '#f97316', light: '#fb923c', throat: '#ff5500' },
  purple: { core: '#fdf4ff', outer: '#a855f7', light: '#c084fc', throat: '#d946ef' },
};

const MAX_TRAIL_PARTICLES = 28;
const BOLT_DUMMY = new THREE.Object3D();

function createSweptWingGeometry(
  span: number,
  rootFront: number,
  rootBack: number,
  tipFront: number,
  tipBack: number,
  thickness: number,
  bevel: boolean
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, rootFront);
  shape.lineTo(span, tipFront);
  shape.lineTo(span, -tipBack);
  shape.lineTo(0, -rootBack);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: bevel,
    bevelSegments: bevel ? 2 : 1,
    steps: 1,
    bevelSize: bevel ? thickness * 0.32 : 0,
    bevelThickness: bevel ? thickness * 0.35 : 0,
  });
  geo.translate(0, 0, -thickness * 0.5);
  geo.computeVertexNormals();
  return geo;
}

function createVerticalTailGeometry(
  rootFront: number,
  rootBack: number,
  tipFront: number,
  tipBack: number,
  height: number,
  thickness: number,
  bevel: boolean
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-rootFront, 0);
  shape.lineTo(-tipFront, height);
  shape.lineTo(tipBack, height);
  shape.lineTo(rootBack, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: bevel,
    bevelSegments: bevel ? 2 : 1,
    steps: 1,
    bevelSize: bevel ? thickness * 0.28 : 0,
    bevelThickness: bevel ? thickness * 0.3 : 0,
  });
  geo.translate(0, 0, -thickness * 0.5);
  geo.computeVertexNormals();
  return geo;
}

export const RocketModel: React.FC<RocketModelProps> = ({
  config,
  boosting = false,
  throttle = 0.7,
  showExhaustParticles = true,
  scale = 1,
  quality = 'high',
  engineActive = true,
}) => {
  const airframeGroupRef = useRef<THREE.Group>(null);
  const flameSheathRefs = useRef<Array<THREE.Mesh | null>>([]);
  const flameOuterRefs = useRef<Array<THREE.Mesh | null>>([]);
  const flameCoreRefs = useRef<Array<THREE.Mesh | null>>([]);
  const shockRingRefs = useRef<Array<THREE.Mesh | null>>([]);
  const nozzleIrisRefs = useRef<Array<THREE.Mesh | null>>([]);
  const ionRingRef = useRef<THREE.Mesh>(null);
  const auraOuterRef = useRef<THREE.Mesh>(null);
  const auraInnerRef = useRef<THREE.Mesh>(null);
  const thrusterLightRef = useRef<THREE.PointLight>(null);
  const trailRef = useRef<THREE.InstancedMesh>(null);
  const boltsRef = useRef<THREE.InstancedMesh>(null);

  const animRef = useRef({
    elapsed: 0,
    throttle: engineActive ? throttle : 0,
    boost: boosting ? 1 : 0,
    ignition: engineActive ? 0.15 : 0,
    ignitionFlash: engineActive ? 1 : 0,
    nozzleHeat: engineActive ? 0.35 : 0,
    wasActive: engineActive && throttle > 0.02,
    ionAngle: 0,
  });

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const trailSeeds = useMemo(
    () =>
      Array.from({ length: MAX_TRAIL_PARTICLES }, (_, i) => ({
        offset: i / MAX_TRAIL_PARTICLES,
        jitterX: Math.sin(i * 12.9898) * 0.24,
        jitterY: Math.cos(i * 78.233) * 0.24,
      })),
    []
  );

  const lengthScale = config.bodyLength === 'short' ? 0.82 : config.bodyLength === 'long' ? 1.24 : 1.0;
  const hullRadius = config.bodyShape === 'heavy' ? 0.66 : config.bodyShape === 'military' ? 0.56 : 0.5;
  const bodyHalfLen = 1.45 * lengthScale;
  const flamePalette = FLAME_PALETTE[config.flameColor] || FLAME_PALETTE.blue;

  const radialSegs = quality === 'low' ? 18 : quality === 'medium' ? 24 : 32;
  const detailSegs = quality === 'low' ? 10 : quality === 'medium' ? 14 : 20;
  const trailCount = quality === 'low' ? 12 : quality === 'medium' ? 20 : MAX_TRAIL_PARTICLES;
  const bevelWings = quality !== 'low';

  const engineOffsets = useMemo<Array<[number, number, number, number]>>(() => {
    const zTail = 1.66 * lengthScale;
    switch (config.engineType) {
      case 'single':
        return [[0, 0, zTail, 1.08]];
      case 'twin':
        return [
          [-0.36, -0.02, zTail, 0.78],
          [0.36, -0.02, zTail, 0.78],
        ];
      case 'triple':
        return [
          [0, 0.13, zTail, 0.85],
          [-0.45, -0.14, zTail + 0.05, 0.68],
          [0.45, -0.14, zTail + 0.05, 0.68],
        ];
      case 'high_power':
        return [[0, 0, zTail + 0.12, 1.36]];
      case 'futuristic':
        return [
          [-0.29, 0.14, zTail, 0.63],
          [0.29, 0.14, zTail, 0.63],
          [0, -0.19, zTail + 0.08, 0.86],
        ];
      default:
        return [[0, 0, zTail, 1]];
    }
  }, [config.engineType, lengthScale]);

  // Shared procedural textures (singleton cached in proceduralTextures.ts)
  const textures = useMemo(
    () => ({
      hullBump: getHullPanelTexture(),
      hullOverlay: getHullOverlayTexture(),
      hullRoughness: getHullRoughnessTexture(),
      carbonBump: getCarbonTexture(),
      carbonColor: getCarbonColorTexture(),
      decal: getAerospaceDecalTexture(),
      nozzleThermal: getNozzleThermalTexture(),
      hud: getCockpitHudTexture(),
      plume: getPlumeTexture(),
      glowSprite: getGlowSpriteTexture(),
    }),
    []
  );

  // Pooled & shared Materials (disposed on change / unmount)
  const mats = useMemo(() => {
    const isCarbon = config.bodyMaterial === 'carbon';
    const isChrome = config.bodyMaterial === 'chrome';
    const isMatte = config.bodyMaterial === 'matte';

    const hullPrimary = new THREE.MeshPhysicalMaterial({
      color: config.color,
      map: isCarbon ? textures.carbonColor : textures.hullOverlay,
      bumpMap: isCarbon ? textures.carbonBump : textures.hullBump,
      bumpScale: isCarbon ? 0.024 : isChrome ? 0.011 : 0.022,
      roughnessMap: isCarbon || isChrome ? null : textures.hullRoughness,
      metalness: isChrome ? 0.98 : isMatte ? 0.24 : isCarbon ? 0.38 : 0.85,
      roughness: isChrome ? 0.09 : isMatte ? 0.72 : isCarbon ? 0.32 : 0.28,
      clearcoat: isChrome ? 0.75 : isCarbon ? 0.62 : isMatte ? 0.06 : 0.34,
      clearcoatRoughness: isChrome ? 0.05 : isCarbon ? 0.14 : isMatte ? 0.52 : 0.18,
      sheen: isChrome ? 0.12 : 0.24,
      sheenColor: new THREE.Color('#FFE0A0'),
      sheenRoughness: 0.42,
      envMapIntensity: isChrome ? 1.45 : isMatte ? 0.85 : isCarbon ? 1.18 : 1.25,
    });

    const hullSecondary = new THREE.MeshStandardMaterial({
      color: '#1b2434',
      map: textures.hullOverlay,
      bumpMap: textures.hullBump,
      bumpScale: 0.018,
      roughnessMap: textures.hullRoughness,
      metalness: 0.88,
      roughness: 0.31,
      envMapIntensity: 1.18,
    });

    const darkTitanium = new THREE.MeshStandardMaterial({
      color: '#101724',
      bumpMap: textures.hullBump,
      bumpScale: 0.009,
      roughnessMap: textures.hullRoughness,
      metalness: 0.92,
      roughness: 0.25,
      envMapIntensity: 1.22,
    });

    const brightTitanium = new THREE.MeshStandardMaterial({
      color: '#d1d9e6',
      bumpMap: textures.hullBump,
      bumpScale: 0.007,
      roughnessMap: textures.hullRoughness,
      metalness: 0.96,
      roughness: 0.16,
      envMapIntensity: 1.35,
    });

    const gunmetalTrim = new THREE.MeshStandardMaterial({
      color: '#475569',
      bumpMap: textures.hullBump,
      bumpScale: 0.008,
      roughnessMap: textures.hullRoughness,
      metalness: 0.91,
      roughness: 0.26,
      envMapIntensity: 1.2,
    });

    const boltMetal = new THREE.MeshStandardMaterial({
      color: '#94a3b8',
      metalness: 0.95,
      roughness: 0.2,
      envMapIntensity: 1.25,
    });

    const accentTrim = new THREE.MeshStandardMaterial({
      color: config.accentColor,
      emissive: config.accentColor,
      emissiveIntensity: 1.35,
      metalness: 0.65,
      roughness: 0.22,
    });

    const warningDecal = new THREE.MeshStandardMaterial({
      map: textures.decal,
      bumpMap: textures.hullBump,
      bumpScale: 0.006,
      roughnessMap: textures.hullRoughness,
      metalness: 0.4,
      roughness: 0.44,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    const cockpitGlass = new THREE.MeshPhysicalMaterial({
      color: '#0c4a6e',
      emissive: '#075985',
      emissiveIntensity: 0.14,
      metalness: 0.22,
      roughness: 0.025,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      ior: 1.58,
      reflectivity: 1.0,
      envMapIntensity: 1.85,
      transparent: true,
      opacity: 0.62,
    });

    const cockpitInterior = new THREE.MeshStandardMaterial({
      color: '#090d16',
      metalness: 0.5,
      roughness: 0.6,
    });

    const cockpitHud = new THREE.MeshBasicMaterial({
      map: textures.hud,
      color: config.accentColor,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const nozzleBell = new THREE.MeshStandardMaterial({
      map: textures.nozzleThermal,
      bumpMap: textures.hullBump,
      bumpScale: 0.016,
      roughnessMap: textures.hullRoughness,
      emissive: '#E99B32',
      emissiveIntensity: 0.08,
      metalness: 0.94,
      roughness: 0.24,
      envMapIntensity: 1.32,
      side: THREE.DoubleSide,
    });

    const nozzleHeatLip = new THREE.MeshStandardMaterial({
      color: '#FFE0A0',
      emissive: '#E99B32',
      emissiveIntensity: 0.4,
      metalness: 0.5,
      roughness: 0.3,
    });

    const combustionGlow = new THREE.MeshStandardMaterial({
      color: flamePalette.core,
      emissive: flamePalette.throat,
      emissiveIntensity: 1.8,
      metalness: 0.2,
      roughness: 0.3,
    });

    const flameSheath = new THREE.MeshBasicMaterial({
      map: textures.plume,
      color: flamePalette.outer,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const flameOuter = new THREE.MeshBasicMaterial({
      map: textures.plume,
      color: flamePalette.outer,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const flameCore = new THREE.MeshBasicMaterial({
      map: textures.plume,
      color: flamePalette.core,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const shockDiamond = new THREE.MeshBasicMaterial({
      map: textures.glowSprite,
      color: flamePalette.core,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const ionHalo = new THREE.MeshStandardMaterial({
      color: flamePalette.light,
      emissive: flamePalette.light,
      emissiveIntensity: 2.2,
      metalness: 0.5,
      roughness: 0.2,
    });

    const trailMat = new THREE.MeshBasicMaterial({
      map: textures.glowSprite,
      color: flamePalette.light,
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const weaponLaser = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#00f0ff',
      emissiveIntensity: 2.2,
    });

    const weaponPlasma = new THREE.MeshStandardMaterial({
      color: '#22c55e',
      emissive: '#4ade80',
      emissiveIntensity: 2.4,
    });

    const weaponEnergy = new THREE.MeshStandardMaterial({
      color: '#c084fc',
      emissive: '#a855f7',
      emissiveIntensity: 2.6,
    });

    const auraWire = new THREE.MeshBasicMaterial({
      color: config.accentColor,
      wireframe: true,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const auraShell = new THREE.MeshBasicMaterial({
      color: config.accentColor,
      transparent: true,
      opacity: 0.06,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const navPort = new THREE.MeshBasicMaterial({ color: '#ef4444' });
    const navStarboard = new THREE.MeshBasicMaterial({ color: '#22d3ee' });

    const all = [
      hullPrimary,
      hullSecondary,
      darkTitanium,
      brightTitanium,
      gunmetalTrim,
      boltMetal,
      accentTrim,
      warningDecal,
      cockpitGlass,
      cockpitInterior,
      cockpitHud,
      nozzleBell,
      nozzleHeatLip,
      combustionGlow,
      flameSheath,
      flameOuter,
      flameCore,
      shockDiamond,
      ionHalo,
      trailMat,
      weaponLaser,
      weaponPlasma,
      weaponEnergy,
      auraWire,
      auraShell,
      navPort,
      navStarboard,
    ];

    return {
      hullPrimary,
      hullSecondary,
      darkTitanium,
      brightTitanium,
      gunmetalTrim,
      boltMetal,
      accentTrim,
      warningDecal,
      cockpitGlass,
      cockpitInterior,
      cockpitHud,
      nozzleBell,
      nozzleHeatLip,
      combustionGlow,
      flameSheath,
      flameOuter,
      flameCore,
      shockDiamond,
      ionHalo,
      trailMat,
      weaponLaser,
      weaponPlasma,
      weaponEnergy,
      auraWire,
      auraShell,
      navPort,
      navStarboard,
      all,
    };
  }, [config.bodyMaterial, config.color, config.accentColor, flamePalette, textures]);

  useEffect(() => {
    return () => {
      for (let i = 0; i < mats.all.length; i++) {
        mats.all[i].dispose();
      }
    };
  }, [mats]);

  // Pooled & shared Geometries (disposed on change / unmount)
  const geos = useMemo(() => {
    const coreTopRadius = hullRadius * (config.bodyShape === 'sleek' ? 0.84 : 0.94);
    const coreCyl = new THREE.CylinderGeometry(
      coreTopRadius,
      hullRadius,
      2.55 * lengthScale,
      config.bodyShape === 'military' ? 6 : radialSegs
    );
    const fwdCollar = new THREE.CylinderGeometry(
      coreTopRadius * 0.86,
      coreTopRadius * 1.01,
      0.34 * lengthScale,
      config.bodyShape === 'military' ? 6 : radialSegs
    );
    const aftBoatTail = new THREE.CylinderGeometry(
      hullRadius * 0.99,
      hullRadius * 0.84,
      0.42 * lengthScale,
      radialSegs
    );
    const bulkheadRing = new THREE.TorusGeometry(hullRadius * 0.995, 0.042, 10, radialSegs);
    const accentRing = new THREE.TorusGeometry(hullRadius * 0.955, 0.028, 10, radialSegs);
    const conduitPipe = new THREE.CylinderGeometry(0.032, 0.032, 2.05 * lengthScale, 8);
    const conduitClamp = new THREE.TorusGeometry(0.045, 0.012, 6, 12);
    const dorsalSpine = new THREE.BoxGeometry(0.2, 0.16, 1.55 * lengthScale);
    const ventralKeel = new THREE.BoxGeometry(hullRadius * 0.88, 0.12, 1.85 * lengthScale);
    const rcsPod = new THREE.BoxGeometry(0.14, 0.11, 0.24);
    const decalPlate = new THREE.BoxGeometry(0.32, 0.015, 0.16);
    const decalStrip = new THREE.BoxGeometry(0.18, 0.012, 0.44);
    const aftHeatShield = new THREE.TorusGeometry(hullRadius * 0.85, 0.036, 8, radialSegs);
    const boltHex = new THREE.CylinderGeometry(0.018, 0.018, 0.024, 6);

    // Body-shape specific fairings
    const milUpperDeck = new THREE.BoxGeometry(hullRadius * 1.52, 0.3, 2.1 * lengthScale);
    const milChine = new THREE.BoxGeometry(0.18, 0.18, 1.95 * lengthScale);
    const futBody = new THREE.CylinderGeometry(hullRadius * 0.7, hullRadius * 0.98, 2.25 * lengthScale, radialSegs);
    const futEnergyChannel = new THREE.BoxGeometry(0.11, 0.16, 2.05 * lengthScale);
    const heavyTank = new THREE.CylinderGeometry(0.23, 0.27, 2.15 * lengthScale, detailSegs);
    const heavyTankCap = new THREE.ConeGeometry(0.23, 0.38, detailSegs);

    // Cockpit geometries
    const canopyFrame = new THREE.SphereGeometry(0.36, detailSegs, 14);
    const canopyArch = new THREE.TorusGeometry(0.255, 0.018, 8, detailSegs, Math.PI);
    const canopyGlass = new THREE.SphereGeometry(0.32, radialSegs, 18);
    const cockpitTub = new THREE.BoxGeometry(0.38, 0.16, 0.62);
    const cockpitConsole = new THREE.BoxGeometry(0.28, 0.09, 0.14);
    const pilotSeat = new THREE.BoxGeometry(0.16, 0.22, 0.12);
    const hudGlass = new THREE.PlaneGeometry(0.22, 0.14);

    // Nose geometries
    const noseSharpCone = new THREE.ConeGeometry(hullRadius * 0.86, 1.24, radialSegs);
    const noseSharpPitot = new THREE.CylinderGeometry(0.013, 0.045, 0.36, 10);
    const noseRoundCyl = new THREE.CylinderGeometry(hullRadius * 0.68, hullRadius * 0.89, 0.52, radialSegs);
    const noseRoundDome = new THREE.SphereGeometry(hullRadius * 0.68, radialSegs, 18);
    const noseRoundEye = new THREE.SphereGeometry(0.11, 14, 14);
    const noseAeroCyl = new THREE.CylinderGeometry(hullRadius * 0.42, hullRadius * 0.88, 0.9, radialSegs);
    const noseAeroTip = new THREE.ConeGeometry(hullRadius * 0.42, 0.56, detailSegs);
    const noseAeroRing = new THREE.TorusGeometry(hullRadius * 0.54, 0.028, 10, detailSegs);
    const noseAeroPitot = new THREE.CylinderGeometry(0.011, 0.024, 0.44, 8);
    const noseCanard = createSweptWingGeometry(0.34, 0.22, 0.06, 0.04, 0.12, 0.026, false);

    // Wing & Stabilizer geometries (aerospace swept airfoils)
    const wingStandard = createSweptWingGeometry(1.32, 0.52, 0.48, 0.12, 0.38, 0.065, bevelWings);
    const wingWide = createSweptWingGeometry(2.02, 0.62, 0.56, 0.22, 0.44, 0.078, bevelWings);
    const wingAero = createSweptWingGeometry(1.66, 0.66, 0.42, -0.18, 0.48, 0.056, bevelWings);
    const wingFuturistic = createSweptWingGeometry(1.62, 0.36, 0.3, 0.02, 0.26, 0.052, bevelWings);
    const winglet = createVerticalTailGeometry(0.32, 0.24, 0.08, 0.22, 0.42, 0.045, false);
    const vTail = createVerticalTailGeometry(0.42, 0.36, 0.06, 0.34, 0.84, 0.065, bevelWings);
    const vTailAero = createVerticalTailGeometry(0.34, 0.28, 0.04, 0.28, 0.72, 0.055, bevelWings);
    const wingTipNode = new THREE.SphereGeometry(0.085, 12, 12);
    const navLightBulb = new THREE.SphereGeometry(0.04, 8, 8);
    const wingPylon = new THREE.BoxGeometry(0.09, 0.2, 0.58);

    // Weapon geometries
    const laserBody = new THREE.CylinderGeometry(0.072, 0.095, 0.96, 12);
    const laserEmitter = new THREE.CylinderGeometry(0.032, 0.036, 0.42, 10);
    const dualLaserBody = new THREE.CylinderGeometry(0.064, 0.082, 1.06, 12);
    const dualLaserEmitter = new THREE.CylinderGeometry(0.028, 0.032, 0.46, 10);
    const plasmaPod = new THREE.CylinderGeometry(0.125, 0.148, 0.88, 14);
    const plasmaOrb = new THREE.SphereGeometry(0.105, 12, 12);
    const plasmaCoil = new THREE.TorusGeometry(0.145, 0.018, 8, 16);
    const blasterPod = new THREE.BoxGeometry(0.24, 0.18, 0.94);
    const blasterRing = new THREE.TorusGeometry(0.088, 0.024, 10, 16);

    // Engine nozzle & plume geometries (reused across all nozzles!)
    const nozzleCollar = new THREE.CylinderGeometry(0.24, 0.275, 0.24, detailSegs);
    const nozzleBellGeo = new THREE.CylinderGeometry(0.195, 0.315, 0.36, radialSegs, 1, true);
    const nozzleRib = new THREE.TorusGeometry(0.265, 0.018, 8, radialSegs);
    const nozzleIris = new THREE.TorusGeometry(0.305, 0.022, 8, radialSegs);
    const nozzleStrut = new THREE.CylinderGeometry(0.016, 0.02, 0.26, 6);
    const chamberCore = new THREE.CylinderGeometry(0.175, 0.155, 0.16, detailSegs);
    const turbinePlug = new THREE.ConeGeometry(0.08, 0.22, detailSegs);
    const ionRing = new THREE.TorusGeometry(0.66, 0.038, 12, radialSegs);
    const flameSheathCone = new THREE.ConeGeometry(0.36, 1.55, 16, 1, true);
    const flameOuterCone = new THREE.ConeGeometry(0.24, 1.25, 16, 1, true);
    const flameCoreCone = new THREE.ConeGeometry(0.12, 0.72, 12);
    const shockDisc = new THREE.CircleGeometry(0.16, 16);

    // Exhaust particles & Aura
    const trailSphere = new THREE.SphereGeometry(0.5, 8, 8);
    const auraIco = new THREE.IcosahedronGeometry(1.06, 1);

    const all: THREE.BufferGeometry[] = [
      coreCyl,
      fwdCollar,
      aftBoatTail,
      bulkheadRing,
      accentRing,
      conduitPipe,
      conduitClamp,
      dorsalSpine,
      ventralKeel,
      rcsPod,
      decalPlate,
      decalStrip,
      aftHeatShield,
      boltHex,
      milUpperDeck,
      milChine,
      futBody,
      futEnergyChannel,
      heavyTank,
      heavyTankCap,
      canopyFrame,
      canopyArch,
      canopyGlass,
      cockpitTub,
      cockpitConsole,
      pilotSeat,
      hudGlass,
      noseSharpCone,
      noseSharpPitot,
      noseRoundCyl,
      noseRoundDome,
      noseRoundEye,
      noseAeroCyl,
      noseAeroTip,
      noseAeroRing,
      noseAeroPitot,
      noseCanard,
      wingStandard,
      wingWide,
      wingAero,
      wingFuturistic,
      winglet,
      vTail,
      vTailAero,
      wingTipNode,
      navLightBulb,
      wingPylon,
      laserBody,
      laserEmitter,
      dualLaserBody,
      dualLaserEmitter,
      plasmaPod,
      plasmaOrb,
      plasmaCoil,
      blasterPod,
      blasterRing,
      nozzleCollar,
      nozzleBellGeo,
      nozzleRib,
      nozzleIris,
      nozzleStrut,
      chamberCore,
      turbinePlug,
      ionRing,
      flameSheathCone,
      flameOuterCone,
      flameCoreCone,
      shockDisc,
      trailSphere,
      auraIco,
    ];

    return {
      coreCyl,
      fwdCollar,
      aftBoatTail,
      bulkheadRing,
      accentRing,
      conduitPipe,
      conduitClamp,
      dorsalSpine,
      ventralKeel,
      rcsPod,
      decalPlate,
      decalStrip,
      aftHeatShield,
      boltHex,
      milUpperDeck,
      milChine,
      futBody,
      futEnergyChannel,
      heavyTank,
      heavyTankCap,
      canopyFrame,
      canopyArch,
      canopyGlass,
      cockpitTub,
      cockpitConsole,
      pilotSeat,
      hudGlass,
      noseSharpCone,
      noseSharpPitot,
      noseRoundCyl,
      noseRoundDome,
      noseRoundEye,
      noseAeroCyl,
      noseAeroTip,
      noseAeroRing,
      noseAeroPitot,
      noseCanard,
      wingStandard,
      wingWide,
      wingAero,
      wingFuturistic,
      winglet,
      vTail,
      vTailAero,
      wingTipNode,
      navLightBulb,
      wingPylon,
      laserBody,
      laserEmitter,
      dualLaserBody,
      dualLaserEmitter,
      plasmaPod,
      plasmaOrb,
      plasmaCoil,
      blasterPod,
      blasterRing,
      nozzleCollar,
      nozzleBellGeo,
      nozzleRib,
      nozzleIris,
      nozzleStrut,
      chamberCore,
      turbinePlug,
      ionRing,
      flameSheathCone,
      flameOuterCone,
      flameCoreCone,
      shockDisc,
      trailSphere,
      auraIco,
      all,
    };
  }, [config.bodyShape, lengthScale, hullRadius, radialSegs, detailSegs, bevelWings]);

  useEffect(() => {
    return () => {
      for (let i = 0; i < geos.all.length; i++) {
        geos.all[i].dispose();
      }
    };
  }, [geos]);

  // Populate instanced bolts around structural bulkheads & dorsal spine (only on layout change)
  const boltCount = quality === 'low' ? 24 : quality === 'medium' ? 40 : 64;
  useLayoutEffect(() => {
    const inst = boltsRef.current;
    if (!inst) return;
    let idx = 0;
    const rings = quality === 'low' ? [-0.85, 0.85] : [-0.85, 0, 0.85];
    const perRing = quality === 'low' ? 8 : quality === 'medium' ? 10 : 16;

    for (let r = 0; r < rings.length && idx < boltCount; r++) {
      const z = rings[r] * lengthScale;
      for (let i = 0; i < perRing && idx < boltCount; i++) {
        const angle = (i / perRing) * Math.PI * 2;
        const bx = Math.cos(angle) * (hullRadius * 1.005);
        const by = Math.sin(angle) * (hullRadius * 1.005);
        BOLT_DUMMY.position.set(bx, by, z);
        BOLT_DUMMY.rotation.set(0, 0, angle - Math.PI / 2);
        BOLT_DUMMY.scale.setScalar(1);
        BOLT_DUMMY.updateMatrix();
        inst.setMatrixAt(idx++, BOLT_DUMMY.matrix);
      }
    }

    // Remaining bolts along dorsal spine fairing
    const remaining = boltCount - idx;
    for (let i = 0; i < remaining; i++) {
      const t = (i + 0.5) / Math.max(1, remaining);
      const side = i % 2 === 0 ? 1 : -1;
      BOLT_DUMMY.position.set(side * 0.08, hullRadius * 0.96, (-0.35 + t * 1.4) * lengthScale);
      BOLT_DUMMY.rotation.set(0, 0, 0);
      BOLT_DUMMY.scale.setScalar(0.95);
      BOLT_DUMMY.updateMatrix();
      inst.setMatrixAt(idx++, BOLT_DUMMY.matrix);
    }

    inst.count = idx;
    inst.instanceMatrix.needsUpdate = true;
  }, [boltCount, hullRadius, lengthScale, quality]);

  // Smooth delta-time startup, shutdown, flight, and boost animation loop (zero per-frame allocations)
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const anim = animRef.current;
    anim.elapsed += dt;

    const isActive = engineActive && throttle > 0.02;
    if (isActive && !anim.wasActive) {
      anim.ignitionFlash = 1.0;
    }
    anim.wasActive = isActive;

    const targetIgnition = isActive ? 1.0 : 0.0;
    anim.ignition = THREE.MathUtils.damp(anim.ignition, targetIgnition, isActive ? 4.8 : 3.6, dt);
    anim.ignitionFlash = THREE.MathUtils.damp(anim.ignitionFlash, 0.0, 4.2, dt);
    anim.throttle = THREE.MathUtils.damp(anim.throttle, isActive ? throttle : 0, 7.5, dt);
    anim.boost = THREE.MathUtils.damp(anim.boost, boosting && isActive ? 1.0 : 0.0, 7.0, dt);

    const t = anim.elapsed;
    const activePower = anim.ignition * (0.45 + anim.throttle * 0.65 + anim.boost * 0.72 + anim.ignitionFlash * 0.45);
    const targetHeat = isActive ? Math.min(1.4, 0.3 + anim.throttle * 0.5 + anim.boost * 0.6) : 0.0;
    anim.nozzleHeat = THREE.MathUtils.damp(anim.nozzleHeat, targetHeat, isActive ? 3.2 : 1.4, dt);
    const engineCount = engineOffsets.length;

    // Airframe micro-vibration on boost & subtle aerodynamic flight breathing
    if (airframeGroupRef.current) {
      const vib = anim.boost * 0.009 * anim.ignition;
      airframeGroupRef.current.position.x = Math.sin(t * 48) * vib;
      airframeGroupRef.current.position.y = Math.sin(t * 2.2) * 0.012 + Math.cos(t * 54) * vib;
      airframeGroupRef.current.rotation.z = Math.sin(t * 1.4) * 0.015;
    }

    // Combustion throat, thermal nozzle bell heat glow & exhaust plume animations via indexed loops
    mats.combustionGlow.emissiveIntensity = 0.25 + activePower * 2.6;
    mats.nozzleBell.emissiveIntensity = anim.nozzleHeat * 0.48;
    mats.nozzleHeatLip.emissiveIntensity = anim.nozzleHeat * 1.5 + anim.ignitionFlash * 0.8;
    mats.flameSheath.opacity = THREE.MathUtils.clamp(anim.ignition * (0.24 + anim.boost * 0.22), 0, 0.48);
    mats.flameOuter.opacity = THREE.MathUtils.clamp(anim.ignition * (0.58 + anim.boost * 0.28), 0, 0.92);
    mats.flameCore.opacity = THREE.MathUtils.clamp(anim.ignition * (0.82 + anim.boost * 0.16), 0, 0.98);
    mats.shockDiamond.opacity = THREE.MathUtils.clamp(anim.ignition * (0.4 + anim.boost * 0.48), 0, 0.95);

    for (let i = 0; i < engineCount; i++) {
      const flicker = 0.91 + Math.sin(t * 38 + i * 2.3) * 0.09 + Math.cos(t * 57 + i) * 0.05;
      const widthScale = (0.75 + anim.ignition * 0.25 + anim.boost * 0.26) * (0.96 + flicker * 0.04);
      const lengthPlume = Math.max(0.001, activePower * flicker);

      const sheath = flameSheathRefs.current[i];
      if (sheath) {
        sheath.visible = anim.ignition > 0.04;
        sheath.scale.set(widthScale * 1.12, lengthPlume * 1.14, widthScale * 1.12);
      }

      const outer = flameOuterRefs.current[i];
      if (outer) {
        outer.visible = anim.ignition > 0.02;
        outer.scale.set(widthScale, lengthPlume, widthScale);
      }

      const core = flameCoreRefs.current[i];
      if (core) {
        core.visible = anim.ignition > 0.02;
        core.scale.set(widthScale * 0.95, lengthPlume * 0.98, widthScale * 0.95);
      }

      const shock = shockRingRefs.current[i];
      if (shock) {
        shock.visible = anim.ignition > 0.08;
        const shockPulse = 0.85 + Math.sin(t * 32 + i) * 0.18 + anim.boost * 0.45;
        shock.scale.setScalar(shockPulse * anim.ignition);
      }

      const iris = nozzleIrisRefs.current[i];
      if (iris) {
        const irisDilate = 1.0 + anim.boost * 0.11 + anim.ignitionFlash * 0.06;
        iris.scale.set(irisDilate, irisDilate, 1.0);
      }
    }

    if (ionRingRef.current) {
      const spinRate = 1.2 + anim.ignition * (2.6 + anim.boost * 3.8);
      anim.ionAngle += spinRate * dt;
      ionRingRef.current.rotation.z = anim.ionAngle;
      mats.ionHalo.emissiveIntensity = 0.5 + activePower * 2.1;
    }

    if (thrusterLightRef.current) {
      thrusterLightRef.current.intensity = anim.ignition * (1.8 + anim.throttle * 1.4 + anim.boost * 3.2);
    }

    if (auraOuterRef.current && config.energyAura) {
      auraOuterRef.current.rotation.y += 0.65 * dt;
      auraOuterRef.current.rotation.x = Math.sin(t * 0.9) * 0.22;
      const pulse = 1 + Math.sin(t * 3.8) * 0.024 + anim.boost * 0.04;
      auraOuterRef.current.scale.set(1.36 * pulse, 1.12 * pulse, 2.32 * lengthScale * pulse);
    }
    if (auraInnerRef.current && config.energyAura) {
      auraInnerRef.current.rotation.y -= 0.42 * dt;
    }

    if (trailRef.current && showExhaustParticles && config.particleTrails) {
      const speedMul = 1.1 + anim.throttle * 0.7 + anim.boost * 1.45;
      const zStart = 1.92 * lengthScale;
      const reach = (boosting ? 6.0 : 3.5) * Math.max(0.25, anim.ignition);
      for (let i = 0; i < trailCount; i++) {
        const seed = trailSeeds[i];
        const age = (seed.offset + t * speedMul) % 1;
        const spread = age * (anim.boost > 0.3 ? 0.56 : 0.34);
        dummy.position.set(
          seed.jitterX * spread * 3.0,
          seed.jitterY * spread * 3.0,
          zStart + age * reach
        );
        const s = anim.ignition * (1 - age) * (0.14 + anim.boost * 0.13);
        dummy.scale.setScalar(Math.max(0.001, s));
        dummy.updateMatrix();
        trailRef.current.setMatrixAt(i, dummy.matrix);
      }
      trailRef.current.count = trailCount;
      trailRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  const strutAngles = quality === 'low' ? [0, 2.094, 4.188] : [0, 1.571, 3.142, 4.712];

  return (
    <group scale={scale}>
      <group ref={airframeGroupRef}>
        {/* ================= MAIN MULTI-SECTION FUSELAGE ================= */}
        {/* Core Pressure Hull */}
        <mesh geometry={geos.coreCyl} material={mats.hullPrimary} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow />

        {/* Forward Avionics Collar */}
        <mesh
          geometry={geos.fwdCollar}
          material={mats.hullSecondary}
          position={[0, 0, -1.38 * lengthScale]}
          rotation={[-Math.PI / 2, 0, 0]}
          castShadow
        />

        {/* Aft Propulsion Boat-Tail Fairing */}
        <mesh
          geometry={geos.aftBoatTail}
          material={mats.darkTitanium}
          position={[0, 0, 1.44 * lengthScale]}
          rotation={[-Math.PI / 2, 0, 0]}
          castShadow
        />

        {/* Structural Bulkhead Rib Rings */}
        {[-0.85, 0, 0.85].map((zRatio, i) => (
          <mesh
            key={`rib-${i}`}
            geometry={geos.bulkheadRing}
            material={mats.darkTitanium}
            position={[0, 0, zRatio * lengthScale]}
          />
        ))}

        {/* Accent Energy Trim Ring */}
        <mesh
          geometry={geos.accentRing}
          material={mats.accentTrim}
          position={[0, 0, -0.58 * lengthScale]}
        />

        {/* Dorsal Avionics Spine & Ventral Thermal Keel */}
        <mesh
          geometry={geos.dorsalSpine}
          material={mats.hullSecondary}
          position={[0, hullRadius * 0.88, 0.34 * lengthScale]}
          castShadow
        />
        <mesh
          geometry={geos.ventralKeel}
          material={mats.darkTitanium}
          position={[0, -hullRadius * 0.88, 0.12 * lengthScale]}
        />

        {/* Aerospace Warning Marking Plates & Aft Heat Shield */}
        <mesh
          geometry={geos.decalPlate}
          material={mats.warningDecal}
          position={[0, hullRadius * 0.97, 0.95 * lengthScale]}
        />
        {quality !== 'low' && (
          <mesh
            geometry={geos.decalStrip}
            material={mats.warningDecal}
            position={[0, hullRadius * 0.92, -1.04 * lengthScale]}
          />
        )}
        <mesh
          geometry={geos.aftHeatShield}
          material={mats.gunmetalTrim}
          position={[0, 0, 1.64 * lengthScale]}
        />
        {[-1, 1].map((side) => (
          <mesh
            key={`decal-${side}`}
            geometry={geos.decalPlate}
            material={mats.warningDecal}
            position={[side * hullRadius * 0.96, 0.02, 0.72 * lengthScale]}
            rotation={[0, 0, side * -Math.PI / 2]}
          />
        ))}

        {/* Port & Starboard Propellant Conduits + Clamps */}
        {[-1, 1].map((side) => (
          <group key={`pipe-${side}`}>
            <mesh
              geometry={geos.conduitPipe}
              material={mats.gunmetalTrim}
              position={[side * (hullRadius * 0.95), 0.16, 0.22 * lengthScale]}
              rotation={[-Math.PI / 2, 0, 0]}
            />
            {quality !== 'low' &&
              [-0.45, 0.25, 0.95].map((cz, ci) => (
                <mesh
                  key={`clamp-${ci}`}
                  geometry={geos.conduitClamp}
                  material={mats.brightTitanium}
                  position={[side * (hullRadius * 0.95), 0.16, cz * lengthScale]}
                />
              ))}
          </group>
        ))}

        {/* Forward RCS Thruster Pods */}
        {[-1, 1].map((side) => (
          <mesh
            key={`rcs-${side}`}
            geometry={geos.rcsPod}
            material={mats.darkTitanium}
            position={[side * hullRadius * 0.93, -0.04, -0.96 * lengthScale]}
          />
        ))}

        {/* Instanced Structural Hex Bolts / Rivets */}
        <instancedMesh
          ref={boltsRef}
          args={[geos.boltHex, mats.boltMetal, boltCount]}
        />

        {/* ================= BODY SHAPE SPECIALIZATIONS ================= */}
        {config.bodyShape === 'military' && (
          <>
            <mesh
              geometry={geos.milUpperDeck}
              material={mats.hullPrimary}
              position={[0, 0.19, 0.1 * lengthScale]}
              castShadow
            />
            {[-1, 1].map((side) => (
              <mesh
                key={`chine-${side}`}
                geometry={geos.milChine}
                material={mats.hullSecondary}
                position={[side * hullRadius * 0.94, 0.08, 0.15 * lengthScale]}
                rotation={[0, 0, side * 0.45]}
              />
            ))}
          </>
        )}

        {config.bodyShape === 'futuristic' && (
          <>
            <mesh
              geometry={geos.futBody}
              material={mats.hullPrimary}
              position={[0, 0, 0.18 * lengthScale]}
              rotation={[-Math.PI / 2, 0, 0]}
              scale={[1.45, 1, 0.54]}
              castShadow
            />
            <mesh
              geometry={geos.futEnergyChannel}
              material={mats.accentTrim}
              position={[0, 0.31, 0.16 * lengthScale]}
            />
          </>
        )}

        {config.bodyShape === 'heavy' && (
          <>
            {[-1, 1].map((side) => (
              <group key={`tank-${side}`} position={[side * (hullRadius * 0.89), -0.05, 0.2 * lengthScale]}>
                <mesh
                  geometry={geos.heavyTank}
                  material={mats.hullSecondary}
                  rotation={[-Math.PI / 2, 0, 0]}
                  castShadow
                />
                <mesh
                  geometry={geos.heavyTankCap}
                  material={mats.gunmetalTrim}
                  position={[0, 0, -1.26 * lengthScale]}
                  rotation={[-Math.PI / 2, 0, 0]}
                />
              </group>
            ))}
          </>
        )}

        {/* ================= CLEARCOAT GLASS COCKPIT & HUD ================= */}
        <group position={[0, hullRadius * 0.72, -0.52 * lengthScale]}>
          <mesh
            geometry={geos.canopyFrame}
            material={mats.darkTitanium}
            position={[0, -0.05, 0.06]}
            scale={[0.92, 0.72, 1.88]}
            castShadow
          />
          <mesh
            geometry={geos.cockpitTub}
            material={mats.cockpitInterior}
            position={[0, -0.02, 0.05]}
          />
          {quality !== 'low' && (
            <>
              <mesh
                geometry={geos.cockpitConsole}
                material={mats.darkTitanium}
                position={[0, 0.03, -0.17]}
              />
              <mesh
                geometry={geos.canopyArch}
                material={mats.darkTitanium}
                position={[0, 0.04, 0.08]}
              />
              <mesh
                geometry={geos.pilotSeat}
                material={mats.gunmetalTrim}
                position={[0, 0.04, 0.14]}
                rotation={[-0.22, 0, 0]}
              />
            </>
          )}
          <mesh
            geometry={geos.hudGlass}
            material={mats.cockpitHud}
            position={[0, 0.07, -0.18]}
            rotation={[-0.45, 0, 0]}
          />
          <mesh
            geometry={geos.canopyGlass}
            material={mats.cockpitGlass}
            position={[0, 0.05, 0]}
            scale={[0.78, 0.7, 1.66]}
          />
        </group>

        {/* ================= NOSE CONE VARIANTS ================= */}
        <group position={[0, 0, -bodyHalfLen]}>
          {config.noseType === 'sharp' && (
            <>
              <mesh
                geometry={geos.noseSharpCone}
                material={mats.hullPrimary}
                position={[0, 0, -0.64]}
                rotation={[-Math.PI / 2, 0, 0]}
                castShadow
              />
              <mesh
                geometry={geos.noseSharpPitot}
                material={mats.brightTitanium}
                position={[0, 0, -1.38]}
                rotation={[-Math.PI / 2, 0, 0]}
              />
            </>
          )}

          {config.noseType === 'rounded' && (
            <>
              <mesh
                geometry={geos.noseRoundCyl}
                material={mats.hullPrimary}
                position={[0, 0, -0.26]}
                rotation={[-Math.PI / 2, 0, 0]}
                castShadow
              />
              <mesh
                geometry={geos.noseRoundDome}
                material={mats.hullPrimary}
                position={[0, 0, -0.52]}
                scale={[1, 1, 1.24]}
              />
              <mesh
                geometry={geos.noseRoundEye}
                material={mats.accentTrim}
                position={[0, 0, -0.96]}
              />
            </>
          )}

          {config.noseType === 'aerodynamic' && (
            <>
              <mesh
                geometry={geos.noseAeroCyl}
                material={mats.hullPrimary}
                position={[0, 0, -0.45]}
                rotation={[-Math.PI / 2, 0, 0]}
                castShadow
              />
              <mesh
                geometry={geos.noseAeroTip}
                material={mats.brightTitanium}
                position={[0, 0, -1.16]}
                rotation={[-Math.PI / 2, 0, 0]}
              />
              <mesh
                geometry={geos.noseAeroRing}
                material={mats.accentTrim}
                position={[0, 0, -0.76]}
              />
              <mesh
                geometry={geos.noseAeroPitot}
                material={mats.gunmetalTrim}
                position={[0, 0, -1.58]}
                rotation={[-Math.PI / 2, 0, 0]}
              />
              {/* Forward Canard Fins */}
              <mesh
                geometry={geos.noseCanard}
                material={mats.hullSecondary}
                position={[hullRadius * 0.6, -0.04, -0.36]}
                rotation={[-Math.PI / 2, 0, 0]}
              />
              <mesh
                geometry={geos.noseCanard}
                material={mats.hullSecondary}
                position={[-hullRadius * 0.6, -0.04, -0.36]}
                rotation={[Math.PI / 2, 0, Math.PI]}
              />
            </>
          )}
        </group>

        {/* ================= SWEPT AIRFOIL WINGS & STABILIZERS ================= */}
        <group position={[0, -0.04, 0.45 * lengthScale]}>
          {config.wingType === 'standard' && (
            <>
              <mesh
                geometry={geos.wingStandard}
                material={mats.hullPrimary}
                position={[hullRadius * 0.82, 0, 0.08]}
                rotation={[-Math.PI / 2, 0, 0]}
                castShadow
              />
              <mesh
                geometry={geos.wingStandard}
                material={mats.hullPrimary}
                position={[-hullRadius * 0.82, 0, 0.08]}
                rotation={[Math.PI / 2, 0, Math.PI]}
                castShadow
              />
              <mesh
                geometry={geos.winglet}
                material={mats.accentTrim}
                position={[hullRadius * 0.82 + 1.3, 0.02, 0.21]}
                rotation={[0, -Math.PI / 2, 0]}
              />
              <mesh
                geometry={geos.winglet}
                material={mats.accentTrim}
                position={[-(hullRadius * 0.82 + 1.3), 0.02, 0.21]}
                rotation={[0, -Math.PI / 2, 0]}
              />
              <mesh
                geometry={geos.navLightBulb}
                material={mats.navStarboard}
                position={[hullRadius * 0.82 + 1.3, 0.44, 0.28]}
              />
              <mesh
                geometry={geos.navLightBulb}
                material={mats.navPort}
                position={[-(hullRadius * 0.82 + 1.3), 0.44, 0.28]}
              />
              <mesh
                geometry={geos.vTail}
                material={mats.hullPrimary}
                position={[0, hullRadius * 0.88, 0.36]}
                rotation={[0, -Math.PI / 2, 0]}
                castShadow
              />
            </>
          )}

          {config.wingType === 'wide' && (
            <>
              <mesh
                geometry={geos.wingWide}
                material={mats.hullPrimary}
                position={[hullRadius * 0.8, -0.04, 0.05]}
                rotation={[-Math.PI / 2, 0, 0]}
                castShadow
              />
              <mesh
                geometry={geos.wingWide}
                material={mats.hullPrimary}
                position={[-hullRadius * 0.8, -0.04, 0.05]}
                rotation={[Math.PI / 2, 0, Math.PI]}
                castShadow
              />
              {[-1, 1].map((side) => (
                <group key={`wide-pod-${side}`}>
                  <mesh
                    geometry={geos.winglet}
                    material={mats.hullSecondary}
                    position={[side * (hullRadius * 0.8 + 1.98), -0.02, 0.16]}
                    rotation={[0, -Math.PI / 2, 0]}
                  />
                  <mesh
                    geometry={geos.wingPylon}
                    material={mats.darkTitanium}
                    position={[side * (hullRadius + 0.9), -0.14, 0.04]}
                  />
                </group>
              ))}
              <mesh
                geometry={geos.vTail}
                material={mats.hullPrimary}
                position={[0, hullRadius * 0.88, 0.32]}
                rotation={[0, -Math.PI / 2, 0]}
                castShadow
              />
            </>
          )}

          {config.wingType === 'aerodynamic' && (
            <>
              <group position={[hullRadius * 0.8, -0.02, 0.04]} rotation={[0, 0, -0.06]}>
                <mesh
                  geometry={geos.wingAero}
                  material={mats.hullPrimary}
                  rotation={[-Math.PI / 2, 0, 0]}
                  castShadow
                />
              </group>
              <group position={[-hullRadius * 0.8, -0.02, 0.04]} rotation={[0, 0, 0.06]}>
                <mesh
                  geometry={geos.wingAero}
                  material={mats.hullPrimary}
                  rotation={[Math.PI / 2, 0, Math.PI]}
                  castShadow
                />
              </group>
              {[-1, 1].map((side) => (
                <group key={`aero-fin-${side}`}>
                  <group position={[side * (hullRadius * 0.8 + 1.62), -0.1, 0.36]} rotation={[0, 0, side * -0.22]}>
                    <mesh
                      geometry={geos.winglet}
                      material={mats.accentTrim}
                      rotation={[0, -Math.PI / 2, 0]}
                    />
                  </group>
                  <group position={[side * 0.34, hullRadius * 0.85, 0.44]} rotation={[0, 0, side * -0.36]}>
                    <mesh
                      geometry={geos.vTailAero}
                      material={mats.hullPrimary}
                      rotation={[0, -Math.PI / 2, 0]}
                      castShadow
                    />
                  </group>
                </group>
              ))}
            </>
          )}

          {config.wingType === 'futuristic' && (
            <>
              {/* Upper X-foils */}
              <group position={[hullRadius * 0.78, 0.14, 0.12]} rotation={[0, 0, 0.28]}>
                <mesh
                  geometry={geos.wingFuturistic}
                  material={mats.hullPrimary}
                  rotation={[-Math.PI / 2, 0, 0]}
                  castShadow
                />
              </group>
              <group position={[-hullRadius * 0.78, 0.14, 0.12]} rotation={[0, 0, -0.28]}>
                <mesh
                  geometry={geos.wingFuturistic}
                  material={mats.hullPrimary}
                  rotation={[Math.PI / 2, 0, Math.PI]}
                  castShadow
                />
              </group>
              {/* Lower X-foils */}
              <group position={[hullRadius * 0.78, -0.14, 0.12]} rotation={[0, 0, -0.28]}>
                <mesh
                  geometry={geos.wingFuturistic}
                  material={mats.hullPrimary}
                  rotation={[-Math.PI / 2, 0, 0]}
                  castShadow
                />
              </group>
              <group position={[-hullRadius * 0.78, -0.14, 0.12]} rotation={[0, 0, 0.28]}>
                <mesh
                  geometry={geos.wingFuturistic}
                  material={mats.hullPrimary}
                  rotation={[Math.PI / 2, 0, Math.PI]}
                  castShadow
                />
              </group>
              {/* Energy Wingtip Capacitors */}
              {[-1, 1].map((side) => (
                <group key={`xf-tip-${side}`}>
                  <mesh
                    geometry={geos.wingTipNode}
                    material={mats.accentTrim}
                    position={[side * (hullRadius * 0.78 + 1.56), 0.59, 0.24]}
                  />
                  <mesh
                    geometry={geos.wingTipNode}
                    material={mats.accentTrim}
                    position={[side * (hullRadius * 0.78 + 1.56), -0.59, 0.24]}
                  />
                </group>
              ))}
            </>
          )}
        </group>

        {/* ================= WEAPON MOUNTS ================= */}
        <group>
          {config.weaponType === 'laser' && (
            <group position={[0, -hullRadius - 0.12, -0.55 * lengthScale]}>
              <mesh geometry={geos.laserBody} material={mats.darkTitanium} rotation={[-Math.PI / 2, 0, 0]} />
              <mesh
                geometry={geos.laserEmitter}
                material={mats.weaponLaser}
                position={[0, 0, -0.54]}
                rotation={[-Math.PI / 2, 0, 0]}
              />
            </group>
          )}

          {config.weaponType === 'dual_laser' &&
            [-1, 1].map((side) => (
              <group key={`dl-${side}`} position={[side * (hullRadius + 0.96), -0.06, -0.16]}>
                <mesh geometry={geos.dualLaserBody} material={mats.hullSecondary} rotation={[-Math.PI / 2, 0, 0]} />
                <mesh
                  geometry={geos.dualLaserEmitter}
                  material={mats.weaponLaser}
                  position={[0, 0, -0.62]}
                  rotation={[-Math.PI / 2, 0, 0]}
                />
              </group>
            ))}

          {config.weaponType === 'plasma' &&
            [-1, 1].map((side) => (
              <group key={`pl-${side}`} position={[side * (hullRadius + 0.38), -0.22, -0.35 * lengthScale]}>
                <mesh geometry={geos.plasmaPod} material={mats.darkTitanium} rotation={[-Math.PI / 2, 0, 0]} />
                <mesh geometry={geos.plasmaCoil} material={mats.gunmetalTrim} position={[0, 0, -0.22]} />
                <mesh geometry={geos.plasmaOrb} material={mats.weaponPlasma} position={[0, 0, -0.46]} />
              </group>
            ))}

          {config.weaponType === 'energy_blaster' &&
            [-1, 1].map((side) => (
              <group key={`eb-${side}`} position={[side * (hullRadius + 0.56), 0.12, -0.45 * lengthScale]}>
                <mesh geometry={geos.blasterPod} material={mats.hullSecondary} />
                <mesh geometry={geos.blasterRing} material={mats.weaponEnergy} position={[0, 0, -0.52]} />
              </group>
            ))}
        </group>

        {/* ================= MULTI-PART ENGINE NOZZLES & CHAMBERS ================= */}
        {engineOffsets.map(([ex, ey, ez, escale], idx) => (
          <group key={`eng-${idx}`} position={[ex, ey, ez]} scale={escale}>
            {/* Turbopump Housing Collar */}
            <mesh
              geometry={geos.nozzleCollar}
              material={mats.darkTitanium}
              position={[0, 0, -0.15]}
              rotation={[-Math.PI / 2, 0, 0]}
            />
            {/* Hydraulic Vectoring Actuator Struts */}
            {strutAngles.map((ang, si) => (
              <mesh
                key={`st-${si}`}
                geometry={geos.nozzleStrut}
                material={mats.brightTitanium}
                position={[Math.cos(ang) * 0.25, Math.sin(ang) * 0.25, -0.02]}
                rotation={[Math.PI / 2, 0, ang]}
              />
            ))}
            {/* Regenerative Heat-Tempered Outer Bell */}
            <mesh
              geometry={geos.nozzleBellGeo}
              material={mats.nozzleBell}
              position={[0, 0, 0.08]}
              rotation={[-Math.PI / 2, 0, 0]}
            />
            {/* Cooling Ribs & Articulated Iris Collar */}
            <mesh geometry={geos.nozzleRib} material={mats.gunmetalTrim} position={[0, 0, 0.02]} />
            <mesh
              ref={(el) => {
                nozzleIrisRefs.current[idx] = el;
              }}
              geometry={geos.nozzleIris}
              material={mats.darkTitanium}
              position={[0, 0, 0.22]}
            />
            <mesh
              geometry={geos.nozzleIris}
              material={mats.nozzleHeatLip}
              position={[0, 0, 0.2]}
              scale={[0.96, 0.96, 0.8]}
            />
            {/* Inner Glowing Combustion Chamber Throat & Turbine Plug */}
            <mesh
              geometry={geos.chamberCore}
              material={mats.combustionGlow}
              position={[0, 0, -0.02]}
              rotation={[-Math.PI / 2, 0, 0]}
            />
            <mesh
              geometry={geos.turbinePlug}
              material={mats.darkTitanium}
              position={[0, 0, 0.07]}
              rotation={[Math.PI / 2, 0, 0]}
            />
          </group>
        ))}

        {/* Futuristic Ion Halo Ring */}
        {config.engineType === 'futuristic' && (
          <mesh
            ref={ionRingRef}
            geometry={geos.ionRing}
            material={mats.ionHalo}
            position={[0, 0, 1.9 * lengthScale]}
          />
        )}

        {/* ================= DYNAMIC VOLUMETRIC EXHAUST PLUMES ================= */}
        {engineOffsets.map(([ex, ey, ez, escale], idx) => (
          <group key={`plume-${idx}`} position={[ex, ey, ez + 0.22 * escale]} scale={escale}>
            {quality !== 'low' && (
              <mesh
                ref={(el) => {
                  flameSheathRefs.current[idx] = el;
                }}
                geometry={geos.flameSheathCone}
                material={mats.flameSheath}
                position={[0, 0, 0.7]}
                rotation={[Math.PI / 2, 0, 0]}
              />
            )}
            <mesh
              ref={(el) => {
                flameOuterRefs.current[idx] = el;
              }}
              geometry={geos.flameOuterCone}
              material={mats.flameOuter}
              position={[0, 0, 0.56]}
              rotation={[Math.PI / 2, 0, 0]}
            />
            <mesh
              ref={(el) => {
                flameCoreRefs.current[idx] = el;
              }}
              geometry={geos.flameCoreCone}
              material={mats.flameCore}
              position={[0, 0, 0.3]}
              rotation={[Math.PI / 2, 0, 0]}
            />
            {quality !== 'low' && (
              <mesh
                ref={(el) => {
                  shockRingRefs.current[idx] = el;
                }}
                geometry={geos.shockDisc}
                material={mats.shockDiamond}
                position={[0, 0, 0.36]}
              />
            )}
          </group>
        ))}

        {/* Dynamic Engine Thrust Point Light (disabled on low quality for max perf) */}
        {quality !== 'low' && (
          <pointLight
            ref={thrusterLightRef}
            position={[0, 0, 2.25 * lengthScale]}
            color={flamePalette.light}
            intensity={boosting ? 5.2 : 2.6}
            distance={10}
            decay={2}
          />
        )}

        {/* Engine Exhaust Particle Stream */}
        {showExhaustParticles && config.particleTrails && (
          <instancedMesh
            ref={trailRef}
            args={[geos.trailSphere, mats.trailMat, MAX_TRAIL_PARTICLES]}
            frustumCulled={false}
          />
        )}

        {/* ================= ENERGY AURA SHIELD ================= */}
        {config.energyAura && (
          <group>
            <mesh
              ref={auraOuterRef}
              geometry={geos.auraIco}
              material={mats.auraWire}
              scale={[1.36, 1.12, 2.32 * lengthScale]}
            />
            {quality === 'high' && (
              <mesh
                ref={auraInnerRef}
                geometry={geos.auraIco}
                material={mats.auraShell}
                scale={[1.32, 1.08, 2.26 * lengthScale]}
              />
            )}
          </group>
        )}
      </group>
    </group>
  );
};
