import React, { Component, Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls, useGLTF } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { ExplorerComponentInfo, ExplorerVehicle } from '../../data/spaceExplorerCatalog';
import { createStudioSpaceEnvMap } from '../proceduralTextures';
import { AuthenticVehicleModel } from './AuthenticVehicleModels';

const StudioEnv: React.FC = () => {
  const { gl, scene } = useThree();
  useEffect(() => {
    const envTarget = createStudioSpaceEnvMap(gl);
    const prev = scene.environment;
    const prevInt = scene.environmentIntensity;
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 1.05;
    return () => {
      scene.environment = prev;
      scene.environmentIntensity = prevInt;
      envTarget.dispose();
    };
  }, [gl, scene]);
  return null;
};

interface ErrorBoundaryState {
  hasError: boolean;
}
class ModelErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };
  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

const NasaGlbModel: React.FC<{
  modelPath: string;
  exploded: boolean;
  defaultRotation?: [number, number, number];
}> = ({ modelPath, exploded, defaultRotation = [0, 0, 0] }) => {
  const gltf = useGLTF(modelPath);
  const progressRef = useRef(0);

  const { normalizedScene, childOrigins, childDirs } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.rotation.set(defaultRotation[0], defaultRotation[1], defaultRotation[2]);
    clone.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const targetScale = 4.6 / maxDim;

    clone.scale.multiplyScalar(targetScale);
    clone.position.set(
      -center.x * targetScale,
      -center.y * targetScale,
      -center.z * targetScale
    );
    clone.updateMatrixWorld(true);

    const meshes: Array<{ obj: THREE.Object3D; origin: THREE.Vector3; dir: THREE.Vector3 }> = [];
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const mBox = new THREE.Box3().setFromObject(mesh);
        const mCenter = mBox.getCenter(new THREE.Vector3());
        const dir = mCenter.lengthSq() > 0.0001 ? mCenter.clone().normalize() : new THREE.Vector3(0, 1, 0);
        meshes.push({ obj: mesh, origin: mesh.position.clone(), dir });
      }
    });

    return {
      normalizedScene: clone,
      childOrigins: meshes.map((m) => ({ obj: m.obj, origin: m.origin })),
      childDirs: meshes.map((m) => m.dir),
    };
  }, [gltf.scene, defaultRotation]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const target = exploded ? 1 : 0;
    if (Math.abs(progressRef.current - target) < 0.001) return;
    progressRef.current += (target - progressRef.current) * Math.min(1, dt * 5);
    const amt = progressRef.current * 0.42;
    for (let i = 0; i < childOrigins.length; i++) {
      const entry = childOrigins[i];
      const dir = childDirs[i];
      entry.obj.position.set(
        entry.origin.x + dir.x * amt,
        entry.origin.y + dir.y * amt,
        entry.origin.z + dir.z * amt
      );
    }
  });

  useEffect(() => {
    return () => {
      // Release cloned traversal references cleanly
      normalizedScene.traverse(() => {});
    };
  }, [normalizedScene]);

  return <primitive object={normalizedScene} />;
};

const HotspotMarker: React.FC<{
  info: ExplorerComponentInfo;
  active: boolean;
  showLabels: boolean;
  exploded: boolean;
  onSelect: () => void;
}> = ({ info, active, showLabels, exploded, onSelect }) => {
  const ref = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const p = useRef(0);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const target = exploded ? 1 : 0;
    p.current += (target - p.current) * Math.min(1, dt * 6);
    const ox = info.explodeOffset?.[0] ?? 0;
    const oy = info.explodeOffset?.[1] ?? 0;
    const oz = info.explodeOffset?.[2] ?? 0;
    if (ref.current) {
      ref.current.position.set(
        info.markerPos[0] + ox * p.current,
        info.markerPos[1] + oy * p.current,
        info.markerPos[2] + oz * p.current
      );
    }
    if (ringRef.current) {
      const pulse = active ? 1 + Math.sin(state.clock.elapsedTime * 4) * 0.14 : 1;
      ringRef.current.scale.setScalar(pulse);
      ringRef.current.lookAt(state.camera.position);
    }
  });

  return (
    <group ref={ref} position={info.markerPos}>
      {active && (
        <mesh ref={ringRef}>
          <ringGeometry args={[0.24, 0.31, 32]} />
          <meshBasicMaterial color="#F39A32" side={THREE.DoubleSide} transparent opacity={0.92} />
        </mesh>
      )}
      <mesh onClick={onSelect}>
        <sphereGeometry args={[active ? 0.085 : 0.055, 16, 16]} />
        <meshBasicMaterial color={active ? '#D97706' : '#172033'} />
      </mesh>
      {(showLabels || active) && (
        <Html
          center
          distanceFactor={9}
          style={{ pointerEvents: 'auto' }}
        >
          <button
            type="button"
            onClick={onSelect}
            className={`px-2 py-0.5 rounded-md text-[10px] font-bold whitespace-nowrap shadow-md border transition ${
              active
                ? 'bg-[#F39A32] border-[#D97706] text-white'
                : 'bg-white/95 border-[#CBD5E1] text-[#172033] hover:border-[#F39A32]'
            }`}
          >
            {info.name}
          </button>
        </Html>
      )}
    </group>
  );
};

export interface SpaceExplorerSceneProps {
  vehicle: ExplorerVehicle;
  selectedComponentId: string | null;
  onSelectComponent: (id: string) => void;
  autoRotate: boolean;
  exploded: boolean;
  showLabels: boolean;
  controlsRef: React.RefObject<OrbitControlsImpl>;
}

export const SpaceExplorerScene: React.FC<SpaceExplorerSceneProps> = ({
  vehicle,
  selectedComponentId,
  onSelectComponent,
  autoRotate,
  exploded,
  showLabels,
  controlsRef,
}) => {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [5.4, 2.2, 6.2], fov: 38, near: 0.1, far: 120 }}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.05,
      }}
      className="w-full h-full"
    >
      <color attach="background" args={['#0E1729']} />
      <fog attach="fog" args={['#0E1729', 24, 62]} />
      <StudioEnv />

      {/* Crisp Deep Space Hangar PBR Lighting */}
      <ambientLight intensity={0.68} color="#F6F8FC" />
      <hemisphereLight args={['#e0f2fe', '#1e293b', 0.95]} />
      <directionalLight
        position={[7, 10, 8]}
        intensity={2.4}
        color="#fffaf0"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-6, 4, -5]} intensity={1.45} color="#2789D8" />
      <directionalLight position={[4, -2, -7]} intensity={1.15} color="#F4A12F" />

      {/* Museum Floor Grid & Pedestal Ring */}
      <gridHelper args={[24, 24, '#293A54', '#172338']} position={[0, -2.5, 0]} />
      <mesh position={[0, -2.51, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[1.55, 2.75, 64]} />
        <meshStandardMaterial color="#1D2C46" roughness={0.55} metalness={0.35} />
      </mesh>

      {/* Active Vehicle Model (lazy-loaded GLB or PBR reconstruction) */}
      <group key={vehicle.id}>
        {vehicle.modelSource === 'nasa_glb' && vehicle.modelPath ? (
          <ModelErrorBoundary
            fallback={
              <Html center>
                <div className="px-4 py-2 rounded-xl bg-white border border-red-200 text-xs text-red-700 font-semibold shadow-md">
                  Unable to load GLB model: {vehicle.modelPath}
                </div>
              </Html>
            }
          >
            <Suspense
              fallback={
                <Html center>
                  <div className="px-4 py-2.5 rounded-xl bg-[#131F33] border border-[#293A54] text-xs font-display font-bold text-[#F6F8FC] shadow-lg flex items-center gap-2 whitespace-nowrap">
                    <span className="w-3 h-3 rounded-full border-2 border-[#F4A12F] border-t-transparent animate-spin" />
                    Loading NASA 3D Model...
                  </div>
                </Html>
              }
            >
              <NasaGlbModel
                modelPath={vehicle.modelPath}
                exploded={exploded}
                defaultRotation={vehicle.defaultRotation}
              />
            </Suspense>
          </ModelErrorBoundary>
        ) : (
          <AuthenticVehicleModel id={vehicle.id} exploded={exploded} />
        )}

        {/* Component Highlight Markers */}
        {vehicle.components.map((comp) => (
          <HotspotMarker
            key={comp.id}
            info={comp}
            active={selectedComponentId === comp.id}
            showLabels={showLabels}
            exploded={exploded}
            onSelect={() => onSelectComponent(comp.id)}
          />
        ))}
      </group>

      <OrbitControls
        ref={controlsRef}
        enablePan={true}
        enableDamping={true}
        dampingFactor={0.07}
        minDistance={2.2}
        maxDistance={14}
        autoRotate={autoRotate}
        autoRotateSpeed={1.1}
      />
    </Canvas>
  );
};
