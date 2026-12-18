import { create } from 'zustand';
import {
  DEFAULT_CUSTOM_ROCKET,
  INITIAL_UPGRADES,
  MISSIONS,
  PRESET_ROCKETS,
  UPGRADE_DEFINITIONS,
  getUpgradeCost,
} from '../data/presets';
import { getGameModeById } from '../data/gameModes';
import { isValidCosmicTemplateId } from '../data/cosmicTemplates';
import {
  CosmicTemplateId,
  GameModeId,
  GameSettings,
  GraphicsQuality,
  LiveHudState,
  PlayPhase,
  RocketConfig,
  ScreenView,
  UpgradeKey,
  UpgradesState,
} from '../types/game';
import { AudioManager } from '../audio/AudioManager';

const STORAGE_KEY = 'rocketverse_save_v1';

interface PersistedData {
  coins: number;
  highScore: number;
  unlockedRocketIds: string[];
  savedRockets: RocketConfig[];
  activeRocketId: string;
  upgrades: UpgradesState;
  completedMissionIds: string[];
  completedModeIds: GameModeId[];
  settings: GameSettings;
  activeTemplateId: CosmicTemplateId | null;
}

const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.75,
  musicVolume: 0.45,
  sfxVolume: 0.8,
  cameraShake: true,
  graphicsQuality: 'high',
  autoPerformance: false,
};

const DEFAULT_PERSISTED: PersistedData = {
  coins: 300,
  highScore: 0,
  unlockedRocketIds: ['vanguard-x1'],
  savedRockets: [],
  activeRocketId: 'vanguard-x1',
  upgrades: { ...INITIAL_UPGRADES },
  completedMissionIds: [],
  completedModeIds: [],
  settings: { ...DEFAULT_SETTINGS },
  activeTemplateId: null,
};

function clampVolume(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, Math.min(1, value))
    : fallback;
}

function normalizeQuality(value: unknown, fallback: GraphicsQuality): GraphicsQuality {
  return value === 'low' || value === 'medium' || value === 'high' ? value : fallback;
}

function loadPersisted(): PersistedData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_PERSISTED,
        unlockedRocketIds: [...DEFAULT_PERSISTED.unlockedRocketIds],
        upgrades: { ...INITIAL_UPGRADES },
        settings: { ...DEFAULT_SETTINGS },
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedData>;
    const rawSettings: Partial<GameSettings> = parsed.settings ?? {};
    return {
      coins: typeof parsed.coins === 'number' ? parsed.coins : DEFAULT_PERSISTED.coins,
      highScore: typeof parsed.highScore === 'number' ? parsed.highScore : 0,
      unlockedRocketIds: Array.isArray(parsed.unlockedRocketIds)
        ? Array.from(new Set(['vanguard-x1', ...parsed.unlockedRocketIds]))
        : [...DEFAULT_PERSISTED.unlockedRocketIds],
      savedRockets: Array.isArray(parsed.savedRockets) ? parsed.savedRockets : [],
      activeRocketId: parsed.activeRocketId || 'vanguard-x1',
      upgrades: { ...INITIAL_UPGRADES, ...(parsed.upgrades || {}) },
      completedMissionIds: Array.isArray(parsed.completedMissionIds) ? parsed.completedMissionIds : [],
      completedModeIds: Array.isArray(parsed.completedModeIds) ? (parsed.completedModeIds as GameModeId[]) : [],
      settings: {
        masterVolume: clampVolume(rawSettings.masterVolume, DEFAULT_SETTINGS.masterVolume),
        musicVolume: clampVolume(rawSettings.musicVolume, DEFAULT_SETTINGS.musicVolume),
        sfxVolume: clampVolume(rawSettings.sfxVolume, DEFAULT_SETTINGS.sfxVolume),
        cameraShake:
          typeof rawSettings.cameraShake === 'boolean'
            ? rawSettings.cameraShake
            : DEFAULT_SETTINGS.cameraShake,
        graphicsQuality: normalizeQuality(
          rawSettings.graphicsQuality,
          DEFAULT_SETTINGS.graphicsQuality
        ),
        autoPerformance:
          typeof rawSettings.autoPerformance === 'boolean'
            ? rawSettings.autoPerformance
            : DEFAULT_SETTINGS.autoPerformance,
      },
      activeTemplateId: isValidCosmicTemplateId(parsed.activeTemplateId)
        ? parsed.activeTemplateId
        : null,
    };
  } catch {
    return {
      ...DEFAULT_PERSISTED,
      unlockedRocketIds: [...DEFAULT_PERSISTED.unlockedRocketIds],
      upgrades: { ...INITIAL_UPGRADES },
      settings: { ...DEFAULT_SETTINGS },
    };
  }
}

function savePersisted(data: PersistedData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

const INITIAL_HUD: LiveHudState = {
  modeId: 'galaxy_war',
  health: 120,
  maxHealth: 120,
  shield: 60,
  maxShield: 60,
  energy: 100,
  maxEnergy: 100,
  score: 0,
  sessionCoins: 0,
  enemiesDestroyed: 0,
  obstaclesDestroyed: 0,
  waveIndex: 0,
  totalWaves: 2,
  waveLabel: 'Preparing Launch...',
  stationHealth: 100,
  stationMaxHealth: 100,
  bossName: null,
  bossHealth: 0,
  bossMaxHealth: 0,
  bossPhase: 1,
  overdriveTime: 0,
  boosting: false,
  bannerText: null,
  objectiveLabel: 'Mission Objective',
  objectiveProgress: 0,
  objectiveTarget: 1,
  locationsDiscovered: 0,
  locationsTotal: 3,
  speedKms: 420,
  rollDeg: 0,
  pitchDeg: 0,
  racePosition: 1,
  raceTotalRacers: 4,
  raceTime: 0,
  radarBlips: [],
};

interface GameStore extends PersistedData {
  screen: ScreenView;
  playPhase: PlayPhase;
  selectedMissionId: string;
  selectedModeId: GameModeId;
  draftRocket: RocketConfig;
  hud: LiveHudState;
  screenFlash: 'damage' | 'shield' | 'pickup' | 'victory' | null;
  runNonce: number;
  effectiveQuality: GraphicsQuality;

  setScreen: (screen: ScreenView) => void;
  startMission: (missionId?: string) => void;
  startGameMode: (modeId: GameModeId, skipBriefing?: boolean) => void;
  beginActiveFlight: () => void;
  setPlayPhase: (phase: PlayPhase) => void;
  restartMission: () => void;
  updateHud: (partial: Partial<LiveHudState>) => void;
  triggerFlash: (kind: 'damage' | 'shield' | 'pickup' | 'victory') => void;

  // Customization
  setDraftRocket: (partial: Partial<RocketConfig>) => void;
  loadRocketIntoDraft: (rocket: RocketConfig) => void;
  resetDraftRocket: () => void;
  saveCustomRocket: (equipAfterSave?: boolean) => RocketConfig;
  deleteCustomRocket: (id: string) => void;

  // Garage
  equipRocket: (id: string) => void;
  unlockPresetRocket: (id: string) => boolean;

  // Upgrades
  purchaseUpgrade: (key: UpgradeKey) => boolean;

  // Mission completion / Game Over
  recordMissionVictory: (missionId: string, score: number, coinsEarned: number) => {
    totalReward: number;
    newlyUnlockedRocketName: string | null;
  };
  recordModeVictory: (modeId: GameModeId, score: number, coinsEarned: number) => {
    totalReward: number;
  };
  recordGameOver: (score: number, coinsEarned: number) => void;

  // Settings
  updateSettings: (partial: Partial<GameSettings>) => void;
  setEffectiveQuality: (quality: GraphicsQuality) => void;
  setActiveTemplate: (id: CosmicTemplateId | null) => void;
  resetAllProgress: () => void;
  getActiveRocket: () => RocketConfig;
}

let flashTimeoutId: ReturnType<typeof setTimeout> | null = null;

function clearPendingFlash(): void {
  if (flashTimeoutId !== null) {
    clearTimeout(flashTimeoutId);
    flashTimeoutId = null;
  }
}

const initialPersisted = loadPersisted();
AudioManager.setVolumes(
  initialPersisted.settings.masterVolume,
  initialPersisted.settings.musicVolume,
  initialPersisted.settings.sfxVolume
);

function syncPersist(state: GameStore): PersistedData {
  const data: PersistedData = {
    coins: state.coins,
    highScore: state.highScore,
    unlockedRocketIds: state.unlockedRocketIds,
    savedRockets: state.savedRockets,
    activeRocketId: state.activeRocketId,
    upgrades: state.upgrades,
    completedMissionIds: state.completedMissionIds,
    completedModeIds: state.completedModeIds,
    settings: state.settings,
    activeTemplateId: state.activeTemplateId,
  };
  savePersisted(data);
  return data;
}

export const useGameStore = create<GameStore>((set, get) => ({
  ...initialPersisted,
  screen: 'menu',
  playPhase: 'active',
  selectedMissionId: MISSIONS[0].id,
  selectedModeId: 'galaxy_war',
  draftRocket: { ...DEFAULT_CUSTOM_ROCKET },
  hud: { ...INITIAL_HUD },
  screenFlash: null,
  runNonce: 1,
  effectiveQuality: initialPersisted.settings.graphicsQuality,

  setScreen: (screen) => {
    AudioManager.playUiClick();
    if (screen !== 'playing') {
      AudioManager.stopEngine();
      AudioManager.stopMusic();
      clearPendingFlash();
      set({ screen, screenFlash: null });
      return;
    }
    set({ screen });
  },

  startMission: (missionId) => {
    const targetId = missionId || get().selectedMissionId;
    const missionMap: Record<string, GameModeId> = {
      'mission-1': 'galaxy_war',
      'mission-2': 'asteroid_survival',
      'mission-3': 'nebula_adventure',
      'mission-4': 'space_station_defence',
      'mission-5': 'boss_battle',
    };
    const modeId = missionMap[targetId] || get().selectedModeId;
    set({ selectedMissionId: targetId });
    get().startGameMode(modeId, false);
  },

  startGameMode: (modeId, skipBriefing = false) => {
    AudioManager.unlock();
    AudioManager.playUiClick();
    clearPendingFlash();
    const mode = getGameModeById(modeId);
    const upg = get().upgrades;
    const maxHealth = 120 + upg.maxHealth * 30;
    const maxShield = 60 + upg.shieldStrength * 25;
    const maxEnergy = 100 + upg.energyCapacity * 20;

    set((state) => ({
      selectedModeId: mode.id,
      screen: 'playing',
      playPhase: skipBriefing ? 'active' : 'briefing',
      screenFlash: null,
      runNonce: state.runNonce + 1,
      hud: {
        ...INITIAL_HUD,
        modeId: mode.id,
        health: maxHealth,
        maxHealth,
        shield: maxShield,
        maxShield,
        energy: maxEnergy,
        maxEnergy,
        totalWaves: mode.waves.length,
        waveLabel: mode.waves[0]?.label || mode.subtitle,
        bannerText: `${mode.title}: ${mode.subtitle.toUpperCase()}`,
        objectiveLabel: mode.goalSummary,
        objectiveTarget:
          mode.id === 'asteroid_survival'
            ? 45
            : mode.id === 'planet_explorer'
            ? 8
            : mode.id === 'nebula_adventure'
            ? 10
            : mode.id === 'cockpit_simulator'
            ? 12
            : mode.id === 'space_racing'
            ? 12
            : mode.waves.length,
      },
    }));
  },

  beginActiveFlight: () => {
    AudioManager.unlock();
    AudioManager.playUiClick();
    set({ playPhase: 'active' });
  },

  setPlayPhase: (playPhase) => {
    if (playPhase !== 'active') {
      AudioManager.stopEngine();
      clearPendingFlash();
      set({ playPhase, screenFlash: null });
      return;
    }
    set({ playPhase });
  },

  restartMission: () => {
    get().startGameMode(get().selectedModeId, true);
  },

  updateHud: (partial) =>
    set((state) => ({
      hud: { ...state.hud, ...partial },
    })),

  triggerFlash: (kind) => {
    clearPendingFlash();
    set({ screenFlash: kind });
    flashTimeoutId = setTimeout(() => {
      flashTimeoutId = null;
      if (get().screenFlash === kind) {
        set({ screenFlash: null });
      }
    }, 240);
  },

  setDraftRocket: (partial) =>
    set((state) => ({
      draftRocket: { ...state.draftRocket, ...partial },
    })),

  loadRocketIntoDraft: (rocket) => {
    AudioManager.playUiClick();
    set({
      draftRocket: {
        ...rocket,
        id: rocket.isPreset ? 'custom-draft' : rocket.id,
        isPreset: false,
      },
    });
  },

  resetDraftRocket: () => {
    AudioManager.playUiClick();
    set({ draftRocket: { ...DEFAULT_CUSTOM_ROCKET } });
  },

  saveCustomRocket: (equipAfterSave = true) => {
    AudioManager.playPickup();
    const state = get();
    const draft = state.draftRocket;
    const isUpdatingExisting =
      draft.id !== 'custom-draft' && state.savedRockets.some((r) => r.id === draft.id);
    const saved: RocketConfig = {
      ...draft,
      id: isUpdatingExisting ? draft.id : `custom-${Date.now()}`,
      name: draft.name.trim() || `Custom Rocket ${state.savedRockets.length + 1}`,
      isPreset: false,
    };

    const nextSaved = isUpdatingExisting
      ? state.savedRockets.map((r) => (r.id === saved.id ? saved : r))
      : [...state.savedRockets, saved];

    set((s) => {
      const updated = {
        ...s,
        savedRockets: nextSaved,
        activeRocketId: equipAfterSave ? saved.id : s.activeRocketId,
        draftRocket: { ...saved },
      };
      syncPersist(updated);
      return {
        savedRockets: updated.savedRockets,
        activeRocketId: updated.activeRocketId,
        draftRocket: updated.draftRocket,
      };
    });
    return saved;
  },

  deleteCustomRocket: (id) => {
    AudioManager.playUiClick();
    set((s) => {
      const nextSaved = s.savedRockets.filter((r) => r.id !== id);
      const nextActive = s.activeRocketId === id ? 'vanguard-x1' : s.activeRocketId;
      const updated = { ...s, savedRockets: nextSaved, activeRocketId: nextActive };
      syncPersist(updated);
      return { savedRockets: nextSaved, activeRocketId: nextActive };
    });
  },

  equipRocket: (id) => {
    AudioManager.playPickup();
    set((s) => {
      const updated = { ...s, activeRocketId: id };
      syncPersist(updated);
      return { activeRocketId: id };
    });
  },

  unlockPresetRocket: (id) => {
    const state = get();
    const preset = PRESET_ROCKETS.find((r) => r.id === id);
    if (!preset) return false;
    const cost = preset.unlockCost ?? 0;
    if (state.unlockedRocketIds.includes(id)) return true;
    if (state.coins < cost) return false;

    AudioManager.playVictory();
    set((s) => {
      const nextUnlocked = [...s.unlockedRocketIds, id];
      const nextCoins = s.coins - cost;
      const updated = {
        ...s,
        coins: nextCoins,
        unlockedRocketIds: nextUnlocked,
        activeRocketId: id,
      };
      syncPersist(updated);
      return {
        coins: nextCoins,
        unlockedRocketIds: nextUnlocked,
        activeRocketId: id,
      };
    });
    return true;
  },

  purchaseUpgrade: (key) => {
    const state = get();
    const def = UPGRADE_DEFINITIONS.find((d) => d.key === key);
    if (!def) return false;
    const current = state.upgrades[key];
    if (current >= def.maxLevel) return false;
    const cost = getUpgradeCost(def.baseCost, current);
    if (state.coins < cost) return false;

    AudioManager.playPickup();
    set((s) => {
      const nextUpgrades = { ...s.upgrades, [key]: current + 1 };
      const nextCoins = s.coins - cost;
      const updated = { ...s, upgrades: nextUpgrades, coins: nextCoins };
      syncPersist(updated);
      return { upgrades: nextUpgrades, coins: nextCoins };
    });
    return true;
  },

  recordMissionVictory: (missionId, score, coinsEarned) => {
    const state = get();
    const mission = MISSIONS.find((m) => m.id === missionId);
    const firstClear = !state.completedMissionIds.includes(missionId);
    const missionBonus = mission ? (firstClear ? mission.rewardCoins : Math.round(mission.rewardCoins * 0.45)) : 150;
    const totalReward = coinsEarned + missionBonus;

    let newlyUnlockedRocketName: string | null = null;
    const nextUnlocked = [...state.unlockedRocketIds];
    if (mission?.rewardUnlockRocketId && !nextUnlocked.includes(mission.rewardUnlockRocketId)) {
      nextUnlocked.push(mission.rewardUnlockRocketId);
      const rocket = PRESET_ROCKETS.find((r) => r.id === mission.rewardUnlockRocketId);
      newlyUnlockedRocketName = rocket?.name || null;
    }

    const nextCompleted = firstClear
      ? [...state.completedMissionIds, missionId]
      : state.completedMissionIds;

    clearPendingFlash();
    set((s) => {
      const updated = {
        ...s,
        coins: s.coins + totalReward,
        highScore: Math.max(s.highScore, score),
        completedMissionIds: nextCompleted,
        unlockedRocketIds: nextUnlocked,
      };
      syncPersist(updated);
      return {
        coins: updated.coins,
        highScore: updated.highScore,
        completedMissionIds: updated.completedMissionIds,
        unlockedRocketIds: updated.unlockedRocketIds,
        playPhase: 'victory' as PlayPhase,
        screenFlash: null,
      };
    });

    AudioManager.stopEngine();
    AudioManager.playVictory();
    return { totalReward, newlyUnlockedRocketName };
  },

  recordModeVictory: (modeId, score, coinsEarned) => {
    const state = get();
    const mode = getGameModeById(modeId);
    const firstClear = !state.completedModeIds.includes(modeId);
    const modeBonus = firstClear ? mode.rewardCoins : Math.round(mode.rewardCoins * 0.45);
    const totalReward = coinsEarned + modeBonus;
    const nextCompleted = firstClear
      ? [...state.completedModeIds, modeId]
      : state.completedModeIds;

    clearPendingFlash();
    set((s) => {
      const updated = {
        ...s,
        coins: s.coins + totalReward,
        highScore: Math.max(s.highScore, score),
        completedModeIds: nextCompleted,
      };
      syncPersist(updated);
      return {
        coins: updated.coins,
        highScore: updated.highScore,
        completedModeIds: updated.completedModeIds,
        playPhase: 'victory' as PlayPhase,
        screenFlash: null,
      };
    });

    AudioManager.stopEngine();
    AudioManager.playVictory();
    return { totalReward };
  },

  recordGameOver: (score, coinsEarned) => {
    clearPendingFlash();
    set((s) => {
      const updated = {
        ...s,
        coins: s.coins + coinsEarned,
        highScore: Math.max(s.highScore, score),
      };
      syncPersist(updated);
      return {
        coins: updated.coins,
        highScore: updated.highScore,
        playPhase: 'gameover' as PlayPhase,
        screenFlash: null,
      };
    });
    AudioManager.stopEngine();
  },

  updateSettings: (partial) => {
    set((s) => {
      const nextSettings: GameSettings = {
        ...s.settings,
        ...partial,
        graphicsQuality: normalizeQuality(partial.graphicsQuality, s.settings.graphicsQuality),
      };
      if (
        partial.masterVolume !== undefined ||
        partial.musicVolume !== undefined ||
        partial.sfxVolume !== undefined
      ) {
        AudioManager.setVolumes(
          nextSettings.masterVolume,
          nextSettings.musicVolume,
          nextSettings.sfxVolume
        );
      }
      const nextEffectiveQuality =
        partial.graphicsQuality !== undefined || !nextSettings.autoPerformance
          ? nextSettings.graphicsQuality
          : s.effectiveQuality;
      const updated = { ...s, settings: nextSettings };
      syncPersist(updated);
      return {
        settings: nextSettings,
        effectiveQuality: nextEffectiveQuality,
      };
    });
  },

  setEffectiveQuality: (quality) => {
    if (get().effectiveQuality === quality) return;
    set({ effectiveQuality: quality });
  },

  setActiveTemplate: (id) => {
    AudioManager.playUiClick();
    const nextId = id && isValidCosmicTemplateId(id) ? id : null;
    set((s) => {
      const updated = { ...s, activeTemplateId: nextId };
      syncPersist(updated);
      return { activeTemplateId: nextId };
    });
  },

  resetAllProgress: () => {
    clearPendingFlash();
    AudioManager.stopEngine();
    AudioManager.stopMusic();
    AudioManager.playUiClick();
    const freshData: PersistedData = {
      coins: DEFAULT_PERSISTED.coins,
      highScore: DEFAULT_PERSISTED.highScore,
      unlockedRocketIds: [...DEFAULT_PERSISTED.unlockedRocketIds],
      savedRockets: [],
      activeRocketId: DEFAULT_PERSISTED.activeRocketId,
      upgrades: { ...INITIAL_UPGRADES },
      completedMissionIds: [],
      completedModeIds: [],
      settings: { ...DEFAULT_SETTINGS },
      activeTemplateId: null,
    };
    savePersisted(freshData);
    AudioManager.setVolumes(
      DEFAULT_SETTINGS.masterVolume,
      DEFAULT_SETTINGS.musicVolume,
      DEFAULT_SETTINGS.sfxVolume
    );
    set({
      ...freshData,
      draftRocket: { ...DEFAULT_CUSTOM_ROCKET },
      effectiveQuality: DEFAULT_SETTINGS.graphicsQuality,
      screenFlash: null,
    });
  },

  getActiveRocket: () => {
    const state = get();
    const fromSaved = state.savedRockets.find((r) => r.id === state.activeRocketId);
    if (fromSaved) return fromSaved;
    const fromPreset = PRESET_ROCKETS.find((r) => r.id === state.activeRocketId);
    return fromPreset || PRESET_ROCKETS[0];
  },
}));
