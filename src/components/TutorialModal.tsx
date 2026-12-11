import { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Crown,
  Flame,
  Gem,
  Shield,
  SkipForward,
  Skull,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import { BingoBall3D } from './BingoBall3D';
import { soundEngine } from '../utils/sound';

interface TutorialModalProps {
  onClose: () => void;
}

type PatternDemoKey = 'line' | 'diag' | 'corners' | 'x';

const PATTERN_DEMOS: Record<
  PatternDemoKey,
  { label: string; pts: string; cells: Set<string> }
> = {
  line: {
    label: 'Línea',
    pts: '+300 pts',
    cells: new Set(['1-0', '1-1', '1-2', '1-3', '1-4']),
  },
  diag: {
    label: 'Diagonal',
    pts: '+380 pts',
    cells: new Set(['0-0', '1-1', '2-2', '3-3', '4-4']),
  },
  corners: {
    label: '4 Esquinas',
    pts: '+340 pts',
    cells: new Set(['0-0', '0-4', '4-0', '4-4']),
  },
  x: {
    label: 'Cruz X',
    pts: '+620 pts',
    cells: new Set([
      '0-0',
      '1-1',
      '2-2',
      '3-3',
      '4-4',
      '0-4',
      '1-3',
      '3-1',
      '4-0',
    ]),
  },
};

const STEP_TITLES = [
  'Orbes y Marcas',
  'Formaciones Bingo',
  'Grimorio y Maldiciones',
  'Tesoros y Modos',
];

export function TutorialModal({ onClose }: TutorialModalProps) {
  const [step, setStep] = useState(0);
  const [demoDaubed, setDemoDaubed] = useState(false);
  const [patternDemo, setPatternDemo] = useState<PatternDemoKey>('line');

  const totalSteps = STEP_TITLES.length;
  const isLast = step === totalSteps - 1;

  const handleSkipOrFinish = () => {
    soundEngine.playGrimoireEquip();
    onClose();
  };

  const handleNext = () => {
    soundEngine.playGrimoireEquip();
    if (isLast) {
      onClose();
    } else {
      setStep((s) => Math.min(totalSteps - 1, s + 1));
    }
  };

  const handlePrev = () => {
    soundEngine.playGrimoireEquip();
    setStep((s) => Math.max(0, s - 1));
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setStep((s) => (s < totalSteps - 1 ? s + 1 : s));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setStep((s) => (s > 0 ? s - 1 : s));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, totalSteps]);

  const activePattern = PATTERN_DEMOS[patternDemo];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-sm p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutorial-modal-title"
    >
      <div className="w-full max-w-xl max-h-[92dvh] flex flex-col rounded-[26px] p-[3px] bg-gradient-to-b from-amber-300/80 via-amber-700/50 to-stone-950 shadow-[0_28px_64px_rgba(0,0,0,0.9)] animate-pop-in">
        <div className="rounded-[23px] bg-gradient-to-b from-[#241B28] via-[#16111B] to-[#0D0A10] p-4 sm:p-6 shadow-[inset_0_2px_4px_rgba(255,220,165,0.18)] flex flex-col max-h-[calc(92dvh-6px)] overflow-y-auto">
          {/* Header with Prominent Skip Control */}
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-amber-400/15">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-b from-amber-200 via-amber-400 to-amber-700 border-b-2 border-amber-950 flex items-center justify-center shadow shrink-0">
                <BookOpen className="w-4 h-4 text-stone-950" />
              </div>
              <div className="min-w-0">
                <h2
                  id="tutorial-modal-title"
                  className="font-display text-base sm:text-lg font-black text-[#FAF3E0] truncate"
                >
                  Cómo Jugar · BINGO KINGS
                </h2>
                <div className="text-xs text-stone-400 font-medium">
                  Paso {step + 1} de {totalSteps} · {STEP_TITLES[step]}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleSkipOrFinish}
                className="px-3 py-2 rounded-xl bg-[#110D15] hover:bg-[#1E1725] border border-amber-400/30 text-xs font-display font-bold text-amber-200 hover:text-amber-100 flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <SkipForward className="w-3.5 h-3.5" />
                <span>Saltar</span>
              </button>
              <button
                type="button"
                onClick={handleSkipOrFinish}
                aria-label="Cerrar tutorial"
                className="p-2 rounded-xl bg-[#09070B] border border-amber-400/20 text-stone-300 hover:text-amber-100 hover:border-amber-400/50 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Clickable Step Segmented Bar */}
          <div className="grid grid-cols-4 gap-1.5 mt-3">
            {STEP_TITLES.map((title, idx) => (
              <button
                key={title}
                type="button"
                onClick={() => {
                  soundEngine.playGrimoireEquip();
                  setStep(idx);
                }}
                aria-label={`Ir al paso ${idx + 1}: ${title}`}
                className={`h-2 rounded-full transition-all ${
                  idx === step
                    ? 'bg-gradient-to-r from-amber-300 to-orange-500 shadow-[0_0_10px_rgba(251,191,36,0.6)]'
                    : idx < step
                    ? 'bg-emerald-400/75'
                    : 'bg-stone-800 hover:bg-stone-700'
                }`}
              />
            ))}
          </div>

          {/* Step Body */}
          <div className="mt-4 flex-1 flex flex-col gap-3.5">
            {step === 0 && (
              <>
                <p className="text-sm text-[#EDE4D3] leading-relaxed">
                  Los <strong className="text-amber-300">Orbes Rúnicos</strong> salen justo encima de tu cartón. Busca el número en la columna correspondiente (<strong className="text-sky-300">B</strong>, <strong className="text-rose-300">I</strong>, <strong className="text-emerald-300">N</strong>, <strong className="text-amber-300">G</strong>, <strong className="text-violet-300">O</strong>) y tócalo antes de que acabe el anillo dorado para conseguir un{' '}
                  <strong className="text-emerald-300">¡PERFECTO!</strong>
                </p>

                {/* Interactive Mini-Demo */}
                <div className="rounded-2xl bg-[#09070B] border border-amber-400/25 p-4 shadow-[inset_0_4px_12px_rgba(0,0,0,0.85)] flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <BingoBall3D letter="N" number={38} size="md" animateDrop />
                    <div>
                      <div className="text-xs font-semibold text-stone-400">
                        Orbe invocado
                      </div>
                      <div className="font-display font-black text-base text-[#FAF3E0]">
                        N-38
                      </div>
                      <div className="text-xs text-amber-300">
                        Marca rápido = +puntos y +maná
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (!demoDaubed) {
                          soundEngine.playDaub(3, true);
                          setDemoDaubed(true);
                        } else {
                          soundEngine.playGrimoireEquip();
                          setDemoDaubed(false);
                        }
                      }}
                      className={`relative w-16 h-16 rounded-xl font-mono-tabular font-black text-xl flex items-center justify-center transition-all border-b-4 active:translate-y-[2px] ${
                        demoDaubed
                          ? 'bg-[#040817] border border-emerald-400/70 text-white shadow-[0_0_20px_rgba(16,185,129,0.45)]'
                          : 'bg-gradient-to-b from-[#1A2845] to-[#0D162B] border-b-[#050812] text-[#FFFDF5] ring-2 ring-amber-300/80 hover:brightness-115'
                      }`}
                    >
                      {demoDaubed ? (
                        <span className="w-12 h-12 rounded-full bg-gradient-to-b from-emerald-400 to-emerald-700 border border-white/50 flex items-center justify-center text-white shadow animate-pop-in">
                          38
                        </span>
                      ) : (
                        <span>38</span>
                      )}
                    </button>
                    <span className="text-[11px] font-display font-bold text-emerald-300">
                      {demoDaubed ? '¡PERFECTO! +120⚡ (toca para reiniciar)' : 'Toca la casilla 38 para probar'}
                    </span>
                  </div>
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <p className="text-sm text-[#EDE4D3] leading-relaxed">
                  Completa cualquier patrón válido y pulsa{' '}
                  <strong className="text-emerald-300">¡CANTAR BINGO!</strong> debajo del cartón. Puedes cantar varios Bingos seguidos en la misma partida para multiplicar tu Gloria.
                </p>

                {/* Interactive Pattern Preview */}
                <div className="rounded-2xl bg-[#09070B] border border-amber-400/25 p-3.5 sm:p-4 shadow-[inset_0_4px_12px_rgba(0,0,0,0.85)] flex flex-col sm:flex-row items-center gap-4">
                  <div className="grid grid-cols-5 gap-1 w-36 shrink-0">
                    {Array.from({ length: 5 }).map((_, r) =>
                      Array.from({ length: 5 }).map((__, c) => {
                        const key = `${r}-${c}`;
                        const isFree = r === 2 && c === 2;
                        const active = activePattern.cells.has(key);
                        return (
                          <div
                            key={key}
                            className={`aspect-square rounded-md flex items-center justify-center text-[10px] font-bold transition-all ${
                              active
                                ? 'bg-gradient-to-b from-emerald-300 to-emerald-600 text-stone-950 shadow-[0_0_10px_rgba(16,185,129,0.55)]'
                                : isFree
                                ? 'bg-amber-900/50 border border-amber-400/40 text-amber-200'
                                : 'bg-[#181320] border border-white/5 text-stone-500'
                            }`}
                          >
                            {isFree ? '★' : ''}
                          </div>
                        );
                      })
                    )}
                  </div>

                  <div className="flex-1 w-full">
                    <div className="text-xs font-display font-bold text-stone-300 mb-2 flex items-center justify-between">
                      <span>Elige un patrón para verlo:</span>
                      <span className="font-mono-tabular text-emerald-300 font-black">
                        {activePattern.pts}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {(Object.keys(PATTERN_DEMOS) as PatternDemoKey[]).map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => {
                            soundEngine.playGrimoireEquip();
                            setPatternDemo(k);
                          }}
                          className={`px-3 py-2 rounded-xl text-xs font-display font-bold border-b-[3px] transition-all ${
                            patternDemo === k
                              ? 'bg-gradient-to-b from-emerald-300 to-emerald-600 border-emerald-950 text-stone-950'
                              : 'bg-[#16111C] border border-amber-400/20 border-b-black text-stone-200 hover:border-amber-300/50'
                          }`}
                        >
                          {PATTERN_DEMOS[k].label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <p className="text-sm text-[#EDE4D3] leading-relaxed">
                  Al marcar casillas recargas tu <strong className="text-amber-300">Maná Rúnico (⚡)</strong>. Úsalo para lanzar los 3 hechizos de tu grimorio o defenderte de los ataques rivales.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="rounded-xl bg-[#09070B] border border-amber-400/20 p-3 flex items-start gap-2.5">
                    <Zap className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                    <div className="text-xs text-stone-200 leading-snug">
                      <strong className="text-amber-200 block mb-0.5">
                        Hechizos de Tablero y Ataque
                      </strong>
                      Usa <em>Comodín</em> para marcar cualquier casilla libre, o lanza <em>Ventisca</em> y <em>Brea Maldita</em> al rival.
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#09070B] border border-cyan-400/25 p-3 flex items-start gap-2.5">
                    <Shield className="w-5 h-5 text-cyan-300 shrink-0 mt-0.5" />
                    <div className="text-xs text-stone-200 leading-snug">
                      <strong className="text-cyan-200 block mb-0.5">
                        Égida de Hierro y Limpieza
                      </strong>
                      La Égida limpia tu cartón al instante y bloquea maldiciones. Si te congelan o manchan, toca esas casillas para romperlas.
                    </div>
                  </div>

                  <div className="sm:col-span-2 rounded-xl bg-rose-950/35 border border-rose-400/35 p-3 flex items-start gap-2.5">
                    <Skull className="w-5 h-5 text-rose-300 shrink-0 mt-0.5" />
                    <div className="text-xs text-stone-200 leading-snug">
                      <strong className="text-rose-200">Orbes Malditos 💀:</strong>{' '}
                      Aparecen cada 5 bolas. Si están en tu cartón, tócalos antes de 3s para purificarlos y ganar <strong className="text-amber-300">+250 pts y +40⚡</strong>.
                    </div>
                  </div>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <p className="text-sm text-[#EDE4D3] leading-relaxed">
                  Domina las bonificaciones de la arena y elige tu desafío desde la sala principal antes de entrar en combate.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="rounded-xl bg-[#09070B] border border-amber-400/20 p-3 flex items-start gap-2.5">
                    <Gem className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                    <div className="text-xs text-stone-200 leading-snug">
                      <strong className="text-amber-200 block mb-0.5">
                        Casillas Tesoro Bendecidas
                      </strong>
                      Las runas con gema otorgan oro extra, maná adicional y puntos al instante al marcarlas.
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#09070B] border border-orange-400/25 p-3 flex items-start gap-2.5">
                    <Flame className="w-5 h-5 text-orange-400 shrink-0 mt-0.5" />
                    <div className="text-xs text-stone-200 leading-snug">
                      <strong className="text-orange-200 block mb-0.5">
                        Furia y Hora Dorada
                      </strong>
                      Encadena aciertos sin fallar para llegar a ×2.5. En los últimos 20s todo vale <strong className="text-amber-300">×2</strong>.
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#09070B] border border-rose-400/25 p-3 flex items-start gap-2.5">
                    <Crown className="w-5 h-5 text-rose-300 shrink-0 mt-0.5" />
                    <div className="text-xs text-stone-200 leading-snug">
                      <strong className="text-rose-200 block mb-0.5">
                        Torneo de 5 Señores y 2 Cartones
                      </strong>
                      Vence a los 5 jefes de campaña o juega con 2 cartones simultáneos para ganar +25% de puntuación.
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#09070B] border border-emerald-400/25 p-3 flex items-start gap-2.5">
                    <Swords className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
                    <div className="text-xs text-stone-200 leading-snug">
                      <strong className="text-emerald-200 block mb-0.5">
                        Duelo IA y Justa PvP
                      </strong>
                      Entrena contra rivales IA, únete a un Clan o reta a otro jugador en tiempo real por código.
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Footer Navigation */}
          <div className="mt-5 pt-3 border-t border-amber-400/15 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handlePrev}
              disabled={step === 0}
              className={`px-3.5 py-2.5 rounded-xl font-display font-bold text-xs sm:text-sm flex items-center gap-1.5 border transition-colors ${
                step === 0
                  ? 'bg-[#0C090F] border-white/5 text-stone-600 cursor-not-allowed'
                  : 'bg-[#15101B] hover:bg-[#221A2A] border-amber-400/25 text-[#EDE4D3]'
              }`}
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Anterior</span>
            </button>

            <div className="flex items-center gap-2">
              {!isLast && (
                <button
                  type="button"
                  onClick={handleSkipOrFinish}
                  className="hidden sm:inline-flex px-3.5 py-2.5 rounded-xl bg-transparent hover:bg-white/5 text-xs font-display font-bold text-stone-400 hover:text-stone-200 transition-colors"
                >
                  Saltar tutorial
                </button>
              )}

              <button
                type="button"
                onClick={handleNext}
                className={`px-5 py-2.5 rounded-xl border-b-[4px] font-display font-black text-xs sm:text-sm flex items-center gap-1.5 transition-all active:translate-y-[2px] active:border-b-2 ${
                  isLast
                    ? 'bg-gradient-to-b from-emerald-300 via-emerald-500 to-teal-700 hover:from-emerald-200 hover:to-teal-600 border-teal-950 text-stone-950 shadow-[0_8px_20px_rgba(16,185,129,0.35)]'
                    : 'bg-gradient-to-b from-amber-300 via-amber-500 to-orange-700 hover:from-amber-200 hover:to-orange-600 border-amber-950 text-stone-950 shadow-[0_8px_20px_rgba(217,119,6,0.3)]'
                }`}
              >
                {isLast ? (
                  <>
                    <Award className="w-4 h-4" />
                    <span>¡Listo, a jugar!</span>
                  </>
                ) : (
                  <>
                    <span>Siguiente</span>
                    <ChevronRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
