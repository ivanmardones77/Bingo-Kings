class HapticsEngine {
  private enabled: boolean = true;

  constructor() {
    try {
      const saved = localStorage.getItem('bingo75_haptics');
      if (saved === 'false') this.enabled = false;
    } catch {
      // ignore storage errors
    }
  }

  public isSupported(): boolean {
    return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public toggle(): boolean {
    this.enabled = !this.enabled;
    try {
      localStorage.setItem('bingo75_haptics', String(this.enabled));
    } catch {
      // ignore
    }
    if (this.enabled) {
      this.pulse(12);
    }
    return this.enabled;
  }

  private pulse(pattern: number | number[]): void {
    if (!this.enabled || !this.isSupported()) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    try {
      navigator.vibrate(pattern);
    } catch {
      // ignore unsupported vibration errors
    }
  }

  public daub(isPerfect: boolean = false): void {
    this.pulse(isPerfect ? [10, 18, 14] : 8);
  }

  public scrub(): void {
    this.pulse(7);
  }

  public error(): void {
    this.pulse([16, 26, 16]);
  }

  public spell(): void {
    this.pulse([12, 20, 20]);
  }

  public incomingAttack(): void {
    this.pulse([26, 36, 26]);
  }

  public bingo(): void {
    this.pulse([18, 28, 22, 28, 42]);
  }

  public forge(): void {
    this.pulse([14, 22, 28]);
  }
}

export const haptics = new HapticsEngine();
