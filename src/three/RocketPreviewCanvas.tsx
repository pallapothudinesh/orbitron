import React, { useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { useGameStore } from '../store/useGameStore';
import { EnvironmentType, RocketConfig } from '../types/game';
import { createStudioSpaceEnvMap } from './proceduralTextures';
import { RocketModel, RocketQuality } from './RocketModel';
import { SpaceEnvironment } from './SpaceEnvironment';

interface ShowcaseBodyProps {
  rocket: RocketConfig;
  boosting?: boolean;
  quality: RocketQuality;
}

const ShowcaseRig: React.FC<ShowcaseBodyProps> = ({ rocket, boosting = false, quality }) => {
  const groupRef = useRef<THREE.Group>(null);
  const elapsedRef = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    elapsedRef.current += dt;
    if (groupRef.current) {
      groupRef.current.position.y = Math.sin(elapsedRef.current * 1.4) * 0.14;
    }
  });

  return (
    <group ref={groupRef} rotation={[0.08, -0.55, 0.04]}>
      <RocketModel
        config={rocket}
        boosting={boosting}
        throttle={0.85}
        showExhaustParticles
        quality={quality}
      />
    </group>
  );
};

const StudioEnvironmentLightRig: React.FC<{ intensity?: number }> = ({ intensity = 0.85 }) => {
  const { gl, scene } = useThree();

  useEffect(() => {
    const envTarget = createStudioSpaceEnvMap(gl);
    const prevEnv = scene.environment;
    const prevIntensity = scene.environmentIntensity;
    scene.environment = envTarget.texture;
    scene.environmentIntensity = intensity;
    return () => {
      scene.environment = prevEnv;
      scene.environmentIntensity = prevIntensity;
      envTarget.dispose();
    };
  }, [gl, scene, intensity]);

  return null;
};

export interface RocketPreviewCanvasProps {
  rocket: RocketConfig;
  boosting?: boolean;
  autoRotate?: boolean;
  interactive?: boolean;
  environment?: EnvironmentType;
  controlsRef?: React.RefObject<OrbitControlsImpl>;
  quality?: RocketQuality;
  lightBackdrop?: boolean;
  transparent?: boolean;
}

export const RocketPreviewCanvas: React.FC<RocketPreviewCanvasProps> = ({
  rocket,
  boosting = false,
  autoRotate = true,
  interactive = true,
  environment = 'deep_space',
  controlsRef,
  quality,
  lightBackdrop = false,
  transparent = false,
}) => {
  const storedQuality = useGameStore((s) => s.settings.graphicsQuality as RocketQuality);
  const effectiveQuality: RocketQuality = quality ?? storedQuality ?? 'high';

  const dpr: [number, number] =
    effectiveQuality === 'low' ? [1, 1] : effectiveQuality === 'medium' ? [1, 1.5] : [1, 2];
  const starCount = effectiveQuality === 'low' ? 600 : effectiveQuality === 'medium' ? 1100 : 1800;

  return (
    <Canvas
      shadows={effectiveQuality !== 'low'}
      dpr={dpr}
      camera={{ position: lightBackdrop && !interactive ? [4.6, 1.8, 5.4] : [4.2, 2.2, 5.2], fov: 44 }}
      gl={{
        alpha: transparent || (lightBackdrop && !interactive),
        antialias: effectiveQuality !== 'low',
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: lightBackdrop ? 1.12 : 1.08,
      }}
      className="w-full h-full"
    >
      <StudioEnvironmentLightRig intensity={lightBackdrop ? 1.25 : interactive ? 1.15 : 0.78} />
      {interactive ? (
        <>
          {lightBackdrop ? (
            <>
              <color attach="background" args={['#F1F4F8']} />
              <fog attach="fog" args={['#F1F4F8', 22, 65]} />
              <ambientLight intensity={0.55} color="#ffffff" />
              <hemisphereLight args={['#eef6ff', '#cbd5e1', 0.85]} />
              <directionalLight
                position={[6, 9, 7]}
                intensity={2.35}
                color="#fffaf0"
                castShadow={effectiveQuality !== 'low'}
                shadow-mapSize-width={effectiveQuality === 'high' ? 1024 : 512}
                shadow-mapSize-height={effectiveQuality === 'high' ? 1024 : 512}
                shadow-bias={-0.0004}
              />
              <directionalLight position={[-6.5, 4, -4.5]} intensity={1.25} color="#93c5fd" />
              <directionalLight position={[5.5, -2.5, -6]} intensity={1.05} color="#f59e0b" />
              <gridHelper args={[24, 24, '#cbd5e1', '#e2e8f0']} position={[0, -2.1, 0]} />
              <mesh position={[0, -2.12, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                <ringGeometry args={[1.6, 4.4, 64]} />
                <meshStandardMaterial color="#e2e8f0" roughness={0.6} metalness={0.25} transparent opacity={0.55} />
              </mesh>
            </>
          ) : (
            <>
              <color attach="background" args={['#0B1220']} />
              <fog attach="fog" args={['#0B1220', 26, 90]} />
              <ambientLight intensity={0.42} color="#94a3b8" />
              <hemisphereLight args={['#38bdf8', '#131F33', 0.65]} />
              <directionalLight
                position={[6, 8, 6]}
                intensity={2.45}
                color="#F6F8FC"
                castShadow={effectiveQuality !== 'low'}
                shadow-mapSize-width={effectiveQuality === 'high' ? 1024 : 512}
                shadow-mapSize-height={effectiveQuality === 'high' ? 1024 : 512}
                shadow-bias={-0.0004}
              />
              {/* Dual Cosmic Blue & Rocket Orange Rim Lighting */}
              <directionalLight position={[-7, 3.8, -5.5]} intensity={1.85} color="#2789D8" />
              <directionalLight position={[5.8, -3.2, -6.5]} intensity={1.75} color="#F4A12F" />
              {effectiveQuality !== 'low' && (
                <>
                  <pointLight position={[1.5, 4.2, 3.2]} intensity={1.15} distance={16} color="#2789D8" />
                  <pointLight position={[-2.5, -2.8, 2.2]} intensity={0.9} distance={14} color="#F4A12F" />
                </>
              )}
              <gridHelper args={[24, 24, '#293A54', '#131F33']} position={[0, -2.1, 0]} />
              <Stars radius={80} depth={40} count={starCount} factor={3.2} saturation={0.35} fade speed={0.8} />
            </>
          )}
          <ShowcaseRig rocket={rocket} boosting={boosting} quality={effectiveQuality} />
          <OrbitControls
            ref={controlsRef}
            enablePan={false}
            minDistance={2.8}
            maxDistance={10.5}
            autoRotate={autoRotate}
            autoRotateSpeed={1.4}
          />
        </>
      ) : lightBackdrop || transparent ? (
        <>
          <ambientLight intensity={lightBackdrop ? 0.62 : 0.48} color="#ffffff" />
          <hemisphereLight
            args={lightBackdrop ? ['#eef6ff', '#cbd5e1', 0.85] : ['#2789D8', '#0B1220', 0.72]}
          />
          <directionalLight position={[7, 8, 6]} intensity={2.45} color="#F6F8FC" />
          <directionalLight position={[-6, 3.5, -4]} intensity={1.65} color="#2789D8" />
          <directionalLight position={[5, -3, -5]} intensity={1.35} color="#F4A12F" />
          <ShowcaseRig rocket={rocket} boosting={false} quality={effectiveQuality} />
        </>
      ) : (
        <>
          <SpaceEnvironment
            environment={environment}
            speedMultiplier={0.75}
            highQuality={effectiveQuality === 'high'}
          />
          <directionalLight position={[-6, 3, -4]} intensity={0.85} color="#22d3ee" />
          <directionalLight position={[5, -3, -5]} intensity={0.75} color="#ff8a2b" />
          <group position={[1.4, -0.2, 0]} rotation={[0.12, -0.75, 0.1]}>
            <RocketModel
              config={rocket}
              boosting={false}
              throttle={0.75}
              showExhaustParticles
              quality={effectiveQuality}
            />
          </group>
        </>
      )}
    </Canvas>
  );
};
