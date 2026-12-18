import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getHullPanelTexture, getHullRoughnessTexture } from './proceduralTextures';

export interface CockpitTelemetry {
  pitch: number;
  roll: number;
  boosting: boolean;
  throttle: number;
  healthRatio: number;
  overdrive: boolean;
}

export interface CockpitInteriorProps {
  telemetryRef: React.MutableRefObject<CockpitTelemetry>;
  visible?: boolean;
}

const BOLT_DUMMY = new THREE.Object3D();

const MFD_SWITCH_OFFSETS = [-0.052, -0.018, 0.018, 0.052] as const;

const MFD_WINGS = [
  {
    key: 'left',
    pos: [-0.51, 0.11, 0.145] as [number, number, number],
    rot: [-0.22, 0.32, -0.06] as [number, number, number],
    invertGlow: false,
  },
  {
    key: 'right',
    pos: [0.51, 0.11, 0.145] as [number, number, number],
    rot: [-0.22, -0.32, 0.06] as [number, number, number],
    invertGlow: true,
  },
] as const;

const BOLT_POSITIONS: ReadonlyArray<readonly [number, number, number]> = [
  // Left A-pillar rivets
  [-0.72, -0.22, -0.82],
  [-0.68, -0.05, -0.85],
  [-0.64, 0.12, -0.88],
  [-0.59, 0.28, -0.91],
  [-0.54, 0.42, -0.93],
  // Right A-pillar rivets
  [0.72, -0.22, -0.82],
  [0.68, -0.05, -0.85],
  [0.64, 0.12, -0.88],
  [0.59, 0.28, -0.91],
  [0.54, 0.42, -0.93],
  // Upper brow rivets
  [-0.36, 0.47, -0.92],
  [-0.18, 0.49, -0.92],
  [0.0, 0.5, -0.92],
  [0.18, 0.49, -0.92],
  [0.36, 0.47, -0.92],
  // Lower dashboard cowling bolts
  [-0.46, -0.27, -0.84],
  [-0.24, -0.25, -0.87],
  [0.0, -0.24, -0.88],
  [0.24, -0.25, -0.87],
  [0.46, -0.27, -0.84],
];

export const CockpitInterior: React.FC<CockpitInteriorProps> = ({
  telemetryRef,
  visible = true,
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const stickPivotRef = useRef<THREE.Group>(null);
  const throttleLeftRef = useRef<THREE.Group>(null);
  const throttleRightRef = useRef<THREE.Group>(null);
  const alertLedRef = useRef<THREE.Mesh>(null);
  const boostLedRef = useRef<THREE.Mesh>(null);
  const boltsRef = useRef<THREE.InstancedMesh>(null);

  const animRef = useRef({
    stickPitch: 0,
    stickRoll: 0,
    throttleAngle: 0,
    elapsed: 0,
  });

  const resources = useMemo(() => {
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

    const panelBump = getHullPanelTexture();
    const panelRough = getHullRoughnessTexture();

    // Charcoal & Dark Cosmic Bronze aerospace materials
    const frameCharcoalMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#17191f',
        metalness: 0.84,
        roughness: 0.36,
        bumpMap: panelBump,
        bumpScale: 0.012,
        roughnessMap: panelRough,
      })
    );

    const bronzeAccentMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#332719',
        metalness: 0.72,
        roughness: 0.42,
        bumpMap: panelBump,
        bumpScale: 0.008,
      })
    );

    const matteCowlingMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#100e09',
        metalness: 0.38,
        roughness: 0.74,
        bumpMap: panelBump,
        bumpScale: 0.006,
      })
    );

    const bolsterMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#1b1713',
        metalness: 0.25,
        roughness: 0.82,
      })
    );

    const gunmetalBoltMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#57534e',
        metalness: 0.92,
        roughness: 0.28,
      })
    );

    const bezelMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#221d16',
        metalness: 0.78,
        roughness: 0.34,
      })
    );

    const solarOrangeGlowMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#e99b32',
        toneMapped: false,
      })
    );

    const goldenLightGlowMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#ffe0a0',
        toneMapped: false,
      })
    );

    const alertWarnMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#e99b32',
        toneMapped: false,
      })
    );

    const mfdGlassMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#100E09',
        emissive: '#332719',
        emissiveIntensity: 0.42,
        metalness: 0.45,
        roughness: 0.12,
      })
    );

    // Subtle curved canopy glass (extremely low opacity so space/planets/asteroids stay crystal clear)
    const canopyGlassMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#ffe0a0',
        transparent: true,
        opacity: 0.06,
        roughness: 0.14,
        metalness: 0.2,
        side: THREE.BackSide,
        depthWrite: false,
      })
    );

    // Geometries
    const aPillarGeo = trackGeo(new THREE.BoxGeometry(0.075, 0.84, 0.095));
    const aPillarBevelGeo = trackGeo(new THREE.BoxGeometry(0.028, 0.82, 0.04));
    const browBarGeo = trackGeo(new THREE.BoxGeometry(1.16, 0.065, 0.1));
    const browSeamGeo = trackGeo(new THREE.BoxGeometry(1.04, 0.014, 0.025));
    const sideSillGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.07, 0.72));

    // Curved lower dashboard cowling
    const dashMainGeo = trackGeo(new THREE.BoxGeometry(1.38, 0.26, 0.42));
    const dashGlareShieldGeo = trackGeo(new THREE.BoxGeometry(1.12, 0.045, 0.22));
    const dashWingGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.16, 0.36));
    const dashSeamLineGeo = trackGeo(new THREE.BoxGeometry(1.06, 0.008, 0.018));

    // Bezel gauges & illuminated switches
    const gaugeHousingGeo = trackGeo(new THREE.CylinderGeometry(0.048, 0.052, 0.024, 18));
    gaugeHousingGeo.rotateX(Math.PI / 2);
    const gaugeRingGeo = trackGeo(new THREE.TorusGeometry(0.042, 0.006, 8, 20));
    const switchBankGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.036, 0.05));
    const switchKeyGeo = trackGeo(new THREE.BoxGeometry(0.018, 0.01, 0.014));
    const lightStripGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.008, 0.012));

    // Recessed angled MFD wing display screens
    const mfdBackplateGeo = trackGeo(new THREE.BoxGeometry(0.176, 0.108, 0.016));
    const mfdBezelHorizGeo = trackGeo(new THREE.BoxGeometry(0.176, 0.012, 0.022));
    const mfdBezelVertGeo = trackGeo(new THREE.BoxGeometry(0.012, 0.084, 0.022));
    const mfdGlassGeo = trackGeo(new THREE.BoxGeometry(0.15, 0.082, 0.006));
    const mfdEdgeHorizGeo = trackGeo(new THREE.BoxGeometry(0.144, 0.003, 0.004));
    const mfdEdgeVertGeo = trackGeo(new THREE.BoxGeometry(0.003, 0.078, 0.004));
    const mfdTraceGeo = trackGeo(new THREE.BoxGeometry(0.084, 0.004, 0.003));
    const mfdMicroSwitchGeo = trackGeo(new THREE.BoxGeometry(0.011, 0.006, 0.008));

    // Flight stick (HOTAS)
    const stickBootGeo = trackGeo(new THREE.CylinderGeometry(0.038, 0.052, 0.04, 14));
    const stickShaftGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.018, 0.15, 12));
    const stickGripGeo = trackGeo(new THREE.BoxGeometry(0.034, 0.068, 0.042));
    const stickCapGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.016, 0.012, 10));

    // Dual throttle quadrant
    const throttleBaseGeo = trackGeo(new THREE.BoxGeometry(0.13, 0.045, 0.16));
    const throttleArmGeo = trackGeo(new THREE.BoxGeometry(0.014, 0.11, 0.022));
    const throttleHandleGeo = trackGeo(new THREE.BoxGeometry(0.042, 0.024, 0.036));

    // Pilot seat shoulder bolsters
    const bolsterGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.34, 0.2));

    // Instanced bolts/rivets
    const boltGeo = trackGeo(new THREE.CylinderGeometry(0.0085, 0.0085, 0.014, 6));
    boltGeo.rotateX(Math.PI / 2);

    // Subtle curved canopy glass dome arc
    const canopyGlassGeo = trackGeo(
      new THREE.CylinderGeometry(0.98, 1.06, 0.92, 28, 1, true, Math.PI * 0.68, Math.PI * 0.64)
    );

    return {
      geometries,
      materials,
      frameCharcoalMat,
      bronzeAccentMat,
      matteCowlingMat,
      bolsterMat,
      gunmetalBoltMat,
      bezelMat,
      solarOrangeGlowMat,
      goldenLightGlowMat,
      alertWarnMat,
      mfdGlassMat,
      canopyGlassMat,
      aPillarGeo,
      aPillarBevelGeo,
      browBarGeo,
      browSeamGeo,
      sideSillGeo,
      dashMainGeo,
      dashGlareShieldGeo,
      dashWingGeo,
      dashSeamLineGeo,
      gaugeHousingGeo,
      gaugeRingGeo,
      switchBankGeo,
      switchKeyGeo,
      lightStripGeo,
      mfdBackplateGeo,
      mfdBezelHorizGeo,
      mfdBezelVertGeo,
      mfdGlassGeo,
      mfdEdgeHorizGeo,
      mfdEdgeVertGeo,
      mfdTraceGeo,
      mfdMicroSwitchGeo,
      stickBootGeo,
      stickShaftGeo,
      stickGripGeo,
      stickCapGeo,
      throttleBaseGeo,
      throttleArmGeo,
      throttleHandleGeo,
      bolsterGeo,
      boltGeo,
      canopyGlassGeo,
    };
  }, []);

  // Populate instanced bolts/rivets once
  useEffect(() => {
    const mesh = boltsRef.current;
    if (!mesh) return;
    for (let i = 0; i < BOLT_POSITIONS.length; i++) {
      const [bx, by, bz] = BOLT_POSITIONS[i];
      BOLT_DUMMY.position.set(bx, by, bz);
      BOLT_DUMMY.rotation.set(0, 0, i * 0.4);
      BOLT_DUMMY.scale.setScalar(1);
      BOLT_DUMMY.updateMatrix();
      mesh.setMatrixAt(i, BOLT_DUMMY.matrix);
    }
    mesh.count = BOLT_POSITIONS.length;
    mesh.instanceMatrix.needsUpdate = true;
  }, [resources]);

  // Dispose all geometries & materials cleanly on unmount
  useEffect(() => {
    return () => {
      for (let i = 0; i < resources.geometries.length; i++) {
        resources.geometries[i].dispose();
      }
      for (let i = 0; i < resources.materials.length; i++) {
        resources.materials[i].dispose();
      }
    };
  }, [resources]);

  useFrame((state, rawDt) => {
    const root = rootRef.current;
    if (!root) return;
    root.visible = visible;
    if (!visible) return;

    const dt = Math.min(rawDt, 0.05);
    const anim = animRef.current;
    anim.elapsed += dt;

    // Lock cockpit interior cleanly around the active camera with zero per-frame allocations
    root.position.copy(state.camera.position);
    root.quaternion.copy(state.camera.quaternion);

    const tel = telemetryRef.current;
    anim.stickPitch = THREE.MathUtils.damp(anim.stickPitch, -tel.pitch * 1.8, 12, dt);
    anim.stickRoll = THREE.MathUtils.damp(anim.stickRoll, tel.roll * 1.3, 12, dt);
    const targetThrottle = tel.boosting ? -0.44 : -0.15 - tel.throttle * 0.16;
    anim.throttleAngle = THREE.MathUtils.damp(anim.throttleAngle, targetThrottle, 10, dt);

    if (stickPivotRef.current) {
      stickPivotRef.current.rotation.set(anim.stickPitch, 0, anim.stickRoll);
    }
    if (throttleLeftRef.current) {
      throttleLeftRef.current.rotation.x = anim.throttleAngle;
    }
    if (throttleRightRef.current) {
      throttleRightRef.current.rotation.x = anim.throttleAngle * 0.94;
    }

    if (alertLedRef.current) {
      const lowHull = tel.healthRatio < 0.35;
      const pulse = lowHull ? (Math.sin(anim.elapsed * 14) > 0 ? 1 : 0.25) : 0.5;
      resources.alertWarnMat.color.setRGB(
        lowHull ? 0.96 * pulse : 0.91 * pulse,
        lowHull ? 0.26 * pulse : 0.61 * pulse,
        lowHull ? 0.12 * pulse : 0.2 * pulse
      );
    }

    if (boostLedRef.current) {
      boostLedRef.current.visible = tel.boosting || tel.overdrive;
    }
  });

  return (
    <group ref={rootRef} visible={visible}>
      {/* Single lightweight warm cockpit bounce light (active only when cockpit is visible) */}
      {visible && (
        <pointLight
          position={[0, 0.08, -0.58]}
          color="#E99B32"
          intensity={0.45}
          distance={2.2}
          decay={2}
        />
      )}

      {/* Subtle curved canopy glass (6% opacity, depthWrite disabled) */}
      <mesh
        geometry={resources.canopyGlassGeo}
        material={resources.canopyGlassMat}
        position={[0, 0.04, -0.05]}
        renderOrder={1}
      />

      {/* BEVELED A-PILLAR CANOPY STRUTS */}
      <group position={[-0.65, 0.1, -0.88]} rotation={[0.14, 0.18, -0.22]}>
        <mesh geometry={resources.aPillarGeo} material={resources.frameCharcoalMat} />
        <mesh
          geometry={resources.aPillarBevelGeo}
          material={resources.bronzeAccentMat}
          position={[0.042, 0, 0.025]}
        />
      </group>
      <group position={[0.65, 0.1, -0.88]} rotation={[0.14, -0.18, 0.22]}>
        <mesh geometry={resources.aPillarGeo} material={resources.frameCharcoalMat} />
        <mesh
          geometry={resources.aPillarBevelGeo}
          material={resources.bronzeAccentMat}
          position={[-0.042, 0, 0.025]}
        />
      </group>

      {/* UPPER CANOPY BROW ARCH */}
      <group position={[0, 0.49, -0.92]} rotation={[0.18, 0, 0]}>
        <mesh geometry={resources.browBarGeo} material={resources.frameCharcoalMat} />
        <mesh
          geometry={resources.browSeamGeo}
          material={resources.bronzeAccentMat}
          position={[0, -0.032, 0.038]}
        />
      </group>

      {/* SIDE CANOPY SILLS */}
      <mesh
        geometry={resources.sideSillGeo}
        material={resources.frameCharcoalMat}
        position={[-0.79, -0.26, -0.58]}
        rotation={[0.06, 0.14, 0]}
      />
      <mesh
        geometry={resources.sideSillGeo}
        material={resources.frameCharcoalMat}
        position={[0.79, -0.26, -0.58]}
        rotation={[0.06, -0.14, 0]}
      />

      {/* PILOT SEAT SHOULDER BOLSTERS (FAR PERIPHERAL FRAME) */}
      <mesh
        geometry={resources.bolsterGeo}
        material={resources.bolsterMat}
        position={[-0.64, -0.22, -0.34]}
        rotation={[0.15, 0.3, -0.14]}
      />
      <mesh
        geometry={resources.bolsterGeo}
        material={resources.bolsterMat}
        position={[0.64, -0.22, -0.34]}
        rotation={[0.15, -0.3, 0.14]}
      />

      {/* CURVED 3D DASHBOARD COWLING */}
      <group position={[0, -0.37, -0.84]} rotation={[-0.14, 0, 0]}>
        <mesh geometry={resources.dashMainGeo} material={resources.matteCowlingMat} />
        <mesh
          geometry={resources.dashGlareShieldGeo}
          material={resources.frameCharcoalMat}
          position={[0, 0.128, -0.06]}
        />
        <mesh
          geometry={resources.dashSeamLineGeo}
          material={resources.bronzeAccentMat}
          position={[0, 0.152, 0.04]}
        />
        {/* Left & Right Angled Console Wings */}
        <mesh
          geometry={resources.dashWingGeo}
          material={resources.bronzeAccentMat}
          position={[-0.56, 0.04, 0.04]}
          rotation={[0, 0.28, -0.08]}
        />
        <mesh
          geometry={resources.dashWingGeo}
          material={resources.bronzeAccentMat}
          position={[0.56, 0.04, 0.04]}
          rotation={[0, -0.28, 0.08]}
        />

        {/* RECESSED ANGLED MFD GLASS DISPLAY SCREENS (LEFT & RIGHT WINGS) */}
        {MFD_WINGS.map((mfd) => {
          const primaryMat = mfd.invertGlow
            ? resources.goldenLightGlowMat
            : resources.solarOrangeGlowMat;
          const secondaryMat = mfd.invertGlow
            ? resources.solarOrangeGlowMat
            : resources.goldenLightGlowMat;
          return (
            <group key={mfd.key} position={mfd.pos} rotation={mfd.rot}>
              {/* Bronze outer housing backplate */}
              <mesh geometry={resources.mfdBackplateGeo} material={resources.bronzeAccentMat} />
              {/* Raised bronze bezel perimeter forming recessed display well */}
              <mesh
                geometry={resources.mfdBezelHorizGeo}
                material={resources.bronzeAccentMat}
                position={[0, 0.048, 0.009]}
              />
              <mesh
                geometry={resources.mfdBezelHorizGeo}
                material={resources.bronzeAccentMat}
                position={[0, -0.048, 0.009]}
              />
              <mesh
                geometry={resources.mfdBezelVertGeo}
                material={resources.bronzeAccentMat}
                position={[-0.082, 0, 0.009]}
              />
              <mesh
                geometry={resources.mfdBezelVertGeo}
                material={resources.bronzeAccentMat}
                position={[0.082, 0, 0.009]}
              />
              {/* Recessed MFD dark glass screen */}
              <mesh
                geometry={resources.mfdGlassGeo}
                material={resources.mfdGlassMat}
                position={[0, 0, 0.009]}
              />
              {/* Illuminated Solar Orange / Golden Light inner edge frame */}
              <mesh
                geometry={resources.mfdEdgeHorizGeo}
                material={primaryMat}
                position={[0, 0.038, 0.013]}
              />
              <mesh
                geometry={resources.mfdEdgeHorizGeo}
                material={secondaryMat}
                position={[0, -0.038, 0.013]}
              />
              <mesh
                geometry={resources.mfdEdgeVertGeo}
                material={primaryMat}
                position={[-0.071, 0, 0.013]}
              />
              <mesh
                geometry={resources.mfdEdgeVertGeo}
                material={secondaryMat}
                position={[0.071, 0, 0.013]}
              />
              {/* Minimalist internal MFD telemetry scanlines */}
              <mesh
                geometry={resources.mfdTraceGeo}
                material={primaryMat}
                position={[-0.012, 0.014, 0.013]}
              />
              <mesh
                geometry={resources.mfdTraceGeo}
                material={secondaryMat}
                position={[0.01, -0.006, 0.013]}
                scale={[0.68, 1, 1]}
              />
              <mesh
                geometry={resources.mfdTraceGeo}
                material={primaryMat}
                position={[-0.018, -0.022, 0.013]}
                scale={[0.45, 1, 1]}
              />
              {/* Tactile illuminated micro-switches along lower bronze bezel */}
              {MFD_SWITCH_OFFSETS.map((sx, sIdx) => (
                <mesh
                  key={sx}
                  geometry={resources.mfdMicroSwitchGeo}
                  material={sIdx % 2 === 0 ? resources.solarOrangeGlowMat : resources.goldenLightGlowMat}
                  position={[sx, -0.048, 0.021]}
                />
              ))}
            </group>
          );
        })}

        {/* BEZEL GAUGES */}
        <group position={[-0.36, 0.095, 0.14]} rotation={[-0.22, 0.16, 0]}>
          <mesh geometry={resources.gaugeHousingGeo} material={resources.matteCowlingMat} />
          <mesh
            geometry={resources.gaugeRingGeo}
            material={resources.bezelMat}
            position={[0, 0, 0.012]}
          />
          <mesh
            geometry={resources.lightStripGeo}
            material={resources.solarOrangeGlowMat}
            position={[0, -0.02, 0.013]}
            scale={[0.45, 0.7, 1]}
          />
        </group>

        <group position={[0.36, 0.095, 0.14]} rotation={[-0.22, -0.16, 0]}>
          <mesh geometry={resources.gaugeHousingGeo} material={resources.matteCowlingMat} />
          <mesh
            geometry={resources.gaugeRingGeo}
            material={resources.bezelMat}
            position={[0, 0, 0.012]}
          />
          <mesh
            geometry={resources.lightStripGeo}
            material={resources.goldenLightGlowMat}
            position={[0, -0.02, 0.013]}
            scale={[0.45, 0.7, 1]}
          />
        </group>

        {/* ILLUMINATED SWITCH BANKS & STATUS INDICATORS */}
        <group position={[-0.18, 0.085, 0.155]} rotation={[-0.25, 0, 0]}>
          <mesh geometry={resources.switchBankGeo} material={resources.frameCharcoalMat} />
          <mesh
            geometry={resources.switchKeyGeo}
            material={resources.solarOrangeGlowMat}
            position={[-0.045, 0.018, 0.018]}
          />
          <mesh
            geometry={resources.switchKeyGeo}
            material={resources.goldenLightGlowMat}
            position={[0.0, 0.018, 0.018]}
          />
          <mesh
            ref={alertLedRef}
            geometry={resources.switchKeyGeo}
            material={resources.alertWarnMat}
            position={[0.045, 0.018, 0.018]}
          />
        </group>

        <group position={[0.18, 0.085, 0.155]} rotation={[-0.25, 0, 0]}>
          <mesh geometry={resources.switchBankGeo} material={resources.frameCharcoalMat} />
          <mesh
            geometry={resources.switchKeyGeo}
            material={resources.goldenLightGlowMat}
            position={[-0.045, 0.018, 0.018]}
          />
          <mesh
            geometry={resources.switchKeyGeo}
            material={resources.solarOrangeGlowMat}
            position={[0.0, 0.018, 0.018]}
          />
          <mesh
            ref={boostLedRef}
            geometry={resources.lightStripGeo}
            material={resources.goldenLightGlowMat}
            position={[0.035, 0.018, 0.018]}
            scale={[0.35, 1, 1]}
          />
        </group>
      </group>

      {/* RESPONSIVE 3D FLIGHT STICK (RIGHT-CENTER CONSOLE) */}
      <group position={[0.25, -0.39, -0.64]}>
        <mesh geometry={resources.stickBootGeo} material={resources.matteCowlingMat} />
        <group ref={stickPivotRef} position={[0, 0.02, 0]}>
          <mesh
            geometry={resources.stickShaftGeo}
            material={resources.frameCharcoalMat}
            position={[0, 0.07, 0]}
          />
          <mesh
            geometry={resources.stickGripGeo}
            material={resources.bronzeAccentMat}
            position={[0, 0.13, -0.005]}
            rotation={[-0.14, 0, 0]}
          />
          <mesh
            geometry={resources.stickCapGeo}
            material={resources.solarOrangeGlowMat}
            position={[0, 0.168, -0.01]}
          />
        </group>
      </group>

      {/* RESPONSIVE 3D DUAL THROTTLE LEVERS (LEFT CONSOLE) */}
      <group position={[-0.27, -0.39, -0.64]}>
        <mesh geometry={resources.throttleBaseGeo} material={resources.matteCowlingMat} />
        <group ref={throttleLeftRef} position={[-0.028, 0.02, 0]}>
          <mesh
            geometry={resources.throttleArmGeo}
            material={resources.frameCharcoalMat}
            position={[0, 0.055, 0]}
          />
          <mesh
            geometry={resources.throttleHandleGeo}
            material={resources.bronzeAccentMat}
            position={[0, 0.11, 0]}
          />
          <mesh
            geometry={resources.lightStripGeo}
            material={resources.solarOrangeGlowMat}
            position={[0, 0.123, 0.014]}
            scale={[0.32, 0.7, 0.8]}
          />
        </group>
        <group ref={throttleRightRef} position={[0.028, 0.02, 0]}>
          <mesh
            geometry={resources.throttleArmGeo}
            material={resources.frameCharcoalMat}
            position={[0, 0.055, 0]}
          />
          <mesh
            geometry={resources.throttleHandleGeo}
            material={resources.bronzeAccentMat}
            position={[0, 0.11, 0]}
          />
          <mesh
            geometry={resources.lightStripGeo}
            material={resources.goldenLightGlowMat}
            position={[0, 0.123, 0.014]}
            scale={[0.32, 0.7, 0.8]}
          />
        </group>
      </group>

      {/* INSTANCED AEROSPACE BOLTS & RIVETS */}
      <instancedMesh
        ref={boltsRef}
        args={[resources.boltGeo, resources.gunmetalBoltMat, BOLT_POSITIONS.length]}
        frustumCulled={false}
      />
    </group>
  );
};
