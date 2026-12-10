import { PowerUpId } from '../types/game';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  constructor() {
    try {
      const saved = localStorage.getItem('bingo75_muted');
      if (saved === 'true') this.muted = true;
    } catch {
      // ignore storage errors
    }
  }

  private getContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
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
    return this.muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume: number = 0.14,
    delay: number = 0,
    slideTo?: number
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playFilteredNoise(
    duration: number,
    filterType: BiquadFilterType,
    startFreq: number,
    endFreq: number,
    volume: number = 0.08,
    delay: number = 0
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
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
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  public playBallDrop(isCursed: boolean = false) {
    if (isCursed) {
      this.playTone(220, 0.18, 'sawtooth', 0.1, 0, 145);
      this.playTone(310, 0.15, 'triangle', 0.1, 0.07, 190);
    } else {
      this.playTone(320, 0.12, 'triangle', 0.08, 0, 520);
    }
  }

  public playDaub(combo: number = 1, isPerfect: boolean = false) {
    const base = 440 + Math.min(combo, 8) * 35;
    this.playTone(base, 0.13, 'sine', 0.15);
    if (isPerfect) {
      this.playTone(base * 1.5, 0.18, 'triangle', 0.12, 0.04);
      this.playTone(base * 2, 0.14, 'sine', 0.07, 0.07);
    }
  }

  public playScrub() {
    this.playTone(540, 0.08, 'sine', 0.1, 0, 720);
  }

  public playError() {
    this.playTone(170, 0.16, 'sawtooth', 0.09, 0, 115);
  }

  public playGrimoireEquip() {
    this.playTone(392, 0.08, 'triangle', 0.09, 0, 523.25);
    this.playTone(784, 0.12, 'sine', 0.07, 0.04);
  }

  public playPowerUp() {
    this.playTone(523.25, 0.12, 'triangle', 0.13, 0);
    this.playTone(659.25, 0.12, 'triangle', 0.13, 0.07);
    this.playTone(783.99, 0.22, 'sine', 0.14, 0.14);
  }

  public playSpellCast(spellId: PowerUpId) {
    switch (spellId) {
      case 'wild':
        // Sello Real: Royal golden triad + crystalline seal shimmer
        this.playTone(587.33, 0.14, 'triangle', 0.14, 0);
        this.playTone(880, 0.16, 'triangle', 0.13, 0.05);
        this.playTone(1174.66, 0.28, 'sine', 0.14, 0.1);
        this.playTone(1760, 0.22, 'sine', 0.07, 0.14);
        break;
      case 'scan':
        // Ojo de Oráculo: Mystical rising sonar sweep + chime
        this.playTone(440, 0.26, 'sine', 0.12, 0, 1320);
        this.playTone(660, 0.24, 'triangle', 0.09, 0.04, 1560);
        this.playTone(1318.5, 0.25, 'sine', 0.1, 0.14);
        this.playFilteredNoise(0.22, 'bandpass', 900, 2600, 0.05, 0);
        break;
      case 'magnet':
        // Imán Rúnico: Arcane pull whoosh + dual metallic rune snaps
        this.playTone(190, 0.22, 'sawtooth', 0.09, 0, 760);
        this.playTone(380, 0.22, 'triangle', 0.11, 0.02, 920);
        this.playTone(880, 0.11, 'sine', 0.14, 0.16);
        this.playTone(1046.5, 0.16, 'triangle', 0.14, 0.22);
        break;
      case 'double':
        // Furia ×2: War horn surge + blazing ascending fifths
        this.playTone(164.81, 0.22, 'sawtooth', 0.11, 0, 246.94);
        this.playTone(440, 0.14, 'triangle', 0.13, 0.05);
        this.playTone(659.25, 0.16, 'triangle', 0.14, 0.11);
        this.playTone(880, 0.28, 'sine', 0.15, 0.17);
        this.playFilteredNoise(0.25, 'highpass', 700, 2200, 0.06, 0.04);
        break;
      case 'freeze':
        // Ventisca Rúnica: Icy wind gust + crystalline frost shatter
        this.playFilteredNoise(0.35, 'bandpass', 2400, 750, 0.09, 0);
        this.playTone(1480, 0.18, 'sine', 0.11, 0, 520);
        this.playTone(1960, 0.22, 'triangle', 0.09, 0.05, 780);
        this.playTone(2349.3, 0.18, 'sine', 0.07, 0.11, 1240);
        break;
      case 'ink':
        // Brea Maldita: Dark hex rumble + eerie descending tritone + splash
        this.playFilteredNoise(0.24, 'lowpass', 1200, 260, 0.11, 0);
        this.playTone(245, 0.22, 'sawtooth', 0.12, 0, 96);
        this.playTone(185, 0.24, 'triangle', 0.11, 0.07, 118);
        break;
      case 'shield':
        // Égida de Hierro: Forged steel clang + consecrated ward harmonic
        this.playTone(330, 0.18, 'triangle', 0.14, 0, 315);
        this.playTone(660, 0.22, 'sine', 0.14, 0.03);
        this.playTone(987.77, 0.28, 'triangle', 0.12, 0.08);
        this.playTone(1318.5, 0.25, 'sine', 0.08, 0.12);
        break;
      case 'overdrive':
        // Golpe de Asedio: Deep siege impact + heroic arpeggio burst
        this.playTone(125, 0.22, 'sawtooth', 0.14, 0, 52);
        this.playFilteredNoise(0.22, 'lowpass', 950, 180, 0.12, 0);
        this.playTone(440, 0.11, 'triangle', 0.12, 0.05);
        this.playTone(554.37, 0.11, 'triangle', 0.13, 0.1);
        this.playTone(659.25, 0.13, 'triangle', 0.14, 0.15);
        this.playTone(880, 0.26, 'sine', 0.15, 0.2);
        break;
      default:
        this.playPowerUp();
    }
  }

  public playFreeze() {
    this.playSpellCast('freeze');
  }

  public playIncomingAttack() {
    this.playFilteredNoise(0.22, 'lowpass', 900, 220, 0.09, 0);
    this.playTone(260, 0.14, 'sawtooth', 0.11, 0, 140);
    this.playTone(200, 0.2, 'sawtooth', 0.1, 0.1, 110);
  }

  public playShieldBlock() {
    this.playSpellCast('shield');
  }

  public playSkillSuccess() {
    this.playTone(587.33, 0.1, 'sine', 0.14, 0);
    this.playTone(880, 0.22, 'triangle', 0.16, 0.08);
    this.playTone(1174.66, 0.18, 'sine', 0.09, 0.14);
  }

  public playBingo() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.24, 'triangle', 0.16, idx * 0.07);
    });
  }

  public playVictory() {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((n, idx) => {
      this.playTone(n, 0.36, 'triangle', 0.14, idx * 0.08);
    });
  }

  public playDefeat() {
    this.playTone(392, 0.22, 'triangle', 0.12, 0);
    this.playTone(349.23, 0.22, 'triangle', 0.12, 0.14);
    this.playTone(293.66, 0.35, 'sine', 0.12, 0.28);
  }
}

export const soundEngine = new SoundEngine();
