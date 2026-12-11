import { useEffect, useState } from 'react';

interface NextBallProgressRingProps {
  calledAt: number;
  intervalMs: number;
  isCursed?: boolean;
  sizePx?: number;
}

export function NextBallProgressRing({
  calledAt,
  intervalMs,
  isCursed = false,
  sizePx = 68,
}: NextBallProgressRingProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!calledAt || intervalMs <= 0) {
      setProgress(0);
      return;
    }
    let rafId = 0;
    const tick = () => {
      const elapsed = Math.max(0, Date.now() - calledAt);
      const ratio = Math.min(1, elapsed / intervalMs);
      setProgress(ratio);
      if (ratio < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [calledAt, intervalMs]);

  const strokeWidth = 3.5;
  const radius = (sizePx - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <svg
      width={sizePx}
      height={sizePx}
      viewBox={`0 0 ${sizePx} ${sizePx}`}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 m-auto -rotate-90"
    >
      <circle
        cx={sizePx / 2}
        cy={sizePx / 2}
        r={radius}
        fill="none"
        stroke="rgba(251, 191, 36, 0.16)"
        strokeWidth={strokeWidth}
      />
      <circle
        cx={sizePx / 2}
        cy={sizePx / 2}
        r={radius}
        fill="none"
        stroke={isCursed ? '#FB7185' : progress > 0.8 ? '#FDE047' : '#F59E0B'}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={dashOffset}
        style={{
          filter: isCursed
            ? 'drop-shadow(0 0 5px rgba(251, 113, 133, 0.7))'
            : 'drop-shadow(0 0 5px rgba(245, 158, 11, 0.65))',
        }}
      />
    </svg>
  );
}

interface NextBallLinearBarProps {
  calledAt: number;
  intervalMs: number;
  isCursed?: boolean;
}

export function NextBallLinearBar({
  calledAt,
  intervalMs,
  isCursed = false,
}: NextBallLinearBarProps) {
  const [ratio, setRatio] = useState(0);

  useEffect(() => {
    if (!calledAt || intervalMs <= 0) {
      setRatio(0);
      return;
    }
    let rafId = 0;
    const tick = () => {
      const elapsed = Math.max(0, Date.now() - calledAt);
      const nextRatio = Math.min(1, elapsed / intervalMs);
      setRatio(nextRatio);
      if (nextRatio < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [calledAt, intervalMs]);

  const secsLeft = Math.max(0, ((1 - ratio) * intervalMs) / 1000);

  return (
    <div className="mt-1 flex items-center gap-1.5 w-full max-w-[165px]">
      <div className="flex-1 h-1.5 rounded-full bg-[#09070B] border border-amber-400/20 overflow-hidden shadow-inner">
        <div
          className={`h-full rounded-full ${
            isCursed
              ? 'bg-gradient-to-r from-rose-400 to-rose-500'
              : 'bg-gradient-to-r from-amber-300 via-amber-400 to-orange-500'
          }`}
          style={{ width: `${Math.round(ratio * 100)}%` }}
        />
      </div>
      <span className="font-mono-tabular text-[10px] font-bold text-stone-300 w-7 text-right shrink-0">
        {secsLeft.toFixed(1)}s
      </span>
    </div>
  );
}
