import { useEffect, useMemo, useState } from 'react';
import { Play, Volume2, VolumeX } from 'lucide-react';
import { GAME_ASSETS } from '../utils/visualAssets';
import { soundEngine } from '../utils/sound';

interface SplashScreenProps {
  onEnter: () => void;
  muted: boolean;
  onToggleMute: () => void;
}

const EMBER_SEEDS = [
  { left: '12%', delay: '0s', duration: '4.2s', size: 6 },
  { left: '24%', delay: '1.1s', duration: '5.1s', size: 4 },
  { left: '38%', delay: '0.5s', duration: '4.6s', size: 5 },
  { left: '52%', delay: '1.8s', duration: '4.0s', size: 6 },
  { left: '66%', delay: '0.8s', duration: '5.3s', size: 4 },
  { left: '79%', delay: '2.1s', duration: '4.4s', size: 5 },
  { left: '89%', delay: '0.3s', duration: '4.8s', size: 6 },
];

export function SplashScreen({ onEnter, muted, onToggleMute }: SplashScreenProps) {
  const [progress, setProgress] = useState(12);
  const [assetsReady, setAssetsReady] = useState(false);
  const [exiting, setExiting] = useState(false);

  const assetUrls = useMemo(() => Object.values(GAME_ASSETS), []);

  useEffect(() => {
    let cancelled = false;
    const total = assetUrls.length;
    let loadedCount = 0;
    const minDisplayMs = 1350;
    const startedAt = Date.now();

    const finishCheck = () => {
      if (cancelled) return;
      const elapsed = Date.now() - startedAt;
      const ratio = total > 0 ? loadedCount / total : 1;
      const timeRatio = Math.min(1, elapsed / minDisplayMs);
      const combined = Math.round(Math.min(ratio, timeRatio) * 100);
      setProgress((prev) => Math.max(prev, combined));

      if (loadedCount >= total && elapsed >= minDisplayMs) {
        setProgress(100);
        setAssetsReady(true);
      }
    };

    const tickInterval = setInterval(finishCheck, 80);
    const safetyTimeout = setTimeout(() => {
      if (cancelled) return;
      loadedCount = total;
      setProgress(100);
      setAssetsReady(true);
    }, 3200);

    for (const url of assetUrls) {
      const img = new Image();
      const markOne = () => {
        loadedCount += 1;
        finishCheck();
      };
      img.onload = markOne;
      img.onerror = markOne;
      img.src = url;
    }

    return () => {
      cancelled = true;
      clearInterval(tickInterval);
      clearTimeout(safetyTimeout);
    };
  }, [assetUrls]);

  const handleEnter = () => {
    if (!assetsReady || exiting) return;
    soundEngine.playBingo();
    soundEngine.startAmbientMusic();
    setExiting(true);
    setTimeout(() => {
      onEnter();
    }, 260);
  };

  useEffect(() => {
    if (!assetsReady) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleEnter();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div
      data-royal-splash
      className={`fixed inset-0 z-50 flex flex-col justify-between bg-[#08060A] text-[#FAF5E8] overflow-hidden transition-opacity duration-300 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Epic Medieval Fantasy Splash Artwork */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <img
          src={GAME_ASSETS.splashHero}
          alt="Salón del Trono de BINGO KINGS"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center scale-[1.02]"
        />
        {/* Measured bottom-up scrim so the levitating orbs stay clear while text has high contrast */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#08060A] via-[#08060A]/65 to-[#08060A]/30" />
        <div className="absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-[#070509] via-[#070509]/80 to-transparent" />

        {/* Subtle Floating Torchlight Embers */}
        {EMBER_SEEDS.map((ember, idx) => (
          <span
            key={idx}
            className="absolute bottom-8 rounded-full bg-amber-300/80 shadow-[0_0_12px_rgba(251,191,36,0.9)] animate-ember-rise"
            style={{
              left: ember.left,
              width: `${ember.size}px`,
              height: `${ember.size}px`,
              animationDelay: ember.delay,
              animationDuration: ember.duration,
            }}
          />
        ))}
      </div>

      {/* Top Subtle Audio Toggle */}
      <div className="relative z-10 max-w-6xl w-full mx-auto px-6 pt-6 flex items-center justify-end">
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
          className="px-4 py-2 rounded-xl bg-[#120E16]/85 hover:bg-[#1E1725] border border-amber-400/30 border-b-[3px] border-b-[#050407] text-xs font-display font-bold text-[#FAF3E0] flex items-center gap-2 transition-all active:translate-y-[1px] whitespace-nowrap shrink-0 backdrop-blur-md"
        >
          {muted ? (
            <VolumeX className="w-4 h-4 text-rose-400" />
          ) : (
            <Volume2 className="w-4 h-4 text-emerald-400" />
          )}
          <span>{muted ? 'Silencio' : 'Sonido'}</span>
        </button>
      </div>

      {/* Lower-Center Royal Title Lockup (leaves hero throne & glowing orbs unobstructed) */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-end px-6 pb-7 sm:pb-9 text-center">
        {/* Clean inline SVG Crown Crest + Hairline Filigree */}
        <div className="mb-3 flex items-center justify-center gap-3 w-full max-w-xs" aria-hidden="true">
          <div className="h-px flex-1 bg-gradient-to-r from-transparent via-amber-400/70 to-amber-300" />
          <svg
            viewBox="0 0 48 36"
            className="w-10 h-8 text-amber-300 drop-shadow-[0_3px_10px_rgba(245,158,11,0.65)] shrink-0"
            fill="currentColor"
          >
            <path d="M4 28L1 10l12 8 11-14 11 14 12-8-3 18H4zm2 4h36v3H6v-3z" />
          </svg>
          <div className="h-px flex-1 bg-gradient-to-l from-transparent via-amber-400/70 to-amber-300" />
        </div>

        <h1 className="font-display text-4xl sm:text-6xl md:text-7xl font-black tracking-[0.06em] text-[#FAF3E0] [text-wrap:balance] drop-shadow-[0_6px_26px_rgba(0,0,0,0.98)]">
          BINGO <span className="text-amber-300">KINGS</span>
        </h1>

        <p className="mt-2.5 text-base sm:text-xl font-display font-bold text-amber-100/95 max-w-xl [text-wrap:balance] drop-shadow-[0_3px_12px_rgba(0,0,0,0.95)]">
          Duelos de Acero, Hechizos y Pergaminos Rúnicos
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs sm:text-sm text-stone-300 font-medium drop-shadow">
          <span>75 Orbes Rúnicos</span>
          <span aria-hidden="true" className="text-amber-400">·</span>
          <span>Justas PvP y Duelos IA</span>
          <span aria-hidden="true" className="text-amber-400">·</span>
          <span>Reliquias Míticas</span>
          <span aria-hidden="true" className="text-amber-400">·</span>
          <span>Guerra de Clanes</span>
        </div>
      </div>

      {/* Bottom Forged Loading Bar / Enter Action */}
      <div className="relative z-10 w-full max-w-lg mx-auto px-6 pb-10 sm:pb-12">
        {!assetsReady ? (
          <div className="rounded-2xl bg-[#110D15]/90 border border-amber-400/35 p-4 backdrop-blur-md shadow-[0_18px_40px_rgba(0,0,0,0.85)]">
            <div className="flex items-center justify-between text-xs sm:text-sm mb-2.5">
              <span className="font-display font-bold text-amber-200">
                Forjando la Arena y Pergaminos...
              </span>
              <span className="font-mono-tabular font-black text-amber-300">
                {progress}%
              </span>
            </div>
            <div className="h-3.5 rounded-full bg-[#070509] p-0.5 border border-amber-400/25 shadow-[inset_0_2px_6px_rgba(0,0,0,0.9)] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-300 via-amber-500 to-orange-500 shadow-[0_0_14px_rgba(245,158,11,0.75)] transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2.5 animate-pop-in">
            <button
              type="button"
              onClick={handleEnter}
              data-royal-enter
              className="w-full sm:w-auto min-w-[260px] py-4 px-8 rounded-2xl bg-gradient-to-b from-amber-200 via-amber-400 to-orange-700 hover:from-amber-100 hover:to-orange-600 border border-amber-200/70 border-b-[5px] border-b-amber-950 text-stone-950 font-display font-black text-base sm:text-lg shadow-[inset_0_2px_2px_rgba(255,255,255,0.75),0_14px_34px_rgba(217,119,6,0.45)] flex items-center justify-center gap-2.5 transition-all active:translate-y-[3px] active:border-b-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-5 h-5 fill-stone-950" />
              <span>Entrar a la Arena</span>
            </button>
            <span className="text-xs text-stone-300/85">
              Pulsa Enter o haz clic para comenzar
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
