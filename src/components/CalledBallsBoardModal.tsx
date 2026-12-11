import { useEffect } from 'react';
import { Grid3X3, X } from 'lucide-react';
import { BingoLetter, CalledBall } from '../types/game';
import { BINGO_LETTERS, LETTER_RANGES, LETTER_THEME } from '../utils/bingoEngine';

interface CalledBallsBoardModalProps {
  calledBalls: CalledBall[];
  currentBall: CalledBall | null;
  onClose: () => void;
}

export function CalledBallsBoardModal({
  calledBalls,
  currentBall,
  onClose,
}: CalledBallsBoardModalProps) {
  const calledSet = new Set(calledBalls.map((b) => b.number));

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Historial de orbes cantados del 1 al 75"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90dvh] rounded-[24px] p-[3px] bg-gradient-to-b from-amber-300/80 via-amber-700/45 to-stone-950 shadow-[0_24px_56px_rgba(0,0,0,0.9)] animate-pop-in"
      >
        <div className="rounded-[21px] bg-gradient-to-b from-[#231B26] via-[#151119] to-[#0C090F] p-4 sm:p-5 shadow-[inset_0_2px_4px_rgba(255,220,165,0.16)] flex flex-col gap-3 max-h-[calc(90dvh-6px)] overflow-y-auto">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-amber-400/15">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-b from-amber-200 via-amber-400 to-amber-700 border-b-2 border-amber-950 flex items-center justify-center shadow shrink-0">
                <Grid3X3 className="w-4 h-4 text-stone-950" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-base sm:text-lg font-black text-[#FAF3E0] truncate">
                  Tablero de Orbes (1–75)
                </h2>
                <div className="text-xs text-stone-400 font-mono-tabular">
                  {calledBalls.length}/75 cantados
                  {currentBall ? ` · Actual: ${currentBall.letter}-${currentBall.number}` : ''}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar tablero de bolas"
              className="p-2 rounded-xl bg-[#09070B] border border-amber-400/20 text-stone-300 hover:text-amber-100 hover:border-amber-400/50 transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2">
            {BINGO_LETTERS.map((letter: BingoLetter) => {
              const [start, end] = LETTER_RANGES[letter];
              const theme = LETTER_THEME[letter];
              const nums = Array.from({ length: end - start + 1 }, (_, i) => start + i);

              return (
                <div
                  key={letter}
                  className="flex items-center gap-2 rounded-xl bg-[#09070B] border border-amber-400/15 p-1.5 sm:p-2 shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)]"
                >
                  <div
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg ${theme.bg} border border-white/25 flex items-center justify-center font-display font-black text-xs sm:text-sm text-white shrink-0 shadow`}
                  >
                    {letter}
                  </div>
                  <div className="grid grid-cols-5 sm:grid-cols-15 gap-1 flex-1">
                    {nums.map((num) => {
                      const isCalled = calledSet.has(num);
                      const isCurrent = currentBall?.number === num;
                      return (
                        <div
                          key={num}
                          className={`h-7 sm:h-8 rounded-md font-mono-tabular text-[11px] sm:text-xs font-black flex items-center justify-center transition-colors ${
                            isCurrent
                              ? 'bg-gradient-to-b from-amber-200 to-amber-500 text-stone-950 ring-2 ring-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.8)]'
                              : isCalled
                              ? `${theme.bg} text-white border border-white/25 shadow-sm`
                              : 'bg-[#15111B] text-stone-600 border border-white/5'
                          }`}
                        >
                          {num}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-gradient-to-b from-amber-300 via-amber-500 to-orange-700 hover:from-amber-200 hover:to-orange-600 border-b-[4px] border-amber-950 text-stone-950 font-display font-black text-xs sm:text-sm transition-all active:translate-y-[2px] active:border-b-2"
          >
            Volver al cartón
          </button>
        </div>
      </div>
    </div>
  );
}
