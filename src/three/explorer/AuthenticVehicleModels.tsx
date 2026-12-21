import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { AdditionalVehicleModel } from './AdditionalVehicleModels';

function createSolarTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0c1f3d';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#3b6ca8';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  for (let y = 0; y <= 256; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  ctx.strokeStyle = '#9bbde4';
  ctx.lineWidth = 1;
  for (let y = 8; y < 256; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createHeatTileTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1b1d21';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#0d0e11';
  ctx.lineWidth = 2;
  for (let row = 0; row < 16; row++) {
    const offset = row % 2 === 0 ? 0 : 16;
    for (let col = -1; col < 10; col++) {
      const x = col * 32 + offset;
      const y = row * 16;
      ctx.fillStyle = (row + col) % 3 === 0 ? '#24272d' : '#191b1f';
      ctx.fillRect(x + 1, y + 1, 30, 14);
      ctx.strokeRect(x, y, 32, 16);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMetalPanelTexture(base: string, line: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = line;
  ctx.lineWidth = 2;
  for (let y = 0; y <= 256; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  for (let x = 0; x <= 256; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface ExplodeRefProps {
  offset: [number, number, number];
  exploded: boolean;
  children: React.ReactNode;
  position?: [number, number, number];
  rotation?: [number, number, number];
}

const ExplodeGroup: React.FC<ExplodeRefProps> = ({
  offset,
  exploded,
  children,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
}) => {
  const ref = useRef<THREE.Group>(null);
  const progress = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const target = exploded ? 1 : 0;
    progress.current += (target - progress.current) * Math.min(1, dt * 6);
    if (ref.current) {
      ref.current.position.set(
        position[0] + offset[0] * progress.current,
        position[1] + offset[1] * progress.current,
        position[2] + offset[2] * progress.current
      );
    }
  });

  return (
    <group ref={ref} position={position} rotation={rotation}>
      {children}
    </group>
  );
};

export const AuthenticVehicleModel: React.FC<{ id: string; exploded: boolean }> = ({
  id,
  exploded,
}) => {
  const solarTex = useMemo(() => createSolarTexture(), []);
  const tileTex = useMemo(() => createHeatTileTexture(), []);
  const whitePanelTex = useMemo(() => createMetalPanelTexture('#eef1f5', '#cfd6df'), []);
  const steelTex = useMemo(() => createMetalPanelTexture('#c4cbd4', '#9aa3af'), []);
  const orangeFoamTex = useMemo(() => createMetalPanelTexture('#c95e22', '#a14415'), []);

  useEffect(() => {
    return () => {
      solarTex.dispose();
      tileTex.dispose();
      whitePanelTex.dispose();
      steelTex.dispose();
      orangeFoamTex.dispose();
    };
  }, [solarTex, tileTex, whitePanelTex, steelTex, orangeFoamTex]);

  const mats = useMemo(() => {
    return {
      white: new THREE.MeshStandardMaterial({
        map: whitePanelTex,
        color: '#f4f6f9',
        roughness: 0.42,
        metalness: 0.12,
      }),
      matteBlack: new THREE.MeshStandardMaterial({
        color: '#1f2329',
        roughness: 0.72,
        metalness: 0.25,
      }),
      heatTile: new THREE.MeshStandardMaterial({
        map: tileTex,
        roughness: 0.65,
        metalness: 0.2,
      }),
      steel: new THREE.MeshStandardMaterial({
        map: steelTex,
        color: '#d4dae2',
        roughness: 0.26,
        metalness: 0.9,
      }),
      darkMetal: new THREE.MeshStandardMaterial({
        color: '#343a44',
        roughness: 0.38,
        metalness: 0.82,
      }),
      orangeFoam: new THREE.MeshStandardMaterial({
        map: orangeFoamTex,
        roughness: 0.88,
        metalness: 0.04,
      }),
      atlasBronze: new THREE.MeshStandardMaterial({
        color: '#a36e3a',
        roughness: 0.38,
        metalness: 0.68,
      }),
      goldFoil: new THREE.MeshStandardMaterial({
        color: '#cfa134',
        roughness: 0.28,
        metalness: 0.88,
      }),
      solar: new THREE.MeshStandardMaterial({
        map: solarTex,
        roughness: 0.22,
        metalness: 0.55,
      }),
      soyuzGreen: new THREE.MeshStandardMaterial({
        color: '#5f6860',
        roughness: 0.55,
        metalness: 0.2,
      }),
      soyuzOrange: new THREE.MeshStandardMaterial({
        color: '#d96926',
        roughness: 0.5,
        metalness: 0.1,
      }),
      glass: new THREE.MeshPhysicalMaterial({
        color: '#1e293b',
        roughness: 0.08,
        metalness: 0.1,
        reflectivity: 0.9,
      }),
    };
  }, [whitePanelTex, tileTex, steelTex, orangeFoamTex, solarTex]);

  useEffect(() => {
    return () => {
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [mats]);

  // 1. SpaceX Falcon 9 Block 5
  if (id === 'falcon-9') {
    const merlinPos: Array<[number, number]> = [[0, 0]];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      merlinPos.push([Math.cos(a) * 0.115, Math.sin(a) * 0.115]);
    }
    return (
      <group>
        <ExplodeGroup offset={[0, -0.6, 0]} exploded={exploded}>
          {merlinPos.map(([x, z], i) => (
            <mesh key={i} position={[x, -2.14, z]} material={mats.darkMetal} castShadow>
              <cylinderGeometry args={[0.028, 0.044, 0.16, 16]} />
            </mesh>
          ))}
        </ExplodeGroup>

        <ExplodeGroup offset={[0, -0.35, 0]} exploded={exploded}>
          {/* Octaweb Skirt */}
          <mesh position={[0, -1.96, 0]} material={mats.matteBlack} castShadow>
            <cylinderGeometry args={[0.17, 0.18, 0.22, 24]} />
          </mesh>
          {/* Main Stage 1 Tank */}
          <mesh position={[0, -0.58, 0]} material={mats.white} castShadow>
            <cylinderGeometry args={[0.17, 0.17, 2.55, 32]} />
          </mesh>
          {/* Black Grid Fins */}
          {[0, 90, 180, 270].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <mesh
                key={deg}
                position={[Math.cos(rad) * 0.21, 0.62, Math.sin(rad) * 0.21]}
                rotation={[0, -rad, 0]}
                material={mats.darkMetal}
              >
                <boxGeometry args={[0.12, 0.04, 0.09]} />
              </mesh>
            );
          })}
          {/* 4 Stowed Landing Legs */}
          {[45, 135, 225, 315].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <ExplodeGroup
                key={deg}
                offset={[Math.cos(rad) * 0.35, -0.25, Math.sin(rad) * 0.35]}
                exploded={exploded}
              >
                <mesh
                  position={[Math.cos(rad) * 0.175, -1.6, Math.sin(rad) * 0.175]}
                  rotation={[0, -rad, -0.05]}
                  material={mats.matteBlack}
                  castShadow
                >
                  <boxGeometry args={[0.045, 0.72, 0.11]} />
                </mesh>
              </ExplodeGroup>
            );
          })}
        </ExplodeGroup>

        {/* Interstage + Stage 2 */}
        <ExplodeGroup offset={[0, 0.35, 0]} exploded={exploded}>
          <mesh position={[0, 0.88, 0]} material={mats.matteBlack} castShadow>
            <cylinderGeometry args={[0.172, 0.172, 0.42, 32]} />
          </mesh>
          <mesh position={[0, 1.38, 0]} material={mats.white} castShadow>
            <cylinderGeometry args={[0.17, 0.17, 0.6, 32]} />
          </mesh>
        </ExplodeGroup>

        {/* Split Payload Fairing */}
        <ExplodeGroup offset={[0, 0.85, 0]} exploded={exploded}>
          <ExplodeGroup offset={[-0.25, 0, 0]} exploded={exploded}>
            <mesh position={[0, 1.98, 0]} material={mats.white} castShadow>
              <cylinderGeometry args={[0.215, 0.17, 0.62, 32, 1, false, Math.PI / 2, Math.PI]} />
            </mesh>
            <mesh position={[0, 2.48, 0]} material={mats.white} castShadow>
              <coneGeometry args={[0.215, 0.42, 32, 1, false, Math.PI / 2, Math.PI]} />
            </mesh>
          </ExplodeGroup>
          <ExplodeGroup offset={[0.25, 0, 0]} exploded={exploded}>
            <mesh position={[0, 1.98, 0]} material={mats.white} castShadow>
              <cylinderGeometry args={[0.215, 0.17, 0.62, 32, 1, false, -Math.PI / 2, Math.PI]} />
            </mesh>
            <mesh position={[0, 2.48, 0]} material={mats.white} castShadow>
              <coneGeometry args={[0.215, 0.42, 32, 1, false, -Math.PI / 2, Math.PI]} />
            </mesh>
          </ExplodeGroup>
        </ExplodeGroup>
      </group>
    );
  }

  // 2. NASA SLS Block 1
  if (id === 'sls') {
    return (
      <group>
        {/* 4 RS-25 Engines */}
        <ExplodeGroup offset={[0, -0.65, 0]} exploded={exploded}>
          {[
            [-0.1, -0.1],
            [0.1, -0.1],
            [-0.1, 0.1],
            [0.1, 0.1],
          ].map(([x, z], i) => (
            <mesh key={i} position={[x, -2.05, z]} material={mats.darkMetal} castShadow>
              <cylinderGeometry args={[0.04, 0.072, 0.24, 18]} />
            </mesh>
          ))}
        </ExplodeGroup>

        {/* Orange Core Stage */}
        <ExplodeGroup offset={[0, -0.12, 0]} exploded={exploded}>
          <mesh position={[0, -0.45, 0]} material={mats.orangeFoam} castShadow>
            <cylinderGeometry args={[0.27, 0.27, 2.95, 36]} />
          </mesh>
          <mesh position={[0, 1.05, 0]} material={mats.white} castShadow>
            <cylinderGeometry args={[0.272, 0.272, 0.12, 36]} />
          </mesh>
          <mesh position={[0, -1.78, 0]} material={mats.white} castShadow>
            <cylinderGeometry args={[0.275, 0.285, 0.28, 36]} />
          </mesh>
        </ExplodeGroup>

        {/* Twin 5-Segment Solid Rocket Boosters */}
        {[-1, 1].map((side) => (
          <ExplodeGroup key={side} offset={[side * 0.68, 0, 0]} exploded={exploded}>
            <group position={[side * 0.44, -0.68, 0]}>
              <mesh material={mats.white} castShadow>
                <cylinderGeometry args={[0.125, 0.125, 2.45, 28]} />
              </mesh>
              <mesh position={[0, 1.38, 0]} material={mats.white} castShadow>
                <coneGeometry args={[0.125, 0.34, 28]} />
              </mesh>
              <mesh position={[0, 0.85, 0]} material={mats.matteBlack}>
                <cylinderGeometry args={[0.128, 0.128, 0.11, 28]} />
              </mesh>
              <mesh position={[0, -0.95, 0]} material={mats.matteBlack}>
                <cylinderGeometry args={[0.128, 0.128, 0.1, 28]} />
              </mesh>
              <mesh position={[0, -1.32, 0]} material={mats.darkMetal} castShadow>
                <cylinderGeometry args={[0.09, 0.145, 0.24, 20]} />
              </mesh>
            </group>
          </ExplodeGroup>
        ))}

        {/* ICPS Upper Stage */}
        <ExplodeGroup offset={[0, 0.38, 0]} exploded={exploded}>
          <mesh position={[0, 1.28, 0]} material={mats.orangeFoam} castShadow>
            <cylinderGeometry args={[0.21, 0.265, 0.34, 32]} />
          </mesh>
          <mesh position={[0, 1.56, 0]} material={mats.white} castShadow>
            <cylinderGeometry args={[0.21, 0.21, 0.28, 32]} />
          </mesh>
        </ExplodeGroup>

        {/* Orion + LAS Tower */}
        <ExplodeGroup offset={[0, 0.85, 0]} exploded={exploded}>
          <mesh position={[0, 1.88, 0]} material={mats.white} castShadow>
            <cylinderGeometry args={[0.08, 0.21, 0.36, 28]} />
          </mesh>
          <mesh position={[0, 2.25, 0]} material={mats.white} castShadow>
            <cylinderGeometry args={[0.032, 0.045, 0.42, 16]} />
          </mesh>
          <mesh position={[0, 2.48, 0]} material={mats.matteBlack}>
            <coneGeometry args={[0.032, 0.08, 16]} />
          </mesh>
        </ExplodeGroup>
      </group>
    );
  }

  // 3. SpaceX Starship + Super Heavy
  if (id === 'starship') {
    return (
      <group>
        {/* 33-Engine Skirt */}
        <ExplodeGroup offset={[0, -0.78, 0]} exploded={exploded}>
          <mesh position={[0, -2.14, 0]} material={mats.darkMetal} castShadow>
            <cylinderGeometry args={[0.31, 0.32, 0.2, 32]} />
          </mesh>
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i / 12) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.cos(a) * 0.24, -2.26, Math.sin(a) * 0.24]} material={mats.darkMetal}>
                <cylinderGeometry args={[0.025, 0.038, 0.1, 12]} />
              </mesh>
            );
          })}
        </ExplodeGroup>

        {/* Super Heavy Stainless Booster */}
        <ExplodeGroup offset={[0, -0.35, 0]} exploded={exploded}>
          <mesh position={[0, -0.92, 0]} material={mats.steel} castShadow>
            <cylinderGeometry args={[0.31, 0.31, 2.28, 36]} />
          </mesh>
          {/* Hot-staging ring */}
          <mesh position={[0, 0.27, 0]} material={mats.matteBlack}>
            <cylinderGeometry args={[0.312, 0.312, 0.11, 36]} />
          </mesh>
          {/* Grid fins */}
          {[0, 90, 180, 270].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <mesh
                key={deg}
                position={[Math.cos(rad) * 0.39, 0.12, Math.sin(rad) * 0.39]}
                rotation={[0, -rad, 0]}
                material={mats.darkMetal}
              >
                <boxGeometry args={[0.16, 0.045, 0.14]} />
              </mesh>
            );
          })}
        </ExplodeGroup>

        {/* Starship Upper Stage */}
        <ExplodeGroup offset={[0, 0.55, 0]} exploded={exploded}>
          <mesh position={[0, 1.12, 0]} material={mats.steel} castShadow>
            <cylinderGeometry args={[0.31, 0.31, 1.56, 36]} />
          </mesh>
          <mesh position={[0, 2.22, 0]} material={mats.steel} castShadow>
            <coneGeometry args={[0.31, 0.68, 36]} />
          </mesh>
          {/* Black ceramic heat shield half-belly */}
          <ExplodeGroup offset={[0.25, 0, 0.18]} exploded={exploded}>
            <mesh position={[0, 1.12, 0]} material={mats.heatTile} castShadow>
              <cylinderGeometry args={[0.315, 0.315, 1.55, 24, 1, false, -Math.PI / 2, Math.PI]} />
            </mesh>
            <mesh position={[0, 2.22, 0]} material={mats.heatTile} castShadow>
              <coneGeometry args={[0.315, 0.68, 24, 1, false, -Math.PI / 2, Math.PI]} />
            </mesh>
          </ExplodeGroup>
          {/* Aft flaps */}
          {[-1, 1].map((s) => (
            <mesh key={`aft-${s}`} position={[s * 0.45, 0.64, 0]} material={mats.steel} castShadow>
              <boxGeometry args={[0.3, 0.56, 0.04]} />
            </mesh>
          ))}
          {/* Forward flaps */}
          {[-1, 1].map((s) => (
            <mesh key={`fwd-${s}`} position={[s * 0.32, 1.98, 0]} rotation={[0, 0, -s * 0.25]} material={mats.steel} castShadow>
              <boxGeometry args={[0.22, 0.34, 0.035]} />
            </mesh>
          ))}
        </ExplodeGroup>
      </group>
    );
  }

  // 4. Ariane 5
  if (id === 'ariane-5') {
    return (
      <group>
        <ExplodeGroup offset={[0, -0.3, 0]} exploded={exploded}>
          <mesh position={[0, -0.45, 0]} material={mats.white} castShadow>
            <cylinderGeometry args={[0.28, 0.28, 2.55, 36]} />
          </mesh>
          <mesh position={[0, -1.86, 0]} material={mats.darkMetal} castShadow>
            <cylinderGeometry args={[0.09, 0.14, 0.28, 24]} />
          </mesh>
        </ExplodeGroup>

        {[-1, 1].map((side) => (
          <ExplodeGroup key={side} offset={[side * 0.72, 0, 0]} exploded={exploded}>
            <group position={[side * 0.48, -0.62, 0]}>
              <mesh material={mats.white} castShadow>
                <cylinderGeometry args={[0.16, 0.16, 2.38, 28]} />
              </mesh>
              <mesh position={[0, 1.4, 0]} material={mats.white} castShadow>
                <coneGeometry args={[0.16, 0.44, 28]} />
              </mesh>
              <mesh position={[0, -1.32, 0]} material={mats.darkMetal} castShadow>
                <cylinderGeometry args={[0.11, 0.17, 0.26, 24]} />
              </mesh>
            </group>
          </ExplodeGroup>
        ))}

        <ExplodeGroup offset={[0, 0.35, 0]} exploded={exploded}>
          <mesh position={[0, 1.12, 0]} material={mats.steel} castShadow>
            <cylinderGeometry args={[0.28, 0.28, 0.56, 36]} />
          </mesh>
        </ExplodeGroup>

        <ExplodeGroup offset={[0, 0.8, 0]} exploded={exploded}>
          <mesh position={[0, 1.82, 0]} material={mats.white} castShadow>
            <cylinderGeometry args={[0.295, 0.28, 0.84, 36]} />
          </mesh>
          <mesh position={[0, 2.48, 0]} material={mats.white} castShadow>
            <coneGeometry args={[0.295, 0.52, 36]} />
          </mesh>
        </ExplodeGroup>
      </group>
    );
  }

  // 5. Atlas V
  if (id === 'atlas-v') {
    return (
      <group>
        <ExplodeGroup offset={[0, -0.65, 0]} exploded={exploded}>
          {[-0.075, 0.075].map((x, i) => (
            <mesh key={i} position={[x, -2.02, 0]} material={mats.darkMetal} castShadow>
              <cylinderGeometry args={[0.045, 0.068, 0.24, 20]} />
            </mesh>
          ))}
        </ExplodeGroup>
        <ExplodeGroup offset={[0, -0.25, 0]} exploded={exploded}>
          <mesh position={[0, -0.58, 0]} material={mats.atlasBronze} castShadow>
            <cylinderGeometry args={[0.22, 0.22, 2.65, 32]} />
          </mesh>
        </ExplodeGroup>
        {[-1, 1].map((s) => (
          <ExplodeGroup key={s} offset={[s * 0.55, -0.1, 0]} exploded={exploded}>
            <group position={[s * 0.31, -1.12, 0]}>
              <mesh material={mats.white} castShadow>
                <cylinderGeometry args={[0.07, 0.07, 1.5, 20]} />
              </mesh>
              <mesh position={[0, 0.87, 0]} material={mats.matteBlack}>
                <coneGeometry args={[0.07, 0.24, 20]} />
              </mesh>
            </group>
          </ExplodeGroup>
        ))}
        <ExplodeGroup offset={[0, 0.35, 0]} exploded={exploded}>
          <mesh position={[0, 1.05, 0]} material={mats.white} castShadow>
            <cylinderGeometry args={[0.22, 0.22, 0.65, 32]} />
          </mesh>
          <mesh position={[0, 1.38, 0]} material={mats.matteBlack}>
            <cylinderGeometry args={[0.29, 0.22, 0.22, 32]} />
          </mesh>
        </ExplodeGroup>
        <ExplodeGroup offset={[0, 0.8, 0]} exploded={exploded}>
          <mesh position={[0, 1.85, 0]} material={mats.white} castShadow>
            <cylinderGeometry args={[0.29, 0.29, 0.78, 32]} />
          </mesh>
          <mesh position={[0, 2.45, 0]} material={mats.white} castShadow>
            <coneGeometry args={[0.29, 0.44, 32]} />
          </mesh>
        </ExplodeGroup>
      </group>
    );
  }

  // 6. Soyuz Rocket (Korolev Cross)
  if (id === 'soyuz') {
    return (
      <group>
        {/* Central Core */}
        <ExplodeGroup offset={[0, -0.1, 0]} exploded={exploded}>
          <mesh position={[0, -0.32, 0]} material={mats.soyuzGreen} castShadow>
            <cylinderGeometry args={[0.17, 0.14, 2.6, 28]} />
          </mesh>
          <mesh position={[0, 0.72, 0]} material={mats.soyuzOrange}>
            <cylinderGeometry args={[0.174, 0.174, 0.18, 28]} />
          </mesh>
          <mesh position={[0, -1.72, 0]} material={mats.darkMetal}>
            <cylinderGeometry args={[0.1, 0.13, 0.22, 20]} />
          </mesh>
        </ExplodeGroup>

        {/* 4 Tapered Strap-on Boosters */}
        {[0, 90, 180, 270].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          return (
            <ExplodeGroup
              key={deg}
              offset={[Math.cos(rad) * 0.75, -0.2, Math.sin(rad) * 0.75]}
              exploded={exploded}
            >
              <group position={[Math.cos(rad) * 0.26, -0.95, Math.sin(rad) * 0.26]}>
                <mesh material={mats.soyuzGreen} castShadow>
                  <cylinderGeometry args={[0.045, 0.155, 1.5, 22]} />
                </mesh>
                <mesh position={[0, -0.78, 0]} material={mats.soyuzOrange}>
                  <cylinderGeometry args={[0.157, 0.157, 0.1, 22]} />
                </mesh>
                <mesh position={[0, -0.89, 0]} material={mats.darkMetal}>
                  <cylinderGeometry args={[0.11, 0.13, 0.14, 16]} />
                </mesh>
              </group>
            </ExplodeGroup>
          );
        })}

        {/* Stage 3 + Lattice */}
        <ExplodeGroup offset={[0, 0.35, 0]} exploded={exploded}>
          <mesh position={[0, 1.05, 0]} material={mats.darkMetal}>
            <cylinderGeometry args={[0.17, 0.17, 0.2, 12, 1, true]} />
          </mesh>
          <mesh position={[0, 1.4, 0]} material={mats.white} castShadow>
            <cylinderGeometry args={[0.175, 0.175, 0.54, 28]} />
          </mesh>
        </ExplodeGroup>

        {/* Fairing & Escape Tower */}
        <ExplodeGroup offset={[0, 0.85, 0]} exploded={exploded}>
          <mesh position={[0, 1.92, 0]} material={mats.white} castShadow>
            <cylinderGeometry args={[0.18, 0.18, 0.5, 28]} />
          </mesh>
          <mesh position={[0, 2.3, 0]} material={mats.white} castShadow>
            <coneGeometry args={[0.18, 0.28, 28]} />
          </mesh>
          <mesh position={[0, 2.58, 0]} material={mats.white} castShadow>
            <cylinderGeometry args={[0.028, 0.04, 0.34, 14]} />
          </mesh>
        </ExplodeGroup>
      </group>
    );
  }

  // 7. Apollo Command & Service Module
  if (id === 'apollo-cm') {
    return (
      <group>
        <ExplodeGroup offset={[0, 0.72, 0]} exploded={exploded}>
          <mesh position={[0, 1.15, 0]} material={mats.steel} castShadow>
            <cylinderGeometry args={[0.24, 0.88, 1.15, 40]} />
          </mesh>
          <mesh position={[0, 0.52, 0]} material={mats.matteBlack}>
            <cylinderGeometry args={[0.88, 0.88, 0.12, 40]} />
          </mesh>
          {/* Windows */}
          <mesh position={[0.3, 1.18, 0.54]} rotation={[0.4, 0.45, 0]} material={mats.glass}>
            <boxGeometry args={[0.2, 0.14, 0.06]} />
          </mesh>
          <mesh position={[-0.3, 1.18, 0.54]} rotation={[0.4, -0.45, 0]} material={mats.glass}>
            <boxGeometry args={[0.2, 0.14, 0.06]} />
          </mesh>
        </ExplodeGroup>

        <ExplodeGroup offset={[0, -0.1, 0]} exploded={exploded}>
          <mesh position={[0, -0.35, 0]} material={mats.steel} castShadow>
            <cylinderGeometry args={[0.88, 0.88, 1.65, 40]} />
          </mesh>
          {[0, 90, 180, 270].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <mesh
                key={deg}
                position={[Math.cos(rad) * 0.92, 0.1, Math.sin(rad) * 0.92]}
                rotation={[0, -rad, 0]}
                material={mats.darkMetal}
              >
                <boxGeometry args={[0.14, 0.24, 0.24]} />
              </mesh>
            );
          })}
        </ExplodeGroup>

        <ExplodeGroup offset={[0, -0.75, 0]} exploded={exploded}>
          <mesh position={[0, -1.62, 0]} material={mats.darkMetal} castShadow>
            <cylinderGeometry args={[0.26, 0.62, 0.95, 32]} />
          </mesh>
        </ExplodeGroup>

        {/* High-Gain Dish Array */}
        <ExplodeGroup offset={[0.65, -0.45, 0]} exploded={exploded}>
          <group position={[1.05, -1.08, 0]} rotation={[0, 0, -0.55]}>
            <mesh material={mats.white}>
              <cylinderGeometry args={[0.03, 0.03, 0.72, 12]} />
            </mesh>
            {[0, 90, 180, 270].map((deg) => {
              const r = (deg * Math.PI) / 180;
              return (
                <mesh
                  key={deg}
                  position={[Math.cos(r) * 0.18, -0.34, Math.sin(r) * 0.18]}
                  material={mats.goldFoil}
                >
                  <coneGeometry args={[0.16, 0.1, 20]} />
                </mesh>
              );
            })}
          </group>
        </ExplodeGroup>
      </group>
    );
  }

  // 8. NASA Orion Spacecraft (with ESA X-Wing Solar Arrays)
  if (id === 'orion') {
    return (
      <group>
        <ExplodeGroup offset={[0, 0.68, 0]} exploded={exploded}>
          <mesh position={[0, 0.92, 0]} material={mats.white} castShadow>
            <cylinderGeometry args={[0.3, 0.96, 1.05, 40]} />
          </mesh>
          <mesh position={[0, 0.36, 0]} material={mats.heatTile}>
            <cylinderGeometry args={[0.96, 0.98, 0.14, 40]} />
          </mesh>
          <mesh position={[0, 1.5, 0]} material={mats.matteBlack}>
            <cylinderGeometry args={[0.24, 0.3, 0.16, 28]} />
          </mesh>
        </ExplodeGroup>

        <ExplodeGroup offset={[0, -0.25, 0]} exploded={exploded}>
          <mesh position={[0, -0.35, 0]} material={mats.white} castShadow>
            <cylinderGeometry args={[0.92, 0.86, 1.25, 36]} />
          </mesh>
        </ExplodeGroup>

        <ExplodeGroup offset={[0, -0.68, 0]} exploded={exploded}>
          <mesh position={[0, -1.28, 0]} material={mats.darkMetal} castShadow>
            <cylinderGeometry args={[0.2, 0.38, 0.62, 24]} />
          </mesh>
        </ExplodeGroup>

        {/* 4 X-Wing Solar Arrays */}
        {[40, 140, 220, 320].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          return (
            <ExplodeGroup
              key={deg}
              offset={[Math.cos(rad) * 0.72, 0, Math.sin(rad) * 0.72]}
              exploded={exploded}
            >
              <group
                position={[Math.cos(rad) * 1.55, -0.45, Math.sin(rad) * 1.55]}
                rotation={[0, -rad, -0.22]}
              >
                <mesh material={mats.solar} castShadow>
                  <boxGeometry args={[1.42, 0.04, 0.48]} />
                </mesh>
              </group>
            </ExplodeGroup>
          );
        })}
      </group>
    );
  }

  // 9. SpaceX Crew Dragon
  if (id === 'dragon') {
    return (
      <group>
        <ExplodeGroup offset={[0, 0.7, 0]} exploded={exploded}>
          <mesh position={[0, 1.48, 0]} material={mats.white} castShadow>
            <cylinderGeometry args={[0.26, 0.56, 0.5, 36]} />
          </mesh>
        </ExplodeGroup>
        <ExplodeGroup offset={[0, 0.28, 0]} exploded={exploded}>
          <mesh position={[0, 0.68, 0]} material={mats.white} castShadow>
            <cylinderGeometry args={[0.56, 0.92, 1.15, 36]} />
          </mesh>
          <mesh position={[0, 0.06, 0]} material={mats.heatTile}>
            <cylinderGeometry args={[0.92, 0.92, 0.14, 36]} />
          </mesh>
          {/* SuperDraco blisters */}
          {[0, 90, 180, 270].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <mesh
                key={deg}
                position={[Math.cos(rad) * 0.85, 0.36, Math.sin(rad) * 0.85]}
                rotation={[0, -rad, 0]}
                material={mats.matteBlack}
              >
                <boxGeometry args={[0.16, 0.44, 0.24]} />
              </mesh>
            );
          })}
          {/* Hatch Window */}
          <mesh position={[0, 0.88, 0.69]} rotation={[-0.28, 0, 0]} material={mats.glass}>
            <circleGeometry args={[0.18, 24]} />
          </mesh>
        </ExplodeGroup>
        <ExplodeGroup offset={[0, -0.7, 0]} exploded={exploded}>
          <mesh position={[0, -0.82, 0]} material={mats.white} castShadow>
            <cylinderGeometry args={[0.92, 0.92, 1.62, 36]} />
          </mesh>
          <mesh position={[0, -0.82, 0]} material={mats.solar}>
            <cylinderGeometry args={[0.935, 0.935, 1.56, 32, 1, false, -Math.PI / 2, Math.PI]} />
          </mesh>
          {[0, 90, 180, 270].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <mesh
                key={deg}
                position={[Math.cos(rad) * 1.05, -0.95, Math.sin(rad) * 1.05]}
                rotation={[0, -rad, 0]}
                material={mats.white}
                castShadow
              >
                <boxGeometry args={[0.3, 1.2, 0.04]} />
              </mesh>
            );
          })}
        </ExplodeGroup>
      </group>
    );
  }

  // 10. Boeing Starliner CST-100
  if (id === 'starliner') {
    return (
      <group>
        <ExplodeGroup offset={[0, 0.9, 0]} exploded={exploded}>
          <mesh position={[0, 1.5, 0]} material={mats.white} castShadow>
            <cylinderGeometry args={[0.25, 0.48, 0.34, 32]} />
          </mesh>
        </ExplodeGroup>
        <ExplodeGroup offset={[0, 0.45, 0]} exploded={exploded}>
          <mesh position={[0, 0.72, 0]} material={mats.white} castShadow>
            <cylinderGeometry args={[0.48, 1.08, 1.26, 40]} />
          </mesh>
          <mesh position={[0, 0.05, 0]} material={mats.matteBlack}>
            <cylinderGeometry args={[1.08, 1.08, 0.14, 40]} />
          </mesh>
          <mesh position={[0, 0.85, 0.72]} rotation={[-0.4, 0, 0]} material={mats.glass}>
            <circleGeometry args={[0.15, 24]} />
          </mesh>
        </ExplodeGroup>
        <ExplodeGroup offset={[0, -0.65, 0]} exploded={exploded}>
          <mesh position={[0, -0.66, 0]} material={mats.white} castShadow>
            <cylinderGeometry args={[1.05, 1.12, 1.28, 40]} />
          </mesh>
          <mesh position={[0, -1.32, 0]} material={mats.solar}>
            <cylinderGeometry args={[1.1, 1.1, 0.06, 40]} />
          </mesh>
          {[0, 90, 180, 270].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <mesh
                key={deg}
                position={[Math.cos(rad) * 1.12, -0.95, Math.sin(rad) * 1.12]}
                rotation={[0, -rad, 0]}
                material={mats.darkMetal}
              >
                <boxGeometry args={[0.14, 0.25, 0.25]} />
              </mesh>
            );
          })}
        </ExplodeGroup>
      </group>
    );
  }

  // 11. Mars Curiosity Rover (MSL)
  if (id === 'curiosity') {
    return (
    <group>
      {/* Warm Electronics Box Chassis */}
      <ExplodeGroup offset={[0, 0.3, 0]} exploded={exploded}>
        <mesh position={[0, 0.05, 0]} material={mats.white} castShadow>
          <boxGeometry args={[1.45, 0.62, 1.75]} />
        </mesh>
        <mesh position={[0, 0.38, 0]} material={mats.goldFoil}>
          <boxGeometry args={[1.38, 0.08, 1.68]} />
        </mesh>
      </ExplodeGroup>

      {/* RTG Nuclear Battery */}
      <ExplodeGroup offset={[0, 0.15, -0.75]} exploded={exploded}>
        <group position={[0, 0.22, -1.16]} rotation={[0.45, 0, 0]}>
          <mesh material={mats.white} castShadow>
            <cylinderGeometry args={[0.24, 0.24, 0.72, 24]} />
          </mesh>
          {[0, 60, 120, 180, 240, 300].map((deg) => {
            const r = (deg * Math.PI) / 180;
            return (
              <mesh key={deg} position={[Math.cos(r) * 0.28, 0, Math.sin(r) * 0.28]} rotation={[0, -r, 0]} material={mats.steel}>
                <boxGeometry args={[0.12, 0.64, 0.03]} />
              </mesh>
            );
          })}
        </group>
      </ExplodeGroup>

      {/* ChemCam / Mastcam Head */}
      <ExplodeGroup offset={[0, 0.75, 0]} exploded={exploded}>
        <mesh position={[0.4, 0.92, 0.56]} material={mats.white} castShadow>
          <cylinderGeometry args={[0.06, 0.07, 1.05, 16]} />
        </mesh>
        <mesh position={[0.4, 1.48, 0.58]} material={mats.white} castShadow>
          <boxGeometry args={[0.38, 0.22, 0.26]} />
        </mesh>
        <mesh position={[0.4, 1.48, 0.72]} material={mats.glass}>
          <circleGeometry args={[0.075, 20]} />
        </mesh>
      </ExplodeGroup>

      {/* Articulated Robotic Arm */}
      <ExplodeGroup offset={[0, -0.1, 0.65]} exploded={exploded}>
        <mesh position={[-0.22, 0.12, 1.15]} rotation={[0.35, 0, 0]} material={mats.steel} castShadow>
          <boxGeometry args={[0.08, 0.08, 0.72]} />
        </mesh>
        <mesh position={[-0.22, -0.05, 1.56]} material={mats.darkMetal} castShadow>
          <boxGeometry args={[0.28, 0.24, 0.22]} />
        </mesh>
      </ExplodeGroup>

      {/* 6-Wheel Rocker-Bogie Mobility System */}
      <ExplodeGroup offset={[0, -0.45, 0]} exploded={exploded}>
        {[-1, 1].map((side) =>
          [-0.95, 0, 0.95].map((z) => (
            <group key={`${side}-${z}`} position={[side * 1.02, -0.68, z]}>
              <mesh rotation={[0, 0, Math.PI / 2]} material={mats.matteBlack} castShadow>
                <cylinderGeometry args={[0.28, 0.28, 0.3, 28]} />
              </mesh>
              <mesh rotation={[0, 0, Math.PI / 2]} material={mats.steel}>
                <cylinderGeometry args={[0.1, 0.1, 0.32, 16]} />
              </mesh>
              {/* Suspension strut */}
              <mesh position={[-side * 0.2, 0.36, 0]} rotation={[0, 0, side * 0.45]} material={mats.darkMetal}>
                <boxGeometry args={[0.07, 0.74, 0.07]} />
              </mesh>
            </group>
          ))
        )}
      </ExplodeGroup>
    </group>
    );
  }

  return <AdditionalVehicleModel id={id} exploded={exploded} />;
};
