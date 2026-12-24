# ORBITRON

**EXPLORE BEYOND. PLAY BEYOND.**

**ORBITRON** is an interactive 3D space shooter, aerospace customization lab, real-time online multiplayer platform, and NASA 3D Space Explorer built with React, Three.js, React Three Fiber, TypeScript, Tailwind CSS, Zustand, and Node.js WebSockets (`ws`).

---

## Showcase Gallery

## Aerospace Landing Page

Deep Space Navy (`#0B1220`) landing page featuring the official ORBITRON emblem, sticky navigation bar, `Space Grotesk` & `Inter` typography, Rocket Orange & Cosmic Blue CTAs, and live 3D Vanguard X-1 spacecraft.

![Aerospace Landing Page](screenshots/aerospace-landing-page.png)

## Interactive 3D Customization Studio

Inline 3D aerospace hangar (`BUILD YOUR LEGEND`) with live OrbitControls preview, livery presets, custom colors, engines, wings, nose cones, weapons, and hull/shield stats.

![Interactive 3D Customization Studio](screenshots/rocket-customization.png)

## Mission Selection

Selectable game mode cards (`CHOOSE YOUR MISSION`) with custom mission artwork, difficulty/reward badges, and instant launch controls.

![Mission Selection](screenshots/mission-selection.png)

## Space Explorer – Saturn V

Interactive Space Explorer showcasing the official NASA Saturn V `.glb` 3D model, category navigation, Apollo 11 reference photograph, and vehicle specifications.

![Space Explorer – Saturn V](screenshots/saturn-v-space-explorer.png)

## Space Explorer – James Webb Space Telescope

Interactive Space Explorer inspecting the official NASA James Webb Space Telescope `.glb` model with its segmented gold primary mirror and multilayer sunshield.

![Space Explorer – James Webb Space Telescope](screenshots/james-webb-space-explorer.png)

## Galaxy War Gameplay

Active 3D deep-space combat wave in Galaxy War with tactical HUD, shields, hull integrity, and weapon targeting.

![Galaxy War Gameplay](screenshots/galaxy-war-gameplay.png)

## Cockpit Simulator

First-person 3D aerospace cockpit interior with Solar Flare tactical HUD, radar, artificial horizon, and velocity telemetry.

![Cockpit Simulator](screenshots/cockpit-simulator.png)

---

## Features

- **ORBITRON Aerospace Platform & Scrollable Landing Page**
  - Deep Space Navy UI (`#0B1220`, `#131F33`, `#293A54`, `#F4A12F`, `#2789D8`, `#F6F8FC`, `#657386`, `#172D28`) with `Space Grotesk` display headings/navigation and `Inter` UI copy, sticky navigation bar, live 3D rocket showcase hero, 6/8 mission mode cards, inline 3D customization dashboard, live WebSocket multiplayer hub, flight academy controls, and legal/profile modals.
- **NASA & Aerospace Space Explorer (`ORBITRON SPACE EXPLORER`)**
  - Interactive two-column exhibition across **10 categories** (`Rockets`, `Spacecraft`, `Space Capsules`, `Space Shuttles`, `Space Stations`, `Satellites`, `Space Telescopes`, `Space Probes`, `Space Landers`, `Space Rovers`) and **8 filter chips** + search bar covering **61 real-world aerospace vehicles**.
  - Includes **20 official NASA 3D Resources `.glb` models** (`public/models/`) alongside clearly labeled research-based 3D PBR reconstructions, interactive component highlighting, Exploded View, labels, fullscreen inspection, and verified NASA/Wikimedia reference photographs (`public/photos/`).
- **Ultra-Realistic 3D Rocket & Customization Lab**
  - Multi-section metallic rocket customization (`OrbitControls`, zoom, auto-rotate, afterburner preview) supporting body shapes, lengths, materials, preset liveries & custom color pickers, 5 engine systems, 4 wing geometries, 3 nose cones, 4 weapon systems, and shield/hull upgrades persisted in `localStorage`.
- **8 Playable Game Modes (`SELECT YOUR MISSION`)**
  1. **Galaxy War** — Escalating enemy fleet waves (`fighter`, `interceptor`, `heavy`) in Deep Space.
  2. **Asteroid Survival** — Endurance run through irregular cratered asteroid categories with tumbling fragmentation.
  3. **Planet Explorer** — Chart orbital warp survey beacons and mine planetary resource crystals.
  4. **Nebula Adventure** — Navigate ionized plasma barriers and harvest nebula energy cores.
  5. **Boss Battle** — Multi-phase encounter against the **Leviathan Dreadnought**.
  6. **Space Station Defence** — Defend Aegis Orbital Station across siege waves.
  7. **Cockpit Simulator** — First-person 3D aerospace cockpit interior with Solar Flare tactical HUD (`TAC-RADAR`, artificial horizon, target-lock reticle, velocity readout).
  8. **Space Racing** — Race against AI starfighters through holographic checkpoint gates.
- **Real-Time Online Multiplayer (`ORBITRON MULTIPLAYER`)**
  - Authoritative Node.js WebSocket server (`server/index.ts`, `RoomManager.ts`, `GameSimulation.ts`, `ProfileStore.ts`) supporting private/public rooms (2–8 players), 6-character invite codes, 3D lobby rocket inspection, chat, and Third-Person / First-Person Cockpit camera toggling.
- **Performance & Graphics Settings**
  - `Low` / `Medium` / `High` graphics presets plus `Auto Performance` scaling, `InstancedMesh` pools, procedural Web Audio SFX/music synthesizer, and seamless graphics scaling.

---

## Technologies Used

- **Frontend**: React 18, TypeScript, Vite 5, Tailwind CSS, Zustand, Lucide Icons
- **3D Rendering**: Three.js (`0.169`), `@react-three/fiber`, `@react-three/drei`
- **Multiplayer Backend**: Node.js, `ws` WebSocket server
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
