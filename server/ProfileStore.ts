import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { RocketConfig, UpgradesState } from '../src/types/game.ts';
import type { MatchHistoryEntry, PlayerProfile } from '../src/types/multiplayer.ts';

interface ProfilesFileShape {
  version: number;
  profiles: Record<string, PlayerProfile>;
}

const MAX_HISTORY_ENTRIES = 25;

export class ProfileStore {
  private readonly filePath: string;
  private readonly profiles: Map<string, PlayerProfile> = new Map();
  private writePending = false;
  private writeTimer: NodeJS.Timeout | null = null;
  private isWriting = false;

  constructor(dataDir = path.resolve(process.cwd(), 'server', 'data')) {
    this.filePath = path.join(dataDir, 'profiles.json');
    this.loadSync();
  }

  private loadSync(): void {
    try {
      fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
      if (!fs.existsSync(this.filePath)) {
        return;
      }
      const raw = fs.readFileSync(this.filePath, 'utf8');
      if (!raw.trim()) return;
      const parsed = JSON.parse(raw) as Partial<ProfilesFileShape>;
      if (parsed && parsed.profiles && typeof parsed.profiles === 'object') {
        for (const [id, profile] of Object.entries(parsed.profiles)) {
          if (profile && typeof profile === 'object' && typeof profile.playerId === 'string') {
            this.profiles.set(id, {
              ...profile,
              matchHistory: Array.isArray(profile.matchHistory) ? profile.matchHistory : [],
            });
          }
        }
      }
    } catch (err) {
      console.error('[ProfileStore] Failed to load profiles.json, starting fresh:', err);
    }
  }

  private schedulePersist(): void {
    this.writePending = true;
    if (this.writeTimer) return;
    this.writeTimer = setTimeout(() => {
      this.writeTimer = null;
      void this.flush();
    }, 300);
  }

  async flush(): Promise<void> {
    if (this.writeTimer) {
      clearTimeout(this.writeTimer);
      this.writeTimer = null;
    }
    if (!this.writePending || this.isWriting) return;
    this.writePending = false;
    this.isWriting = true;

    try {
      const data: ProfilesFileShape = {
        version: 1,
        profiles: Object.fromEntries(this.profiles.entries()),
      };
      const dir = path.dirname(this.filePath);
      await fs.promises.mkdir(dir, { recursive: true });
      const tmpPath = `${this.filePath}.${process.pid}.tmp`;
      await fs.promises.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf8');
      await fs.promises.rename(tmpPath, this.filePath);
    } catch (err) {
      console.error('[ProfileStore] Failed to persist profiles.json:', err);
      this.writePending = true;
    } finally {
      this.isWriting = false;
      if (this.writePending) {
        this.schedulePersist();
      }
    }
  }

  flushSync(): void {
    if (this.writeTimer) {
      clearTimeout(this.writeTimer);
      this.writeTimer = null;
    }
    if (!this.writePending) return;
    this.writePending = false;
    try {
      const data: ProfilesFileShape = {
        version: 1,
        profiles: Object.fromEntries(this.profiles.entries()),
      };
      fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
      const tmpPath = `${this.filePath}.${process.pid}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
      fs.renameSync(tmpPath, this.filePath);
    } catch (err) {
      console.error('[ProfileStore] Failed to sync-flush profiles.json:', err);
    }
  }

  getProfile(playerId: string): PlayerProfile | undefined {
    return this.profiles.get(playerId);
  }

  getOrCreateProfile(
    requestedId: string | undefined,
    username: string,
    rocketConfig: RocketConfig,
    upgrades?: UpgradesState
  ): PlayerProfile {
    const cleanName = sanitizeUsername(username);
    const id =
      requestedId && typeof requestedId === 'string' && requestedId.trim().length > 0
        ? requestedId.trim().slice(0, 64)
        : `plr_${crypto.randomUUID().slice(0, 12)}`;

    const existing = this.profiles.get(id);
    if (existing) {
      const changed =
        existing.username !== cleanName ||
        JSON.stringify(existing.rocketConfig) !== JSON.stringify(rocketConfig);
      existing.username = cleanName;
      existing.rocketConfig = rocketConfig;
      if (upgrades) existing.upgrades = upgrades;
      existing.lastSeenAt = Date.now();
      if (changed) {
        this.schedulePersist();
      }
      return existing;
    }

    const created: PlayerProfile = {
      playerId: id,
      username: cleanName,
      wins: 0,
      matchesPlayed: 0,
      highScore: 0,
      rocketConfig,
      upgrades,
      matchHistory: [],
      lastSeenAt: Date.now(),
    };
    this.profiles.set(id, created);
    this.schedulePersist();
    return created;
  }

  updateProfile(
    playerId: string,
    patch: {
      username?: string;
      rocketConfig?: RocketConfig;
      upgrades?: UpgradesState;
    }
  ): PlayerProfile | undefined {
    const profile = this.profiles.get(playerId);
    if (!profile) return undefined;

    let changed = false;
    if (typeof patch.username === 'string' && patch.username.trim().length > 0) {
      const nextName = sanitizeUsername(patch.username);
      if (profile.username !== nextName) {
        profile.username = nextName;
        changed = true;
      }
    }
    if (patch.rocketConfig && typeof patch.rocketConfig === 'object') {
      profile.rocketConfig = patch.rocketConfig;
      changed = true;
    }
    if (patch.upgrades && typeof patch.upgrades === 'object') {
      profile.upgrades = patch.upgrades;
      changed = true;
    }
    profile.lastSeenAt = Date.now();
    if (changed) {
      this.schedulePersist();
    }
    return profile;
  }

  recordMatchResult(
    playerId: string,
    entry: MatchHistoryEntry,
    won: boolean
  ): PlayerProfile | undefined {
    const profile = this.profiles.get(playerId);
    if (!profile) return undefined;

    profile.matchesPlayed += 1;
    if (won) {
      profile.wins += 1;
    }
    if (entry.score > profile.highScore) {
      profile.highScore = entry.score;
    }
    profile.lastSeenAt = Date.now();
    profile.matchHistory = [entry, ...profile.matchHistory].slice(0, MAX_HISTORY_ENTRIES);
    this.schedulePersist();
    return profile;
  }
}

export function sanitizeUsername(raw: string): string {
  const trimmed = (raw || '').trim().replace(/\s+/g, ' ');
  if (!trimmed) return 'Pilot';
  return trimmed.slice(0, 20);
}
