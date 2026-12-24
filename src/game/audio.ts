import { ShipAudioProfile } from './types';

/**
 * Procedural Web Audio API Sound Engine for Pelagic Vanguard.
 * Zero external audio file dependencies.
 */

interface MelodyNote {
  step: number;
  midi: number;
  durationSteps: number;
  velocity?: number;
}

interface ThemeBar {
  bassPattern: number[]; // 16-step MIDI values (0 = rest)
  padMidi: number[];
  arpMidi: number[];
  melody: MelodyNote[];
  braaam?: boolean;
  snareFill?: boolean;
}

const STEP_SECONDS = 60 / 118 / 4; // 118 BPM, 16th-note grid (~0.127s)
const ARP_PATTERN = [0, 2, 1, 3, 0, 2, 3, 1];

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function makeSaturationCurve(amount: number): Float32Array<ArrayBuffer> {
  const samples = 1024;
  const buffer = new ArrayBuffer(samples * 4);
  const curve = new Float32Array(buffer);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
  }
  return curve;
}

/**
 * 16-bar dark cyber-warfare lobby theme ("Abyssal Vanguard Protocol") in E Phrygian Dominant.
 * Section A (bars 0-7): heavy predatory hangar pulse + war-horn braaams.
 * Section B (bars 8-15): high-voltage apex assault drop.
 */
const LOBBY_THEME_BARS: ThemeBar[] = [
  // --- SECTION A ---
  {
    // E5 Phrygian menace
    bassPattern: [28, 0, 28, 40, 28, 0, 29, 0, 28, 0, 28, 40, 28, 0, 31, 29],
    padMidi: [40, 47, 52, 56], // E power + G#
    arpMidi: [64, 65, 71, 76],
    braaam: true,
    melody: [
      { step: 0, midi: 64, durationSteps: 3, velocity: 1.0 },
      { step: 3, midi: 65, durationSteps: 3, velocity: 0.92 },
      { step: 6, midi: 64, durationSteps: 2, velocity: 0.9 },
      { step: 8, midi: 71, durationSteps: 4, velocity: 1.0 },
      { step: 12, midi: 72, durationSteps: 2, velocity: 0.95 },
      { step: 14, midi: 71, durationSteps: 2, velocity: 0.9 },
    ],
  },
  {
    // F / E pedal tension
    bassPattern: [29, 0, 29, 41, 29, 0, 28, 0, 29, 0, 31, 0, 29, 0, 28, 0],
    padMidi: [41, 48, 53, 57], // Fmaj
    arpMidi: [65, 69, 72, 77],
    melody: [
      { step: 0, midi: 65, durationSteps: 4, velocity: 0.95 },
      { step: 4, midi: 67, durationSteps: 2, velocity: 0.88 },
      { step: 6, midi: 69, durationSteps: 4, velocity: 0.96 },
      { step: 10, midi: 67, durationSteps: 2, velocity: 0.88 },
      { step: 12, midi: 65, durationSteps: 4, velocity: 0.9 },
    ],
  },
  {
    // Em -> G dark stride
    bassPattern: [28, 0, 28, 40, 28, 0, 31, 0, 31, 0, 31, 43, 31, 0, 35, 0],
    padMidi: [40, 47, 55, 59], // Em7
    arpMidi: [64, 67, 71, 74],
    melody: [
      { step: 0, midi: 64, durationSteps: 2, velocity: 0.95 },
      { step: 2, midi: 71, durationSteps: 4, velocity: 1.0 },
      { step: 6, midi: 74, durationSteps: 4, velocity: 0.98 },
      { step: 10, midi: 71, durationSteps: 2, velocity: 0.9 },
      { step: 12, midi: 67, durationSteps: 4, velocity: 0.92 },
    ],
  },
  {
    // F -> B7 turnaround
    bassPattern: [29, 0, 29, 41, 29, 0, 35, 0, 35, 0, 35, 47, 35, 36, 35, 33],
    padMidi: [47, 51, 57, 60], // B7b9
    arpMidi: [65, 68, 71, 76],
    snareFill: true,
    melody: [
      { step: 0, midi: 65, durationSteps: 3, velocity: 0.96 },
      { step: 3, midi: 64, durationSteps: 3, velocity: 0.9 },
      { step: 6, midi: 63, durationSteps: 4, velocity: 0.94 },
      { step: 10, midi: 59, durationSteps: 2, velocity: 0.88 },
      { step: 12, midi: 65, durationSteps: 2, velocity: 0.94 },
      { step: 14, midi: 64, durationSteps: 2, velocity: 0.92 },
    ],
  },
  {
    // E5 BRAAAM impact
    bassPattern: [28, 28, 40, 28, 28, 0, 29, 28, 28, 28, 40, 28, 31, 0, 29, 28],
    padMidi: [40, 47, 52, 56],
    arpMidi: [64, 68, 71, 76],
    braaam: true,
    melody: [
      { step: 0, midi: 76, durationSteps: 6, velocity: 1.0 },
      { step: 6, midi: 77, durationSteps: 2, velocity: 0.94 },
      { step: 8, midi: 76, durationSteps: 4, velocity: 0.96 },
      { step: 12, midi: 71, durationSteps: 4, velocity: 0.92 },
    ],
  },
  {
    // C -> F heavy drop
    bassPattern: [36, 0, 36, 48, 36, 0, 35, 0, 29, 0, 29, 41, 29, 0, 31, 0],
    padMidi: [48, 55, 60, 64],
    arpMidi: [60, 67, 72, 76],
    melody: [
      { step: 0, midi: 72, durationSteps: 4, velocity: 0.96 },
      { step: 4, midi: 71, durationSteps: 4, velocity: 0.92 },
      { step: 8, midi: 69, durationSteps: 4, velocity: 0.95 },
      { step: 12, midi: 65, durationSteps: 4, velocity: 0.9 },
    ],
  },
  {
    // Am -> F Phrygian climb
    bassPattern: [33, 0, 33, 45, 33, 0, 31, 0, 29, 0, 29, 41, 29, 0, 32, 0],
    padMidi: [45, 52, 57, 60],
    arpMidi: [69, 72, 76, 77],
    melody: [
      { step: 0, midi: 69, durationSteps: 3, velocity: 0.94 },
      { step: 3, midi: 72, durationSteps: 3, velocity: 0.95 },
      { step: 6, midi: 71, durationSteps: 4, velocity: 0.96 },
      { step: 10, midi: 68, durationSteps: 3, velocity: 0.92 },
      { step: 13, midi: 65, durationSteps: 3, velocity: 0.9 },
    ],
  },
  {
    // B7sus4 rising assault build
    bassPattern: [35, 35, 47, 35, 35, 35, 47, 35, 35, 35, 47, 35, 36, 38, 40, 41],
    padMidi: [47, 52, 54, 59],
    arpMidi: [71, 72, 74, 76],
    snareFill: true,
    melody: [
      { step: 0, midi: 71, durationSteps: 4, velocity: 0.95 },
      { step: 4, midi: 72, durationSteps: 4, velocity: 0.96 },
      { step: 8, midi: 74, durationSteps: 4, velocity: 0.98 },
      { step: 12, midi: 76, durationSteps: 4, velocity: 1.0 },
    ],
  },
  // --- SECTION B (OVERDRIVE APEX) ---
  {
    bassPattern: [28, 40, 28, 40, 28, 29, 28, 40, 28, 40, 28, 40, 31, 29, 28, 40],
    padMidi: [40, 47, 52, 56],
    arpMidi: [64, 68, 71, 76],
    braaam: true,
    melody: [
      { step: 0, midi: 76, durationSteps: 3, velocity: 1.0 },
      { step: 3, midi: 77, durationSteps: 3, velocity: 0.96 },
      { step: 6, midi: 76, durationSteps: 2, velocity: 0.94 },
      { step: 8, midi: 71, durationSteps: 2, velocity: 0.92 },
      { step: 10, midi: 76, durationSteps: 2, velocity: 0.96 },
      { step: 12, midi: 80, durationSteps: 4, velocity: 1.0 },
    ],
  },
  {
    bassPattern: [29, 41, 29, 41, 29, 28, 29, 41, 29, 41, 31, 43, 29, 41, 28, 40],
    padMidi: [41, 48, 53, 57],
    arpMidi: [65, 69, 72, 77],
    melody: [
      { step: 0, midi: 77, durationSteps: 3, velocity: 1.0 },
      { step: 3, midi: 76, durationSteps: 3, velocity: 0.94 },
      { step: 6, midi: 74, durationSteps: 2, velocity: 0.92 },
      { step: 8, midi: 72, durationSteps: 3, velocity: 0.95 },
      { step: 11, midi: 71, durationSteps: 3, velocity: 0.92 },
      { step: 14, midi: 69, durationSteps: 2, velocity: 0.9 },
    ],
  },
  {
    bassPattern: [31, 43, 31, 43, 31, 33, 35, 47, 28, 40, 28, 40, 31, 43, 35, 47],
    padMidi: [43, 50, 55, 59],
    arpMidi: [67, 71, 74, 79],
    melody: [
      { step: 0, midi: 67, durationSteps: 2, velocity: 0.94 },
      { step: 2, midi: 71, durationSteps: 2, velocity: 0.96 },
      { step: 4, midi: 76, durationSteps: 4, velocity: 1.0 },
      { step: 8, midi: 74, durationSteps: 3, velocity: 0.95 },
      { step: 11, midi: 71, durationSteps: 3, velocity: 0.92 },
      { step: 14, midi: 67, durationSteps: 2, velocity: 0.9 },
    ],
  },
  {
    bassPattern: [29, 41, 29, 41, 32, 44, 35, 47, 28, 40, 28, 40, 29, 31, 32, 35],
    padMidi: [47, 51, 56, 59],
    arpMidi: [65, 68, 71, 76],
    snareFill: true,
    melody: [
      { step: 0, midi: 65, durationSteps: 2, velocity: 0.94 },
      { step: 2, midi: 68, durationSteps: 2, velocity: 0.96 },
      { step: 4, midi: 71, durationSteps: 4, velocity: 0.98 },
      { step: 8, midi: 76, durationSteps: 3, velocity: 1.0 },
      { step: 11, midi: 77, durationSteps: 3, velocity: 1.0 },
      { step: 14, midi: 76, durationSteps: 2, velocity: 0.94 },
    ],
  },
  {
    bassPattern: [28, 40, 28, 40, 28, 29, 28, 40, 28, 40, 28, 40, 31, 29, 28, 40],
    padMidi: [40, 47, 52, 56],
    arpMidi: [64, 68, 71, 76],
    braaam: true,
    melody: [
      { step: 0, midi: 76, durationSteps: 2, velocity: 0.98 },
      { step: 2, midi: 80, durationSteps: 2, velocity: 1.0 },
      { step: 4, midi: 81, durationSteps: 4, velocity: 1.0 },
      { step: 8, midi: 80, durationSteps: 3, velocity: 0.96 },
      { step: 11, midi: 77, durationSteps: 3, velocity: 0.94 },
      { step: 14, midi: 76, durationSteps: 2, velocity: 0.92 },
    ],
  },
  {
    bassPattern: [36, 48, 36, 48, 36, 35, 36, 48, 29, 41, 29, 41, 31, 43, 29, 41],
    padMidi: [48, 55, 60, 64],
    arpMidi: [60, 67, 72, 76],
    melody: [
      { step: 0, midi: 72, durationSteps: 2, velocity: 0.94 },
      { step: 2, midi: 74, durationSteps: 2, velocity: 0.96 },
      { step: 4, midi: 76, durationSteps: 4, velocity: 1.0 },
      { step: 8, midi: 77, durationSteps: 3, velocity: 0.98 },
      { step: 11, midi: 76, durationSteps: 3, velocity: 0.94 },
      { step: 14, midi: 72, durationSteps: 2, velocity: 0.92 },
    ],
  },
  {
    bassPattern: [35, 47, 35, 47, 35, 36, 38, 40, 33, 45, 33, 45, 31, 43, 29, 41],
    padMidi: [45, 52, 57, 62],
    arpMidi: [69, 71, 74, 77],
    melody: [
      { step: 0, midi: 71, durationSteps: 2, velocity: 0.94 },
      { step: 2, midi: 72, durationSteps: 2, velocity: 0.96 },
      { step: 4, midi: 74, durationSteps: 4, velocity: 0.98 },
      { step: 8, midi: 77, durationSteps: 3, velocity: 1.0 },
      { step: 11, midi: 76, durationSteps: 3, velocity: 0.95 },
      { step: 14, midi: 74, durationSteps: 2, velocity: 0.92 },
    ],
  },
  {
    bassPattern: [35, 35, 47, 35, 32, 32, 44, 32, 29, 29, 41, 29, 28, 29, 31, 35],
    padMidi: [47, 51, 56, 59],
    arpMidi: [68, 71, 76, 80],
    snareFill: true,
    melody: [
      { step: 0, midi: 71, durationSteps: 2, velocity: 0.96 },
      { step: 2, midi: 68, durationSteps: 2, velocity: 0.94 },
      { step: 4, midi: 65, durationSteps: 4, velocity: 0.95 },
      { step: 8, midi: 64, durationSteps: 4, velocity: 0.96 },
      { step: 12, midi: 71, durationSteps: 2, velocity: 0.98 },
      { step: 14, midi: 76, durationSteps: 2, velocity: 1.0 },
    ],
  },
];

class AbyssalAudioEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private masterVol: number = 0.85;
  private musicVol: number = 0.7;
  private sfxVol: number = 0.9;
  private uiVol: number = 0.8;
  private noiseBuffer: AudioBuffer | null = null;
  private shipProfile: ShipAudioProfile = {
    laserFreqBase: 820,
    laserType: 'triangle',
    thrustPitchMult: 1.0,
    abilityFreq: 660,
  };

  // Lobby music state
  private lobbyDesired: boolean = false;
  private musicPlaying: boolean = false;
  private musicTimerId: number | null = null;
  private musicStep: number = 0;
  private nextNoteTime: number = 0;
  private musicSessionGain: GainNode | null = null;
  private musicDryBus: GainNode | null = null;
  private musicDriveBus: GainNode | null = null;
  private musicWetBus: GainNode | null = null;
  private unlockListenersBound: boolean = false;
  private visibilityListenerBound: boolean = false;

  constructor() {
    try {
      const savedMute = localStorage.getItem('pelagic_vanguard_muted');
      if (savedMute === 'true') {
        this.muted = true;
      }
    } catch {
      // Ignore storage access errors
    }
  }

  public setShipAudioProfile(profile: ShipAudioProfile): void {
    this.shipProfile = profile;
  }

  private createAudioContextIfNeeded(): AudioContext | null {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && !this.noiseBuffer) {
      const sampleRate = this.ctx.sampleRate;
      const buffer = this.ctx.createBuffer(1, sampleRate * 1.0, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    return this.ctx;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || this.masterVol <= 0 || this.sfxVol <= 0) return null;
    const ctx = this.createAudioContextIfNeeded();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  private ensureUiContext(): AudioContext | null {
    if (this.muted || this.masterVol <= 0 || this.uiVol <= 0) return null;
    const ctx = this.createAudioContextIfNeeded();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  private getUiScale(): number {
    return this.masterVol * this.uiVol;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    try {
      localStorage.setItem('pelagic_vanguard_muted', String(mute));
    } catch {
      // Ignore
    }
    this.syncLobbyMusicState();
  }

  public setVolumes(
    master: number,
    music: number,
    sfx: number,
    ui: number,
    muted: boolean,
  ): void {
    this.masterVol = Math.max(0, Math.min(1, master / 100));
    this.musicVol = Math.max(0, Math.min(1, music / 100));
    this.sfxVol = Math.max(0, Math.min(1, sfx / 100));
    this.uiVol = Math.max(0, Math.min(1, ui / 100));
    this.muted = muted || master <= 0;
    this.syncLobbyMusicState();
  }

  public playMenuSwitch(section?: string): void {
    const ctx = this.ensureUiContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const scale = this.getUiScale();

    const sectionFreqMap: Record<string, number> = {
      hangar: 440,
      missions: 523.25,
      market: 587.33,
      upgrades: 659.25,
      settings: 493.88,
      profile: 554.37,
      objectives: 698.46,
    };
    const baseFreq = (section && sectionFreqMap[section]) || 523.25;

    // 1. Tactile mechanical holographic latch click
    if (this.noiseBuffer) {
      const click = ctx.createBufferSource();
      click.buffer = this.noiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(3200, now);
      bp.Q.setValueAtTime(2.2, now);

      const cGain = ctx.createGain();
      cGain.gain.setValueAtTime(0.14 * scale, now);
      cGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);

      click.connect(bp);
      bp.connect(cGain);
      cGain.connect(ctx.destination);
      click.start(now);
      click.stop(now + 0.028);
    }

    // 2. Heavy holographic sub-thump body
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(165, now);
    subOsc.frequency.exponentialRampToValueAtTime(64, now + 0.065);
    subGain.gain.setValueAtTime(0.16 * scale, now);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
    subOsc.connect(subGain);
    subGain.connect(ctx.destination);
    subOsc.start(now);
    subOsc.stop(now + 0.085);

    // 3. Futuristic dual-harmonic upward glide chime
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(baseFreq * 0.85, now);
    osc1.frequency.exponentialRampToValueAtTime(baseFreq * 1.25, now + 0.055);
    osc2.frequency.setValueAtTime(baseFreq * 1.25, now + 0.025);
    osc2.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, now + 0.085);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3800, now);
    filter.frequency.exponentialRampToValueAtTime(1400, now + 0.18);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.13 * scale, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now + 0.02);
    osc1.stop(now + 0.19);
    osc2.stop(now + 0.19);
  }

  public playTabSwitch(tabIndex: number = 0): void {
    const ctx = this.ensureUiContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const scale = this.getUiScale();
    const baseFreq = 620 + (Math.abs(tabIndex) % 6) * 48;

    if (this.noiseBuffer) {
      const click = ctx.createBufferSource();
      click.buffer = this.noiseBuffer;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(2800, now);

      const cGain = ctx.createGain();
      cGain.gain.setValueAtTime(0.085 * scale, now);
      cGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.014);

      click.connect(hp);
      hp.connect(cGain);
      cGain.connect(ctx.destination);
      click.start(now);
      click.stop(now + 0.018);
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.28, now + 0.048);

    gain.gain.setValueAtTime(0.1 * scale, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.088);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  public playMenuClose(): void {
    const ctx = this.ensureUiContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const scale = this.getUiScale();

    if (this.noiseBuffer) {
      const air = ctx.createBufferSource();
      air.buffer = this.noiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2600, now);
      bp.frequency.exponentialRampToValueAtTime(900, now + 0.08);

      const aGain = ctx.createGain();
      aGain.gain.setValueAtTime(0.09 * scale, now);
      aGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);

      air.connect(bp);
      bp.connect(aGain);
      aGain.connect(ctx.destination);
      air.start(now);
      air.stop(now + 0.09);
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.095);

    gain.gain.setValueAtTime(0.11 * scale, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    if (!this.muted) {
      this.playSonarPing(660);
    }
    return this.muted;
  }

  public setLobbyMusicActive(active: boolean): void {
    this.lobbyDesired = active;
    this.syncLobbyMusicState();
  }

  private getTargetMusicGain(): number {
    if (this.muted || this.masterVol <= 0 || this.musicVol <= 0) return 0;
    return this.masterVol * this.musicVol * 0.52;
  }

  private bindUnlockListeners(): void {
    if (this.unlockListenersBound || typeof window === 'undefined') return;
    this.unlockListenersBound = true;

    const handleUnlock = () => {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx
          .resume()
          .then(() => {
            if (this.ctx?.state === 'running') {
              cleanup();
              this.syncLobbyMusicState();
            }
          })
          .catch(() => {});
      } else if (this.ctx?.state === 'running') {
        cleanup();
        this.syncLobbyMusicState();
      }
    };

    const events: (keyof WindowEventMap)[] = [
      'pointerdown',
      'keydown',
      'touchstart',
      'click',
    ];
    const cleanup = () => {
      events.forEach((evt) => window.removeEventListener(evt, handleUnlock));
      this.unlockListenersBound = false;
    };

    events.forEach((evt) =>
      window.addEventListener(evt, handleUnlock, { passive: true }),
    );
  }

  private bindVisibilityListener(): void {
    if (this.visibilityListenerBound || typeof document === 'undefined') return;
    this.visibilityListenerBound = true;
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && this.musicPlaying && this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        if (this.nextNoteTime < this.ctx.currentTime) {
          this.nextNoteTime = this.ctx.currentTime + 0.06;
        }
      }
    });
  }

  private syncLobbyMusicState(): void {
    const targetGain = this.getTargetMusicGain();
    const shouldPlay = this.lobbyDesired && targetGain > 0;

    if (!shouldPlay) {
      this.stopLobbyMusic();
      return;
    }

    const ctx = this.createAudioContextIfNeeded();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          if (ctx.state === 'running') {
            this.syncLobbyMusicState();
          }
        })
        .catch(() => {});
      this.bindUnlockListeners();
      return;
    }

    if (!this.musicPlaying) {
      this.startLobbyMusic(ctx, targetGain);
    } else if (this.musicSessionGain) {
      const now = ctx.currentTime;
      this.musicSessionGain.gain.cancelScheduledValues(now);
      this.musicSessionGain.gain.setValueAtTime(
        this.musicSessionGain.gain.value,
        now,
      );
      this.musicSessionGain.gain.linearRampToValueAtTime(targetGain, now + 0.25);
    }
  }

  private startLobbyMusic(ctx: AudioContext, targetGain: number): void {
    this.bindVisibilityListener();

    const now = ctx.currentTime;
    const sessionGain = ctx.createGain();
    sessionGain.gain.setValueAtTime(0.0001, now);
    sessionGain.gain.linearRampToValueAtTime(targetGain, now + 0.55);

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-14, now);
    compressor.knee.setValueAtTime(14, now);
    compressor.ratio.setValueAtTime(4.0, now);
    compressor.attack.setValueAtTime(0.008, now);
    compressor.release.setValueAtTime(0.16, now);

    const dryBus = ctx.createGain();
    dryBus.gain.setValueAtTime(0.92, now);

    // Analog-style grit & punch drive bus for Reese bass, braaams, and lead
    const driveBus = ctx.createGain();
    driveBus.gain.setValueAtTime(0.95, now);

    const shaper = ctx.createWaveShaper();
    shaper.curve = makeSaturationCurve(18);
    shaper.oversample = '2x';

    const driveTone = ctx.createBiquadFilter();
    driveTone.type = 'lowpass';
    driveTone.frequency.setValueAtTime(4200, now);

    driveBus.connect(shaper);
    shaper.connect(driveTone);
    driveTone.connect(compressor);

    // Dark stereo dual-delay echo bus (8th & dotted-8th echoes)
    const wetBus = ctx.createGain();
    wetBus.gain.setValueAtTime(0.34, now);

    const delayL = ctx.createDelay(1.0);
    delayL.delayTime.setValueAtTime(STEP_SECONDS * 2, now);
    const delayR = ctx.createDelay(1.0);
    delayR.delayTime.setValueAtTime(STEP_SECONDS * 3, now);

    const echoFilter = ctx.createBiquadFilter();
    echoFilter.type = 'lowpass';
    echoFilter.frequency.setValueAtTime(2400, now);

    const fbL = ctx.createGain();
    fbL.gain.setValueAtTime(0.3, now);
    const fbR = ctx.createGain();
    fbR.gain.setValueAtTime(0.3, now);

    const merger = ctx.createChannelMerger(2);

    wetBus.connect(echoFilter);
    echoFilter.connect(delayL);
    echoFilter.connect(delayR);
    delayL.connect(fbR);
    fbR.connect(delayR);
    delayR.connect(fbL);
    fbL.connect(delayL);

    delayL.connect(merger, 0, 0);
    delayR.connect(merger, 0, 1);
    merger.connect(compressor);
    dryBus.connect(compressor);
    compressor.connect(sessionGain);
    sessionGain.connect(ctx.destination);

    this.musicSessionGain = sessionGain;
    this.musicDryBus = dryBus;
    this.musicDriveBus = driveBus;
    this.musicWetBus = wetBus;
    this.musicPlaying = true;
    this.musicStep = 0;
    this.nextNoteTime = now + 0.05;

    this.scheduleAhead();
    this.musicTimerId = window.setInterval(() => this.scheduleAhead(), 40);
  }

  private stopLobbyMusic(): void {
    if (this.musicTimerId !== null) {
      window.clearInterval(this.musicTimerId);
      this.musicTimerId = null;
    }
    this.musicPlaying = false;

    const sessionGain = this.musicSessionGain;
    const ctx = this.ctx;
    this.musicSessionGain = null;
    this.musicDryBus = null;
    this.musicDriveBus = null;
    this.musicWetBus = null;

    if (sessionGain && ctx) {
      const now = ctx.currentTime;
      sessionGain.gain.cancelScheduledValues(now);
      sessionGain.gain.setValueAtTime(Math.max(0.0001, sessionGain.gain.value), now);
      sessionGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
      window.setTimeout(() => {
        try {
          sessionGain.disconnect();
        } catch {
          // Ignore already-disconnected nodes
        }
      }, 500);
    }
  }

  private scheduleAhead(): void {
    if (!this.musicPlaying || !this.ctx || !this.musicDryBus || !this.musicWetBus) {
      return;
    }
    if (this.ctx.state !== 'running') return;

    const lookAhead = 0.16;
    if (this.nextNoteTime < this.ctx.currentTime - 0.3) {
      this.nextNoteTime = this.ctx.currentTime + 0.04;
    }

    while (this.nextNoteTime < this.ctx.currentTime + lookAhead) {
      this.scheduleStep(this.musicStep, this.nextNoteTime);
      this.nextNoteTime += STEP_SECONDS;
      this.musicStep = (this.musicStep + 1) % (LOBBY_THEME_BARS.length * 16);
    }
  }

  private scheduleStep(globalStep: number, time: number): void {
    const barIdx = Math.floor(globalStep / 16);
    const stepInBar = globalStep % 16;
    const bar = LOBBY_THEME_BARS[barIdx];
    const isSectionB = barIdx >= 8;

    // 1. Dark atmospheric pad & epic war-horn BRAAAM impact
    if (stepInBar === 0) {
      this.triggerPadChord(bar.padMidi, time, STEP_SECONDS * 16.0);
      if (bar.braaam) {
        this.triggerWarHornBraaam(bar.padMidi[0] - 12, time);
      }
    }

    // 2. Driving cyber-Reese bassline
    const bassMidi = bar.bassPattern[stepInBar];
    if (bassMidi > 0) {
      const bassDur = isSectionB ? STEP_SECONDS * 0.95 : STEP_SECONDS * 1.45;
      this.triggerReeseBass(bassMidi, time, bassDur);
    }

    // 3. Sharp dark synth arpeggio (8ths in A, 16ths in B)
    if (isSectionB || stepInBar % 2 === 0) {
      const arpIdx = ARP_PATTERN[(isSectionB ? stepInBar : stepInBar / 2) % ARP_PATTERN.length];
      const arpMidi = bar.arpMidi[arpIdx % bar.arpMidi.length];
      this.triggerArpPluck(arpMidi, time, isSectionB ? 0.13 : 0.095);
    }

    // 4. Aggressive lead theme melody
    for (const note of bar.melody) {
      if (note.step === stepInBar) {
        this.triggerLeadNote(
          note.midi,
          time,
          note.durationSteps * STEP_SECONDS,
          note.velocity ?? 0.95,
        );
      }
    }

    // 5. Heavy industrial drums (kick, gated snare, tactical hats + fills)
    const isKickStep = isSectionB
      ? stepInBar === 0 || stepInBar === 2 || stepInBar === 6 || stepInBar === 8 || stepInBar === 10
      : stepInBar === 0 || stepInBar === 6 || stepInBar === 8;
    if (isKickStep) {
      this.triggerHeavyKick(time, stepInBar === 0 ? 0.56 : 0.42);
    }

    const isSnareStep =
      stepInBar === 4 ||
      stepInBar === 12 ||
      (bar.snareFill && (stepInBar === 14 || stepInBar === 15));
    if (isSnareStep) {
      const snareLevel = stepInBar > 12 ? 0.22 : 0.34;
      this.triggerGatedSnare(time, snareLevel);
    }

    if (isSectionB || stepInBar % 2 === 0) {
      const hatAccent = stepInBar % 4 === 2 ? 0.075 : 0.04;
      this.triggerTacticalHat(time, hatAccent);
    }
  }

  private triggerPadChord(midiNotes: number[], time: number, dur: number): void {
    const ctx = this.ctx;
    const dry = this.musicDryBus;
    const wet = this.musicWetBus;
    if (!ctx || !dry || !wet) return;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, time);
    filter.frequency.linearRampToValueAtTime(1180, time + dur * 0.45);
    filter.frequency.linearRampToValueAtTime(500, time + dur);
    filter.Q.setValueAtTime(1.6, time);

    const chordGain = ctx.createGain();
    chordGain.gain.setValueAtTime(0.0001, time);
    chordGain.gain.linearRampToValueAtTime(0.14, time + 0.22);
    chordGain.gain.setValueAtTime(0.12, time + Math.max(0.25, dur - 0.35));
    chordGain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    filter.connect(chordGain);
    chordGain.connect(dry);
    chordGain.connect(wet);

    midiNotes.forEach((midi) => {
      const freq = midiToFreq(midi);
      [-8, 8].forEach((detuneCents) => {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, time);
        osc.detune.setValueAtTime(detuneCents, time);
        osc.connect(filter);
        osc.start(time);
        osc.stop(time + dur + 0.04);
      });
    });
  }

  private triggerWarHornBraaam(rootMidi: number, time: number): void {
    const ctx = this.ctx;
    const drive = this.musicDriveBus;
    const wet = this.musicWetBus;
    if (!ctx || !drive || !wet) return;

    const dur = STEP_SECONDS * 7.5;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(140, time);
    filter.frequency.exponentialRampToValueAtTime(980, time + 0.16);
    filter.frequency.exponentialRampToValueAtTime(220, time + dur);
    filter.Q.setValueAtTime(2.6, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.32, time + 0.07);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    filter.connect(gain);
    gain.connect(drive);
    gain.connect(wet);

    [rootMidi, rootMidi + 7, rootMidi + 12].forEach((midi) => {
      const freq = midiToFreq(midi);
      [-10, 0, 10].forEach((detune) => {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, time);
        osc.detune.setValueAtTime(detune, time);
        osc.connect(filter);
        osc.start(time);
        osc.stop(time + dur + 0.05);
      });
    });
  }

  private triggerReeseBass(midi: number, time: number, dur: number): void {
    const ctx = this.ctx;
    const dry = this.musicDryBus;
    const drive = this.musicDriveBus;
    if (!ctx || !dry || !drive) return;

    const freq = midiToFreq(midi);
    const subOsc = ctx.createOscillator();
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    subOsc.type = 'sine';
    oscA.type = 'sawtooth';
    oscB.type = 'sawtooth';
    subOsc.frequency.setValueAtTime(freq, time);
    oscA.frequency.setValueAtTime(freq * 2, time);
    oscB.frequency.setValueAtTime(freq * 2, time);
    oscA.detune.setValueAtTime(-11, time);
    oscB.detune.setValueAtTime(11, time);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(920, time);
    filter.frequency.exponentialRampToValueAtTime(210, time + dur);
    filter.Q.setValueAtTime(2.2, time);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.0001, time);
    subGain.gain.linearRampToValueAtTime(0.36, time + 0.012);
    subGain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    const gritGain = ctx.createGain();
    gritGain.gain.setValueAtTime(0.0001, time);
    gritGain.gain.linearRampToValueAtTime(0.22, time + 0.01);
    gritGain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    subOsc.connect(subGain);
    subGain.connect(dry);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(gritGain);
    gritGain.connect(drive);

    subOsc.start(time);
    oscA.start(time);
    oscB.start(time);
    subOsc.stop(time + dur + 0.03);
    oscA.stop(time + dur + 0.03);
    oscB.stop(time + dur + 0.03);
  }

  private triggerArpPluck(midi: number, time: number, level: number): void {
    const ctx = this.ctx;
    const dry = this.musicDryBus;
    const wet = this.musicWetBus;
    if (!ctx || !dry || !wet) return;

    const freq = midiToFreq(midi);
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, time);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3400, time);
    filter.frequency.exponentialRampToValueAtTime(520, time + 0.14);
    filter.Q.setValueAtTime(2.8, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(level, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.17);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dry);
    gain.connect(wet);

    osc.start(time);
    osc.stop(time + 0.19);
  }

  private triggerLeadNote(
    midi: number,
    time: number,
    dur: number,
    velocity: number,
  ): void {
    const ctx = this.ctx;
    const drive = this.musicDriveBus;
    const wet = this.musicWetBus;
    if (!ctx || !drive || !wet) return;

    const freq = midiToFreq(midi);
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'square';
    // Quick aggressive pitch-scoop attack
    osc1.frequency.setValueAtTime(freq * 0.96, time);
    osc1.frequency.exponentialRampToValueAtTime(freq, time + 0.028);
    osc2.frequency.setValueAtTime(freq * 0.96, time);
    osc2.frequency.exponentialRampToValueAtTime(freq, time + 0.028);
    osc1.detune.setValueAtTime(-7, time);
    osc2.detune.setValueAtTime(7, time);

    if (dur >= STEP_SECONDS * 3.5) {
      const vib = ctx.createOscillator();
      const vibGain = ctx.createGain();
      vib.frequency.setValueAtTime(6.0, time);
      vibGain.gain.setValueAtTime(0, time);
      vibGain.gain.linearRampToValueAtTime(8, time + 0.16);
      vib.connect(vibGain);
      vibGain.connect(osc1.detune);
      vibGain.connect(osc2.detune);
      vib.start(time);
      vib.stop(time + dur + 0.06);
    }

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, time);
    filter.frequency.linearRampToValueAtTime(3600, time + 0.045);
    filter.frequency.exponentialRampToValueAtTime(1250, time + dur + 0.06);
    filter.Q.setValueAtTime(2.6, time);

    const peak = 0.2 * velocity;
    const release = Math.min(0.18, dur * 0.3);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.022);
    gain.gain.setValueAtTime(peak * 0.85, time + Math.max(0.03, dur - release));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.04);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(drive);
    gain.connect(wet);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + dur + 0.08);
    osc2.stop(time + dur + 0.08);
  }

  private triggerHeavyKick(time: number, level: number): void {
    const ctx = this.ctx;
    const dry = this.musicDryBus;
    if (!ctx || !dry) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(142, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.075);
    osc.frequency.exponentialRampToValueAtTime(32, time + 0.2);

    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.23);

    osc.connect(gain);
    gain.connect(dry);
    osc.start(time);
    osc.stop(time + 0.25);
  }

  private triggerGatedSnare(time: number, level: number): void {
    const ctx = this.ctx;
    const dry = this.musicDryBus;
    const wet = this.musicWetBus;
    if (!ctx || !dry || !wet) return;

    // Punchy body thump
    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(215, time);
    body.frequency.exponentialRampToValueAtTime(110, time + 0.09);
    bodyGain.gain.setValueAtTime(level * 0.75, time);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.12);
    body.connect(bodyGain);
    bodyGain.connect(dry);
    body.start(time);
    body.stop(time + 0.14);

    // Gated noise crack
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2400, time);
      filter.Q.setValueAtTime(0.9, time);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(level, time);
      nGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(dry);
      nGain.connect(wet);
      noise.start(time);
      noise.stop(time + 0.16);
    }
  }

  private triggerTacticalHat(time: number, level: number): void {
    const ctx = this.ctx;
    const dry = this.musicDryBus;
    if (!ctx || !dry || !this.noiseBuffer) return;

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(6500, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dry);
    noise.start(time);
    noise.stop(time + 0.055);
  }

  public playLaserShot(overcharged: boolean = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = overcharged ? 'sawtooth' : this.shipProfile.laserType;
    const baseFreq = this.shipProfile.laserFreqBase;
    const startFreq = overcharged ? baseFreq * 1.18 : baseFreq;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(85, baseFreq * 0.17),
      now + 0.095,
    );

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playShipAbility(freqOverride?: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const base = freqOverride || this.shipProfile.abilityFreq;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(base * 0.75, now);
    osc1.frequency.exponentialRampToValueAtTime(base * 1.65, now + 0.34);

    osc2.frequency.setValueAtTime(base * 1.12, now);
    osc2.frequency.exponentialRampToValueAtTime(base * 2.1, now + 0.34);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.4);
    osc2.stop(now + 0.4);
  }

  public playSonarPing(pitch: number = 780): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.18, now + 0.09);

    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playTorpedoLaunch(count: number = 1): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    // Low sub-impulse + filtered cavitation noise whoosh
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(520 + count * 40, now + 0.26);

    oscGain.gain.setValueAtTime(0.14, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.29);

    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(500, now);
      filter.frequency.exponentialRampToValueAtTime(1600, now + 0.25);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.12, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.27);
    }
  }

  public playBarrelRoll(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(540, now + 0.16);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.34);

    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  public playThrusterIgnite(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 1. Turbine spool-up whine (220Hz -> 1320Hz -> 680Hz)
    const turbineOsc = ctx.createOscillator();
    const turbineGain = ctx.createGain();
    turbineOsc.type = 'sawtooth';
    turbineOsc.frequency.setValueAtTime(220, now);
    turbineOsc.frequency.exponentialRampToValueAtTime(1320, now + 0.45);
    turbineOsc.frequency.exponentialRampToValueAtTime(980, now + 1.9);
    turbineOsc.frequency.exponentialRampToValueAtTime(310, now + 2.65);

    const turbineFilter = ctx.createBiquadFilter();
    turbineFilter.type = 'bandpass';
    turbineFilter.frequency.setValueAtTime(900, now);
    turbineFilter.Q.setValueAtTime(3.5, now);

    turbineGain.gain.setValueAtTime(0.001, now);
    turbineGain.gain.linearRampToValueAtTime(0.055, now + 0.28);
    turbineGain.gain.setValueAtTime(0.04, now + 1.8);
    turbineGain.gain.exponentialRampToValueAtTime(0.0008, now + 2.7);

    turbineOsc.connect(turbineFilter);
    turbineFilter.connect(turbineGain);
    turbineGain.connect(ctx.destination);
    turbineOsc.start(now);
    turbineOsc.stop(now + 2.72);

    // 2. Deep sub-bass combustion thump & rumble
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(115, now);
    subOsc.frequency.exponentialRampToValueAtTime(54, now + 0.18);
    subOsc.frequency.linearRampToValueAtTime(68, now + 1.6);
    subOsc.frequency.exponentialRampToValueAtTime(36, now + 2.65);

    subGain.gain.setValueAtTime(0.24, now);
    subGain.gain.setValueAtTime(0.18, now + 1.75);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 2.68);

    subOsc.connect(subGain);
    subGain.connect(ctx.destination);
    subOsc.start(now);
    subOsc.stop(now + 2.7);

    // 3. Turbulent jet afterburner roar (filtered white noise)
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(380, now);
      filter.frequency.exponentialRampToValueAtTime(1850, now + 0.25);
      filter.frequency.setValueAtTime(1450, now + 1.85);
      filter.frequency.exponentialRampToValueAtTime(260, now + 2.68);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.01, now);
      nGain.gain.linearRampToValueAtTime(0.24, now + 0.14);
      nGain.gain.setValueAtTime(0.2, now + 1.85);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 2.7);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 2.72);
    }
  }

  public playImpact(heavy: boolean = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const duration = heavy ? 0.42 : 0.18;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = heavy ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(heavy ? 130 : 210, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + duration);

    gain.gain.setValueAtTime(heavy ? 0.26 : 0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);

    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(heavy ? 900 : 1200, now);
      filter.frequency.exponentialRampToValueAtTime(120, now + duration);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(heavy ? 0.22 : 0.1, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + duration + 0.02);
    }
  }

  public playBossTelegraph(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.linearRampToValueAtTime(420, now + 0.35);
    osc.frequency.linearRampToValueAtTime(280, now + 0.65);

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.7);
  }

  public playStageClearFanfare(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, idx) => {
      const now = ctx.currentTime + idx * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.46);
    });
  }

  public playPickupChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, now);
    osc.frequency.setValueAtTime(880, now + 0.07);

    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  public playAppendageBreak(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 1. Resonant structural snap (dual detuned sawtooth sweep)
    [320, 480].forEach((startFreq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(startFreq, now + i * 0.04);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.48);

      gain.gain.setValueAtTime(0.2, now + i * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.04);
      osc.stop(now + 0.52);
    });

    // 2. High-frequency crystalline/chitin shatter burst
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(180, now + 0.45);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.24, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.48);
    }
  }

  public playTacticalSonarPulse(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 1. Primary bathypelagic acoustic ping + harmonic echo return
    const pings = [
      { delay: 0, freqStart: 520, freqEnd: 1040, dur: 0.38, vol: 0.16 },
      { delay: 0.22, freqStart: 1040, freqEnd: 1380, dur: 0.45, vol: 0.11 },
    ];

    pings.forEach(({ delay, freqStart, freqEnd, dur, vol }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freqStart, now + delay);
      osc.frequency.exponentialRampToValueAtTime(freqEnd, now + delay + dur);

      gain.gain.setValueAtTime(vol, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.02);
    });
  }

  public playPressureGroan(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const subOsc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.exponentialRampToValueAtTime(54, now + 0.34);

    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(64, now);
    subOsc.frequency.exponentialRampToValueAtTime(38, now + 0.34);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(280, now);
    filter.frequency.exponentialRampToValueAtTime(110, now + 0.34);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    osc.connect(filter);
    subOsc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    subOsc.start(now);
    osc.stop(now + 0.37);
    subOsc.stop(now + 0.37);
  }
}

export const soundEngine = new AbyssalAudioEngine();
