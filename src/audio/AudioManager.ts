import { WeaponType } from '../types/game';

interface ActiveMusicEntry {
  osc: OscillatorNode;
  nodes: AudioNode[];
}

class AudioManagerClass {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private engineRunning = false;

  private musicInterval: number | null = null;
  private musicPlaying = false;
  private musicStep = 0;
  private activeMusicEntries = new Set<ActiveMusicEntry>();

  private smallExplosionBuffer: AudioBuffer | null = null;
  private largeExplosionBuffer: AudioBuffer | null = null;

  private lastShootAt = 0;
  private lastHitAt = 0;
  private lastExplosionAt = 0;
  private lastPickupAt = 0;

  private masterVol = 0.7;
  private musicVol = 0.45;
  private sfxVol = 0.75;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.ctx && this.ctx.state === 'closed') {
      this.resetContextRefs();
    }
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.masterGain.gain.value = this.masterVol;
      this.musicGain.gain.value = this.musicVol;
      this.sfxGain.gain.value = this.sfxVol;

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private resetContextRefs(): void {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.smallExplosionBuffer = null;
    this.largeExplosionBuffer = null;
    this.engineOsc = null;
    this.engineSubOsc = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.engineRunning = false;
    this.activeMusicEntries.clear();
  }

  private cleanupOnEnded(source: AudioScheduledSourceNode, ...nodes: AudioNode[]): void {
    source.onended = () => {
      source.onended = null;
      try {
        source.disconnect();
      } catch {
        // ignore already disconnected
      }
      for (let i = 0; i < nodes.length; i++) {
        try {
          nodes[i].disconnect();
        } catch {
          // ignore already disconnected
        }
      }
    };
  }

  private getExplosionBuffer(ctx: AudioContext, large: boolean): AudioBuffer {
    if (large && this.largeExplosionBuffer) return this.largeExplosionBuffer;
    if (!large && this.smallExplosionBuffer) return this.smallExplosionBuffer;

    const duration = large ? 0.7 : 0.36;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.5);
    }

    if (large) {
      this.largeExplosionBuffer = buffer;
    } else {
      this.smallExplosionBuffer = buffer;
    }
    return buffer;
  }

  private cleanupEngineNodes(): void {
    try {
      this.engineOsc?.stop();
    } catch {
      // ignore already stopped
    }
    try {
      this.engineSubOsc?.stop();
    } catch {
      // ignore already stopped
    }
    try {
      this.engineOsc?.disconnect();
      this.engineSubOsc?.disconnect();
      this.engineFilter?.disconnect();
      this.engineGain?.disconnect();
    } catch {
      // ignore already disconnected
    }
    this.engineOsc = null;
    this.engineSubOsc = null;
    this.engineFilter = null;
    this.engineGain = null;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setVolumes(master: number, music: number, sfx: number): void {
    this.masterVol = master;
    this.musicVol = music;
    this.sfxVol = sfx;
    if (this.ctx && this.ctx.state !== 'closed') {
      const now = this.ctx.currentTime;
      this.masterGain?.gain.setTargetAtTime(master, now, 0.05);
      this.musicGain?.gain.setTargetAtTime(music, now, 0.05);
      this.sfxGain?.gain.setTargetAtTime(sfx, now, 0.05);
    }
  }

  public startMusic(): void {
    if (this.musicPlaying) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain) return;

    if (this.musicInterval !== null) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
    this.musicPlaying = true;

    const chords = [
      [110, 164.81, 220, 261.63], // Am7-ish space
      [87.31, 130.81, 174.61, 220], // Fmaj7
      [98.0, 146.83, 196.0, 246.94], // G6
      [82.41, 123.47, 164.81, 196.0], // Em7
    ];

    const trackMusicNode = (osc: OscillatorNode, nodes: AudioNode[]) => {
      const entry: ActiveMusicEntry = { osc, nodes };
      this.activeMusicEntries.add(entry);
      osc.onended = () => {
        osc.onended = null;
        this.activeMusicEntries.delete(entry);
        try {
          osc.disconnect();
        } catch {
          // ignore
        }
        for (let i = 0; i < nodes.length; i++) {
          try {
            nodes[i].disconnect();
          } catch {
            // ignore
          }
        }
      };
    };

    const playBar = () => {
      if (!this.musicPlaying || !this.ctx || !this.musicGain) return;
      if (this.ctx.state !== 'running') return;
      if (typeof document !== 'undefined' && document.hidden) return;

      const now = this.ctx.currentTime;
      const chord = chords[this.musicStep % chords.length];

      // Lush space pad
      for (let idx = 0; idx < chord.length; idx++) {
        const freq = chord[idx];
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(550 + idx * 140, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.032 / (idx === 0 ? 0.7 : 1), now + 0.8);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.8);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.musicGain);
        trackMusicNode(osc, [filter, gain]);
        osc.start(now);
        osc.stop(now + 3.9);
      }

      // Subtle futuristic arpeggio pulse
      const arpNotes = [chord[1] * 2, chord[2] * 2, chord[3] * 2, chord[2] * 2];
      for (let i = 0; i < arpNotes.length; i++) {
        const t = now + i * 0.9;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(arpNotes[i], t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.016, t + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
        osc.connect(gain);
        gain.connect(this.musicGain);
        trackMusicNode(osc, [gain]);
        osc.start(t);
        osc.stop(t + 0.7);
      }

      this.musicStep++;
    };

    playBar();
    this.musicInterval = window.setInterval(playBar, 3600);
  }

  public stopMusic(): void {
    this.musicPlaying = false;
    if (this.musicInterval !== null) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
    if (this.activeMusicEntries.size > 0) {
      this.activeMusicEntries.forEach((entry) => {
        entry.osc.onended = null;
        try {
          entry.osc.stop();
        } catch {
          // ignore
        }
        try {
          entry.osc.disconnect();
        } catch {
          // ignore
        }
        for (let i = 0; i < entry.nodes.length; i++) {
          try {
            entry.nodes[i].disconnect();
          } catch {
            // ignore
          }
        }
      });
      this.activeMusicEntries.clear();
    }
  }

  public startEngine(): void {
    if (this.engineRunning) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    this.cleanupEngineNodes();
    this.engineRunning = true;

    this.engineOsc = ctx.createOscillator();
    this.engineSubOsc = ctx.createOscillator();
    this.engineFilter = ctx.createBiquadFilter();
    this.engineGain = ctx.createGain();

    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 58;
    this.engineSubOsc.type = 'sine';
    this.engineSubOsc.frequency.value = 34;

    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 180;
    this.engineFilter.Q.value = 3;

    this.engineGain.gain.value = 0.04;

    this.engineOsc.connect(this.engineFilter);
    this.engineSubOsc.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.sfxGain);

    this.engineOsc.start();
    this.engineSubOsc.start();
  }

  public updateEngine(throttle: number, boosting: boolean): void {
    if (
      !this.engineRunning ||
      !this.ctx ||
      !this.engineOsc ||
      !this.engineSubOsc ||
      !this.engineFilter ||
      !this.engineGain
    ) {
      return;
    }
    const now = this.ctx.currentTime;
    const baseFreq = boosting ? 96 : 56 + throttle * 24;
    const filterFreq = boosting ? 480 : 170 + throttle * 140;
    const gainVal = boosting ? 0.085 : 0.038 + throttle * 0.025;

    this.engineOsc.frequency.setTargetAtTime(baseFreq, now, 0.08);
    this.engineSubOsc.frequency.setTargetAtTime(baseFreq * 0.55, now, 0.08);
    this.engineFilter.frequency.setTargetAtTime(filterFreq, now, 0.08);
    this.engineGain.gain.setTargetAtTime(gainVal, now, 0.08);
  }

  public stopEngine(): void {
    if (!this.engineRunning && !this.engineOsc && !this.engineSubOsc && !this.engineFilter && !this.engineGain) {
      return;
    }
    this.engineRunning = false;
    this.cleanupEngineNodes();
  }

  public playShoot(weapon: WeaponType): void {
    const tMs = performance.now();
    if (tMs - this.lastShootAt < 30) return;
    this.lastShootAt = tMs;

    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (weapon === 'laser') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(210, now + 0.11);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    } else if (weapon === 'dual_laser') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(280, now + 0.09);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    } else if (weapon === 'plasma') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.22);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.16);
      gain.gain.setValueAtTime(0.13, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    }

    osc.connect(gain);
    gain.connect(this.sfxGain);
    this.cleanupOnEnded(osc, gain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playBoost(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.28);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    this.cleanupOnEnded(osc, gain);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  public playExplosion(large = false): void {
    const tMs = performance.now();
    if (!large && tMs - this.lastExplosionAt < 45) return;
    this.lastExplosionAt = tMs;

    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const duration = large ? 0.7 : 0.36;

    const buffer = this.getExplosionBuffer(ctx, large);
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(large ? 900 : 1200, now);
    filter.frequency.exponentialRampToValueAtTime(80, now + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(large ? 0.32 : 0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    this.cleanupOnEnded(noise, filter, gain);
    noise.start(now);
    noise.stop(now + duration);

    // Sub boom
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(large ? 110 : 150, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + duration * 0.8);
    subGain.gain.setValueAtTime(large ? 0.28 : 0.15, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + duration * 0.85);
    sub.connect(subGain);
    subGain.connect(this.sfxGain);
    this.cleanupOnEnded(sub, subGain);
    sub.start(now);
    sub.stop(now + duration);
  }

  public playHit(): void {
    const tMs = performance.now();
    if (tMs - this.lastHitAt < 40) return;
    this.lastHitAt = tMs;

    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(80, now + 0.09);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    this.cleanupOnEnded(osc, gain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playPickup(): void {
    const tMs = performance.now();
    if (tMs - this.lastPickupAt < 35) return;
    this.lastPickupAt = tMs;

    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const freqs = [523.25, 659.25, 783.99];
    for (let idx = 0; idx < freqs.length; idx++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freqs[idx], now + idx * 0.05);
      gain.gain.setValueAtTime(0.09, now + idx * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.14);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      this.cleanupOnEnded(osc, gain);
      osc.start(now + idx * 0.05);
      osc.stop(now + idx * 0.05 + 0.15);
    }
  }

  public playUiClick(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(1040, now + 0.045);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    this.cleanupOnEnded(osc, gain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playVictory(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const freqs = [440, 554.37, 659.25, 880];
    for (let idx = 0; idx < freqs.length; idx++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freqs[idx], now + idx * 0.11);
      gain.gain.setValueAtTime(0.14, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.45);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      this.cleanupOnEnded(osc, gain);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.46);
    }
  }

  public dispose(): void {
    this.stopMusic();
    this.stopEngine();
    if (this.ctx && this.ctx.state !== 'closed') {
      this.ctx.close().catch(() => {});
    }
    this.resetContextRefs();
  }
}

export const AudioManager = new AudioManagerClass();
