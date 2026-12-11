import { PowerUpId } from '../types/game';
import { worldForId } from './worldsModel';
import type { WorldMusic } from './worldsModel';

const PENTATONIC_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

export type MusicIntensity = 'lobby' | 'battle' | 'tension';

const DORIAN_LUTE_NOTES = [293.66, 349.23, 440.0, 523.25, 587.33, 440.0, 392.0, 349.23];
const TENSION_LUTE_NOTES = [293.66, 440.0, 523.25, 587.33, 659.25, 587.33, 523.25, 440.0];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterInput: AudioNode | null = null;
  private musicBus: GainNode | null = null;
  private muted: boolean = false;
  private musicEnabled: boolean = true;
  private musicIntensity: MusicIntensity = 'lobby';
  private musicTimer: ReturnType<typeof setTimeout> | null = null;
  private musicStep: number = 0;
  private worldMusicId: string | undefined;
  private worldMusic: WorldMusic | undefined;

  constructor() {
    try {
      const saved = localStorage.getItem('bingo75_muted');
      if (saved === 'true') this.muted = true;
      const savedMusic = localStorage.getItem('bingo75_music');
      if (savedMusic === 'false') this.musicEnabled = false;
    } catch {
      // ignore storage errors
    }
  }

  private createRawContext(): AudioContext | null {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (!this.ctx) return null;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.masterInput) {
      const masterGain = this.ctx.createGain();
      masterGain.gain.value = 0.58;

      const warmthFilter = this.ctx.createBiquadFilter();
      warmthFilter.type = 'lowpass';
      warmthFilter.frequency.value = 2450;
      warmthFilter.Q.value = 0.65;

      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -20;
      compressor.knee.value = 24;
      compressor.ratio.value = 6;
      compressor.attack.value = 0.008;
      compressor.release.value = 0.22;

      masterGain.connect(warmthFilter);
      warmthFilter.connect(compressor);
      compressor.connect(this.ctx.destination);
      this.masterInput = masterGain;

      // Dedicated ultra-warm low-passed ambient music bus
      const mGain = this.ctx.createGain();
      mGain.gain.value = this.musicEnabled && !this.muted ? 0.34 : 0.0001;
      const mFilter = this.ctx.createBiquadFilter();
      mFilter.type = 'lowpass';
      mFilter.frequency.value = 1180;
      mFilter.Q.value = 0.55;
      mGain.connect(mFilter);
      mFilter.connect(compressor);
      this.musicBus = mGain;
    }
    return this.ctx;
  }

  private ensureAudioGraph(): { ctx: AudioContext; bus: AudioNode } | null {
    if (this.muted) return null;
    const ctx = this.createRawContext();
    if (!ctx || !this.masterInput) return null;
    return { ctx, bus: this.masterInput };
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      localStorage.setItem('bingo75_muted', String(this.muted));
    } catch {
      // ignore
    }
    this.syncMusicBusGain();
    return this.muted;
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public toggleMusic(): boolean {
    this.musicEnabled = !this.musicEnabled;
    try {
      localStorage.setItem('bingo75_music', String(this.musicEnabled));
    } catch {
      // ignore
    }
    if (this.musicEnabled) {
      this.startAmbientMusic();
    } else {
      this.stopAmbientMusic();
    }
    this.syncMusicBusGain();
    return this.musicEnabled;
  }

  private syncMusicBusGain() {
    if (!this.ctx || !this.musicBus) return;
    const target = this.musicEnabled && !this.muted ? 0.34 : 0.0001;
    this.musicBus.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
  }

  // Only selects musical parameters; the existing audio bus and timer remain in charge.
  public setWorldMusic(id?: string) {
    const world = worldForId(id);
    if (world?.id === this.worldMusicId) return;
    this.worldMusicId = world?.id;
    this.worldMusic = world?.music;
    this.musicStep = 0;
  }

  public setMusicIntensity(intensity: MusicIntensity) {
    this.musicIntensity = intensity;
  }

  public startAmbientMusic() {
    if (!this.musicEnabled || this.musicTimer) return;
    const ctx = this.createRawContext();
    if (!ctx) return;
    this.syncMusicBusGain();

    const scheduleNext = () => {
      this.musicTimer = null;
      if (!this.musicEnabled) return;

      if (!this.muted && this.ctx && this.musicBus) {
        const now = this.ctx.currentTime;
        const notes = this.worldMusic
          ? (this.musicIntensity === 'tension' ? this.worldMusic.tension : this.worldMusic.notes)
          : (this.musicIntensity === 'tension' ? TENSION_LUTE_NOTES : DORIAN_LUTE_NOTES);
        const note = notes[this.musicStep % notes.length];

        // Gentle plucked medieval lute/harp voice
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = this.worldMusic?.voice ?? 'triangle';
        osc.frequency.setValueAtTime(note, now);
        const noteVol = this.musicIntensity === 'tension' ? 0.055 : 0.045;
        const noteDur = this.musicIntensity === 'lobby' ? 0.72 : 0.48;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(noteVol, now + 0.028);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + noteDur);
        osc.connect(gain);
        gain.connect(this.musicBus);
        osc.start(now);
        osc.stop(now + noteDur + 0.04);

        // Warm low drone root/fifth on downbeats
        if (this.musicStep % 4 === 0) {
          const bassFreq = this.worldMusic
            ? this.worldMusic.bass[this.musicStep % 8 === 0 ? 0 : 1]
            : this.musicIntensity === 'tension' && this.musicStep % 8 === 4
              ? 164.81 // E3
              : this.musicStep % 8 === 0
              ? 146.83 // D3
              : 110.0; // A2
          const bassOsc = this.ctx.createOscillator();
          const bassGain = this.ctx.createGain();
          bassOsc.type = 'sine';
          bassOsc.frequency.setValueAtTime(bassFreq, now);
          bassGain.gain.setValueAtTime(0.0001, now);
          bassGain.gain.linearRampToValueAtTime(0.045, now + 0.08);
          bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.3);
          bassOsc.connect(bassGain);
          bassGain.connect(this.musicBus);
          bassOsc.start(now);
          bassOsc.stop(now + 1.35);
        }

        // Subtle shimmer fifth in high-tension phase
        if (this.musicIntensity === 'tension' && this.musicStep % 2 === 1) {
          const shimmer = this.ctx.createOscillator();
          const sGain = this.ctx.createGain();
          shimmer.type = 'sine';
          shimmer.frequency.setValueAtTime(note * 1.5, now + 0.04);
          sGain.gain.setValueAtTime(0.0001, now + 0.04);
          sGain.gain.linearRampToValueAtTime(0.022, now + 0.08);
          sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
          shimmer.connect(sGain);
          sGain.connect(this.musicBus);
          shimmer.start(now + 0.04);
          shimmer.stop(now + 0.36);
        }

        this.musicStep += 1;
      }

      const stepMs =
        this.musicIntensity === 'tension'
          ? 390
          : this.musicIntensity === 'battle'
          ? 560
          : 880;
      this.musicTimer = setTimeout(scheduleNext, Math.round(stepMs * (this.worldMusic?.tempo ?? 1)));
    };

    scheduleNext();
  }

  public stopAmbientMusic() {
    if (this.musicTimer) {
      clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playWarmVoice(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume: number = 0.11,
    delay: number = 0,
    slideTo?: number,
    attackSec: number = 0.025
  ) {
    const graph = this.ensureAudioGraph();
    if (!graph) return;
    const { ctx, bus } = graph;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(45, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + attackSec);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  private playSoftTexture(
    duration: number,
    filterType: BiquadFilterType,
    startFreq: number,
    endFreq: number,
    volume: number = 0.045,
    delay: number = 0
  ) {
    const graph = this.ensureAudioGraph();
    if (!graph) return;
    const { ctx, bus } = graph;

    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(startFreq, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, endFreq), now + duration);
    filter.Q.value = 0.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    src.start(now);
    src.stop(now + duration + 0.03);
  }

  public playBallDrop(isCursed: boolean = false) {
    if (isCursed) {
      // Muted mystic low bell for cursed orb (gentle, never shrill)
      this.playWarmVoice(220, 0.24, 'triangle', 0.08, 0, 174.61, 0.03);
      this.playWarmVoice(329.63, 0.22, 'sine', 0.06, 0.05, 261.63, 0.03);
    } else {
      // Soft wooden marimba pluck
      this.playWarmVoice(329.63, 0.14, 'sine', 0.065, 0, 440, 0.018);
      this.playWarmVoice(164.81, 0.12, 'sine', 0.045, 0, undefined, 0.015);
    }
  }

  public playDaub(combo: number = 1, isPerfect: boolean = false) {
    const idx = Math.min(Math.max(0, combo - 1), PENTATONIC_SCALE.length - 1);
    const note = PENTATONIC_SCALE[idx];
    // Warm felt-mallet body + soft harmonic
    this.playWarmVoice(note * 0.5, 0.14, 'sine', 0.08, 0, undefined, 0.015);
    this.playWarmVoice(note, 0.18, 'triangle', 0.11, 0.01, undefined, 0.02);
    if (isPerfect) {
      this.playWarmVoice(note * 1.5, 0.24, 'sine', 0.085, 0.045, undefined, 0.025);
    }
  }

  public playScrub() {
    this.playWarmVoice(440, 0.1, 'sine', 0.07, 0, 587.33, 0.015);
  }

  public playError() {
    // Soft muted wooden knock — never an irritating buzzer
    this.playWarmVoice(185, 0.16, 'sine', 0.09, 0, 138, 0.02);
    this.playWarmVoice(146.83, 0.18, 'triangle', 0.055, 0.03, 110, 0.02);
  }

  public playGrimoireEquip() {
    this.playWarmVoice(392, 0.12, 'sine', 0.08, 0, undefined, 0.02);
    this.playWarmVoice(587.33, 0.16, 'triangle', 0.075, 0.045, undefined, 0.025);
  }

  public playForge() {
    // Warm forged anvil harmonic ring + triumphant fifth
    this.playWarmVoice(293.66, 0.22, 'triangle', 0.1, 0, undefined, 0.018);
    this.playWarmVoice(587.33, 0.28, 'sine', 0.09, 0.05, undefined, 0.02);
    this.playWarmVoice(880, 0.34, 'sine', 0.075, 0.11, undefined, 0.025);
  }

  public playPowerUp() {
    this.playWarmVoice(523.25, 0.16, 'sine', 0.09, 0, undefined, 0.025);
    this.playWarmVoice(659.25, 0.18, 'triangle', 0.085, 0.06, undefined, 0.025);
    this.playWarmVoice(783.99, 0.28, 'sine', 0.095, 0.12, undefined, 0.03);
  }

  public playSpellCast(spellId: PowerUpId) {
    switch (spellId) {
      case 'wild':
        // Sello Real: Velvety golden harp triad
        this.playWarmVoice(440, 0.22, 'sine', 0.09, 0, undefined, 0.025);
        this.playWarmVoice(659.25, 0.24, 'triangle', 0.09, 0.05, undefined, 0.025);
        this.playWarmVoice(880, 0.34, 'sine', 0.095, 0.1, undefined, 0.03);
        break;
      case 'scan':
        // Ojo de Oráculo: Smooth ethereal bell shimmer
        this.playWarmVoice(392, 0.28, 'sine', 0.085, 0, 783.99, 0.04);
        this.playWarmVoice(783.99, 0.3, 'sine', 0.075, 0.1, undefined, 0.03);
        this.playSoftTexture(0.24, 'bandpass', 650, 1450, 0.03, 0.02);
        break;
      case 'magnet':
        // Imán Rúnico: Smooth rising harmonic pull + soft twin chime
        this.playWarmVoice(220, 0.24, 'triangle', 0.085, 0, 440, 0.035);
        this.playWarmVoice(659.25, 0.16, 'sine', 0.09, 0.15, undefined, 0.02);
        this.playWarmVoice(783.99, 0.22, 'sine', 0.09, 0.21, undefined, 0.025);
        break;
      case 'double':
        // Furia ×2: Warm heroic fifths swell
        this.playWarmVoice(220, 0.26, 'triangle', 0.09, 0, 329.63, 0.035);
        this.playWarmVoice(440, 0.22, 'sine', 0.095, 0.05, undefined, 0.03);
        this.playWarmVoice(659.25, 0.26, 'triangle', 0.09, 0.11, undefined, 0.03);
        this.playWarmVoice(880, 0.34, 'sine', 0.085, 0.17, undefined, 0.035);
        break;
      case 'freeze':
        // Ventisca Rúnica: Silky winter breeze + soft glass chimes (zero harsh highs)
        this.playSoftTexture(0.38, 'bandpass', 1200, 480, 0.045, 0);
        this.playWarmVoice(987.77, 0.24, 'sine', 0.075, 0, 659.25, 0.03);
        this.playWarmVoice(783.99, 0.26, 'triangle', 0.07, 0.07, 523.25, 0.035);
        break;
      case 'ink':
        // Brea Maldita: Deep velvet drop (no harsh sawtooth)
        this.playSoftTexture(0.28, 'lowpass', 720, 220, 0.05, 0);
        this.playWarmVoice(220, 0.24, 'triangle', 0.095, 0, 123.47, 0.03);
        this.playWarmVoice(164.81, 0.26, 'sine', 0.09, 0.06, 98, 0.035);
        break;
      case 'shield':
        // Égida de Hierro: Warm consecrated temple bell
        this.playWarmVoice(329.63, 0.28, 'sine', 0.1, 0, undefined, 0.025);
        this.playWarmVoice(493.88, 0.3, 'triangle', 0.085, 0.04, undefined, 0.03);
        this.playWarmVoice(659.25, 0.36, 'sine', 0.085, 0.08, undefined, 0.035);
        break;
      case 'overdrive':
        // Golpe de Asedio: Warm deep drum thud + uplifting chord
        this.playWarmVoice(146.83, 0.24, 'sine', 0.12, 0, 73.42, 0.02);
        this.playWarmVoice(440, 0.16, 'triangle', 0.085, 0.05, undefined, 0.025);
        this.playWarmVoice(554.37, 0.18, 'sine', 0.085, 0.1, undefined, 0.025);
        this.playWarmVoice(659.25, 0.28, 'sine', 0.095, 0.15, undefined, 0.03);
        break;
      default:
        this.playPowerUp();
    }
  }

  public playFreeze() {
    this.playSpellCast('freeze');
  }

  public playIncomingAttack() {
    this.playSoftTexture(0.22, 'lowpass', 650, 200, 0.045, 0);
    this.playWarmVoice(233.08, 0.2, 'triangle', 0.085, 0, 155.56, 0.03);
    this.playWarmVoice(174.61, 0.22, 'sine', 0.085, 0.08, 130.81, 0.03);
  }

  public playShieldBlock() {
    this.playSpellCast('shield');
  }

  public playSkillSuccess() {
    this.playWarmVoice(587.33, 0.15, 'sine', 0.095, 0, undefined, 0.02);
    this.playWarmVoice(880, 0.26, 'triangle', 0.095, 0.07, undefined, 0.025);
  }

  public playBingo() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playWarmVoice(n, 0.28, idx % 2 === 0 ? 'sine' : 'triangle', 0.1, idx * 0.075, undefined, 0.025);
    });
  }

  public playVictory() {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((n, idx) => {
      this.playWarmVoice(n, 0.42, 'sine', 0.095, idx * 0.085, undefined, 0.03);
    });
  }

  public playDefeat() {
    this.playWarmVoice(392, 0.26, 'sine', 0.09, 0, undefined, 0.03);
    this.playWarmVoice(349.23, 0.26, 'sine', 0.09, 0.14, undefined, 0.03);
    this.playWarmVoice(293.66, 0.4, 'sine', 0.085, 0.28, undefined, 0.035);
  }
}

export const soundEngine = new SoundEngine();
