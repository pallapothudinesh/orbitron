export type ExplorerCategory = 'rocket' | 'spacecraft';

export interface ExplorerComponentInfo {
  id: string;
  name: string;
  role: string;
  description: string;
  /** Local normalized anchor offset inside the centered 5.2-unit display volume */
  markerPos: [number, number, number];
  /** Optional exploded offset vector applied when Exploded View is toggled */
  explodeOffset?: [number, number, number];
}

export interface ExplorerVehicleSpec {
  label: string;
  value: string;
}

export interface ExplorerVehicle {
  id: string;
  name: string;
  category: ExplorerCategory;
  agency: string;
  firstFlight: string;
  status: string;
  tagline: string;
  modelSource: 'nasa_glb' | 'reconstruction';
  modelPath?: string;
  modelCredit: string;
  /** Optional rotation correction in radians [x, y, z] applied to raw GLB */
  defaultRotation?: [number, number, number];
  photoPath: string;
  photoCaption: string;
  photoCredit: string;
  photoDate: string;
  overview: string;
  history: string;
  purpose: string;
  specs: ExplorerVehicleSpec[];
  components: ExplorerComponentInfo[];
  facts: string[];
  supportsExplode: boolean;
}

export const SPACE_EXPLORER_VEHICLES: ExplorerVehicle[] = [
  // ===================== 8 ROCKETS =====================
  {
    id: 'saturn-v',
    name: 'NASA Saturn V',
    category: 'rocket',
    agency: 'NASA / MSFC (Boeing, North American, Douglas)',
    firstFlight: 'November 9, 1967',
    status: 'Retired (1973)',
    tagline: 'Super heavy-lift lunar rocket that launched the Apollo crews to the Moon',
    modelSource: 'nasa_glb',
    modelPath: '/models/saturn-v.glb',
    modelCredit: 'Official NASA 3D Resources (nasa/NASA-3D-Resources — Public Domain)',
    photoPath: '/photos/saturn-v.jpg',
    photoCaption: 'Apollo 11 Saturn V rollout at Kennedy Space Center',
    photoCredit: 'KSC / NASA (624109main_1969-05-20-2_full)',
    photoDate: '1969-05-20',
    overview:
      'Saturn V remains the most powerful rocket to successfully complete lunar crewed missions, standing 110.6 meters tall and generating 34.5 MN of liftoff thrust.',
    history:
      'Developed under Wernher von Braun at Marshall Space Flight Center during the Apollo program, Saturn V flew 13 times between 1967 and 1973 with zero catastrophic failures, carrying 24 astronauts to the Moon and launching Skylab.',
    purpose:
      'Transport the Apollo Command/Service Module and Lunar Module out of Earth gravity onto a trans-lunar trajectory.',
    specs: [
      { label: 'Height', value: '110.6 m (363 ft)' },
      { label: 'Diameter', value: '10.1 m (33 ft)' },
      { label: 'Liftoff Mass', value: '2,970,000 kg' },
      { label: 'Payload to LEO', value: '140,000 kg' },
      { label: 'Payload to TLI', value: '48,600 kg' },
      { label: 'Stages', value: '3 (S-IC, S-II, S-IVB)' },
    ],
    components: [
      {
        id: 's-ic',
        name: 'S-IC First Stage',
        role: 'Primary Booster',
        description:
          'Powered by five RP-1/LOX F-1 engines producing 34.5 MN of thrust, burning over 2,000 tonnes of propellant in 168 seconds.',
        markerPos: [0, -1.65, 0],
        explodeOffset: [0, -0.55, 0],
      },
      {
        id: 's-ii',
        name: 'S-II Second Stage',
        role: 'Cryogenic Ascent Stage',
        description:
          'Driven by five LH2/LOX J-2 engines using an innovative common bulkhead tank to reduce structural weight.',
        markerPos: [0, -0.25, 0],
        explodeOffset: [0, -0.15, 0],
      },
      {
        id: 's-ivb',
        name: 'S-IVB Third Stage',
        role: 'Earth Orbit & TLI Burn',
        description:
          'Single restartable J-2 engine that placed Apollo into parking orbit and later fired again for trans-lunar injection.',
        markerPos: [0, 0.85, 0],
        explodeOffset: [0, 0.25, 0],
      },
      {
        id: 'csm',
        name: 'Command & Service Module',
        role: 'Crew Spacecraft',
        description:
          'Conical crew capsule paired with the cylindrical service module providing power, oxygen, and SPS propulsion.',
        markerPos: [0, 1.85, 0],
        explodeOffset: [0, 0.6, 0],
      },
      {
        id: 'lm-sla',
        name: 'Lunar Module Adapter (SLA)',
        role: 'Lander Housing',
        description:
          'Conical fairing encapsulating the Lunar Module during atmospheric ascent before opening like four petals in space.',
        markerPos: [0, 1.4, 0],
        explodeOffset: [0, 0.42, 0],
      },
    ],
    facts: [
      'Each F-1 turbopump moved enough fuel to empty a swimming pool in seconds.',
      'Saturn V launched Skylab, America’s first space station, using a modified two-stage stack.',
      'Its instrument unit ring was built by IBM to guide the entire vehicle autonomously.',
    ],
    supportsExplode: true,
  },
  {
    id: 'falcon-9',
    name: 'SpaceX Falcon 9',
    category: 'rocket',
    agency: 'SpaceX',
    firstFlight: 'June 4, 2010',
    status: 'Active (Block 5)',
    tagline: 'Partially reusable two-stage orbital launch vehicle',
    modelSource: 'reconstruction',
    modelCredit: 'Authentic 3D Reconstruction from published SpaceX specifications & NASA reference photography',
    photoPath: '/photos/falcon-9.jpg',
    photoCaption: 'SpaceX Falcon 9 Crew-7 rollout and lift to vertical at Pad 39A',
    photoCredit: 'KSC / NASA (KSC-20230821-PH-SPX01_0003)',
    photoDate: '2023-08-21',
    overview:
      'Falcon 9 Block 5 is a 70-meter reusable orbital rocket engineered for rapid turnaround, capable of propulsively landing its first stage on land pads or autonomous drone ships.',
    history:
      'Introduced in 2010, Falcon 9 achieved the first orbital-class booster landing in December 2015 and became the world’s most frequently launched orbital rocket, supporting Commercial Crew, Starlink, and science missions.',
    purpose:
      'Deliver commercial satellites, Starlink constellations, and NASA Crew/Cargo Dragon spacecraft to orbit at dramatically lower cost via reuse.',
    specs: [
      { label: 'Height', value: '70.0 m (229.6 ft)' },
      { label: 'Diameter', value: '3.7 m (12 ft)' },
      { label: 'Liftoff Mass', value: '549,054 kg' },
      { label: 'Payload to LEO', value: '22,800 kg (expendable)' },
      { label: 'First Stage', value: '9× Merlin 1D (Octaweb)' },
      { label: 'Upper Stage', value: '1× Merlin Vacuum' },
    ],
    components: [
      {
        id: 'f9-merlin',
        name: 'Merlin 1D Engine Octaweb',
        role: 'Propulsion Cluster',
        description:
          'Nine RP-1/LOX Merlin 1D engines arranged in an octaweb ring with individual titanium heat shielding.',
        markerPos: [0, -2.15, 0],
        explodeOffset: [0, -0.7, 0],
      },
      {
        id: 'f9-legs',
        name: 'Carbon Landing Legs',
        role: 'Recovery Hardware',
        description:
          'Four stowed carbon-fiber/aluminum honeycomb legs that deploy shortly before touchdown.',
        markerPos: [0.35, -1.75, 0.25],
        explodeOffset: [0.45, -0.45, 0.3],
      },
      {
        id: 'f9-stage1',
        name: 'First Stage Booster',
        role: 'Reusable Core',
        description:
          'Aluminum-lithium monocoque tank housing subcooled LOX and RP-1, capped by four titanium grid fins for hypersonic steering.',
        markerPos: [0, -0.5, 0],
        explodeOffset: [0, -0.35, 0],
      },
      {
        id: 'f9-stage2',
        name: 'Second Stage & Interstage',
        role: 'Orbital Insertion',
        description:
          'Composite interstage housing pneumatic pushers plus a single Merlin Vacuum engine with a huge niobium alloy nozzle.',
        markerPos: [0, 1.05, 0],
        explodeOffset: [0, 0.35, 0],
      },
      {
        id: 'f9-fairing',
        name: 'Payload Fairing',
        role: 'Aerodynamic Shroud',
        description:
          'Two reusable 13.1 m carbon-composite clamshell halves that protect satellites during ascent.',
        markerPos: [0, 2.0, 0],
        explodeOffset: [0, 0.9, 0],
      },
    ],
    facts: [
      'Individual Block 5 boosters have successfully flown and landed over 20 times.',
      'Titanium waffle grid fins withstand plasma heating during supersonic re-entry without ablative paint.',
      'Subcooled densified propellant allows extra fuel mass inside the same tank volume.',
    ],
    supportsExplode: true,
  },
  {
    id: 'sls',
    name: 'NASA Space Launch System',
    category: 'rocket',
    agency: 'NASA (Boeing, Northrop Grumman, Aerojet Rocketdyne)',
    firstFlight: 'November 16, 2022',
    status: 'Active (Artemis)',
    tagline: 'Deep-space super heavy-lift rocket powering the Artemis lunar program',
    modelSource: 'reconstruction',
    modelCredit: 'Authentic 3D Reconstruction from published NASA SLS Block 1 dimensions & photography',
    photoPath: '/photos/sls.jpg',
    photoCaption: 'Artemis I Space Launch System rolling out to Pad 39B',
    photoCredit: 'KSC / NASA (KSC-20220816-PH-KLS01_0091)',
    photoDate: '2022-08-16',
    overview:
      'SLS Block 1 stands 98 meters tall and produces 39.1 MN of thrust at liftoff — more than Saturn V — sending the Orion spacecraft directly toward the Moon.',
    history:
      'Authorized to enable human deep-space exploration beyond low Earth orbit, SLS debuted on Artemis I in November 2022, carrying an uncrewed Orion spacecraft around the Moon and back.',
    purpose:
      'Launch astronauts inside Orion and heavy lunar logistics payloads to the Moon and deep space.',
    specs: [
      { label: 'Height', value: '98.1 m (322 ft)' },
      { label: 'Core Diameter', value: '8.4 m (27.6 ft)' },
      { label: 'Liftoff Thrust', value: '39.1 MN (8.8M lbf)' },
      { label: 'Payload to TLI', value: '27,000 kg (Block 1)' },
      { label: 'Core Engines', value: '4× RS-25 (LH2/LOX)' },
      { label: 'Boosters', value: '2× 5-Segment Solid Rocket' },
    ],
    components: [
      {
        id: 'sls-core',
        name: 'Orange Cryogenic Core Stage',
        role: 'Main Propellant Tank',
        description:
          '8.4 m wide tank coated in spray-on orange insulation foam, holding 2.7 million liters of liquid hydrogen and oxygen.',
        markerPos: [0, -0.4, 0],
        explodeOffset: [0, -0.15, 0],
      },
      {
        id: 'sls-rs25',
        name: 'Four RS-25 Main Engines',
        role: 'Liquid Propulsion',
        description:
          'Upgraded flight-proven Space Shuttle main engines throttled up to 111% rated power.',
        markerPos: [0, -2.0, 0],
        explodeOffset: [0, -0.65, 0],
      },
      {
        id: 'sls-srb',
        name: 'Twin 5-Segment SRBs',
        role: 'Solid Liftoff Boosters',
        description:
          'Supply over 75% of SLS thrust during the first two minutes of flight before separating.',
        markerPos: [0.65, -0.7, 0],
        explodeOffset: [0.75, 0, 0],
      },
      {
        id: 'sls-icps',
        name: 'ICPS Upper Stage',
        role: 'Lunar Injection',
        description:
          'Interim Cryogenic Propulsion Stage powered by an RL10B-2 engine to send Orion onto a lunar transfer orbit.',
        markerPos: [0, 1.2, 0],
        explodeOffset: [0, 0.35, 0],
      },
      {
        id: 'sls-orion',
        name: 'Orion & Launch Abort System',
        role: 'Crew Vehicle & Safety',
        description:
          'Houses the crew module and tower escape rocket designed to pull astronauts clear during an emergency.',
        markerPos: [0, 2.05, 0],
        explodeOffset: [0, 0.85, 0],
      },
    ],
    facts: [
      'SLS is the tallest and most powerful operational rocket NASA has launched since Saturn V.',
      'Its orange color comes from thermal insulation foam protecting supercold hydrogen.',
      'All four RS-25 engines on Artemis I previously flew on Space Shuttle missions.',
    ],
    supportsExplode: true,
  },
  {
    id: 'starship',
    name: 'SpaceX Starship',
    category: 'rocket',
    agency: 'SpaceX',
    firstFlight: 'April 20, 2023 (Integrated Flight Test)',
    status: 'In Flight Testing',
    tagline: 'Fully reusable stainless-steel super heavy-lift launch system',
    modelSource: 'reconstruction',
    modelCredit: 'Authentic 3D Reconstruction from published SpaceX Starship/Super Heavy dimensions & photography',
    photoPath: '/photos/starship.jpg',
    photoCaption: 'SpaceX Starship SN4 Raptor static fire test at Starbase',
    photoCredit: 'Steve Jurvetson (Wikimedia Commons)',
    photoDate: '2020-05-05',
    overview:
      'Standing over 121 meters tall on Super Heavy, Starship is the tallest and most powerful rocket ever built, designed for 100% rapid reusability using methane/LOX Raptor engines.',
    history:
      'Constructed at Starbase in Boca Chica, Texas, Starship replaced carbon composite prototypes with durable 304L stainless steel and achieved dramatic booster catch recoveries by Mechazilla launch tower arms.',
    purpose:
      'High-volume payload delivery, NASA Artemis III lunar landing (HLS), orbital refueling, and eventual Mars transportation.',
    specs: [
      { label: 'System Height', value: '121–123 m' },
      { label: 'Diameter', value: '9.0 m (29.5 ft)' },
      { label: 'Booster Thrust', value: '~74 MN (33× Raptor)' },
      { label: 'Upper Stage', value: '6× Raptor (3 SL, 3 Vac)' },
      { label: 'Hull Material', value: '304L Stainless Steel' },
      { label: 'Heat Shield', value: 'Hexagonal Ceramic Tiles' },
    ],
    components: [
      {
        id: 'ss-booster',
        name: 'Super Heavy Booster',
        role: 'First Stage',
        description:
          '9-meter stainless steel booster holding liquid methane and LOX, topped with hot-staging vents and steel grid fins.',
        markerPos: [0, -0.95, 0],
        explodeOffset: [0, -0.55, 0],
      },
      {
        id: 'ss-engines',
        name: '33 Raptor Engine Skirt',
        role: 'Methalox Propulsion',
        description:
          'Full-flow staged combustion engines running on liquid methane and liquid oxygen for high efficiency and low soot.',
        markerPos: [0, -2.18, 0],
        explodeOffset: [0, -0.85, 0],
      },
      {
        id: 'ss-ship',
        name: 'Starship Upper Stage',
        role: 'Orbital Spacecraft',
        description:
          'Integrates propellant tanks, payload bay, and four aerodynamic belly-flop control flaps.',
        markerPos: [0, 1.15, 0],
        explodeOffset: [0, 0.65, 0],
      },
      {
        id: 'ss-tps',
        name: 'Black Hexagonal Heat Shield',
        role: 'Thermal Protection',
        description:
          'Roughly 18,000 ceramic silica tiles covering the windward belly during orbital atmospheric entry.',
        markerPos: [0, 1.15, 0.25],
        explodeOffset: [0.35, 0.65, 0.3],
      },
    ],
    facts: [
      'Stainless steel retains high strength at both cryogenic temperatures and high atmospheric entry heat.',
      'Liquid methane can potentially be synthesized on Mars from CO2 and subsurface ice.',
      'Starship omits landing legs on Super Heavy, relying on launch tower chopstick arms to catch it.',
    ],
    supportsExplode: true,
  },
  {
    id: 'space-shuttle',
    name: 'NASA Space Shuttle',
    category: 'rocket',
    agency: 'NASA (Rockwell / Thiokol / Martin Marietta)',
    firstFlight: 'April 12, 1981 (STS-1)',
    status: 'Retired (2011)',
    tagline: 'Reusable winged orbital spacecraft launched vertically and landed on a runway',
    modelSource: 'nasa_glb',
    modelPath: '/models/space-shuttle.glb',
    defaultRotation: [-Math.PI / 2, 0, 0],
    modelCredit: 'Official NASA 3D Resources (nasa/NASA-3D-Resources — Public Domain)',
    photoPath: '/photos/space-shuttle.jpg',
    photoCaption: 'Space Shuttle Discovery rolling out to Launch Pad 39A for STS-82',
    photoCredit: 'KSC / NASA (KSC-97pc159)',
    photoDate: '1997-01-17',
    overview:
      'The Space Transportation System (STS) flew 135 missions over 30 years, launching and servicing Hubble, assembling the International Space Station, and returning payloads from orbit.',
    history:
      'Five operational orbiters — Columbia, Challenger, Discovery, Atlantis, and Endeavour — conducted groundbreaking crewed spaceflight from 1981 until Atlantis’s final landing on STS-135 in July 2011.',
    purpose:
      'Carry up to 8 astronauts and large payloads in an 18-meter bay to low Earth orbit and glide safely back to a runway landing.',
    specs: [
      { label: 'Orbiter Length', value: '37.2 m (122 ft)' },
      { label: 'Wingspan', value: '23.8 m (78 ft)' },
      { label: 'Payload Bay', value: '18.3 × 4.6 m' },
      { label: 'Main Engines', value: '3× RS-25 (SSME)' },
      { label: 'Total Flights', value: '135 Missions' },
      { label: 'Landing Speed', value: '~340 km/h (Glider)' },
    ],
    components: [
      {
        id: 'sts-fuselage',
        name: 'Orbiter & Payload Bay',
        role: 'Crew & Cargo Vessel',
        description:
          'Contains the pressurized flight deck, mid-deck, airlock, and massive cargo bay doors lined with radiator panels.',
        markerPos: [0, 0.2, 0.1],
      },
      {
        id: 'sts-tps',
        name: 'Black Thermal Protection Tiles',
        role: 'Re-entry Shield',
        description:
          'Over 24,000 lightweight silica tiles shielding the underside from 1,650°C plasma temperatures.',
        markerPos: [0, -0.35, 0],
      },
      {
        id: 'sts-wings',
        name: 'Double-Delta Wings',
        role: 'Gliding Lift Surface',
        description:
          'Enable high cross-range maneuvering during unpowered hypersonic-to-subsonic runway descent.',
        markerPos: [1.1, -0.15, -0.5],
      },
      {
        id: 'sts-ssme',
        name: 'Three RS-25 Main Engines',
        role: 'Ascent Propulsion',
        description:
          'High-efficiency cryogenic hydrogen engines fed from the disposable orange External Tank during climb.',
        markerPos: [0, -0.1, -1.65],
      },
    ],
    facts: [
      'Discovery logged 39 spaceflights — more than any other spacecraft in history.',
      'The Shuttle glided down like a brick at roughly a 20-degree glide slope — 7 times steeper than airliners.',
      'Canadarm robotic manipulator enabled astronauts to capture and repair Hubble in orbit.',
    ],
    supportsExplode: true,
  },
  {
    id: 'ariane-5',
    name: 'Ariane 5',
    category: 'rocket',
    agency: 'ESA / CNES / ArianeGroup',
    firstFlight: 'June 4, 1996',
    status: 'Retired (2023)',
    tagline: 'Europe’s premier heavy-lift launcher that deployed the James Webb Space Telescope',
    modelSource: 'reconstruction',
    modelCredit: 'Authentic 3D Reconstruction from published ESA/Arianespace specifications & NASA photography',
    photoPath: '/photos/ariane-5.jpg',
    photoCaption: 'Ariane 5 VA256 carrying the James Webb Space Telescope prior to launch',
    photoCredit: 'HQ / NASA (NHQ202112230020)',
    photoDate: '2021-12-23',
    overview:
      'Operating from Kourou, French Guiana, Ariane 5 completed 117 launches between 1996 and 2023, specializing in high-precision geostationary transfers and deep-space missions.',
    history:
      'Originally built to launch Europe’s Hermes spaceplane, Ariane 5 evolved into one of the most reliable commercial and scientific rockets in history, culminating in the flawless pinpoint injection of JWST in 2021.',
    purpose:
      'Launch heavy dual-satellite payloads to geostationary transfer orbit and flagship observatories like JWST, Juice, and Rosetta.',
    specs: [
      { label: 'Height', value: '54.8 m (ECA)' },
      { label: 'Core Diameter', value: '5.4 m' },
      { label: 'Liftoff Mass', value: '777,000 kg' },
      { label: 'Payload to GTO', value: '10,865 kg' },
      { label: 'Core Engine', value: 'Vulcain 2 (LH2/LOX)' },
      { label: 'Boosters', value: '2× EAP P241 Solid' },
    ],
    components: [
      {
        id: 'a5-core',
        name: 'EPC Cryogenic Core Stage',
        role: 'Liquid Core',
        description:
          '5.4-meter insulated aluminum stage powered by the restartable-class Vulcain 2 cryogenic engine.',
        markerPos: [0, -0.35, 0],
        explodeOffset: [0, -0.15, 0],
      },
      {
        id: 'a5-eap',
        name: 'Twin EAP P241 Boosters',
        role: 'Liftoff Thrust',
        description:
          'Two massive solid rocket motors providing 92% of total liftoff thrust during the first 130 seconds.',
        markerPos: [0.65, -0.65, 0],
        explodeOffset: [0.75, 0, 0],
      },
      {
        id: 'a5-esc',
        name: 'ESC-A Upper Stage',
        role: 'Orbital Injection',
        description:
          'HM7B liquid hydrogen engine delivering satellites directly into precise transfer orbits.',
        markerPos: [0, 1.0, 0],
        explodeOffset: [0, 0.35, 0],
      },
      {
        id: 'a5-fairing',
        name: '5.4 m Payload Fairing',
        role: 'Wide Cargo Shroud',
        description:
          'Wide aerodynamic fairing built to house massive telescopes like JWST and dual telecom satellites.',
        markerPos: [0, 1.9, 0],
        explodeOffset: [0, 0.85, 0],
      },
    ],
    facts: [
      'Ariane 5 injected JWST so accurately that it doubled the telescope’s projected fuel lifetime to over 20 years.',
      'Launching near the equator in Kourou gives Ariane 5 an extra rotational speed boost from Earth.',
      'It launched Europe’s Rosetta comet chaser and JUICE Jupiter explorer.',
    ],
    supportsExplode: true,
  },
  {
    id: 'atlas-v',
    name: 'Atlas V',
    category: 'rocket',
    agency: 'United Launch Alliance (ULA)',
    firstFlight: 'August 21, 2002',
    status: 'Active',
    tagline: 'Renowned workhorse launcher behind Mars rovers Curiosity, Perseverance, and New Horizons',
    modelSource: 'reconstruction',
    modelCredit: 'Authentic 3D Reconstruction from published ULA Atlas V specifications & NASA photography',
    photoPath: '/photos/atlas-v.jpg',
    photoCaption: 'Atlas V booster lifted vertical on the pad ahead of launch',
    photoCredit: 'KSC / NASA (KSC-20170222-PH_JBS01_0005)',
    photoDate: '2017-02-22',
    overview:
      'Atlas V pairs a distinctive anodized bronze-amber Common Core Booster (powered by the twin-nozzle RD-180) with the ultra-high-energy Centaur upper stage.',
    history:
      'Tracing lineage back to the 1957 Atlas ICBM and Mercury orbital rockets, Atlas V has recorded over 100 launches with an extraordinary record of mission success for NASA, military, and Starliner missions.',
    purpose:
      'Precision interplanetary injections, flagship science missions, national security satellites, and Boeing Starliner crew launches.',
    specs: [
      { label: 'Height', value: '58.3 m (up to 62.2 m)' },
      { label: 'Core Diameter', value: '3.81 m' },
      { label: 'Main Engine', value: 'RD-180 (RP-1/LOX)' },
      { label: 'Upper Stage', value: 'Centaur (1–2× RL10)' },
      { label: 'Side Boosters', value: '0 to 5 GEM 63 SRBs' },
      { label: 'Success Record', value: '100+ Launches' },
    ],
    components: [
      {
        id: 'av-ccb',
        name: 'Common Core Booster',
        role: 'Bronze First Stage',
        description:
          'Recognizable bronze/copper-colored isogrid aluminum tank holding RP-1 kerosene and LOX.',
        markerPos: [0, -0.5, 0],
        explodeOffset: [0, -0.25, 0],
      },
      {
        id: 'av-rd180',
        name: 'RD-180 Twin-Nozzle Engine',
        role: 'High-Pressure Main Engine',
        description:
          'Dual-chamber staged-combustion engine producing 3.83 MN thrust at sea level.',
        markerPos: [0, -2.05, 0],
        explodeOffset: [0, -0.65, 0],
      },
      {
        id: 'av-centaur',
        name: 'Centaur Upper Stage',
        role: 'Balloon-Tank Cryo Stage',
        description:
          'Paper-thin pressurized stainless steel tank paired with RL10 engines for precision deep-space burns.',
        markerPos: [0, 0.95, 0],
        explodeOffset: [0, 0.35, 0],
      },
      {
        id: 'av-fairing',
        name: '5-Meter Payload Fairing',
        role: 'Composite Shroud',
        description:
          'Protects interplanetary spacecraft such as Mars 2020 Perseverance and Juno during climb.',
        markerPos: [0, 1.9, 0],
        explodeOffset: [0, 0.85, 0],
      },
    ],
    facts: [
      'Atlas V launched the fastest spacecraft to leave Earth directly: New Horizons toward Pluto.',
      'The Centaur tank wall is thinner than a dime and must stay pressurized to keep its shape.',
      'Its configuration uses a 3-digit code (e.g., 541 = 5m fairing, 4 SRBs, 1 RL10 engine).',
    ],
    supportsExplode: true,
  },
  {
    id: 'soyuz',
    name: 'Soyuz Rocket',
    category: 'rocket',
    agency: 'Roscosmos / TsSKB-Progress',
    firstFlight: 'November 28, 1966 (R-7 lineage 1957)',
    status: 'Active (Soyuz-2)',
    tagline: 'World’s longest-serving orbital launch family with iconic four-booster Korolev cross',
    modelSource: 'reconstruction',
    modelCredit: 'Authentic 3D Reconstruction from published Soyuz-2 specifications & NASA photography',
    photoPath: '/photos/soyuz.jpg',
    photoCaption: 'Expedition 35 Soyuz rocket rolling to Launch Pad 1 at Baikonur Cosmodrome',
    photoCredit: 'HQ / NASA (201303260026HQ)',
    photoDate: '2013-03-26',
    overview:
      'Derived directly from the R-7 rocket that launched Sputnik and Yuri Gagarin, Soyuz has flown nearly 2,000 times and remains one of humanity’s most reliable crewed launchers.',
    history:
      'Flown from Baikonur, Plesetsk, Vostochny, and formerly Kourou, Soyuz carried astronauts of all partner agencies to the ISS for nearly a decade following Space Shuttle retirement.',
    purpose:
      'Launch crewed Soyuz capsules, Progress cargo vessels, and commercial/navigation satellites.',
    specs: [
      { label: 'Height', value: '46.3 m (Soyuz-2.1a)' },
      { label: 'Max Span', value: '10.3 m across boosters' },
      { label: 'Liftoff Mass', value: '308,000 kg' },
      { label: 'Payload to LEO', value: '7,020 kg' },
      { label: 'Boosters', value: '4× Tapered Strap-ons' },
      { label: 'Nozzles at Liftoff', value: '20 main + 12 vernier' },
    ],
    components: [
      {
        id: 'sz-boosters',
        name: 'Four Tapered Strap-On Boosters',
        role: 'Korolev Cross Stage',
        description:
          'Iconic conical boosters separating symmetrically in a cross-shaped pattern upon burnout.',
        markerPos: [0.32, -1.0, 0],
        explodeOffset: [0.85, -0.2, 0],
      },
      {
        id: 'sz-core',
        name: 'Blok A Central Core',
        role: 'Second Stage',
        description:
          'Grey-green painted fuselage ringed with an orange intertank stripe carrying kerosene and LOX.',
        markerPos: [0, -0.2, 0],
        explodeOffset: [0, -0.1, 0],
      },
      {
        id: 'sz-stage3',
        name: 'Blok I Third Stage',
        role: 'Lattice Hot-Stage',
        description:
          'Open truss interstage allows third-stage RD-0110/RD-0124 ignition while still attached.',
        markerPos: [0, 0.9, 0],
        explodeOffset: [0, 0.35, 0],
      },
      {
        id: 'sz-fairing',
        name: 'Fairing & Escape Tower (SAS)',
        role: 'Crew Shroud & Safety',
        description:
          'White aerodynamic fairing topped by a solid rocket tower able to pull the crew away instantly.',
        markerPos: [0, 1.95, 0],
        explodeOffset: [0, 0.9, 0],
      },
    ],
    facts: [
      'Soyuz is rolled horizontally by train to the pad and lifted upright before launch.',
      'Its four boosters frost bright white with condensation during LOX loading.',
      'Its engine cluster is ignited using giant wooden match-like pyrotechnic igniters.',
    ],
    supportsExplode: true,
  },

  // ===================== 10 SPACECRAFT =====================
  {
    id: 'apollo-cm',
    name: 'Apollo Command Module',
    category: 'spacecraft',
    agency: 'NASA / North American Aviation',
    firstFlight: 'February 26, 1966 (AS-201)',
    status: 'Retired (1975)',
    tagline: 'Conical crew capsule that brought 24 Apollo astronauts safely home from the Moon',
    modelSource: 'reconstruction',
    modelCredit: 'Authentic 3D Reconstruction from published Apollo CSM technical drawings & NASA photography',
    photoPath: '/photos/apollo-cm.jpg',
    photoCaption: 'Apollo 11 Command Module Columbia recovered aboard USS Hornet',
    photoCredit: 'JSC / NASA (S69-40758)',
    photoDate: '1969-07-24',
    overview:
      'The Apollo Command and Service Module (CSM) housed three astronauts in a compact 6.17 m³ conical capsule mated to a cylindrical power, oxygen, and propulsion service module.',
    history:
      'Flown across Apollo, Skylab, and Apollo-Soyuz missions, the Command Module survived scorching 2,760°C lunar return entries at nearly 40,000 km/h using an ablative Avcoat heat shield.',
    purpose:
      'Crew living quarters, deep-space navigation, lunar orbit insertion, and Earth atmospheric re-entry.',
    specs: [
      { label: 'CSM Length', value: '11.0 m (combined)' },
      { label: 'Diameter', value: '3.9 m (12.8 ft)' },
      { label: 'CM Mass', value: '5,560 kg' },
      { label: 'SM Mass', value: '23,240 kg' },
      { label: 'Main Engine', value: 'AJ10-137 SPS (91 kN)' },
      { label: 'Entry Speed', value: '11 km/s (Mach 32)' },
    ],
    components: [
      {
        id: 'ap-cm',
        name: 'Command Module Cone',
        role: 'Crew Cabin & Shield',
        description:
          'Aluminum honeycomb capsule coated in reflective Kapton/steel thermal tape with three landing parachutes.',
        markerPos: [0, 1.05, 0],
        explodeOffset: [0, 0.75, 0],
      },
      {
        id: 'ap-sm',
        name: 'Service Module Cylinder',
        role: 'Power & Consumables',
        description:
          'Housed three hydrogen fuel cells, oxygen/water tanks, radiators, and propellants for the SPS engine.',
        markerPos: [0, -0.35, 0],
        explodeOffset: [0, -0.1, 0],
      },
      {
        id: 'ap-sps',
        name: 'SPS Main Engine Bell',
        role: 'Lunar Orbit Burn',
        description:
          'Large restartable hypergolic engine that braked Apollo into lunar orbit and blasted crews home.',
        markerPos: [0, -1.65, 0],
        explodeOffset: [0, -0.75, 0],
      },
      {
        id: 'ap-hga',
        name: 'High-Gain Dish Array',
        role: 'Deep-Space Comms',
        description:
          'Four-dish S-band antenna deployed in space to beam live television and telemetry from lunar distance.',
        markerPos: [0.85, -1.1, 0],
        explodeOffset: [0.65, -0.45, 0],
      },
    ],
    facts: [
      'Apollo 11’s Columbia orbited the Moon alone with Michael Collins while Armstrong and Aldrin walked on the surface.',
      'Only the small conical Command Module returned to Earth; the Service Module burned up on entry.',
      'Its guidance computer had roughly 72 KB of woven core-rope memory.',
    ],
    supportsExplode: true,
  },
  {
    id: 'orion',
    name: 'NASA Orion Spacecraft',
    category: 'spacecraft',
    agency: 'NASA / ESA (Lockheed Martin, Airbus)',
    firstFlight: 'December 5, 2014 (EFT-1)',
    status: 'Active (Artemis)',
    tagline: 'Next-generation deep-space crew spacecraft for lunar and Mars exploration',
    modelSource: 'reconstruction',
    modelCredit: 'Authentic 3D Reconstruction from published NASA/ESA Orion dimensions & photography',
    photoPath: '/photos/orion.jpg',
    photoCaption: 'Orion spacecraft solar array dividing Earth and the Moon (Artemis I Flight Day 14)',
    photoCredit: 'JSC / NASA (art001e001713)',
    photoDate: '2022-11-29',
    overview:
      'Orion expands upon Apollo’s proven conical shape with 50% more habitable volume, modern glass avionics, radiation storm shelter capability, and an ESA-built European Service Module with X-wing solar arrays.',
    history:
      'On Artemis I in 2022, an uncrewed Orion traveled over 432,000 km from Earth — farther than any human-rated spacecraft in history — before executing a skip-entry splashdown.',
    purpose:
      'Carry four astronauts beyond low Earth orbit for multi-week lunar missions and Gateway dockings.',
    specs: [
      { label: 'Diameter', value: '5.0 m (16.5 ft)' },
      { label: 'Crew Capacity', value: '4 Astronauts' },
      { label: 'Mission Duration', value: '21 days un-docked' },
      { label: 'Solar Array Span', value: '19.0 m (4× X-wings)' },
      { label: 'Power Output', value: '11.2 kW at 1 AU' },
      { label: 'Heat Shield', value: 'Avcoat Ablative' },
    ],
    components: [
      {
        id: 'or-cm',
        name: 'Crew Module Capsule',
        role: 'Deep-Space Habitat',
        description:
          'Features modern avionics, life support, forward docking hatch, and protective thermal tiles.',
        markerPos: [0, 0.85, 0],
        explodeOffset: [0, 0.65, 0],
      },
      {
        id: 'or-esm',
        name: 'European Service Module',
        role: 'ESA Power & Propulsion',
        description:
          'Built by Airbus for ESA, providing air, water, propulsion, and thermal control.',
        markerPos: [0, -0.35, 0],
        explodeOffset: [0, -0.25, 0],
      },
      {
        id: 'or-solar',
        name: 'X-Wing Solar Arrays',
        role: 'Electrical Power',
        description:
          'Four articulating 7-meter wings tilted aft in an X pattern to clear thruster plumes and inspect the spacecraft.',
        markerPos: [1.55, -0.35, 0.65],
        explodeOffset: [0.85, 0, 0.35],
      },
      {
        id: 'or-oms',
        name: 'Orbital Maneuvering Engine',
        role: 'Main Propulsion',
        description:
          'Former Space Shuttle OMS engine adapted for deep-space lunar orbit insertion and return burns.',
        markerPos: [0, -1.2, 0],
        explodeOffset: [0, -0.65, 0],
      },
    ],
    facts: [
      'Orion can sustain a crew during severe solar radiation events using storage bays as a shelter.',
      'Cameras mounted on the solar array tips snap iconic Earth-Moon selfies.',
      'Artemis I achieved a record distance of 268,563 miles from Earth.',
    ],
    supportsExplode: true,
  },
  {
    id: 'iss',
    name: 'International Space Station',
    category: 'spacecraft',
    agency: 'NASA / Roscosmos / ESA / JAXA / CSA',
    firstFlight: 'November 20, 1998 (Zarya)',
    status: 'Active — Continuously Crewed Since 2000',
    tagline: 'Largest human-made orbital laboratory circling Earth every 90 minutes',
    modelSource: 'nasa_glb',
    modelPath: '/models/iss.glb',
    modelCredit: 'Official NASA 3D Resources (nasa/NASA-3D-Resources — Public Domain)',
    photoPath: '/photos/iss.jpg',
    photoCaption: 'Full International Space Station photographed from departing Soyuz spacecraft',
    photoCredit: 'JSC / NASA (iss056e201248)',
    photoDate: '2018-10-04',
    overview:
      'Spanning 109 meters — roughly the size of an American football field — the ISS is a modular microgravity laboratory orbiting ~408 km above Earth at 27,600 km/h.',
    history:
      'Assembled across more than 40 Shuttle and Proton flights by five international space agencies, astronauts have lived continuously aboard since Expedition 1 arrived in November 2000.',
    purpose:
      'Conduct microgravity biology, physics, Earth observation, medicine, and deep-space technology testing.',
    specs: [
      { label: 'Truss Span', value: '109 m (356 ft)' },
      { label: 'Total Mass', value: '~420,000 kg' },
      { label: 'Orbit Altitude', value: '408 km (LEO)' },
      { label: 'Orbital Speed', value: '7.66 km/s (16 orbits/day)' },
      { label: 'Habitable Volume', value: '388 m³' },
      { label: 'Solar Power', value: 'Up to 120 kW' },
    ],
    components: [
      {
        id: 'iss-truss',
        name: 'Integrated Truss Structure',
        role: 'Structural Spine',
        description:
          'Long aluminum girder spine carrying power cables, thermal radiators, and Mobile Transporter rails.',
        markerPos: [0, 0, 0],
      },
      {
        id: 'iss-solar',
        name: 'Main Solar Array Wings',
        role: 'Power Generation',
        description:
          'Eight double-wing golden-brown photovoltaic arrays generating electricity across orbital daylight.',
        markerPos: [2.0, 0, 0],
      },
      {
        id: 'iss-labs',
        name: 'Pressurized Science Modules',
        role: 'Living & Lab Space',
        description:
          'Includes Destiny (US), Columbus (Europe), Kibo (Japan), Cupola window dome, and Zvezda (Russia).',
        markerPos: [0, -0.2, 0.55],
      },
      {
        id: 'iss-radiators',
        name: 'Thermal Control Radiators',
        role: 'Heat Rejection',
        description:
          'White accordion radiator panels circulating ammonia to dump excess heat into space.',
        markerPos: [-0.8, 0.1, -0.6],
      },
    ],
    facts: [
      'Crews witness 16 sunrises and 16 sunsets every single day.',
      'The Cupola observation module offers a 360-degree panoramic view of Earth.',
      'More than 280 astronauts and cosmonauts from 23 countries have visited the station.',
    ],
    supportsExplode: true,
  },
  {
    id: 'dragon',
    name: 'SpaceX Dragon',
    category: 'spacecraft',
    agency: 'SpaceX',
    firstFlight: 'December 8, 2010 (Cargo) / March 2, 2019 (Crew)',
    status: 'Active',
    tagline: 'Reusable crew and cargo spacecraft delivering astronauts to the ISS and orbit',
    modelSource: 'reconstruction',
    modelCredit: 'Authentic 3D Reconstruction from published SpaceX Dragon 2 specs & NASA photography',
    photoPath: '/photos/dragon.jpg',
    photoCaption: 'SpaceX Crew Dragon approaching the International Space Station',
    photoCredit: 'JSC / NASA (iss073e0505071)',
    photoDate: '2025-08-02',
    overview:
      'Dragon 2 features sleek touchscreen flight decks, autonomous docking, eight integrated SuperDraco launch escape thrusters, and a disposable trunk carrying body-mounted solar panels.',
    history:
      'In May 2020, Crew Dragon Demo-2 restored human orbital launch capability to the United States and pioneered private free-flyer orbital missions like Inspiration4 and Polaris Dawn.',
    purpose:
      'Autonomous crew and pressurized/unpressurized cargo transport to the ISS and commercial low Earth orbit.',
    specs: [
      { label: 'Height', value: '8.1 m (26.7 ft)' },
      { label: 'Diameter', value: '4.0 m (13 ft)' },
      { label: 'Crew Capacity', value: 'Up to 7 (4 NASA)' },
      { label: 'Abort System', value: '8× SuperDraco Engines' },
      { label: 'Heat Shield', value: 'PICA-X Ablative' },
      { label: 'Power', value: 'Trunk Solar Panels' },
    ],
    components: [
      {
        id: 'dr-cone',
        name: 'Hinged Nose Cone & Docking Ring',
        role: 'Autonomous Docking',
        description:
          'Opens in orbit to reveal the International Docking Adapter interface and optical rendezvous sensors.',
        markerPos: [0, 1.45, 0],
        explodeOffset: [0, 0.7, 0],
      },
      {
        id: 'dr-capsule',
        name: 'Pressurized Crew Capsule',
        role: 'Habitat & Avionics',
        description:
          'Houses seats, touchscreen displays, environmental control, and four main splashdown parachutes.',
        markerPos: [0, 0.45, 0],
        explodeOffset: [0, 0.25, 0],
      },
      {
        id: 'dr-superdraco',
        name: 'SuperDraco Thruster Pods',
        role: 'Launch Escape',
        description:
          'Eight liquid hypergolic engines capable of pushing the capsule clear at any moment during ascent.',
        markerPos: [0.65, 0.15, 0],
        explodeOffset: [0.5, 0.2, 0],
      },
      {
        id: 'dr-trunk',
        name: 'Service Trunk & Solar Fins',
        role: 'Unpressurized Cargo & Power',
        description:
          'Body-mounted solar cells and radiator fins wrapped around an open cargo bay; jettisoned before entry.',
        markerPos: [0, -1.0, 0],
        explodeOffset: [0, -0.75, 0],
      },
    ],
    facts: [
      'Dragon 2 can dock autonomously to the ISS without requiring robotic arm capture.',
      'SpaceX’s Crew Dragon capsules have flown and safely returned multiple crews repeatedly.',
      'Touchscreen flight controls replaced most traditional cockpit toggles and gauges.',
    ],
    supportsExplode: true,
  },
  {
    id: 'starliner',
    name: 'Boeing Starliner',
    category: 'spacecraft',
    agency: 'Boeing (NASA Commercial Crew)',
    firstFlight: 'December 20, 2019 (OFT-1)',
    status: 'Active Testing',
    tagline: 'Reusable CST-100 capsule designed for airbag-cushioned desert landings',
    modelSource: 'reconstruction',
    modelCredit: 'Authentic 3D Reconstruction from published Boeing CST-100 Starliner specs & NASA photography',
    photoPath: '/photos/starliner.jpg',
    photoCaption: 'Boeing CST-100 Starliner lifting for integration ahead of OFT-2',
    photoCredit: 'KSC / NASA (KSC-20220504-PH-FMX01_0027)',
    photoDate: '2022-05-04',
    overview:
      'Starliner (CST-100) uses a classic weldless aluminum gumdrop crew module paired with an expandable service module and lands on land using parachutes and inflatable airbags.',
    history:
      'Developed under NASA’s Commercial Crew Program to provide redundant U.S. human access to the ISS atop United Launch Alliance Atlas V rockets.',
    purpose:
      'Transport crews and pressurized cargo to low Earth orbit destinations including the International Space Station.',
    specs: [
      { label: 'Height', value: '5.03 m (16.5 ft)' },
      { label: 'Diameter', value: '4.56 m (15 ft)' },
      { label: 'Crew Capacity', value: 'Up to 7 (4 NASA)' },
      { label: 'Landing Mode', value: 'Land Parachutes + Airbags' },
      { label: 'Launch Vehicle', value: 'ULA Atlas V N22' },
      { label: 'Design Reuse', value: 'Up to 10 Flights' },
    ],
    components: [
      {
        id: 'st-cm',
        name: 'Gumdrop Crew Module',
        role: 'Weldless Cabin',
        description:
          'Spun-aluminum pressurized cabin designed for reuse across multiple orbital missions.',
        markerPos: [0, 0.75, 0],
        explodeOffset: [0, 0.65, 0],
      },
      {
        id: 'st-sm',
        name: 'Service Module',
        role: 'Propulsion & Power',
        description:
          'Houses four RS-88 launch abort engines, maneuvering thrusters, and bottom-mounted solar array.',
        markerPos: [0, -0.75, 0],
        explodeOffset: [0, -0.65, 0],
      },
      {
        id: 'st-nose',
        name: 'Docking Adapter & Nose',
        role: 'ISS Interface',
        description:
          'Protective nose cap opens on orbit to expose the autonomous docking mechanism.',
        markerPos: [0, 1.5, 0],
        explodeOffset: [0, 0.9, 0],
      },
    ],
    facts: [
      'Starliner is the first U.S. orbital crew capsule designed primarily for ground landings rather than ocean splashdown.',
      'Its crew seats use wireless tablet interfaces and LED sky-like interior mood lighting.',
      'Its service module solar array sits flat along the base cylinder rather than protruding on wings.',
    ],
    supportsExplode: true,
  },
  {
    id: 'hubble',
    name: 'Hubble Space Telescope',
    category: 'spacecraft',
    agency: 'NASA / ESA',
    firstFlight: 'April 24, 1990 (STS-31)',
    status: 'Active',
    tagline: 'Iconic orbital observatory that revolutionized our view of the expanding cosmos',
    modelSource: 'nasa_glb',
    modelPath: '/models/hubble.glb',
    modelCredit: 'Official NASA 3D Resources (nasa/NASA-3D-Resources — Public Domain)',
    photoPath: '/photos/hubble.jpg',
    photoCaption: 'Hubble Space Telescope during STS-125 Space Shuttle Atlantis rendezvous',
    photoCredit: 'JSC / NASA (s125e006948)',
    photoDate: '2009-05-13',
    overview:
      'Orbiting ~535 km above Earth’s blurring atmosphere, Hubble’s 2.4-meter primary mirror captures ultraviolet, visible, and near-infrared images of galaxies billions of light-years away.',
    history:
      'Deployed by Space Shuttle Discovery in 1990 and upgraded five times by spacewalking astronauts (most notably correcting its mirror optics in 1993), Hubble has delivered over 1.6 million observations.',
    purpose:
      'Deep-field cosmology, exoplanet atmospheres, measuring cosmic expansion, and monitoring solar system worlds.',
    specs: [
      { label: 'Length', value: '13.2 m (43.5 ft)' },
      { label: 'Mirror Diameter', value: '2.4 m (7.9 ft)' },
      { label: 'Mass', value: '11,110 kg' },
      { label: 'Orbit Altitude', value: '535 km (LEO)' },
      { label: 'Wavelengths', value: 'UV, Visible, Near-IR' },
      { label: 'Servicing Missions', value: '5 (by Space Shuttle)' },
    ],
    components: [
      {
        id: 'hst-door',
        name: 'Aperture Door',
        role: 'Optics Shutter',
        description:
          'Protects the primary mirror from direct sunlight and closes automatically during safe modes.',
        markerPos: [0, 1.5, 0],
      },
      {
        id: 'hst-mirror',
        name: '2.4 m Primary Mirror',
        role: 'Light Collector',
        description:
          'Ultra-low expansion glass coated with reflective aluminum and magnesium fluoride.',
        markerPos: [0, -0.5, 0],
      },
      {
        id: 'hst-solar',
        name: 'Twin Solar Arrays',
        role: 'Power Supply',
        description:
          'Rigid gallium-arsenide wings upgraded on Servicing Mission 3B to generate 5.5 kW.',
        markerPos: [1.75, 0, 0],
      },
      {
        id: 'hst-aft',
        name: 'Aft Science Instrument Bay',
        role: 'Cameras & Spectrometers',
        description:
          'Houses WFC3, ACS, and COS — replaceable modular units serviced directly by astronauts.',
        markerPos: [0, -1.35, 0],
      },
    ],
    facts: [
      'Hubble helped astronomers pinpoint the age of the universe at 13.8 billion years.',
      'It locks onto distant targets with pointing accuracy equivalent to holding a laser on a coin 320 km away.',
      'Its gyros and reaction wheels steer the telescope smoothly without rocket thrusters.',
    ],
    supportsExplode: true,
  },
  {
    id: 'jwst',
    name: 'James Webb Space Telescope',
    category: 'spacecraft',
    agency: 'NASA / ESA / CSA',
    firstFlight: 'December 25, 2021 (Ariane 5)',
    status: 'Active (Sun–Earth L2)',
    tagline: 'Flagship golden-mirror infrared observatory peering back to the universe’s first galaxies',
    modelSource: 'nasa_glb',
    modelPath: '/models/jwst.glb',
    modelCredit: 'Official NASA 3D Resources (nasa/NASA-3D-Resources — Public Domain)',
    photoPath: '/photos/jwst.jpg',
    photoCaption: 'James Webb Space Telescope gold-coated beryllium primary mirror in cleanroom',
    photoCredit: 'GSFC / NASA (GSFC_20171208_Archive_e000119)',
    photoDate: '2017-12-08',
    overview:
      'Stationed 1.5 million kilometers from Earth at Lagrange Point L2, Webb combines a 6.5-meter segmented gold-coated beryllium mirror with a tennis-court-sized five-layer sunshield.',
    history:
      'Conceived in 1996 and launched on Christmas Day 2021 aboard an Ariane 5, Webb executed over 300 single-point-of-failure deployments in deep space before revealing breathtaking infrared cosmic views in July 2022.',
    purpose:
      'Observe the first galaxies after the Big Bang, penetrate dusty star nurseries, and characterize exoplanet atmospheres.',
    specs: [
      { label: 'Mirror Diameter', value: '6.5 m (18 gold segments)' },
      { label: 'Sunshield Size', value: '21.2 × 14.2 m (5 layers)' },
      { label: 'Orbit', value: 'Sun–Earth L2 (1.5M km)' },
      { label: 'Operating Temp', value: 'Below 50 K (−223°C)' },
      { label: 'Launch Mass', value: '6,161 kg' },
      { label: 'Spectrum', value: '0.6 – 28.5 µm (Infrared)' },
    ],
    components: [
      {
        id: 'jwst-primary',
        name: 'Primary Mirror (18 Segments)',
        role: 'Infrared Collector',
        description:
          'Eighteen hexagonal beryllium mirrors coated in a microscopic layer of gold optimized to reflect infrared light.',
        markerPos: [0, 0.75, 0.25],
      },
      {
        id: 'jwst-secondary',
        name: 'Secondary Mirror Tripod',
        role: 'Beam Focusing',
        description:
          'Suspended on carbon struts to reflect concentrated starlight down into the rear science instruments.',
        markerPos: [0, 0.75, 1.35],
      },
      {
        id: 'jwst-shield',
        name: 'Five-Layer Kapton Sunshield',
        role: 'Passive Cooling',
        description:
          'Drops temperatures from 85°C on the Sun-facing side down to −233°C on the telescope side.',
        markerPos: [0, -0.35, 0],
      },
      {
        id: 'jwst-bus',
        name: 'Spacecraft Bus',
        role: 'Control & Comms',
        description:
          'Located beneath the sunshield at warm operating temperatures; handles solar power, thrusters, and data.',
        markerPos: [0, -1.05, 0],
      },
    ],
    facts: [
      'The entire gold coating across all 18 mirrors contains only about 48 grams of gold — roughly a golf ball’s mass.',
      'Webb’s sunshield provides an effective SPF of over 1,000,000.',
      'Each mirror segment is positioned by motors accurate to 10 nanometers — 1/10,000th a human hair.',
    ],
    supportsExplode: true,
  },
  {
    id: 'voyager',
    name: 'Voyager Spacecraft',
    category: 'spacecraft',
    agency: 'NASA / JPL',
    firstFlight: 'August 20, 1977 (V2) / Sept 5, 1977 (V1)',
    status: 'Active — Interstellar Space',
    tagline: 'Farthest human-made objects ever sent beyond the Solar System’s heliosphere',
    modelSource: 'nasa_glb',
    modelPath: '/models/voyager.glb',
    modelCredit: 'Official NASA 3D Resources (nasa/NASA-3D-Resources — Public Domain)',
    photoPath: '/photos/voyager.jpg',
    photoCaption: 'Voyager spacecraft proof test model inside JPL cleanroom',
    photoCredit: 'NASA/JPL (Wikimedia Commons)',
    photoDate: '1977-01-12',
    overview:
      'Voyager 1 and 2 exploited a rare 176-year Grand Tour planetary alignment to explore Jupiter, Saturn, Uranus, and Neptune before crossing into interstellar space.',
    history:
      'More than 48 years after launch, both probes still transmit science data from over 20–24 billion kilometers away using dwindling plutonium RTG power and massive Deep Space Network dishes.',
    purpose:
      'Outer giant-planet flyby reconnaissance and ongoing measurement of interstellar plasma and cosmic rays.',
    specs: [
      { label: 'Dish Diameter', value: '3.7 m (High-Gain)' },
      { label: 'Boom Length', value: '13 m (Magnetometer)' },
      { label: 'Power Source', value: '3× MHW-RTGs (Plutonium-238)' },
      { label: 'Launch Mass', value: '721.9 kg (probe)' },
      { label: 'Distance (V1)', value: '>24.5 billion km' },
      { label: 'Signal Travel', value: '>22 hours one-way' },
    ],
    components: [
      {
        id: 'vg-hga',
        name: '3.7 m High-Gain Dish Antenna',
        role: 'Deep-Space Radio',
        description:
          'Continuously aimed toward Earth to exchange weak radio signals across billions of kilometers.',
        markerPos: [0, 0.45, 0],
      },
      {
        id: 'vg-rtg',
        name: 'Radioisotope Power Boom (RTGs)',
        role: 'Nuclear Electricity',
        description:
          'Three plutonium-238 generators mounted on a boom to keep radiation away from sensitive instruments.',
        markerPos: [-1.1, -0.35, 0],
      },
      {
        id: 'vg-mag',
        name: 'Magnetometer Boom',
        role: 'Field Sensing',
        description:
          'Long truss keeping magnetic detectors far from the spacecraft’s own electronics.',
        markerPos: [1.45, -0.3, 0],
      },
      {
        id: 'vg-record',
        name: 'Golden Record',
        role: 'Cultural Time Capsule',
        description:
          'Gold-plated copper phonograph disc carrying Earth sounds, greetings, music, and pulsar maps.',
        markerPos: [0.3, -0.25, 0.4],
      },
    ],
    facts: [
      'Carl Sagan requested Voyager 1 turn around in 1990 to capture the famous “Pale Blue Dot” portrait of Earth.',
      'Voyager computers run with less memory than a modern key fob.',
      'Voyager 1 entered interstellar space in August 2012; Voyager 2 followed in November 2018.',
    ],
    supportsExplode: true,
  },
  {
    id: 'perseverance',
    name: 'Mars Perseverance Rover',
    category: 'spacecraft',
    agency: 'NASA / JPL',
    firstFlight: 'July 30, 2020 (Landed Feb 18, 2021)',
    status: 'Active — Jezero Crater, Mars',
    tagline: 'Nuclear-powered astrobiology rover caching Martian rock cores for future return',
    modelSource: 'nasa_glb',
    modelPath: '/models/perseverance.glb',
    modelCredit: 'Official NASA 3D Resources (nasa/NASA-3D-Resources — Public Domain)',
    photoPath: '/photos/perseverance.jpg',
    photoCaption: 'Perseverance rover selfie at Three Forks Sample Depot, Jezero Crater',
    photoCredit: 'JPL / NASA (PIA25681)',
    photoDate: '2023-01-24',
    overview:
      'Car-sized and powered by an MMRTG nuclear battery, Perseverance searches Jezero Crater’s ancient river delta for biosignatures while testing oxygen production (MOXIE) and flying the Ingenuity helicopter.',
    history:
      'Delivered by a dramatic Sky Crane maneuver during “Seven Minutes of Terror” in February 2021, Perseverance has driven over 30 km across Mars and deposited pristine rock sample tubes.',
    purpose:
      'Search for past microbial life, produce oxygen from CO2, collect sealed core samples, and scout Mars aviation.',
    specs: [
      { label: 'Dimensions', value: '3.0 × 2.7 × 2.2 m' },
      { label: 'Mass', value: '1,025 kg (2,260 lbs)' },
      { label: 'Power Source', value: 'MMRTG (110 W)' },
      { label: 'Wheels', value: '6× Machined Aluminum' },
      { label: 'Top Speed', value: '~0.15 km/h (autonomous)' },
      { label: 'Landing Site', value: 'Jezero Crater, Mars' },
    ],
    components: [
      {
        id: 'pv-mast',
        name: 'SuperCam & Mastcam-Z',
        role: 'Optics & Laser',
        description:
          'Zoom cameras and a rock-vaporizing laser spectrometer mounted at human eye height.',
        markerPos: [0.35, 0.85, 0.55],
      },
      {
        id: 'pv-arm',
        name: '2.1 m Coring Robotic Arm',
        role: 'Sample Drilling',
        description:
          'Carries rotary percussive drill, SHERLOC, PIXL, and sample handling turret to seal core tubes.',
        markerPos: [0.25, -0.1, 1.0],
      },
      {
        id: 'pv-rtg',
        name: 'MMRTG Nuclear Battery',
        role: 'Continuous Power',
        description:
          'Generates electricity and waste heat from decaying plutonium-238 through day, night, and dust storms.',
        markerPos: [0, 0.1, -1.0],
      },
      {
        id: 'pv-wheels',
        name: 'Rocker-Bogie Mobility System',
        role: 'All-Terrain Suspension',
        description:
          'Six redesigned thicker aluminum wheels with curved cleats resist sharp Martian rocks.',
        markerPos: [0.85, -0.75, 0],
      },
    ],
    facts: [
      'Perseverance’s MOXIE instrument successfully generated breathable oxygen from Mars’s CO2 atmosphere.',
      'Its Ingenuity companion helicopter achieved 72 powered flights — the Wright brothers moment of another planet.',
      'Microphones aboard recorded the first actual sounds of Martian wind and laser zaps.',
    ],
    supportsExplode: true,
  },
  {
    id: 'curiosity',
    name: 'Curiosity Rover',
    category: 'spacecraft',
    agency: 'NASA / JPL',
    firstFlight: 'November 26, 2011 (Landed Aug 6, 2012)',
    status: 'Active — Gale Crater, Mars',
    tagline: 'Veteran nuclear rover climbing Mount Sharp to decode Mars’s habitable past',
    modelSource: 'reconstruction',
    modelCredit: 'Authentic 3D Reconstruction from published NASA/JPL MSL dimensions & photography',
    photoPath: '/photos/curiosity.jpg',
    photoCaption: 'Curiosity rover self-portrait at Buckskin target in Gale Crater',
    photoCredit: 'JPL / NASA (PIA19808)',
    photoDate: '2015-08-19',
    overview:
      'More than a decade into its primary two-year mission, Curiosity continues ascending Mount Sharp inside Gale Crater, proving Mars once sustained liquid freshwater lakes and organic chemistry.',
    history:
      'Pioneered the rocket-powered Sky Crane landing system in 2012, setting the architectural blueprint later reused for Perseverance.',
    purpose:
      'Evaluate past Martian habitability, climate evolution, geology, and surface radiation environment.',
    specs: [
      { label: 'Dimensions', value: '3.0 × 2.7 × 2.2 m' },
      { label: 'Mass', value: '899 kg (1,982 lbs)' },
      { label: 'Power Source', value: 'MMRTG (Plutonium-238)' },
      { label: 'Science Payload', value: '75 kg (10 instruments)' },
      { label: 'Wheels', value: '6× 50 cm Aluminum' },
      { label: 'Landing Site', value: 'Gale Crater, Mars' },
    ],
    components: [
      {
        id: 'cu-body',
        name: 'Warm Electronics Box',
        role: 'Chassis & Lab',
        description:
          'Insulated white chassis protecting SAM and CheMin onboard chemistry laboratories from −90°C nights.',
        markerPos: [0, 0.15, 0],
        explodeOffset: [0, 0.3, 0],
      },
      {
        id: 'cu-mast',
        name: 'ChemCam & Mastcam Head',
        role: 'Imaging & Spectroscopy',
        description:
          'Fires infrared laser pulses up to 7 meters away to read rock chemistry from vaporized plasma.',
        markerPos: [0.35, 0.95, 0.5],
        explodeOffset: [0, 0.75, 0],
      },
      {
        id: 'cu-rtg',
        name: 'MMRTG Power Source',
        role: 'Aft Generator',
        description:
          'Finned rear generator supplying constant electric and thermal power without relying on solar panels.',
        markerPos: [0, 0.15, -1.05],
        explodeOffset: [0, 0.15, -0.75],
      },
      {
        id: 'cu-wheels',
        name: 'Six-Wheel Rocker-Bogie',
        role: 'Suspension',
        description:
          'Independent steering on front and rear wheels with Morse-code JPL tread cutouts.',
        markerPos: [0.95, -0.65, 0],
        explodeOffset: [0.45, -0.45, 0],
      },
    ],
    facts: [
      'Curiosity’s wheel treads stamp “JPL” in Morse code into Martian soil to measure driving distance.',
      'It discovered ancient organic carbon molecules inside 3.5-billion-year-old mudstones.',
      'Curiosity regularly sings “Happy Birthday” to itself in vibration checks once in 2013.',
    ],
    supportsExplode: true,
  },
];

export function getExplorerVehicleById(id: string): ExplorerVehicle {
  return SPACE_EXPLORER_VEHICLES.find((v) => v.id === id) || SPACE_EXPLORER_VEHICLES[0];
}
