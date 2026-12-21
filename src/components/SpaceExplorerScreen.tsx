import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Camera,
  CheckCircle2,
  Eye,
  Grid,
  Info,
  Layers,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { AudioManager } from '../audio/AudioManager';
import { SPACE_EXPLORER_VEHICLES, ExplorerVehicle } from '../data/spaceExplorerCatalog';
import {
  EXPLORER_MAIN_CATEGORIES,
  EXPLORER_TOP_FILTERS,
  EXTRA_EXPLORER_VEHICLES,
  ExtendedExplorerVehicle,
  MainCategoryId,
  SUBTYPE_GUIDES,
  TopFilterId,
} from '../data/spaceExplorerExtended';
import { useGameStore } from '../store/useGameStore';
import { SpaceExplorerScene } from '../three/explorer/SpaceExplorerScene';

function enrichCoreVehicle(v: ExplorerVehicle): ExtendedExplorerVehicle {
  const map: Record<string, { main: MainCategoryId[]; subtype: string; tags: TopFilterId[] }> = {
    'saturn-v': { main: ['rockets'], subtype: 'Heavy-Lift & Liquid-Fuel Rocket', tags: ['rockets', 'crewed', 'exploration'] },
    'falcon-9': { main: ['rockets'], subtype: 'Orbital, Reusable & Liquid-Fuel Rocket', tags: ['rockets', 'crewed', 'uncrewed'] },
    'sls': { main: ['rockets'], subtype: 'Heavy-Lift & Liquid-Fuel Rocket', tags: ['rockets', 'crewed', 'exploration'] },
    'starship': { main: ['rockets', 'spacecraft'], subtype: 'Heavy-Lift & Reusable Rocket', tags: ['rockets', 'crewed', 'exploration'] },
    'space-shuttle': { main: ['shuttles', 'rockets'], subtype: 'Space Shuttle Orbiter', tags: ['crewed', 'rockets', 'research'] },
    'ariane-5': { main: ['rockets'], subtype: 'Orbital Launch Vehicle', tags: ['rockets', 'uncrewed', 'satellites'] },
    'atlas-v': { main: ['rockets'], subtype: 'Orbital & Liquid-Fuel Rocket', tags: ['rockets', 'uncrewed', 'exploration'] },
    'soyuz': { main: ['rockets', 'spacecraft'], subtype: 'Orbital Launch Vehicle', tags: ['rockets', 'crewed'] },
    'apollo-cm': { main: ['capsules', 'spacecraft'], subtype: 'Crewed Spacecraft / Capsule', tags: ['crewed', 'exploration'] },
    'orion': { main: ['capsules', 'spacecraft'], subtype: 'Crewed Spacecraft / Capsule', tags: ['crewed', 'exploration'] },
    'iss': { main: ['stations'], subtype: 'Space Station', tags: ['stations', 'crewed', 'research'] },
    'dragon': { main: ['capsules', 'spacecraft'], subtype: 'Crewed Spacecraft / Capsule', tags: ['crewed'] },
    'starliner': { main: ['capsules', 'spacecraft'], subtype: 'Crewed Spacecraft / Capsule', tags: ['crewed'] },
    'hubble': { main: ['telescopes', 'satellites'], subtype: 'Space Telescope', tags: ['research', 'satellites', 'uncrewed'] },
    'jwst': { main: ['telescopes'], subtype: 'Space Telescope', tags: ['research', 'uncrewed'] },
    'voyager': { main: ['probes'], subtype: 'Voyager 1 — Deep-Space Probe', tags: ['exploration', 'research', 'uncrewed'] },
    'perseverance': { main: ['rovers'], subtype: 'Planetary Rover (Mars 2020)', tags: ['exploration', 'research', 'uncrewed'] },
    'curiosity': { main: ['rovers'], subtype: 'Planetary Rover (MSL)', tags: ['exploration', 'research', 'uncrewed'] },
  };
  const info = map[v.id] || {
    main: [v.category === 'rocket' ? 'rockets' : 'spacecraft'],
    subtype: v.category === 'rocket' ? 'Launch Vehicle' : 'Spacecraft',
    tags: [v.category === 'rocket' ? 'rockets' : 'uncrewed'],
  };
  return {
    ...v,
    name: v.id === 'voyager' ? 'Voyager 1' : v.name,
    mainCategories: info.main,
    subtype: info.subtype,
    filterTags: info.tags,
    hasVerifiedPhoto: Boolean(v.photoPath),
  };
}

const ALL_VEHICLES: ExtendedExplorerVehicle[] = [
  ...SPACE_EXPLORER_VEHICLES.map(enrichCoreVehicle),
  ...EXTRA_EXPLORER_VEHICLES,
];

export const SpaceExplorerScreen: React.FC = () => {
  const goBackToHub = useGameStore((s) => s.goBackToHub);
  const viewerRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<OrbitControlsImpl>(null);

  const [topFilter, setTopFilter] = useState<TopFilterId>('all');
  const [selectedMainCat, setSelectedMainCat] = useState<MainCategoryId | 'all'>('all');
  const [showCategories, setShowCategories] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>('saturn-v');
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [exploded, setExploded] = useState(false);
  const [showLabels, setShowLabels] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [photoLightbox, setPhotoLightbox] = useState(false);

  const filteredVehicles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ALL_VEHICLES.filter((v) => {
      if (selectedMainCat !== 'all' && !v.mainCategories.includes(selectedMainCat)) return false;
      if (topFilter !== 'all' && !v.filterTags.includes(topFilter)) return false;
      if (!q) return true;
      return (
        v.name.toLowerCase().includes(q) ||
        v.subtype.toLowerCase().includes(q) ||
        v.agency.toLowerCase().includes(q) ||
        v.tagline.toLowerCase().includes(q) ||
        v.mainCategories.some((c) => c.includes(q))
      );
    });
  }, [selectedMainCat, topFilter, search]);

  const vehicle = useMemo(
    () =>
      filteredVehicles.find((v) => v.id === selectedId) ||
      ALL_VEHICLES.find((v) => v.id === selectedId) ||
      ALL_VEHICLES[0],
    [filteredVehicles, selectedId]
  );

  const activeComponent = useMemo(
    () => vehicle.components.find((c) => c.id === selectedComponentId) || null,
    [vehicle, selectedComponentId]
  );

  const activeGuides = useMemo(() => {
    if (selectedMainCat === 'all') return [];
    return SUBTYPE_GUIDES.filter((g) => g.category === selectedMainCat);
  }, [selectedMainCat]);

  useEffect(() => {
    setSelectedComponentId(null);
    setExploded(false);
    resetView();
  }, [selectedId]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const resetView = () => {
    const ctrl = controlsRef.current;
    if (!ctrl) return;
    ctrl.object.position.set(5.4, 2.2, 6.2);
    ctrl.target.set(0, 0, 0);
    ctrl.update();
  };

  const handleSelectComponent = (compId: string) => {
    AudioManager.playUiClick();
    if (selectedComponentId === compId) {
      setSelectedComponentId(null);
      resetView();
      return;
    }
    setSelectedComponentId(compId);
    const comp = vehicle.components.find((c) => c.id === compId);
    const ctrl = controlsRef.current;
    if (comp && ctrl) {
      const [x, y, z] = comp.markerPos;
      ctrl.target.set(x * 0.5, y * 0.65, z * 0.5);
      ctrl.update();
      setAutoRotate(false);
    }
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && viewerRef.current) {
        await viewerRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // ignore unsupported fullscreen environments
    }
  };

  const nasaGlbCount = ALL_VEHICLES.filter((v) => v.modelSource === 'nasa_glb').length;

  return (
    <div className="w-full h-full flex flex-col bg-[#FFFFFF] text-[#172033] overflow-hidden">
      {/* TOP HEADER */}
      <header className="shrink-0 px-4 sm:px-5 py-3 border-b border-[#E1E7EF] bg-[#FFFFFF] flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={goBackToHub}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl rv-btn-secondary text-xs font-semibold"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#172033]">
                SPACE EXPLORER
              </h1>
              <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-[#FFF1DD] border border-[#F39A32]/35 text-[10px] font-bold text-[#D97706] uppercase">
                {ALL_VEHICLES.length} Vehicles · {nasaGlbCount} NASA GLBs
              </span>
            </div>
            <p className="text-[11px] text-[#687386]">
              Complete Rockets, Spacecraft, Capsules, Shuttles, Stations, Satellites, Telescopes, Probes, Landers &amp; Rovers
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCategories((c) => !c)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
              showCategories
                ? 'bg-[#FFF1DD] border-[#F39A32] text-[#D97706]'
                : 'bg-[#F7F9FC] border-[#E1E7EF] text-[#172033]'
            }`}
          >
            <Grid className="w-3.5 h-3.5" /> 10 Categories
          </button>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#687386] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search rockets, spacecraft and space technology..."
              className="pl-8 pr-3 py-1.5 rounded-lg bg-[#F7F9FC] border border-[#E1E7EF] focus:border-[#F39A32] focus:bg-[#FFFFFF] focus:outline-none text-xs text-[#172033] w-56 sm:w-72"
            />
          </div>
        </div>
      </header>

      {/* 8 TOP FILTER CHIPS */}
      <div className="shrink-0 px-4 sm:px-5 py-2 border-b border-[#E1E7EF] bg-[#FFFFFF] flex items-center gap-1.5 overflow-x-auto custom-scrollbar">
        {EXPLORER_TOP_FILTERS.map((f) => {
          const active = topFilter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                AudioManager.playUiClick();
                setTopFilter(f.id);
                if (f.id === 'all') setSelectedMainCat('all');
              }}
              className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap border transition ${
                active
                  ? 'bg-[#F39A32] border-[#D97706] text-white'
                  : 'bg-[#F7F9FC] border-[#E1E7EF] text-[#687386] hover:text-[#172033]'
              }`}
            >
              {f.label}
            </button>
          );
        })}
        <span className="ml-auto text-[11px] text-[#687386] whitespace-nowrap pl-2">
          Showing <strong className="text-[#172033]">{filteredVehicles.length}</strong> models
        </span>
      </div>

      {/* 10 MAIN CATEGORY CARDS (Collapsible white photographic cards) */}
      {showCategories && (
        <div className="shrink-0 px-4 sm:px-5 py-2.5 border-b border-[#E1E7EF] bg-[#F7F9FC] overflow-x-auto custom-scrollbar">
          <div className="flex items-stretch gap-2.5 min-w-max">
            <button
              type="button"
              onClick={() => {
                AudioManager.playUiClick();
                setSelectedMainCat('all');
                setTopFilter('all');
              }}
              className={`w-28 p-2 rounded-xl border text-left transition flex flex-col justify-between shrink-0 ${
                selectedMainCat === 'all'
                  ? 'bg-[#FFF1DD] border-[#F39A32]'
                  : 'bg-[#FFFFFF] border-[#E1E7EF] hover:border-[#F39A32]/50'
              }`}
            >
              <div className="text-[10px] font-bold uppercase text-[#D97706]">View All</div>
              <div className="font-display text-xs font-bold text-[#172033]">All Classes</div>
              <div className="text-[10px] text-[#687386]">{ALL_VEHICLES.length} models</div>
            </button>

            {EXPLORER_MAIN_CATEGORIES.map((cat) => {
              const active = selectedMainCat === cat.id;
              const count = ALL_VEHICLES.filter((v) => v.mainCategories.includes(cat.id)).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    AudioManager.playUiClick();
                    setSelectedMainCat(cat.id);
                    setTopFilter('all');
                    const first = ALL_VEHICLES.find((v) => v.mainCategories.includes(cat.id));
                    if (first) setSelectedId(first.id);
                  }}
                  className={`w-44 rounded-xl border overflow-hidden text-left transition flex items-center gap-2 p-1.5 shrink-0 ${
                    active
                      ? 'bg-[#FFFFFF] border-[#F39A32] ring-1 ring-[#F39A32]/35 shadow-sm'
                      : 'bg-[#FFFFFF] border-[#E1E7EF] hover:border-[#F39A32]/55'
                  }`}
                >
                  <img
                    src={cat.thumb}
                    alt={cat.label}
                    className="w-11 h-11 rounded-lg object-cover shrink-0 bg-[#0f172a]"
                  />
                  <div className="min-w-0">
                    <div className="font-display text-[11px] font-bold text-[#172033] truncate">
                      {cat.label}
                    </div>
                    <div className="text-[10px] text-[#687386] truncate">{count} models</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* VEHICLE SELECTOR STRIP */}
      <div className="shrink-0 px-4 sm:px-5 py-2 border-b border-[#E1E7EF] bg-[#FFFFFF] overflow-x-auto custom-scrollbar">
        <div className="flex items-center gap-2 min-w-max">
          {filteredVehicles.map((item) => {
            const active = item.id === vehicle.id;
            const isGlb = item.modelSource === 'nasa_glb';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  AudioManager.playUiClick();
                  setSelectedId(item.id);
                }}
                className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-left transition shrink-0 ${
                  active
                    ? 'bg-[#FFF1DD] border-[#F39A32] shadow-xs'
                    : 'bg-[#F7F9FC] border-[#E1E7EF] hover:border-[#CBD5E1]'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    isGlb ? 'bg-emerald-500' : 'bg-[#F39A32]'
                  }`}
                />
                <div className="text-xs font-bold text-[#172033] whitespace-nowrap">
                  {item.name}
                </div>
                <span className="text-[10px] text-[#687386] whitespace-nowrap">
                  {isGlb ? 'GLB' : '3D'}
                </span>
              </button>
            );
          })}
          {filteredVehicles.length === 0 && (
            <div className="text-xs text-[#687386] py-1">
              No models match your current filter or search. Try clearing the search box.
            </div>
          )}
        </div>
      </div>

      {/* MAIN TWO-COLUMN VIEWER + EDUCATIONAL PANEL */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        {/* LEFT: Interactive 3D Stage */}
        <div
          ref={viewerRef}
          className="relative lg:w-[58%] h-[44vh] lg:h-full bg-[#F1F4F8] border-b lg:border-b-0 lg:border-r border-[#E1E7EF] shrink-0"
        >
          <SpaceExplorerScene
            vehicle={vehicle}
            selectedComponentId={selectedComponentId}
            onSelectComponent={handleSelectComponent}
            autoRotate={autoRotate}
            exploded={exploded}
            showLabels={showLabels}
            controlsRef={controlsRef}
          />

          <div className="pointer-events-none absolute top-3.5 left-3.5 right-3.5 flex flex-wrap items-start justify-between gap-2 z-10">
            <div className="bg-[#FFFFFF]/95 backdrop-blur-sm border border-[#E1E7EF] rounded-xl px-3.5 py-2 shadow-sm max-w-md">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-display text-sm font-bold text-[#172033]">
                  {vehicle.name}
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                    vehicle.modelSource === 'nasa_glb'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-[#FFF1DD] border-[#F39A32]/40 text-[#D97706]'
                  }`}
                >
                  {vehicle.modelSource === 'nasa_glb'
                    ? 'OFFICIAL NASA GLB MODEL'
                    : 'RESEARCH-BASED 3D RECONSTRUCTION'}
                </span>
              </div>
              <div className="text-[11px] text-[#687386] mt-0.5">
                {vehicle.subtype} · Drag to rotate · Scroll to zoom · Right-drag to pan
              </div>
            </div>
          </div>

          {activeComponent && (
            <div className="absolute bottom-14 left-3.5 right-3.5 sm:right-auto sm:max-w-sm z-20 bg-[#FFFFFF]/96 backdrop-blur-sm border border-[#F39A32] rounded-xl p-3.5 shadow-lg">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#D97706]">
                    Component · {activeComponent.role}
                  </div>
                  <div className="font-display text-sm font-bold text-[#172033]">
                    {activeComponent.name}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedComponentId(null);
                    resetView();
                  }}
                  className="p-1 rounded-lg hover:bg-[#F7F9FC] text-[#687386]"
                  aria-label="Return to Full Model"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-xs text-[#687386] mt-1 leading-relaxed">
                {activeComponent.description}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedComponentId(null);
                  resetView();
                }}
                className="mt-2 text-[11px] font-bold text-[#D97706] hover:underline"
              >
                ← Return to Full Model
              </button>
            </div>
          )}

          {/* Viewer Toolbar */}
          <div className="absolute bottom-3 left-3.5 right-3.5 flex flex-wrap items-center justify-between gap-2 z-10">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAutoRotate((r) => !r)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border shadow-sm transition ${
                  autoRotate
                    ? 'bg-[#FFF1DD] border-[#F39A32] text-[#D97706]'
                    : 'bg-[#FFFFFF] border-[#E1E7EF] text-[#172033]'
                }`}
              >
                {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {autoRotate ? 'Auto-Rotate' : 'Paused'}
              </button>

              {vehicle.supportsExplode && (
                <button
                  type="button"
                  onClick={() => {
                    AudioManager.playUiClick();
                    setExploded((e) => !e);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border shadow-sm transition ${
                    exploded
                      ? 'bg-[#F39A32] border-[#D97706] text-white'
                      : 'bg-[#FFFFFF] border-[#E1E7EF] text-[#172033] hover:border-[#F39A32]'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  {exploded ? 'Assembled View' : 'Exploded View'}
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowLabels((l) => !l)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border shadow-sm transition ${
                  showLabels
                    ? 'bg-[#DCEBFF] border-blue-300 text-blue-800'
                    : 'bg-[#FFFFFF] border-[#E1E7EF] text-[#172033]'
                }`}
              >
                <Tag className="w-3.5 h-3.5" />
                Labels
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={resetView}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#E1E7EF] hover:border-[#F39A32] text-xs font-semibold text-[#172033] shadow-sm transition"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Camera
              </button>
              <button
                type="button"
                onClick={toggleFullscreen}
                className="p-1.5 rounded-lg bg-[#FFFFFF] border border-[#E1E7EF] hover:border-[#F39A32] text-[#172033] shadow-sm transition"
                aria-label="Toggle Fullscreen"
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT: Educational Dossier & Classification Guides */}
        <aside className="flex-1 overflow-y-auto custom-scrollbar bg-[#FFFFFF] p-5 sm:p-6 space-y-6">
          <div className="space-y-2 border-b border-[#E1E7EF] pb-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#DCEBFF] text-blue-800 text-[11px] font-bold uppercase">
                {vehicle.subtype}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#F7F9FC] border border-[#E1E7EF] text-[#172033] text-[11px] font-semibold">
                {vehicle.status}
              </span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#172033]">
              {vehicle.name}
            </h2>
            <p className="text-sm text-[#687386]">{vehicle.tagline}</p>
            <div className="text-xs text-[#687386] pt-1 flex flex-wrap gap-x-4 gap-y-1">
              <span>
                Agency: <strong className="text-[#172033]">{vehicle.agency}</strong>
              </span>
              <span>
                First Flight: <strong className="text-[#172033]">{vehicle.firstFlight}</strong>
              </span>
            </div>
          </div>

          {vehicle.hasVerifiedPhoto && vehicle.photoPath && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#D97706]">
                  <Camera className="w-4 h-4 text-[#F39A32]" /> Photographic Reference
                </h3>
                <button
                  type="button"
                  onClick={() => setPhotoLightbox(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#687386] hover:text-[#172033]"
                >
                  <Eye className="w-3.5 h-3.5" /> Enlarge
                </button>
              </div>
              <figure
                onClick={() => setPhotoLightbox(true)}
                className="rounded-2xl overflow-hidden border border-[#E1E7EF] bg-[#F7F9FC] cursor-pointer group"
              >
                <div className="relative h-48 sm:h-52 w-full overflow-hidden bg-[#0f172a]">
                  <img
                    key={vehicle.id}
                    src={vehicle.photoPath}
                    alt={vehicle.photoCaption}
                    className="w-full h-full object-contain bg-[#0f172a] group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <figcaption className="px-3.5 py-2.5 text-[11px] text-[#687386] border-t border-[#E1E7EF]">
                  <div className="font-semibold text-[#172033]">{vehicle.photoCaption}</div>
                  <div>
                    Photo Credit: {vehicle.photoCredit} · {vehicle.photoDate}
                  </div>
                </figcaption>
              </figure>
            </div>
          )}

          {/* Overview, History & Purpose */}
          <div className="space-y-4 text-sm text-[#687386] leading-relaxed">
            <div>
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#172033] mb-1">
                Overview
              </h3>
              <p>{vehicle.overview}</p>
            </div>
            <div>
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#172033] mb-1">
                Historical Background
              </h3>
              <p>{vehicle.history}</p>
            </div>
            <div>
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#172033] mb-1">
                Purpose
              </h3>
              <p>{vehicle.purpose}</p>
            </div>
          </div>

          {/* Technical Specifications */}
          <div className="space-y-2.5">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#D97706]">
              Technical Specifications
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {vehicle.specs.map((spec) => (
                <div key={spec.label} className="p-3 rounded-xl bg-[#F7F9FC] border border-[#E1E7EF]">
                  <div className="text-[11px] text-[#687386]">{spec.label}</div>
                  <div className="text-sm font-bold text-[#172033] mt-0.5">{spec.value}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Components */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#D97706]">
                Explore Components
              </h3>
              {selectedComponentId && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedComponentId(null);
                    resetView();
                  }}
                  className="text-[11px] font-semibold text-[#687386] hover:text-[#172033]"
                >
                  Return to Full Model
                </button>
              )}
            </div>
            <div className="space-y-2">
              {vehicle.components.map((comp) => {
                const active = comp.id === selectedComponentId;
                return (
                  <button
                    key={comp.id}
                    type="button"
                    onClick={() => handleSelectComponent(comp.id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition ${
                      active
                        ? 'bg-[#FFF1DD] border-[#F39A32]'
                        : 'bg-[#F7F9FC] border-[#E1E7EF] hover:border-[#F39A32]/55'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xs font-bold text-[#172033]">
                        {comp.name}
                      </span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white border border-[#E1E7EF] text-[#687386]">
                        {comp.role}
                      </span>
                    </div>
                    <p className="text-xs text-[#687386] mt-1 leading-relaxed">
                      {comp.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Classification Guide Cards (when a category is active) */}
          {activeGuides.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-[#E1E7EF]">
              <h3 className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#172033]">
                <BookOpen className="w-4 h-4 text-[#F39A32]" /> Classification Guide
              </h3>
              {activeGuides.map((g) => (
                <div key={g.id} className="p-4 rounded-xl bg-[#F7F9FC] border border-[#E1E7EF] space-y-2">
                  <div className="font-display text-xs font-bold text-[#D97706]">{g.title}</div>
                  <p className="text-xs text-[#687386] leading-relaxed">{g.summary}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {g.examples.map((ex) => (
                      <span key={ex} className="text-[10px] font-semibold px-2 py-0.5 rounded bg-white border border-[#E1E7EF] text-[#172033]">
                        {ex}
                      </span>
                    ))}
                  </div>
                  <ul className="space-y-1 text-[11px] text-[#687386] list-disc list-inside pt-1">
                    {g.keyPoints.map((pt) => (
                      <li key={pt}>{pt}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {/* Interesting Facts */}
          <div className="space-y-2.5">
            <h3 className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#D97706]">
              <Sparkles className="w-4 h-4 text-[#F39A32]" /> Interesting Facts
            </h3>
            <ul className="space-y-2">
              {vehicle.facts.map((fact, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F7F9FC] border border-[#E1E7EF] text-xs text-[#172033] leading-relaxed"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#F39A32] shrink-0 mt-0.5" />
                  <span>{fact}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-4 rounded-xl bg-[#EEF2F7] border border-[#E1E7EF] text-[11px] text-[#687386] flex items-start gap-2.5">
            <Info className="w-4 h-4 text-[#172033] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-bold text-[#172033]">Asset Provenance &amp; Licensing</div>
              <div>{vehicle.modelCredit}</div>
              {vehicle.hasVerifiedPhoto && <div>Reference Photo: {vehicle.photoCredit}</div>}
            </div>
          </div>
        </aside>
      </div>

      {photoLightbox && vehicle.hasVerifiedPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#172033]/80 backdrop-blur-sm"
          onClick={() => setPhotoLightbox(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="max-w-3xl w-full bg-[#FFFFFF] rounded-2xl overflow-hidden shadow-2xl border border-[#E1E7EF]"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={vehicle.photoPath}
              alt={vehicle.photoCaption}
              className="w-full max-h-[72vh] object-contain bg-[#0f172a]"
            />
            <div className="p-4 flex items-center justify-between gap-4 border-t border-[#E1E7EF]">
              <div className="text-xs text-[#687386]">
                <div className="font-bold text-[#172033]">{vehicle.photoCaption}</div>
                <div>
                  {vehicle.photoCredit} · {vehicle.photoDate}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPhotoLightbox(false)}
                className="px-4 py-2 rounded-xl rv-btn-primary text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
