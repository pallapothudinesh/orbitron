import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { CollectibleType, EnemyType, ObstacleType } from '../types/game';
import {
  AsteroidCategory,
  AsteroidResources,
  createAsteroidGeometryVariant,
  createAsteroidResources,
  disposeAsteroidResources,
} from './AsteroidSystem';
import {
  getAsteroidColorTexture,
  getAsteroidNormalTexture,
  getAsteroidRoughnessTexture,
  getEnemyArmorRoughnessTexture,
  getEnemyArmorTexture,
  getHullPanelTexture,
  getHullRoughnessTexture,
} from './proceduralTextures';

export const ENEMY_POOL_CAPS: Record<EnemyType, number> = {
  fighter: 20,
  interceptor: 16,
  heavy: 10,
  boss: 1,
};

export interface EnemyVisualSlot {
  type: EnemyType;
  root: THREE.Group;
  hullMesh: THREE.Mesh;
  ringMesh: THREE.Mesh | null;
  normalMat: THREE.Material;
  flashMat: THREE.Material;
}

export interface EnemyPoolResources {
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
  slotsByType: Record<EnemyType, EnemyVisualSlot[]>;
  container: THREE.Group;
}

export interface GameplayInstancedResources {
  projOrbGeo: THREE.BufferGeometry;
  projOrbMat: THREE.Material;
  projBoltGeo: THREE.BufferGeometry;
  projBoltMat: THREE.Material;
  asteroidGeo: THREE.BufferGeometry;
  asteroidMat: THREE.Material;
  asteroids: AsteroidResources;
  asteroidGeosByCategory: Record<
    AsteroidCategory,
    [THREE.BufferGeometry, THREE.BufferGeometry, THREE.BufferGeometry]
  >;
  asteroidMatsByCategory: Record<AsteroidCategory, THREE.MeshStandardMaterial>;
  rockFragmentGeo: THREE.BufferGeometry;
  rockFragmentMat: THREE.MeshStandardMaterial;
  meteorCoreGeo: THREE.BufferGeometry;
  meteorCoreMat: THREE.Material;
  meteorTailGeo: THREE.BufferGeometry;
  meteorTailMat: THREE.Material;
  debrisPlateGeo: THREE.BufferGeometry;
  debrisPlateMat: THREE.Material;
  debrisRodGeo: THREE.BufferGeometry;
  debrisRodMat: THREE.Material;
  barrierPylonGeo: THREE.BufferGeometry;
  barrierPylonMat: THREE.Material;
  barrierFieldGeo: THREE.BufferGeometry;
  barrierFieldMat: THREE.Material;
  barrierBeamGeo: THREE.BufferGeometry;
  barrierBeamMat: THREE.Material;
  coinGeo: THREE.BufferGeometry;
  coinMat: THREE.Material;
  powerupGeo: THREE.BufferGeometry;
  powerupMat: THREE.Material;
  powerupHaloGeo: THREE.BufferGeometry;
  powerupHaloMat: THREE.Material;
  explosionCoreGeo: THREE.BufferGeometry;
  explosionCoreMat: THREE.Material;
  explosionRingGeo: THREE.BufferGeometry;
  explosionRingMat: THREE.Material;
  particleGeo: THREE.BufferGeometry;
  particleMat: THREE.Material;
}

export function createGameplayInstancedResources(): GameplayInstancedResources {
  const asteroids = createAsteroidResources();
  const rockColorTex = getAsteroidColorTexture();
  const rockNormalTex = getAsteroidNormalTexture();
  const rockRoughTex = getAsteroidRoughnessTexture();
  const armorTex = getEnemyArmorTexture();
  const armorRoughTex = getEnemyArmorRoughnessTexture();
  const hullBump = getHullPanelTexture();

  // Projectiles
  const projOrbGeo = new THREE.SphereGeometry(1, 10, 10);
  const projOrbMat = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });

  const projBoltGeo = new THREE.CylinderGeometry(0.38, 0.38, 1.9, 8);
  projBoltGeo.rotateX(Math.PI / 2);
  const projBoltMat = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });

  // Obstacles (backwards-compatible default asteroidGeo/Mat point to medium_asteroid[0])
  const asteroidGeo = asteroids.geometries.medium_asteroid[0];
  const asteroidMat = asteroids.materials.medium_asteroid;

  const meteorCoreGeo = createAsteroidGeometryVariant('small_meteorite', 1);
  const meteorCoreMat = new THREE.MeshStandardMaterial({
    map: rockColorTex,
    normalMap: rockNormalTex,
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughnessMap: rockRoughTex,
    color: '#6b3410',
    emissive: '#ff5500',
    emissiveIntensity: 1.35,
    roughness: 0.78,
    metalness: 0.14,
  });

  const meteorTailGeo = new THREE.ConeGeometry(0.95, 2.8, 12);
  meteorTailGeo.rotateX(-Math.PI / 2.2);
  meteorTailGeo.translate(0, 0.4, -1.3);
  const meteorTailMat = new THREE.MeshBasicMaterial({
    color: '#ff7b00',
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const debrisPlateGeo = new THREE.BoxGeometry(2.1, 0.28, 1.4);
  debrisPlateGeo.rotateZ(0.5);
  debrisPlateGeo.rotateY(0.2);
  debrisPlateGeo.rotateX(0.4);
  const debrisPlateMat = new THREE.MeshStandardMaterial({
    map: armorTex,
    roughnessMap: armorRoughTex,
    bumpMap: hullBump,
    bumpScale: 0.02,
    color: '#475569',
    metalness: 0.88,
    roughness: 0.38,
  });

  const debrisRodGeo = new THREE.CylinderGeometry(0.14, 0.14, 2.4, 8);
  debrisRodGeo.rotateZ(0.8);
  debrisRodGeo.translate(0.4, 0.35, 0);
  const debrisRodMat = new THREE.MeshStandardMaterial({
    color: '#94a3b8',
    metalness: 0.92,
    roughness: 0.28,
  });

  const barrierPylonGeo = new THREE.CylinderGeometry(0.35, 0.42, 2.4, 12);
  const barrierPylonMat = new THREE.MeshStandardMaterial({
    map: armorTex,
    roughnessMap: armorRoughTex,
    color: '#1e293b',
    metalness: 0.9,
    roughness: 0.24,
  });

  const barrierFieldGeo = new THREE.BoxGeometry(6.0, 1.6, 0.22);
  const barrierFieldMat = new THREE.MeshBasicMaterial({
    color: '#00f0ff',
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const barrierBeamGeo = new THREE.BoxGeometry(6.0, 0.1, 0.28);
  const barrierBeamMat = new THREE.MeshBasicMaterial({ color: '#e0f2fe' });

  // Collectibles (no per-collectible pointLight to avoid shader recompilation)
  const coinGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.16, 18);
  coinGeo.rotateX(Math.PI / 2);
  const coinMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    emissive: '#ca8a04',
    emissiveIntensity: 0.85,
    metalness: 0.9,
    roughness: 0.2,
  });

  const powerupGeo = new THREE.OctahedronGeometry(0.58, 0);
  const powerupMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    toneMapped: false,
  });

  const powerupHaloGeo = new THREE.OctahedronGeometry(0.82, 0);
  const powerupHaloMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    wireframe: true,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // Explosions & Particles
  const explosionCoreGeo = new THREE.IcosahedronGeometry(0.9, 1);
  const explosionCoreMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });

  const explosionRingGeo = new THREE.RingGeometry(0.85, 1.25, 24);
  explosionRingGeo.rotateX(Math.PI / 2);
  const explosionRingMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });

  const particleGeo = new THREE.OctahedronGeometry(0.22, 0);
  const particleMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });

  return {
    projOrbGeo,
    projOrbMat,
    projBoltGeo,
    projBoltMat,
    asteroidGeo,
    asteroidMat,
    asteroids,
    asteroidGeosByCategory: asteroids.geometries,
    asteroidMatsByCategory: asteroids.materials,
    rockFragmentGeo: asteroids.rockFragmentGeo,
    rockFragmentMat: asteroids.rockFragmentMat,
    meteorCoreGeo,
    meteorCoreMat,
    meteorTailGeo,
    meteorTailMat,
    debrisPlateGeo,
    debrisPlateMat,
    debrisRodGeo,
    debrisRodMat,
    barrierPylonGeo,
    barrierPylonMat,
    barrierFieldGeo,
    barrierFieldMat,
    barrierBeamGeo,
    barrierBeamMat,
    coinGeo,
    coinMat,
    powerupGeo,
    powerupMat,
    powerupHaloGeo,
    powerupHaloMat,
    explosionCoreGeo,
    explosionCoreMat,
    explosionRingGeo,
    explosionRingMat,
    particleGeo,
    particleMat,
  };
}

export function disposeGameplayInstancedResources(res: GameplayInstancedResources): void {
  res.projOrbGeo.dispose();
  res.projOrbMat.dispose();
  res.projBoltGeo.dispose();
  res.projBoltMat.dispose();
  disposeAsteroidResources(res.asteroids);
  res.meteorCoreGeo.dispose();
  res.meteorCoreMat.dispose();
  res.meteorTailGeo.dispose();
  res.meteorTailMat.dispose();
  res.debrisPlateGeo.dispose();
  res.debrisPlateMat.dispose();
  res.debrisRodGeo.dispose();
  res.debrisRodMat.dispose();
  res.barrierPylonGeo.dispose();
  res.barrierPylonMat.dispose();
  res.barrierFieldGeo.dispose();
  res.barrierFieldMat.dispose();
  res.barrierBeamGeo.dispose();
  res.barrierBeamMat.dispose();
  res.coinGeo.dispose();
  res.coinMat.dispose();
  res.powerupGeo.dispose();
  res.powerupMat.dispose();
  res.powerupHaloGeo.dispose();
  res.powerupHaloMat.dispose();
  res.explosionCoreGeo.dispose();
  res.explosionCoreMat.dispose();
  res.explosionRingGeo.dispose();
  res.explosionRingMat.dispose();
  res.particleGeo.dispose();
  res.particleMat.dispose();
}

export function createEnemyPoolResources(): EnemyPoolResources {
  const hullBump = getHullPanelTexture();
  const hullRough = getHullRoughnessTexture();
  const enemyArmor = getEnemyArmorTexture();
  const enemyRough = getEnemyArmorRoughnessTexture();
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

  // Shared white hit-flash material
  const flashMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#ffffff',
      toneMapped: false,
    })
  );

  // Fighter shared resources (dark gunmetal-cobalt aerospace hull with amber-orange visor)
  const fighterHullGeo = trackGeo(new THREE.ConeGeometry(0.72, 2.2, 6));
  fighterHullGeo.rotateX(Math.PI / 2);
  const fighterHullMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#2c3a4f',
      emissive: '#0c1524',
      emissiveIntensity: 0.45,
      map: enemyArmor,
      roughnessMap: enemyRough,
      metalness: 0.86,
      roughness: 0.32,
      bumpMap: hullBump,
      bumpScale: 0.018,
    })
  );
  const fighterCockpitGeo = trackGeo(new THREE.SphereGeometry(0.28, 12, 12));
  const fighterCockpitMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: '#ea580c',
      emissiveIntensity: 1.25,
      metalness: 0.25,
      roughness: 0.14,
    })
  );
  const fighterWingGeo = trackGeo(new THREE.BoxGeometry(1.3, 0.08, 0.65));
  const fighterWingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1e293b',
      map: enemyArmor,
      roughnessMap: enemyRough,
      metalness: 0.88,
      roughness: 0.28,
    })
  );
  const fighterThrusterGeo = trackGeo(new THREE.SphereGeometry(0.22, 10, 10));
  const fighterThrusterMat = trackMat(new THREE.MeshBasicMaterial({ color: '#ff7a18' }));

  // Interceptor shared resources (deep cobalt stealth composite with brushed tungsten prongs & cyan canopy)
  const interHullGeo = trackGeo(new THREE.CylinderGeometry(0.42, 0.72, 2.6, 8));
  interHullGeo.rotateX(Math.PI / 2);
  const interHullMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#263b5e',
      emissive: '#0a192f',
      emissiveIntensity: 0.4,
      map: enemyArmor,
      roughnessMap: hullRough,
      bumpMap: hullBump,
      bumpScale: 0.015,
      metalness: 0.88,
      roughness: 0.26,
    })
  );
  const interProngGeo = trackGeo(new THREE.ConeGeometry(0.16, 1.5, 8));
  interProngGeo.rotateX(Math.PI / 2);
  const interProngMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#94a3b8',
      metalness: 0.94,
      roughness: 0.22,
    })
  );
  const interCanopyGeo = trackGeo(new THREE.BoxGeometry(0.6, 0.24, 0.9));
  const interCanopyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#22d3ee',
      emissive: '#06b6d4',
      emissiveIntensity: 1.5,
      metalness: 0.2,
      roughness: 0.12,
    })
  );

  // Heavy shared resources (gunmetal armor with oxidized burnt-amber ordnance pods & cyan bridge)
  const heavyHullGeo = trackGeo(new THREE.BoxGeometry(2.2, 1.0, 3.2));
  const heavyHullMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#334155',
      emissive: '#0f172a',
      emissiveIntensity: 0.45,
      map: enemyArmor,
      roughnessMap: enemyRough,
      metalness: 0.88,
      roughness: 0.34,
      bumpMap: hullBump,
      bumpScale: 0.022,
    })
  );
  const heavyPodGeo = trackGeo(new THREE.BoxGeometry(0.75, 0.65, 2.6));
  const heavyPodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#9a3412',
      map: enemyArmor,
      roughnessMap: enemyRough,
      metalness: 0.78,
      roughness: 0.32,
    })
  );
  const heavyRingGeo = trackGeo(new THREE.TorusGeometry(1.65, 0.08, 10, 28));
  const heavyRingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fb923c',
      emissive: '#f97316',
      emissiveIntensity: 1.8,
      metalness: 0.4,
      roughness: 0.22,
    })
  );
  const heavyBridgeGeo = trackGeo(new THREE.BoxGeometry(0.9, 0.42, 1.1));
  const heavyBridgeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 1.25,
      metalness: 0.3,
      roughness: 0.18,
    })
  );

  // Boss shared resources (obsidian-gunmetal dreadnought with cobalt prow, amber cannons & cyan halo)
  const bossHullGeo = trackGeo(new THREE.BoxGeometry(5.4, 1.8, 7.6));
  const bossHullMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1e2736',
      emissive: '#090f1a',
      emissiveIntensity: 0.5,
      map: enemyArmor,
      roughnessMap: enemyRough,
      metalness: 0.9,
      roughness: 0.28,
      bumpMap: hullBump,
      bumpScale: 0.026,
    })
  );
  const bossBeakGeo = trackGeo(new THREE.ConeGeometry(2.1, 2.6, 6));
  bossBeakGeo.rotateX(Math.PI / 2);
  const bossBeakMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#324866',
      map: enemyArmor,
      roughnessMap: enemyRough,
      metalness: 0.88,
      roughness: 0.26,
    })
  );
  const bossWingGeo = trackGeo(new THREE.BoxGeometry(3.4, 1.1, 5.2));
  const bossWingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#2b3648',
      map: enemyArmor,
      roughnessMap: enemyRough,
      bumpMap: hullBump,
      bumpScale: 0.02,
      metalness: 0.9,
      roughness: 0.3,
    })
  );
  const bossCannonGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.36, 1.8, 14));
  bossCannonGeo.rotateX(Math.PI / 2);
  const bossCannonMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f97316',
      emissive: '#ea580c',
      emissiveIntensity: 1.8,
      metalness: 0.5,
      roughness: 0.25,
    })
  );
  const bossCoreGeo = trackGeo(new THREE.SphereGeometry(1.05, 24, 24));
  const bossCoreMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fb923c',
      emissive: '#ff4500',
      emissiveIntensity: 2.5,
      roughness: 0.15,
    })
  );
  const bossHaloGeo = trackGeo(new THREE.TorusGeometry(4.4, 0.18, 14, 48));
  const bossHaloMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#22d3ee',
      emissive: '#06b6d4',
      emissiveIntensity: 1.9,
      metalness: 0.45,
      roughness: 0.2,
    })
  );

  const container = new THREE.Group();
  const slotsByType: Record<EnemyType, EnemyVisualSlot[]> = {
    fighter: [],
    interceptor: [],
    heavy: [],
    boss: [],
  };

  const buildSlot = (type: EnemyType): EnemyVisualSlot => {
    const root = new THREE.Group();
    root.visible = false;
    let hullMesh: THREE.Mesh;
    let ringMesh: THREE.Mesh | null = null;
    let normalMat: THREE.Material;

    if (type === 'fighter') {
      normalMat = fighterHullMat;
      hullMesh = new THREE.Mesh(fighterHullGeo, fighterHullMat);
      root.add(hullMesh);

      const cockpit = new THREE.Mesh(fighterCockpitGeo, fighterCockpitMat);
      cockpit.position.set(0, 0.25, 0.2);
      root.add(cockpit);

      for (const s of [-1, 1]) {
        const wing = new THREE.Mesh(fighterWingGeo, fighterWingMat);
        wing.position.set(s * 0.95, 0, -0.25);
        wing.rotation.set(0, s * 0.35, s * 0.15);
        root.add(wing);
      }

      const thruster = new THREE.Mesh(fighterThrusterGeo, fighterThrusterMat);
      thruster.position.set(0, 0, -1.15);
      root.add(thruster);
    } else if (type === 'interceptor') {
      normalMat = interHullMat;
      hullMesh = new THREE.Mesh(interHullGeo, interHullMat);
      root.add(hullMesh);

      for (const s of [-1, 1]) {
        const prong = new THREE.Mesh(interProngGeo, interProngMat);
        prong.position.set(s * 0.85, 0, 0.85);
        root.add(prong);
      }

      const canopy = new THREE.Mesh(interCanopyGeo, interCanopyMat);
      canopy.position.set(0, 0.32, 0.1);
      root.add(canopy);
    } else if (type === 'heavy') {
      normalMat = heavyHullMat;
      hullMesh = new THREE.Mesh(heavyHullGeo, heavyHullMat);
      root.add(hullMesh);

      for (const s of [-1, 1]) {
        const pod = new THREE.Mesh(heavyPodGeo, heavyPodMat);
        pod.position.set(s * 1.45, -0.1, 0);
        root.add(pod);
      }

      ringMesh = new THREE.Mesh(heavyRingGeo, heavyRingMat);
      ringMesh.position.set(0, 0, 0.3);
      root.add(ringMesh);

      const bridge = new THREE.Mesh(heavyBridgeGeo, heavyBridgeMat);
      bridge.position.set(0, 0.68, -0.35);
      root.add(bridge);
    } else {
      normalMat = bossHullMat;
      hullMesh = new THREE.Mesh(bossHullGeo, bossHullMat);
      root.add(hullMesh);

      const beak = new THREE.Mesh(bossBeakGeo, bossBeakMat);
      beak.position.set(0, 0, 4.6);
      root.add(beak);

      for (const s of [-1, 1]) {
        const wing = new THREE.Mesh(bossWingGeo, bossWingMat);
        wing.position.set(s * 4.4, 0, -0.4);
        root.add(wing);

        const cannon = new THREE.Mesh(bossCannonGeo, bossCannonMat);
        cannon.position.set(s * 4.4, 0.25, 2.0);
        root.add(cannon);
      }

      const core = new THREE.Mesh(bossCoreGeo, bossCoreMat);
      core.position.set(0, 0.2, 2.6);
      root.add(core);

      ringMesh = new THREE.Mesh(bossHaloGeo, bossHaloMat);
      ringMesh.position.set(0, 0, 0.8);
      root.add(ringMesh);
    }

    container.add(root);
    return { type, root, hullMesh, ringMesh, normalMat, flashMat };
  };

  (['fighter', 'interceptor', 'heavy', 'boss'] as EnemyType[]).forEach((type) => {
    const cap = ENEMY_POOL_CAPS[type];
    for (let i = 0; i < cap; i++) {
      slotsByType[type].push(buildSlot(type));
    }
  });

  return { geometries, materials, slotsByType, container };
}

export function disposeEnemyPoolResources(res: EnemyPoolResources): void {
  for (let i = 0; i < res.geometries.length; i++) {
    res.geometries[i].dispose();
  }
  for (let i = 0; i < res.materials.length; i++) {
    res.materials[i].dispose();
  }
}

// Standalone compatibility components (disposed cleanly, no per-instance pointLights or useFrame)
export const EnemyShipMesh: React.FC<{ type: EnemyType; hitFlash?: boolean }> = ({
  type,
  hitFlash = false,
}) => {
  const pool = useMemo(() => createEnemyPoolResources(), []);
  const slot = pool.slotsByType[type][0];

  useEffect(() => {
    slot.root.visible = true;
    return () => {
      disposeEnemyPoolResources(pool);
    };
  }, [pool, slot]);

  useEffect(() => {
    slot.hullMesh.material = hitFlash ? slot.flashMat : slot.normalMat;
  }, [hitFlash, slot]);

  return <primitive object={slot.root} />;
};

export const ObstacleMesh: React.FC<{ type: ObstacleType }> = ({ type }) => {
  const res = useMemo(() => createGameplayInstancedResources(), []);
  useEffect(() => {
    return () => disposeGameplayInstancedResources(res);
  }, [res]);

  if (type === 'asteroid') {
    return <mesh geometry={res.asteroidGeo} material={res.asteroidMat} />;
  }
  if (type === 'meteorite') {
    return (
      <group>
        <mesh geometry={res.meteorCoreGeo} material={res.meteorCoreMat} />
        <mesh geometry={res.meteorTailGeo} material={res.meteorTailMat} />
      </group>
    );
  }
  if (type === 'debris') {
    return (
      <group>
        <mesh geometry={res.debrisPlateGeo} material={res.debrisPlateMat} />
        <mesh geometry={res.debrisRodGeo} material={res.debrisRodMat} />
      </group>
    );
  }
  return (
    <group>
      <mesh position={[-3.1, 0, 0]} geometry={res.barrierPylonGeo} material={res.barrierPylonMat} />
      <mesh position={[3.1, 0, 0]} geometry={res.barrierPylonGeo} material={res.barrierPylonMat} />
      <mesh geometry={res.barrierFieldGeo} material={res.barrierFieldMat} />
      <mesh position={[0, -0.45, 0]} geometry={res.barrierBeamGeo} material={res.barrierBeamMat} />
      <mesh position={[0, 0, 0]} geometry={res.barrierBeamGeo} material={res.barrierBeamMat} />
      <mesh position={[0, 0.45, 0]} geometry={res.barrierBeamGeo} material={res.barrierBeamMat} />
    </group>
  );
};

const COLLECTIBLE_COLORS: Record<CollectibleType, string> = {
  coin: '#facc15',
  energy: '#00f0ff',
  health: '#10b981',
  shield: '#a855f7',
  overdrive: '#ff6b00',
};

export const CollectibleMesh: React.FC<{ type: CollectibleType }> = ({ type }) => {
  const ref = useRef<THREE.Group>(null);
  const res = useMemo(() => createGameplayInstancedResources(), []);
  useEffect(() => {
    return () => disposeGameplayInstancedResources(res);
  }, [res]);

  const col = COLLECTIBLE_COLORS[type];
  return (
    <group ref={ref}>
      {type === 'coin' ? (
        <mesh geometry={res.coinGeo} material={res.coinMat} />
      ) : (
        <>
          <mesh geometry={res.powerupGeo}>
            <meshBasicMaterial color={col} toneMapped={false} />
          </mesh>
          <mesh geometry={res.powerupHaloGeo}>
            <meshBasicMaterial
              color={col}
              wireframe
              transparent
              opacity={0.55}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        </>
      )}
    </group>
  );
};
