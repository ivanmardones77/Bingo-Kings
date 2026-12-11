import { useLayoutEffect, useRef } from 'react';
import { ballClock, ballTiming } from '../utils/ballClock';

interface NextBallProgressRingProps {
  calledAt: number;
  intervalMs: number;
  isCursed?: boolean;
  sizePx?: number;
}

const ringColor = (ratio: number, isCursed: boolean) =>
  isCursed ? '#FB7185' : ratio > 0.8 ? '#FDE047' : '#F6C268';

export function NextBallProgressRing({
  calledAt,
  intervalMs,
  isCursed = false,
  sizePx = 68,
}: NextBallProgressRingProps) {
  const strokeWidth = 3.5;
  const radius = (sizePx - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const ringRef = useRef<SVGCircleElement>(null);
  const initial = ballTiming(calledAt, intervalMs, Date.now());

  useLayoutEffect(() => {
    const ring = ringRef.current;
    if (!ring) return;
    let lastColor = '';
    return ballClock.observe(calledAt, intervalMs, (ratio) => {
      ring.setAttribute('stroke-dashoffset', String(circumference * (1 - ratio)));
      const color = ringColor(ratio, isCursed);
      if (color !== lastColor) {
        ring.setAttribute('stroke', color);
        lastColor = color;
      }
    });
  }, [calledAt, intervalMs, circumference, isCursed]);

  return (
    <svg
      width={sizePx}
      height={sizePx}
      viewBox={`0 0 ${sizePx} ${sizePx}`}
      aria-hidden="true"
      className="royal-clock-ring pointer-events-none absolute inset-0 m-auto -rotate-90"
    >
      <circle cx={sizePx / 2} cy={sizePx / 2} r={radius} fill="none"
        stroke="rgba(251, 191, 36, 0.19)" strokeWidth={strokeWidth} />
      <circle
        ref={ringRef}
        cx={sizePx / 2}
        cy={sizePx / 2}
        r={radius}
        fill="none"
        stroke={ringColor(initial.ratio, isCursed)}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - initial.ratio)}
      />
    </svg>
  );
}

interface NextBallLinearBarProps {
  calledAt: number;
  intervalMs: number;
  isCursed?: boolean;
}

export function NextBallLinearBar({ calledAt, intervalMs, isCursed = false }: NextBallLinearBarProps) {
  const barRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const initial = ballTiming(calledAt, intervalMs, Date.now());

  useLayoutEffect(() => {
    const bar = barRef.current;
    const label = labelRef.current;
    if (!bar || !label) return;
    let lastLabel = '';
    return ballClock.observe(calledAt, intervalMs, (ratio, secondsLeft) => {
      bar.style.transform = `scaleX(${ratio})`;
      const value = `${secondsLeft.toFixed(1)}s`;
      if (value !== lastLabel) {
        label.textContent = value;
        lastLabel = value;
      }
    });
  }, [calledAt, intervalMs]);

  return (
    <div className="royal-clock-linear mt-1 flex items-center gap-1.5 w-full max-w-[165px]" role="timer" aria-label="Tiempo hasta el siguiente orbe">
      <div className="royal-clock-track flex-1 h-1.5 rounded-full bg-[#09070B] border border-amber-400/20 overflow-hidden shadow-inner">
        <div
          ref={barRef}
          className={`royal-clock-fill h-full w-full rounded-full ${isCursed ? 'bg-gradient-to-r from-rose-400 to-rose-500' : 'bg-gradient-to-r from-amber-300 via-amber-400 to-orange-500'}`}
          style={{ transform: `scaleX(${initial.ratio})` }}
        />
      </div>
      <span ref={labelRef} className="font-mono-tabular text-[10px] font-bold text-stone-300 w-7 text-right shrink-0">
        {initial.secondsLeft.toFixed(1)}s
      </span>
    </div>
  );
}
