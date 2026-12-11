import React from 'react';
import { Sparkles, Crosshair, Snowflake, Droplets, Shield, Gem } from 'lucide-react';
import type { BingoCell, BingoLetter, DaubStampId, FloatingScore, SkillChallenge } from '../types/game';
import { BINGO_LETTERS, DAUB_STAMPS } from '../utils/bingoEngine';

// Keep the public card contract. Score/bingo VFX are handled by the existing
// global event layer; no image overlay is allowed to obscure the card numbers.
interface BingoCardProps {
  card: BingoCell[][];
  cardIndex?: number;
  cardLabel?: string;
  compact?: boolean;
  daubStamp?: DaubStampId;
  isGoldenHour?: boolean;
  calledNumbers: Set<number>;
  assistNumbers?: Set<number>;
  activeBallLetter?: BingoLetter | null;
  wildMode: boolean;
  scanActive: boolean;
  shieldActive: boolean;
  cursedBallNumber: number | null;
  lockedUntil: number;
  winningCellKeys: Set<string>;
  unclaimedWinningCellKeys?: Set<string>;
  nearBingoCellKeys?: Set<string>;
  activeSkill: SkillChallenge | null;
  floatingScores: FloatingScore[];
  bingoBurstKey: number;
  onCellClick: (row: number, col: number, e: React.MouseEvent<HTMLButtonElement>, cardIndex: number) => void;
}

const HEADER_3D_STYLE: Record<BingoLetter, string> = {
  B: 'bg-gradient-to-b from-sky-500 via-blue-800 to-[#0B1D4A] border border-amber-300/60 border-b-4 border-b-[#050C24]',
  I: 'bg-gradient-to-b from-rose-500 via-red-800 to-[#4A0B14] border border-amber-300/60 border-b-4 border-b-[#240409]',
  N: 'bg-gradient-to-b from-emerald-500 via-emerald-800 to-[#063A2B] border border-amber-300/60 border-b-4 border-b-[#021C14]',
  G: 'bg-gradient-to-b from-amber-400 via-amber-600 to-[#693607] border border-amber-200/80 border-b-4 border-b-[#361903]',
  O: 'bg-gradient-to-b from-violet-500 via-purple-800 to-[#2D0E59] border border-amber-300/60 border-b-4 border-b-[#15052B]',
};

export function BingoCard({
  card, cardIndex = 0, cardLabel, compact = false, daubStamp = 'classic',
  isGoldenHour = false, calledNumbers, assistNumbers, activeBallLetter = null,
  wildMode, scanActive, shieldActive, cursedBallNumber, lockedUntil,
  winningCellKeys, unclaimedWinningCellKeys, nearBingoCellKeys, activeSkill, onCellClick,
}: BingoCardProps) {
  const isLocked = Date.now() < lockedUntil;
  const isNearAnyBingo = (nearBingoCellKeys?.size || 0) > 0;
  const stampMeta = DAUB_STAMPS.find(s => s.id === daubStamp) || DAUB_STAMPS[0];
  const numberedCells = card.flat().filter(cell => !cell.isFree);
  const markedCount = numberedCells.filter(cell => cell.marked).length;
  const progressPercent = numberedCells.length ? 100 * markedCount / numberedCells.length : 0;

  return (
    <div
      data-royal-compact={compact}
      data-royal-frame-state={wildMode ? 'wild' : shieldActive ? 'shield' : isGoldenHour ? 'golden' : 'normal'}
      className={`royal-card relative rounded-[28px] p-[3px] transition-all overflow-hidden shadow-[0_24px_54px_rgba(0,0,0,0.85)] ${wildMode
        ? 'bg-gradient-to-b from-amber-200 via-amber-500 to-amber-900 shadow-[0_0_36px_rgba(251,191,36,0.48)]'
        : shieldActive
        ? 'bg-gradient-to-b from-cyan-200 via-sky-500 to-stone-900 shadow-[0_0_30px_rgba(56,189,248,0.4)]'
        : isGoldenHour
        ? 'bg-gradient-to-b from-yellow-200 via-amber-500 to-orange-900'
        : 'bg-gradient-to-b from-amber-300/80 via-amber-700/60 to-stone-950'}`}
    >
      <div className="royal-card-frame relative rounded-[25px] bg-[#141016] p-2 sm:p-3 shadow-[inset_0_2px_6px_rgba(255,225,160,0.2),inset_0_-8px_20px_rgba(0,0,0,0.85)] overflow-hidden">
        <div className="royal-card-status">
          <span className="royal-card-label font-display">{cardLabel || 'Cartón real'}</span>
          <div className="royal-card-progress" role="progressbar" aria-label="Casillas marcadas" aria-valuemin={0} aria-valuemax={numberedCells.length || 24} aria-valuenow={markedCount}>
            <div className="royal-card-progress-track" aria-hidden="true"><div className="royal-card-progress-fill" style={{width: `${progressPercent}%`}} /></div>
            <span className="royal-card-progress-value" aria-hidden="true">{markedCount}/{numberedCells.length}</span>
          </div>
          <span data-royal-near={isNearAnyBingo} className="royal-card-state-label font-display" title={isNearAnyBingo ? '¡A una casilla de Bingo!' : 'En juego'}>{isNearAnyBingo ? '¡A 1!' : 'En juego'}</span>
          <span data-royal-shield={shieldActive} className="royal-card-state-label font-display" title={shieldActive ? 'Égida de Hierro activa · Protegido contra maldiciones' : 'Égida de Hierro inactiva'}>
            <Shield className="w-3 h-3 shrink-0" aria-hidden="true" />{shieldActive ? 'Égida activa' : 'Sin égida'}
          </span>
          {isLocked && <div className="royal-card-lock-notice" role="status">Error de marcado · Espera un instante</div>}
        </div>
        <div className={`grid grid-cols-5 gap-1 ${compact ? 'sm:gap-1.5 mb-1' : 'sm:gap-1.5 mb-1 sm:mb-1.5'} relative z-10`}>
          {BINGO_LETTERS.map(letter => (
            <div key={letter} data-royal-column-active={activeBallLetter === letter} className={`royal-column relative rounded-lg sm:rounded-xl ${compact ? 'py-0.5 sm:py-1 text-sm sm:text-base' : 'py-1 sm:py-1.5 text-base sm:text-xl'} text-center font-display font-black text-[#FFF7E2] tracking-wider select-none overflow-hidden ${HEADER_3D_STYLE[letter]}`}>
              <span className="relative z-10">{letter}</span>
            </div>
          ))}
        </div>
        <div className="royal-grid-bed rounded-xl sm:rounded-2xl p-1 sm:p-1.5 border relative z-10">
          <div className="grid grid-cols-5 gap-1 sm:gap-1.5">
            {card.map((row, rIdx) => row.map((cell, cIdx) => {
              const cellKey = `${rIdx}-${cIdx}`;
              const domCellKey = `${cardIndex}-${rIdx}-${cIdx}`;
              const isWinning = winningCellKeys.has(cellKey);
              const isUnclaimedWinning = Boolean(unclaimedWinningCellKeys?.has(cellKey));
              const isNearBingoCell = !cell.marked && Boolean(nearBingoCellKeys?.has(cellKey));
              const isCalledUnmarked = !cell.marked && calledNumbers.has(cell.number);
              const isSoftAssist = !cell.marked && Boolean(assistNumbers?.has(cell.number));
              const isCursedTarget = cursedBallNumber !== null && cell.number === cursedBallNumber && !cell.marked;
              const isSkillCell = activeSkill && activeSkill.cardIndex === cardIndex && activeSkill.targetRow === rIdx && activeSkill.targetCol === cIdx && !cell.marked;
              const hasInk = (cell.inkHitsLeft || 0) > 0;
              const hasIce = (cell.iceHitsLeft || 0) > 0;
              const canWildTarget = wildMode && !cell.marked && !hasInk && !hasIce;
              // Identical priority to V20; no additional information about called balls.
              const royalState = hasInk ? 'ink' : hasIce ? 'ice'
                : cell.isFree ? (isUnclaimedWinning ? 'winning' : 'free')
                : cell.marked ? (isWinning || isUnclaimedWinning ? 'winning' : 'marked')
                : isCursedTarget ? 'cursed' : canWildTarget ? 'wild' : isSkillCell ? 'skill'
                : scanActive && isCalledUnmarked ? 'assist' : isNearBingoCell ? 'near'
                : isSoftAssist ? 'assist' : cell.isTreasure ? 'treasure' : 'idle';
              const label = hasInk ? `Casilla manchada con tinta, toca ${cell.inkHitsLeft} veces para limpiar`
                : hasIce ? `Casilla congelada, toca ${cell.iceHitsLeft} veces para romper hielo`
                : cell.isFree ? 'Casilla Libre'
                : `${cell.letter} ${cell.number}${cell.marked ? ' marcada' : cell.isTreasure ? ' tesoro bendecido' : isNearBingoCell ? ' a una casilla de Bingo' : ''}`;
              return (
                <button key={domCellKey} data-cell-key={domCellKey} data-royal-state={royalState}
                  data-royal-free={cell.isFree} data-royal-wild-mark={Boolean(cell.markedByWild)} data-royal-wrong={Boolean(cell.wrongShake)}
                  type="button" disabled={isLocked && !canWildTarget && !isSkillCell && !hasInk && !hasIce}
                  onClick={(e) => onCellClick(rIdx, cIdx, e, cardIndex)} aria-label={label}
                  className={`royal-tile relative aspect-square ${compact ? 'min-h-[38px] rounded-lg text-base sm:text-lg' : 'min-h-[42px] rounded-lg sm:rounded-xl text-lg sm:text-xl'} flex items-center justify-center font-display font-extrabold select-none overflow-hidden`}>
                  {hasInk || hasIce ? (
                    <div className="rp21-obstacle relative z-10 flex flex-col items-center leading-none">
                      {hasInk ? <Droplets className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" /> : <Snowflake className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />}
                      <span className="font-black mt-0.5">Toca ×{hasInk ? cell.inkHitsLeft : cell.iceHitsLeft}</span>
                    </div>
                  ) : cell.isFree ? (
                    <span className="rp21-free-label" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="m4 12 5 5L20 6" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></svg>{isUnclaimedWinning ? 'BINGO' : 'LIBRE'}</span>
                  ) : cell.marked ? (
                    <div className="royal-daub-gem relative z-10 w-[84%] h-[84%] rounded-full flex items-center justify-center overflow-hidden">
                      {stampMeta.id !== 'classic' && <span aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center text-lg sm:text-2xl select-none">{stampMeta.symbol}</span>}
                      <span className="royal-daub-number relative z-10 font-mono-tabular font-black text-base sm:text-xl">{cell.number}</span>
                    </div>
                  ) : <span className="royal-tile-number relative z-10 font-mono-tabular font-black">{cell.number}</span>}
                  {cell.isTreasure && !cell.marked && !hasInk && !hasIce && <Gem className="absolute top-1 left-1 w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-300 z-10" aria-hidden="true" />}
                  {canWildTarget && <Sparkles className="absolute top-1 right-1 w-3.5 h-3.5 text-amber-300 z-10" aria-hidden="true" />}
                  {isSkillCell && !hasInk && !hasIce && <Crosshair className="absolute top-1 right-1 w-3.5 h-3.5 text-emerald-300 z-10" aria-hidden="true" />}
                  {isCursedTarget && !hasInk && !hasIce && <span className="rp21-curse-sign absolute top-0.5 right-1 z-10" aria-hidden="true">!</span>}
                  {isNearBingoCell && !isCursedTarget && !canWildTarget && !isSkillCell && !hasInk && !hasIce && <span className="rp21-near-sign absolute top-1 right-1 z-10" aria-hidden="true">✦</span>}
                  {(scanActive || isSoftAssist) && isCalledUnmarked && !canWildTarget && !hasInk && !hasIce && <span className="rp21-assist-dot absolute bottom-1 w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full z-10" aria-hidden="true" />}
                </button>
              );
            }))}
          </div>
        </div>
      </div>
    </div>
  );
}
