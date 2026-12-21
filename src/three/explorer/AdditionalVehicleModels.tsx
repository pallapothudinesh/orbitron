import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';

function makeSolarTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0f274c';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#6091cc';
  ctx.lineWidth = 1.5;
  for (let x = 0; x <= 128; x += 16) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 128); ctx.stroke();
  }
  for (let y = 0; y <= 128; y += 16) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(128, y); ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export const AdditionalVehicleModel: React.FC<{ id: string; exploded?: boolean }> = ({
  id,
  exploded = false,
}) => {
  const solarTex = useMemo(() => makeSolarTex(), []);
  const m = useMemo(
    () => ({
      white: new THREE.MeshStandardMaterial({ color: '#eef2f6', roughness: 0.42, metalness: 0.14 }),
      red: new THREE.MeshStandardMaterial({ color: '#c43e2d', roughness: 0.45, metalness: 0.15 }),
      orange: new THREE.MeshStandardMaterial({ color: '#d16a24', roughness: 0.72, metalness: 0.08 }),
      black: new THREE.MeshStandardMaterial({ color: '#1f242c', roughness: 0.65, metalness: 0.25 }),
      steel: new THREE.MeshStandardMaterial({ color: '#cbd2dc', roughness: 0.28, metalness: 0.88 }),
      darkMetal: new THREE.MeshStandardMaterial({ color: '#3b424d', roughness: 0.4, metalness: 0.8 }),
      gold: new THREE.MeshStandardMaterial({ color: '#cfa134', roughness: 0.3, metalness: 0.88 }),
      blueSolar: new THREE.MeshStandardMaterial({ map: solarTex, roughness: 0.24, metalness: 0.55 }),
    }),
    [solarTex]
  );

  useEffect(() => {
    return () => {
      solarTex.dispose();
      Object.values(m).forEach((mat) => mat.dispose());
    };
  }, [solarTex, m]);

  const gap = exploded ? 0.45 : 0;

  // Sounding rockets (Black Brant, Terrier-Orion)
  if (id === 'black-brant' || id === 'terrier-orion') {
    const isTwoStage = id === 'terrier-orion';
    return (
      <group>
        {isTwoStage && (
          <group position={[0, -1.25 - gap, 0]}>
            <mesh material={m.orange} castShadow><cylinderGeometry args={[0.14, 0.14, 1.5, 24]} /></mesh>
            {[0, 90, 180, 270].map((d) => {
              const r = (d * Math.PI) / 180;
              return (
                <mesh key={d} position={[Math.cos(r) * 0.22, -0.58, Math.sin(r) * 0.22]} rotation={[0, -r, 0]} material={m.black}>
                  <boxGeometry args={[0.2, 0.32, 0.02]} />
                </mesh>
              );
            })}
          </group>
        )}
        <group position={[0, isTwoStage ? 0.55 + gap * 0.5 : -0.1, 0]}>
          <mesh material={m.white} castShadow><cylinderGeometry args={[0.11, 0.11, isTwoStage ? 1.9 : 2.9, 24]} /></mesh>
          <mesh position={[0, isTwoStage ? 0.65 : 0.8, 0]} material={m.black}><cylinderGeometry args={[0.112, 0.112, 0.42, 24]} /></mesh>
          <mesh position={[0, isTwoStage ? 1.25 : 1.75, 0]} material={m.red} castShadow><coneGeometry args={[0.11, 0.62, 24]} /></mesh>
          {[0, 120, 240].map((d) => {
            const r = (d * Math.PI) / 180;
            return (
              <mesh key={d} position={[Math.cos(r) * 0.19, isTwoStage ? -0.78 : -1.25, Math.sin(r) * 0.19]} rotation={[0, -r, 0]} material={m.steel}>
                <boxGeometry args={[0.18, 0.36, 0.02]} />
              </mesh>
            );
          })}
        </group>
      </group>
    );
  }

  // Falcon Heavy (3 Falcon 9 cores)
  if (id === 'falcon-heavy') {
    return (
      <group>
        {[-1, 0, 1].map((s) => (
          <group key={s} position={[s * (0.4 + Math.abs(s) * gap * 0.8), -0.55, 0]}>
            <mesh material={m.white} castShadow><cylinderGeometry args={[0.16, 0.16, 2.5, 28]} /></mesh>
            <mesh position={[0, -1.16, 0]} material={m.black}><cylinderGeometry args={[0.168, 0.175, 0.25, 24]} /></mesh>
            <mesh position={[0, -1.36, 0]} material={m.darkMetal}><cylinderGeometry args={[0.12, 0.15, 0.16, 20]} /></mesh>
            {s !== 0 && (
              <mesh position={[0, 1.46, 0]} material={m.white} castShadow><coneGeometry args={[0.16, 0.44, 24]} /></mesh>
            )}
            {[45, 135, 225, 315].map((deg) => {
              const r = (deg * Math.PI) / 180;
              return (
                <mesh key={deg} position={[Math.cos(r) * 0.165, -0.9, Math.sin(r) * 0.165]} rotation={[0, -r, 0]} material={m.black}>
                  <boxGeometry args={[0.04, 0.65, 0.09]} />
                </mesh>
              );
            })}
          </group>
        ))}
        <group position={[0, 1.05 + gap * 0.5, 0]}>
          <mesh material={m.black}><cylinderGeometry args={[0.162, 0.162, 0.36, 28]} /></mesh>
          <mesh position={[0, 0.46, 0]} material={m.white}><cylinderGeometry args={[0.16, 0.16, 0.58, 28]} /></mesh>
          <mesh position={[0, 1.02, 0]} material={m.white}><cylinderGeometry args={[0.21, 0.16, 0.56, 28]} /></mesh>
          <mesh position={[0, 1.48, 0]} material={m.white}><coneGeometry args={[0.21, 0.38, 28]} /></mesh>
        </group>
      </group>
    );
  }

  // Blue Origin New Shepard
  if (id === 'new-shepard') {
    return (
      <group>
        <group position={[0, -0.5 - gap * 0.5, 0]}>
          <mesh material={m.white} castShadow><cylinderGeometry args={[0.38, 0.38, 2.35, 32]} /></mesh>
          <mesh position={[0, 0.92, 0]} material={m.darkMetal}><cylinderGeometry args={[0.42, 0.42, 0.22, 32]} /></mesh>
          <mesh position={[0, -1.28, 0]} material={m.darkMetal}><cylinderGeometry args={[0.15, 0.24, 0.24, 24]} /></mesh>
          {[0, 90, 180, 270].map((d) => {
            const r = (d * Math.PI) / 180;
            return (
              <mesh key={d} position={[Math.cos(r) * 0.44, -0.92, Math.sin(r) * 0.44]} rotation={[0, -r, 0]} material={m.white}>
                <boxGeometry args={[0.16, 0.46, 0.04]} />
              </mesh>
            );
          })}
        </group>
        <group position={[0, 1.08 + gap, 0]}>
          <mesh material={m.white} castShadow><cylinderGeometry args={[0.3, 0.46, 0.72, 32]} /></mesh>
          <mesh position={[0, 0.48, 0]} material={m.white}><sphereGeometry args={[0.3, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
          {[0, 60, 120, 180, 240, 300].map((d) => {
            const r = (d * Math.PI) / 180;
            return (
              <mesh key={d} position={[Math.cos(r) * 0.38, 0.04, Math.sin(r) * 0.38]} rotation={[0, -r + Math.PI / 2, 0]} material={m.black}>
                <boxGeometry args={[0.14, 0.24, 0.03]} />
              </mesh>
            );
          })}
        </group>
      </group>
    );
  }

  // PSLV, GSLV, Long March 5, Vega
  if (id === 'pslv' || id === 'gslv' || id === 'long-march-5' || id === 'vega') {
    const strapOns = id === 'pslv' ? 6 : id === 'gslv' || id === 'long-march-5' ? 4 : 0;
    const coreMat = id === 'vega' ? m.white : m.white;
    const bandMat = id === 'pslv' ? m.red : id === 'gslv' ? m.orange : id === 'long-march-5' ? m.orange : m.darkMetal;
    const coreR = id === 'long-march-5' ? 0.28 : id === 'vega' ? 0.16 : 0.2;
    return (
      <group>
        <group position={[0, -0.35, 0]}>
          <mesh material={coreMat} castShadow><cylinderGeometry args={[coreR, coreR, 2.75, 32]} /></mesh>
          <mesh position={[0, 0.55, 0]} material={bandMat}><cylinderGeometry args={[coreR + 0.005, coreR + 0.005, 0.32, 32]} /></mesh>
          <mesh position={[0, -0.75, 0]} material={bandMat}><cylinderGeometry args={[coreR + 0.005, coreR + 0.005, 0.28, 32]} /></mesh>
          <mesh position={[0, -1.5, 0]} material={m.darkMetal}><cylinderGeometry args={[coreR * 0.55, coreR * 0.85, 0.24, 20]} /></mesh>
        </group>
        {Array.from({ length: strapOns }).map((_, i) => {
          const a = (i / strapOns) * Math.PI * 2;
          const dist = coreR + (id === 'long-march-5' ? 0.21 : 0.11) + gap * 0.6;
          const sr = id === 'long-march-5' ? 0.16 : 0.075;
          const sh = id === 'long-march-5' ? 1.95 : 1.15;
          return (
            <group key={i} position={[Math.cos(a) * dist, -1.05, Math.sin(a) * dist]}>
              <mesh material={m.white} castShadow><cylinderGeometry args={[sr, sr, sh, 20]} /></mesh>
              <mesh position={[0, sh / 2 + 0.14, 0]} material={bandMat}><coneGeometry args={[sr, 0.28, 20]} /></mesh>
            </group>
          );
        })}
        <group position={[0, 1.48 + gap * 0.8, 0]}>
          <mesh material={m.white} castShadow><cylinderGeometry args={[coreR * 1.18, coreR, 0.9, 32]} /></mesh>
          <mesh position={[0, 0.72, 0]} material={m.white} castShadow><coneGeometry args={[coreR * 1.18, 0.56, 32]} /></mesh>
        </group>
      </group>
    );
  }

  // Hybrid Rocket (SpaceShipTwo / RocketMotorTwo)
  if (id === 'spaceshiptwo-hybrid') {
    return (
      <group rotation={[0, 0.4, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={m.white} castShadow><cylinderGeometry args={[0.32, 0.34, 2.7, 28]} /></mesh>
        <mesh position={[1.7, 0, 0]} rotation={[0, 0, -Math.PI / 2]} material={m.white}><coneGeometry args={[0.32, 0.8, 28]} /></mesh>
        <mesh position={[0.1, -0.05, 0]} material={m.steel} castShadow><boxGeometry args={[1.05, 0.07, 2.6]} /></mesh>
        {[-1.15, 1.15].map((z) => (
          <group key={z} position={[-0.95, 0.15, z]}>
            <mesh material={m.white}><boxGeometry args={[1.15, 0.16, 0.22]} /></mesh>
            <mesh position={[-0.35, 0.45, 0]} material={m.black}><boxGeometry args={[0.55, 0.75, 0.06]} /></mesh>
          </group>
        ))}
        <mesh position={[-1.48, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={m.darkMetal}><cylinderGeometry args={[0.16, 0.22, 0.34, 20]} /></mesh>
      </group>
    );
  }

  // Cargo Spacecraft (Cargo Dragon, Cygnus, HTV)
  if (id === 'cygnus' || id === 'htv' || id === 'cargo-dragon') {
    return (
      <group>
        <mesh position={[0, 0.25 + gap * 0.4, 0]} material={id === 'htv' ? m.gold : m.white} castShadow>
          <cylinderGeometry args={[0.72, 0.72, 1.85, 32]} />
        </mesh>
        <mesh position={[0, -0.95 - gap * 0.4, 0]} material={id === 'cargo-dragon' ? m.blueSolar : m.darkMetal} castShadow>
          <cylinderGeometry args={[0.72, 0.65, 0.72, 32]} />
        </mesh>
        {id === 'cygnus' && [-1, 1].map((s) => (
          <mesh key={s} position={[s * (1.45 + gap * 0.5), -0.85, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.blueSolar} castShadow>
            <cylinderGeometry args={[0.62, 0.62, 0.04, 28]} />
          </mesh>
        ))}
        <mesh position={[0, 1.25 + gap * 0.7, 0]} material={m.steel}>
          <cylinderGeometry args={[0.28, 0.42, 0.22, 24]} />
        </mesh>
      </group>
    );
  }

  // Buran Soviet Space Shuttle Orbiter
  if (id === 'buran') {
    return (
      <group rotation={[0.15, -0.5, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={m.white} castShadow><cylinderGeometry args={[0.42, 0.46, 2.9, 28]} /></mesh>
        <mesh position={[0, 0, 1.75]} rotation={[Math.PI / 2, 0, 0]} material={m.black}><coneGeometry args={[0.42, 0.65, 28]} /></mesh>
        <mesh position={[0, -0.22, -0.15]} material={m.black}><boxGeometry args={[2.7, 0.08, 1.9]} /></mesh>
        <mesh position={[0, 0.58, -1.05]} material={m.white} castShadow><boxGeometry args={[0.09, 0.95, 0.85]} /></mesh>
      </group>
    );
  }

  // Space Stations (Tiangong, Mir)
  if (id === 'tiangong' || id === 'mir') {
    return (
      <group>
        <mesh rotation={[0, 0, Math.PI / 2]} material={m.white} castShadow><cylinderGeometry args={[0.26, 0.26, 2.4, 24]} /></mesh>
        <mesh position={[0, 0, 0]} material={m.steel}><sphereGeometry args={[0.32, 20, 20]} /></mesh>
        <mesh position={[0, 0, 0.95]} rotation={[Math.PI / 2, 0, 0]} material={m.white}><cylinderGeometry args={[0.22, 0.22, 1.6, 24]} /></mesh>
        {id === 'mir' && (
          <mesh position={[0, 0.82, 0]} material={m.white}><cylinderGeometry args={[0.2, 0.2, 1.3, 24]} /></mesh>
        )}
        {[-1.55, 1.55].map((z) => (
          <mesh key={z} position={[0, 0, z]} material={m.blueSolar} castShadow>
            <boxGeometry args={[2.3, 0.04, 0.52]} />
          </mesh>
        ))}
        {[-1.35, 1.35].map((x) => (
          <mesh key={x} position={[x, 0, -0.95]} material={m.blueSolar} castShadow>
            <boxGeometry args={[0.52, 0.04, 1.5]} />
          </mesh>
        ))}
      </group>
    );
  }

  // Satellites (Starlink, GEO Comms, GOES, Meteosat, GPS, Galileo, NavIC, Cartosat)
  if (['starlink', 'geos-comms', 'goes', 'meteosat', 'gps', 'galileo-nav', 'navic', 'cartosat'].includes(id)) {
    if (id === 'starlink') {
      return (
        <group rotation={[0.25, 0.4, 0]}>
          <mesh material={m.steel} castShadow><boxGeometry args={[1.4, 0.08, 0.85]} /></mesh>
          <mesh position={[0, 0.45, -0.45]} rotation={[1.35, 0, 0]} material={m.blueSolar} castShadow><boxGeometry args={[1.25, 0.03, 2.3]} /></mesh>
        </group>
      );
    }
    if (id === 'meteosat') {
      return (
        <group>
          <mesh material={m.blueSolar} castShadow><cylinderGeometry args={[0.92, 0.92, 1.9, 32]} /></mesh>
          <mesh position={[0, 1.12, 0]} material={m.white}><cylinderGeometry args={[0.55, 0.9, 0.36, 28]} /></mesh>
          <mesh position={[0, 1.48, 0]} material={m.darkMetal}><cylinderGeometry args={[0.28, 0.28, 0.4, 24]} /></mesh>
        </group>
      );
    }
    return (
      <group>
        <mesh material={id === 'cartosat' ? m.white : m.gold} castShadow><boxGeometry args={[1.05, 1.15, 1.05]} /></mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * (1.55 + gap * 0.4), 0, 0]} material={m.blueSolar} castShadow>
            <boxGeometry args={[1.65, 0.04, 0.68]} />
          </mesh>
        ))}
        <mesh position={[0, 0.82, 0.15]} rotation={[0.25, 0, 0]} material={m.white}>
          <coneGeometry args={[0.42, 0.22, 24]} />
        </mesh>
      </group>
    );
  }

  // Nancy Grace Roman Space Telescope
  if (id === 'roman') {
    return (
      <group>
        <mesh material={m.steel} castShadow><cylinderGeometry args={[0.72, 0.72, 2.6, 32]} /></mesh>
        <mesh position={[0, 1.48, 0.18]} rotation={[0.28, 0, 0]} material={m.white}><cylinderGeometry args={[0.75, 0.75, 0.65, 28]} /></mesh>
        <mesh position={[0, 0.1, -0.82]} material={m.blueSolar} castShadow><boxGeometry args={[2.2, 2.1, 0.05]} /></mesh>
      </group>
    );
  }

  // New Horizons Probe
  if (id === 'new-horizons') {
    return (
      <group>
        <mesh material={m.gold} castShadow><cylinderGeometry args={[0.68, 0.72, 0.56, 6]} /></mesh>
        <mesh position={[0, 0.56, 0]} material={m.white} castShadow><coneGeometry args={[0.78, 0.28, 28]} /></mesh>
        <mesh position={[-1.08, -0.05, 0]} rotation={[0, 0, Math.PI / 2]} material={m.black}><cylinderGeometry args={[0.16, 0.16, 0.92, 18]} /></mesh>
      </group>
    );
  }

  // Phoenix Mars Lander
  if (id === 'phoenix') {
    return (
      <group>
        <mesh position={[0, 0.2, 0]} material={m.gold} castShadow><cylinderGeometry args={[0.85, 0.85, 0.34, 8]} /></mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 1.45, 0.26, 0]} rotation={[0, 0, 0]} material={m.blueSolar} castShadow>
            <cylinderGeometry args={[0.56, 0.56, 0.04, 10]} />
          </mesh>
        ))}
        {[0, 120, 240].map((d) => {
          const r = (d * Math.PI) / 180;
          return (
            <group key={d}>
              <mesh position={[Math.cos(r) * 0.72, -0.35, Math.sin(r) * 0.72]} material={m.steel}>
                <cylinderGeometry args={[0.045, 0.045, 1.0, 12]} />
              </mesh>
              <mesh position={[Math.cos(r) * 0.78, -0.85, Math.sin(r) * 0.78]} material={m.darkMetal}>
                <cylinderGeometry args={[0.18, 0.18, 0.06, 16]} />
              </mesh>
            </group>
          );
        })}
      </group>
    );
  }

  // Planetary Rovers: Sojourner, Spirit, Zhurong
  return (
    <group>
      <mesh position={[0, 0.1, 0]} material={id === 'zhurong' ? m.white : m.gold} castShadow>
        <boxGeometry args={[id === 'sojourner' ? 1.15 : 1.35, 0.42, id === 'sojourner' ? 0.95 : 1.35]} />
      </mesh>
      <mesh position={[0, 0.34, 0]} material={m.blueSolar} castShadow>
        <boxGeometry args={[id === 'zhurong' ? 2.65 : 1.75, 0.05, id === 'sojourner' ? 1.15 : 1.45]} />
      </mesh>
      {id !== 'sojourner' && (
        <group>
          <mesh position={[0.32, 0.85, 0.35]} material={m.white}><cylinderGeometry args={[0.05, 0.06, 0.95, 14]} /></mesh>
          <mesh position={[0.32, 1.36, 0.35]} material={m.white}><boxGeometry args={[0.36, 0.18, 0.22]} /></mesh>
        </group>
      )}
      {[-1, 1].map((side) =>
        [-0.58, 0, 0.58].map((z) => (
          <mesh
            key={`${side}-${z}`}
            position={[side * (id === 'sojourner' ? 0.68 : 0.85), -0.35, z]}
            rotation={[0, 0, Math.PI / 2]}
            material={m.black}
            castShadow
          >
            <cylinderGeometry args={[id === 'sojourner' ? 0.17 : 0.24, id === 'sojourner' ? 0.17 : 0.24, 0.18, 20]} />
          </mesh>
        ))
      )}
    </group>
  );
};
