// A shared wall-clock animation loop for every active countdown.
// This module never updates React state and never drives gameplay.
type Paint = (ratio: number, secondsLeft: number) => void;
type RequestFrame = (callback: () => void) => number;
type CancelFrame = (id: number) => void;

export function ballTiming(calledAt: number, intervalMs: number, now: number) {
  if (!Number.isFinite(calledAt) || calledAt <= 0 || !Number.isFinite(intervalMs) || intervalMs <= 0 || !Number.isFinite(now)) {
    return { ratio: 0, secondsLeft: 0, active: false };
  }
  const ratio = Math.max(0, Math.min(1, (now - calledAt) / intervalMs));
  return { ratio, secondsLeft: (1 - ratio) * intervalMs / 1000, active: ratio < 1 };
}

export function createBallClock(requestFrame: RequestFrame, cancelFrame: CancelFrame, now: () => number) {
  const listeners = new Set<(time: number) => boolean>();
  let pending: number | null = null;

  function schedule() {
    if (pending === null && listeners.size > 0) pending = requestFrame(tick);
  }
  function tick() {
    pending = null;
    const time = now();
    // Snapshot so subscriptions changed by cleanup are never painted twice.
    for (const listener of [...listeners]) {
      if (listeners.has(listener) && !listener(time)) listeners.delete(listener);
    }
    schedule();
  }

  function observe(calledAt: number, intervalMs: number, paint: Paint): () => void {
    const initial = ballTiming(calledAt, intervalMs, now());
    paint(initial.ratio, initial.secondsLeft);
    if (!initial.active) return () => {};
    const listener = (time: number) => {
      const current = ballTiming(calledAt, intervalMs, time);
      paint(current.ratio, current.secondsLeft);
      return current.active;
    };
    listeners.add(listener);
    schedule();
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0 && pending !== null) {
        cancelFrame(pending);
        pending = null;
      }
    };
  }
  return { observe };
}

// Browser globals are resolved only when an observer starts, not on import.
export const ballClock = createBallClock(
  (callback) => requestAnimationFrame(callback),
  (id) => cancelAnimationFrame(id),
  () => Date.now()
);
