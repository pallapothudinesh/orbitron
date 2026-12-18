import * as THREE from 'three';

export interface RacerVisualSlot {
  root: THREE.Group;
  flame: THREE.Mesh;
  color: string;
  name: string;
}

export interface ModeSpecialResources {
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
  gateRingGeo: THREE.BufferGeometry;
  gateRingMat: THREE.Material;
  gateCoreGeo: THREE.BufferGeometry;
  gateCoreMat: THREE.Material;
  crystalGeo: THREE.BufferGeometry;
  crystalMat: THREE.Material;
  trackRailGeo: THREE.BufferGeometry;
  trackRailMat: THREE.Material;
  racers: RacerVisualSlot[];
  racerContainer: THREE.Group;
}

const RACER_COLORS = ['#ef4444', '#a855f7', '#10b981'] as const;
const RACER_NAMES = ['Valkyrie Red', 'Phantom Violet', 'Apex Emerald'] as const;

export function createModeSpecialResources(): ModeSpecialResources {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Holographic Checkpoint / Location Survey Gate
  const gateRingGeo = trackGeo(new THREE.TorusGeometry(3.4, 0.22, 12, 32));
  const gateRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#ffffff',
      toneMapped: false,
    })
  );

  const gateCoreGeo = trackGeo(new THREE.TorusGeometry(2.75, 0.08, 8, 28));
  const gateCoreMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );

  // Resource Crystal / Nebula Core
  const crystalGeo = trackGeo(new THREE.OctahedronGeometry(0.85, 0));
  crystalGeo.scale(0.8, 1.45, 0.8);
  const crystalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#34d399',
      emissiveIntensity: 0.9,
      metalness: 0.45,
      roughness: 0.18,
    })
  );

  // Space Racing Track Guide Rails
  const trackRailGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.12, 22));
  const trackRailMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#00f0ff',
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );

  // 3 Reusable AI Racer Craft
  const racerHullGeo = trackGeo(new THREE.ConeGeometry(0.68, 3.0, 8));
  racerHullGeo.rotateX(-Math.PI / 2);
  const racerWingGeo = trackGeo(new THREE.BoxGeometry(2.6, 0.09, 0.85));
  const racerCockpitGeo = trackGeo(new THREE.SphereGeometry(0.28, 12, 10));
  const racerFlameGeo = trackGeo(new THREE.ConeGeometry(0.24, 1.35, 10));
  racerFlameGeo.rotateX(Math.PI / 2);

  const cockpitMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0.7,
      metalness: 0.3,
      roughness: 0.1,
    })
  );
  const flameMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#00f0ff',
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );

  const racerContainer = new THREE.Group();
  const racers: RacerVisualSlot[] = RACER_COLORS.map((color, idx) => {
    const root = new THREE.Group();
    root.visible = false;

    const hullMat = trackMat(
      new THREE.MeshStandardMaterial({
        color,
        metalness: 0.82,
        roughness: 0.24,
      })
    );
    const hull = new THREE.Mesh(racerHullGeo, hullMat);
    const wings = new THREE.Mesh(racerWingGeo, hullMat);
    wings.position.set(0, -0.05, 0.45);
    const cockpit = new THREE.Mesh(racerCockpitGeo, cockpitMat);
    cockpit.position.set(0, 0.28, -0.3);
    cockpit.scale.set(0.8, 0.65, 1.6);

    const flame = new THREE.Mesh(racerFlameGeo, flameMat);
    flame.position.set(0, 0, 2.05);

    root.add(hull, wings, cockpit, flame);
    racerContainer.add(root);

    return {
      root,
      flame,
      color,
      name: RACER_NAMES[idx],
    };
  });

  return {
    geometries,
    materials,
    gateRingGeo,
    gateRingMat,
    gateCoreGeo,
    gateCoreMat,
    crystalGeo,
    crystalMat,
    trackRailGeo,
    trackRailMat,
    racers,
    racerContainer,
  };
}

export function disposeModeSpecialResources(res: ModeSpecialResources): void {
  for (let i = 0; i < res.geometries.length; i++) {
    res.geometries[i].dispose();
  }
  for (let i = 0; i < res.materials.length; i++) {
    res.materials[i].dispose();
  }
}
