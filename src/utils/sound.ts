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
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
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
    }
  }

  public playScrub() {
    this.playTone(540, 0.08, 'sine', 0.1, 0, 720);
  }

  public playError() {
    this.playTone(170, 0.16, 'sawtooth', 0.09, 0, 115);
  }

  public playPowerUp() {
    this.playTone(523.25, 0.12, 'triangle', 0.13, 0);
    this.playTone(659.25, 0.12, 'triangle', 0.13, 0.07);
    this.playTone(783.99, 0.22, 'sine', 0.14, 0.14);
  }

  public playFreeze() {
    this.playTone(980, 0.18, 'sine', 0.1, 0, 420);
    this.playTone(1240, 0.22, 'triangle', 0.08, 0.06, 610);
  }

  public playIncomingAttack() {
    this.playTone(260, 0.14, 'sawtooth', 0.11, 0, 140);
    this.playTone(200, 0.2, 'sawtooth', 0.1, 0.1, 110);
  }

  public playShieldBlock() {
    this.playTone(660, 0.12, 'sine', 0.13, 0);
    this.playTone(990, 0.2, 'triangle', 0.14, 0.06);
  }

  public playSkillSuccess() {
    this.playTone(587.33, 0.1, 'sine', 0.14, 0);
    this.playTone(880, 0.22, 'triangle', 0.16, 0.08);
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
