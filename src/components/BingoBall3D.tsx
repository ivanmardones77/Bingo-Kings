import { BingoLetter } from '../types/game';

interface BingoBall3DProps {
  letter: BingoLetter;
  number: number;
  size?: 'sm' | 'md' | 'lg';
  isCursed?: boolean;
  animateDrop?: boolean;
}

const SPHERE_GRADIENTS: Record<BingoLetter, string> = {
  B: 'radial-gradient(circle at 30% 24%, #93C5FD 0%, #2563EB 28%, #1E3A8A 68%, #091334 100%)',
  I: 'radial-gradient(circle at 30% 24%, #FCA5A5 0%, #DC2626 28%, #7F1D1D 68%, #2E0608 100%)',
  N: 'radial-gradient(circle at 30% 24%, #6EE7B7 0%, #059669 28%, #064E3B 68%, #022018 100%)',
  G: 'radial-gradient(circle at 30% 24%, #FDE68A 0%, #D97706 28%, #78350F 68%, #2E1304 100%)',
  O: 'radial-gradient(circle at 30% 24%, #DDD6FE 0%, #7C3AED 28%, #4C1D95 68%, #1E0942 100%)',
};

const CURSED_GRADIENT =
  'radial-gradient(circle at 30% 24%, #FDA4AF 0%, #BE123C 26%, #4C0519 66%, #140207 100%)';

const SIZE_STYLES = {
  sm: {
    outer: 'w-9 h-9',
    medallion: 'w-6 h-6',
    letter: 'text-[7px]',
    number: 'text-[11px]',
    shadow: 'w-7 h-1.5 -bottom-1',
  },
  md: {
    outer: 'w-12 h-12 sm:w-14 sm:h-14',
    medallion: 'w-8 h-8 sm:w-9 sm:h-9',
    letter: 'text-[8px] sm:text-[9px]',
    number: 'text-sm sm:text-base',
    shadow: 'w-10 h-2 -bottom-1.5',
  },
  lg: {
    outer: 'w-16 h-16 sm:w-[70px] sm:h-[70px]',
    medallion: 'w-11 h-11 sm:w-12 sm:h-12',
    letter: 'text-[9px] sm:text-[10px]',
    number: 'text-xl sm:text-2xl',
    shadow: 'w-13 h-2 -bottom-1.5',
  },
};

export function BingoBall3D({
  letter,
  number,
  size = 'md',
  isCursed = false,
  animateDrop = false,
}: BingoBall3DProps) {
  const s = SIZE_STYLES[size];
  const bg = isCursed ? CURSED_GRADIENT : SPHERE_GRADIENTS[letter];

  return (
    <div
      data-royal-letter={letter}
      data-royal-size={size}
      data-royal-active={animateDrop}
      data-royal-cursed={isCursed}
      className={`royal-orb relative inline-flex items-center justify-center shrink-0 select-none ${
        animateDrop ? 'animate-ball-drop-3d' : ''
      }`}
    >
      {/* Realistic Soft Contact Shadow */}
      <div
        aria-hidden="true"
        className={`absolute left-1/2 -translate-x-1/2 rounded-full bg-black/75 blur-[3px] pointer-events-none ${s.shadow}`}
      />

      {/* 3D Enchanted Crystal Orb with Forged Bronze Rim */}
      <div
        style={{ background: bg }}
        className={`royal-orb-shell relative rounded-full flex items-center justify-center shadow-[inset_-4px_-6px_12px_rgba(0,0,0,0.65),inset_3px_4px_10px_rgba(255,244,214,0.45),0_8px_20px_rgba(0,0,0,0.65)] border-2 ${
          isCursed ? 'border-rose-400/80 ring-2 ring-rose-500/35' : 'border-amber-300/65'
        } ${s.outer}`}
      >
        {/* Top-Left Specular Crystal Highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[9%] left-[16%] w-[44%] h-[24%] rounded-full bg-gradient-to-b from-amber-50/80 to-white/0 -rotate-[24deg] blur-[0.5px]"
        />

        {/* Bottom-Right Subtle Rim Bounce Light */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[8%] right-[14%] w-[45%] h-[18%] rounded-full bg-amber-200/20 -rotate-[24deg] blur-[1px]"
        />

        {/* Recessed Parchment & Gold-Rimmed Numeral Medallion */}
        <div
          className={`royal-orb-medallion relative z-10 rounded-full flex flex-col items-center justify-center leading-none shadow-[inset_0_2px_4px_rgba(40,20,5,0.38),0_1px_3px_rgba(255,240,200,0.45)] border-2 ${
            isCursed
              ? 'bg-gradient-to-b from-rose-100 to-rose-300 border-rose-700/80 text-rose-950'
              : 'bg-gradient-to-b from-[#FFF9EA] to-[#DFC48C] border-[#9A742B] text-[#1D1206]'
          } ${s.medallion}`}
        >
          <span
            className={`font-display font-black tracking-wider uppercase opacity-80 ${s.letter}`}
          >
            {letter}
          </span>
          <span
            className={`royal-orb-number font-mono-tabular font-black tracking-tight -mt-0.5 ${s.number}`}
          >
            {number}
          </span>
        </div>

        {/* Cursed Skull Marker */}
        {isCursed && size === 'lg' && (
          <span
            className="absolute -top-2 -right-1 text-base drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] z-20"
            aria-hidden="true"
          >
            💀
          </span>
        )}
      </div>
    </div>
  );
}
