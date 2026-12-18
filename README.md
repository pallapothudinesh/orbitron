# ROCKETVERSE

**ROCKETVERSE** is an interactive 3D space shooter, aerospace customization lab, and real-time online multiplayer game built with React, Three.js, React Three Fiber, TypeScript, Tailwind CSS, Zustand, and Node.js WebSockets (`ws`).

---

## Features

- **Ultra-Realistic 3D Rocket & Customization Lab**
  - Detailed multi-section aerospace spacecraft with machined panel/rivet textures, carbon weave, clearcoat canopy, vectoring engine nozzles, animated exhaust plumes, particle trails, and optional energy shield aura.
  - Real-time 3D **Rocket Customization Lab** (`OrbitControls`, zoom, auto-rotate, afterburner preview) supporting body shapes (`sleek`, `military`, `futuristic`, `heavy`), lengths (`short`, `standard`, `long`), materials (`metallic`, `matte`, `chrome`, `carbon`), colors + custom hex pickers, 5 engine systems, 4 wing geometries, 3 nose cones, 4 weapon systems (`laser`, `dual_laser`, `plasma`, `energy_blaster`), and exhaust effects.
  - **Rocket Garage** and **Upgrades** screen (7 upgrade tracks: Rocket Speed, Engine Power, Shield Strength, Shooting Speed, Weapon Damage, Energy Capacity, Rocket Health) persisted in `localStorage`.
- **8 Playable Game Modes (`SELECT YOUR MISSION`)**
  1. **Galaxy War** — Escalating enemy fleet waves (`fighter`, `interceptor`, `heavy`) in Deep Space.
  2. **Asteroid Survival** — Timed endurance run through a dense storm of 6 irregular cratered asteroid categories with tumbling rock fragmentation.
  3. **Planet Explorer** — Chart orbital warp survey beacons and mine planetary resource crystals around a cratered ringed world.
  4. **Nebula Adventure** — Navigate ionized plasma barriers and harvest nebula energy cores.
  5. **Boss Battle** — Multi-phase encounter against the **Leviathan Dreadnought**.
  6. **Space Station Defence** — Defend Aegis Orbital Station across siege waves.
  7. **Cockpit Simulator** — First-person 3D aerospace cockpit interior (charcoal/bronze canopy struts, MFD screens, responsive HOTAS flight stick & throttles) with Solar Flare tactical HUD (`TAC-RADAR`, artificial horizon, target-lock reticle, velocity readout).
  8. **Space Racing** — Race against 3 AI starfighters through 12 holographic checkpoint gates.
- **Real-Time Online Multiplayer (`MULTIPLAYER`)**
  - Authoritative Node.js WebSocket server (`server/index.ts`, `RoomManager.ts`, `GameSimulation.ts`, `ProfileStore.ts`) running a 30Hz physics/combat loop and 20Hz snapshot broadcast.
  - Create private/public rooms (2–8 players, mode, map, difficulty, friendly fire), generate 6-character invite codes, browse public rooms, send friend/player invites, inspect squad rockets in a 3D lobby, chat & send quick tactical messages, and switch between Third-Person and First-Person Cockpit mid-match.
- **Cosmic Templates Gallery (`COSMIC TEMPLATES`)**
  - 7 selectable UI visual themes (`CELESTIAL SWALLOWS`, `CELESTIAL EMBLEM`, `ANCIENT COSMOS`, `SOLAR ORNAMENT`, `GALACTIC MONOCHROME`, `COSMIC ENGRAVING`, `MODERN CELESTIAL`) with full-screen previews, instant Apply/Restore, and `localStorage` persistence.
- **Performance & Graphics Settings**
  - `Low` / `Medium` / `High` graphics presets plus `Auto Performance` scaling, `InstancedMesh` pools, fixed-timestep simulation, procedural Web Audio SFX/music synthesizer, and a development-only performance monitor (`import.meta.env.DEV`).

---

## Technologies Used

- **Frontend**: React 18, TypeScript, Vite 5, Tailwind CSS, Zustand, Lucide Icons
- **3D Rendering**: Three.js (`0.169`), `@react-three/fiber`, `@react-three/drei`
- **Multiplayer Backend**: Node.js (`>=22` / `v26` native TypeScript execution), `ws` WebSocket server
- **Audio**: Procedural Web Audio API (`src/audio/AudioManager.ts`)

---

## Installation & Running Locally

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Variables (Optional)

Copy or create `.env.local` if you want to override defaults (none are required for local play):

```env
# Optional multiplayer server port (defaults to 8080)
PORT=8080

# Optional Vite client WebSocket override if hosting backend separately
VITE_MP_WS_URL=ws://localhost:8080/ws
```

### 3. Run the Multiplayer Server & Web Client

Open two terminals in the project root:

```bash
# Terminal 1: Start authoritative multiplayer WebSocket server (port 8080)
npm run server

# Terminal 2: Start Vite frontend dev server (port 5173)
npm run dev
```

Then open **http://127.0.0.1:5173/** in your browser.

### 4. Production Build

```bash
npm run build
npm run preview
```

---

## Controls

- `W A S D` / `Arrow Keys`: Fly / Steer
- `Space` or Left Click: Fire Weapons
- `Shift`: Afterburner Boost
- `C` (Multiplayer): Toggle Third-Person / First-Person Cockpit View
- `Esc`: Pause / Match Menu

---

## Development & Contributing

1. Fork or branch from `main`.
2. Run `npm run build` (`tsc -b && vite build`) to verify TypeScript and bundle integrity before submitting changes.
3. Keep `server/data/` and `.env*` files excluded from version control.
