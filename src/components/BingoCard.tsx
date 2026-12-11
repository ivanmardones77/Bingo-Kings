import React from 'react';
import { Sparkles, Crosshair, Snowflake, Droplets, Shield, Gem } from 'lucide-react';
import {
  BingoCell,
  BingoLetter,
  DaubStampId,
  FloatingScore,
  SkillChallenge,
} from '../types/game';
import { BINGO_LETTERS, DAUB_STAMPS } from '../utils/bingoEngine';
import { GAME_ASSETS } from '../utils/visualAssets';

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
  onCellClick: (
    row: number,
    col: number,
    e: React.MouseEvent<HTMLButtonElement>,
    cardIndex: number
  ) => void;
}

const HEADER_3D_STYLE: Record<BingoLetter, string> = {
  B: 'bg-gradient-to-b from-sky-500 via-blue-800 to-[#0B1D4A] border border-amber-300/60 border-b-4 border-b-[#050C24]',
  I: 'bg-gradient-to-b from-rose-500 via-red-800 to-[#4A0B14] border border-amber-300/60 border-b-4 border-b-[#240409]',
  N: 'bg-gradient-to-b from-emerald-500 via-emerald-800 to-[#063A2B] border border-amber-300/60 border-b-4 border-b-[#021C14]',
  G: 'bg-gradient-to-b from-amber-400 via-amber-600 to-[#693607] border border-amber-200/80 border-b-4 border-b-[#361903]',
  O: 'bg-gradient-to-b from-violet-500 via-purple-800 to-[#2D0E59] border border-amber-300/60 border-b-4 border-b-[#15052B]',
};

const DAUBER_3D_GRADIENT: Record<BingoLetter, string> = {
  B: 'radial-gradient(circle at 32% 26%, #93C5FD 0%, #2563EB 45%, #1E3A8A 100%)',
  I: 'radial-gradient(circle at 32% 26%, #FDA4AF 0%, #DC2626 45%, #7F1D1D 100%)',
  N: 'radial-gradient(circle at 32% 26%, #6EE7B7 0%, #059669 45%, #064E3B 100%)',
  G: 'radial-gradient(circle at 32% 26%, #FDE68A 0%, #D97706 45%, #78350F 100%)',
  O: 'radial-gradient(circle at 32% 26%, #D8B4FE 0%, #7C3AED 45%, #4C1D95 100%)',
};

const WILD_CHIP_GRADIENT =
  'radial-gradient(circle at 32% 26%, #FEF08A 0%, #F59E0B 48%, #92400E 100%)';

const WINNING_CHIP_GRADIENT =
  'radial-gradient(circle at 32% 26%, #A7F3D0 0%, #10B981 48%, #065F46 100%)';

export function BingoCard({
  card,
  cardIndex = 0,
  cardLabel,
  compact = false,
  daubStamp = 'classic',
  isGoldenHour = false,
  calledNumbers,
  assistNumbers,
  activeBallLetter = null,
  wildMode,
  scanActive,
  shieldActive,
  cursedBallNumber,
  lockedUntil,
  winningCellKeys,
  unclaimedWinningCellKeys,
  nearBingoCellKeys,
  activeSkill,
  floatingScores,
  bingoBurstKey,
  onCellClick,
}: BingoCardProps) {
  const isLocked = Date.now() < lockedUntil;
  const isNearAnyBingo = (nearBingoCellKeys?.size || 0) > 0;
  const stampMeta = DAUB_STAMPS.find((s) => s.id === daubStamp) || DAUB_STAMPS[0];
  const numberedCells = card.flat().filter((cell) => !cell.isFree);
  const markedCount = numberedCells.filter((cell) => cell.marked).length;
  const progressPercent = numberedCells.length ? 100 * markedCount / numberedCells.length : 0;

  return (
    /* Outer Forged Iron & Burnished Bronze Rim */
    <div
      data-royal-compact={compact}
      data-royal-frame-state={wildMode ? 'wild' : shieldActive ? 'shield' : isGoldenHour ? 'golden' : 'normal'}
      className={`royal-card relative rounded-[28px] p-[3px] transition-all overflow-hidden shadow-[0_24px_54px_rgba(0,0,0,0.85)] ${
        wildMode
          ? 'bg-gradient-to-b from-amber-200 via-amber-500 to-amber-900 shadow-[0_0_36px_rgba(251,191,36,0.48)]'
          : shieldActive
          ? 'bg-gradient-to-b from-cyan-200 via-sky-500 to-stone-900 shadow-[0_0_30px_rgba(56,189,248,0.4)]'
          : isGoldenHour
          ? 'bg-gradient-to-b from-yellow-200 via-amber-500 to-orange-900 animate-golden-aura'
          : 'bg-gradient-to-b from-amber-300/80 via-amber-700/60 to-stone-950'
      }`}
    >
      {/* Inner Forged War-Tablet Frame */}
      <div className="royal-card-frame relative rounded-[25px] bg-[#141016] p-2 sm:p-3 shadow-[inset_0_2px_6px_rgba(255,225,160,0.2),inset_0_-8px_20px_rgba(0,0,0,0.85)] overflow-hidden">
        {/* Nano Banana Pro Forged Iron & Bronze Filigree Frame */}
        <img
          src={GAME_ASSETS.bingoCardFrame}
          alt=""
          referrerPolicy="no-referrer"
          aria-hidden="true"
          className="royal-frame-art pointer-events-none absolute inset-0 w-full h-full object-cover scale-[1.03] opacity-95"
        />
        {/* Measured contrast scrim over center bay */}
        <div
          aria-hidden="true"
          className="royal-card-scrim pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0C090F]/45 via-[#0E0A12]/55 to-[#09070C]/68"
        />

        {/* Dragonfire Arcane Explosion VFX Wave */}
        {bingoBurstKey > 0 && (
          <img
            key={bingoBurstKey}
            src={GAME_ASSETS.fxBingoExplosion} data-royal-fx="burst"
            alt=""
            referrerPolicy="no-referrer"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover mix-blend-screen z-30 animate-vfx-burst"
          />
        )}

        <div className="royal-card-status">
          <span className="royal-card-label font-display">{cardLabel || 'Cartón real'}</span>
          <div className="royal-card-progress" role="progressbar" aria-label="Runas marcadas" aria-valuemin={0} aria-valuemax={numberedCells.length || 24} aria-valuenow={markedCount}>
            <div className="royal-card-progress-track" aria-hidden="true">
              <div className="royal-card-progress-fill" style={{ width: `${progressPercent}%` }} />
            </div>
            <span className="royal-card-progress-value" aria-hidden="true">{markedCount}/{numberedCells.length}</span>
          </div>
          <span data-royal-near={isNearAnyBingo} className="royal-card-state-label font-display" title={isNearAnyBingo ? '¡A 1 runa de cantar Bingo!' : 'En juego'}>{isNearAnyBingo ? '¡A 1!' : 'En juego'}</span>
          <span data-royal-shield={shieldActive} className="royal-card-state-label font-display" title={shieldActive ? 'Égida de Hierro activa · Protegido contra maldiciones' : 'Égida de Hierro inactiva'}>
            <Shield className="w-3 h-3 shrink-0" aria-hidden="true" />
            {shieldActive ? 'Égida activa' : 'Sin égida'}
          </span>
        </div>


        {/* Forged Heraldic B-I-N-G-O Header Plaques */}
        <div className={`grid grid-cols-5 gap-1 ${compact ? 'sm:gap-1.5 mb-1' : 'sm:gap-1.5 mb-1 sm:mb-1.5'} relative z-10`}>
          {BINGO_LETTERS.map((letter) => {
            const isActiveCol = activeBallLetter === letter;
            return (
              <div
                key={letter}
                className={`royal-column relative rounded-lg sm:rounded-xl transition-all duration-200 ${
                  compact ? 'py-0.5 sm:py-1 text-sm sm:text-base' : 'py-1 sm:py-1.5 text-base sm:text-xl'
                } text-center font-display font-black text-[#FFF7E2] tracking-wider select-none shadow-[inset_0_2px_2px_rgba(255,245,215,0.4),0_5px_12px_rgba(0,0,0,0.7)] overflow-hidden ${
                  HEADER_3D_STYLE[letter]
                } ${
                  isActiveCol
                    ? 'ring-2 ring-amber-200 brightness-125 -translate-y-0.5 shadow-[0_0_16px_rgba(251,191,36,0.75)]'
                    : activeBallLetter
                    ? 'opacity-75'
                    : ''
                }`}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-1.5 top-0.5 h-1 rounded-full bg-amber-100/30"
                />
                <span className="relative z-10 drop-shadow-[0_2px_3px_rgba(0,0,0,0.75)]">
                  {letter}
                </span>
              </div>
            );
          })}
        </div>

        {/* Recessed Obsidian Iron Grid Bed */}
        <div className="royal-grid-bed rounded-xl sm:rounded-2xl bg-[#0A080D]/90 p-1 sm:p-1.5 shadow-[inset_0_5px_14px_rgba(0,0,0,0.9)] border border-amber-400/35 relative z-10">
          <div className="grid grid-cols-5 gap-1 sm:gap-1.5">
            {card.map((row, rIdx) =>
              row.map((cell, cIdx) => {
                const cellKey = `${rIdx}-${cIdx}`;
                const domCellKey = `${cardIndex}-${rIdx}-${cIdx}`;
                const isWinning = winningCellKeys.has(cellKey);
                const isUnclaimedWinning = Boolean(unclaimedWinningCellKeys?.has(cellKey));
                const isNearBingoCell = !cell.marked && Boolean(nearBingoCellKeys?.has(cellKey));
                const isCalledUnmarked = !cell.marked && calledNumbers.has(cell.number);
                const isSoftAssist = !cell.marked && Boolean(assistNumbers?.has(cell.number));
                const isCursedTarget =
                  cursedBallNumber !== null &&
                  cell.number === cursedBallNumber &&
                  !cell.marked;
                const isSkillCell =
                  activeSkill &&
                  activeSkill.cardIndex === cardIndex &&
                  activeSkill.targetRow === rIdx &&
                  activeSkill.targetCol === cIdx &&
                  !cell.marked;
                const hasInk = (cell.inkHitsLeft || 0) > 0;
                const hasIce = (cell.iceHitsLeft || 0) > 0;
                const canWildTarget = wildMode && !cell.marked && !hasInk && !hasIce;
                const cellFloats = floatingScores.filter(
                  (f) => (f.cardIndex ?? 0) === cardIndex && f.row === rIdx && f.col === cIdx
                );

                // Tactile 3D Enamel Tile surface styling (zero amateur white!)
                let tileClass =
                  'bg-gradient-to-b from-[#1A2845] to-[#0D162B] text-[#FFFDF5] border-b-[4px] border-[#050812] shadow-[0_4px_8px_rgba(0,0,0,0.55)] hover:brightness-115 active:translate-y-[2px] active:border-b-[2px]';

                if (hasInk) {
                  tileClass =
                    'bg-[#131229] text-indigo-100 border-b-4 border-indigo-950 ring-2 ring-indigo-400/85 shadow-inner';
                } else if (hasIce) {
                  tileClass =
                    'bg-[#082238] text-cyan-100 border-b-4 border-cyan-950 ring-2 ring-cyan-400/85 shadow-inner';
                } else if (cell.isFree) {
                  tileClass = isUnclaimedWinning
                    ? 'bg-gradient-to-b from-emerald-800 to-emerald-950 text-amber-100 border-b-[4px] border-emerald-950 ring-2 ring-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.55)]'
                    : 'bg-gradient-to-b from-[#3B170A] to-[#1D0B05] text-amber-100 border-b-[4px] border-amber-950 ring-1 ring-amber-400/70 shadow-[0_4px_12px_rgba(245,158,11,0.3)]';
                } else if (cell.marked) {
                  // Recessed dark velvet-obsidian socket holding the luminous 3D Dauber Gem Chip
                  tileClass = isUnclaimedWinning
                    ? 'bg-[#06221A] border border-emerald-300/80 border-b-[2px] border-b-black translate-y-[1px] shadow-[0_0_14px_rgba(16,185,129,0.55)] cursor-pointer'
                    : 'bg-[#040817] border border-amber-400/20 border-b-[2px] border-b-black translate-y-[1px] shadow-[inset_0_4px_8px_rgba(0,0,0,0.9)]';
                } else if (isCursedTarget) {
                  tileClass =
                    'bg-gradient-to-b from-rose-900 to-rose-950 text-white border-b-[4px] border-red-950 ring-2 ring-rose-400 shadow-[0_0_16px_rgba(244,63,94,0.6)]';
                } else if (canWildTarget) {
                  tileClass =
                    'bg-gradient-to-b from-[#2A210B] to-[#161004] text-amber-100 border-b-[4px] border-amber-900 ring-2 ring-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.35)] active:translate-y-[2px] active:border-b-[2px]';
                } else if (isSkillCell) {
                  tileClass =
                    'bg-gradient-to-b from-[#0C2B22] to-[#061813] text-emerald-100 border-b-[4px] border-emerald-950 ring-2 ring-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.35)] active:translate-y-[2px] active:border-b-[2px]';
                } else if (scanActive && isCalledUnmarked) {
                  tileClass =
                    'bg-gradient-to-b from-[#0E2B4B] to-[#08192E] text-sky-100 border-b-[4px] border-sky-950 ring-2 ring-sky-300 shadow-[0_0_14px_rgba(56,189,248,0.45)] active:translate-y-[2px] active:border-b-[2px]';
                } else if (isNearBingoCell) {
                  tileClass =
                    'bg-gradient-to-b from-[#2E2210] to-[#171106] text-amber-50 border-b-[4px] border-amber-950 ring-2 ring-amber-300/80 animate-near-bingo-pulse active:translate-y-[2px] active:border-b-[2px]';
                } else if (isSoftAssist) {
                  tileClass =
                    'bg-gradient-to-b from-[#173054] to-[#0C1A33] text-sky-50 border-b-[4px] border-[#050812] ring-1 ring-sky-300/70 shadow-[0_0_12px_rgba(56,189,248,0.32)] hover:brightness-115 active:translate-y-[2px] active:border-b-[2px]';
                } else if (cell.isTreasure) {
                  tileClass =
                    'bg-gradient-to-b from-[#2C200C] to-[#161005] text-amber-100 border-b-[4px] border-amber-950 ring-1 ring-amber-300/75 shadow-[0_0_12px_rgba(245,158,11,0.3)] hover:brightness-115 active:translate-y-[2px] active:border-b-[2px]';
                }

                const chipBg =
                  isWinning || isUnclaimedWinning
                    ? WINNING_CHIP_GRADIENT
                    : cell.markedByWild
                    ? WILD_CHIP_GRADIENT
                    : DAUBER_3D_GRADIENT[cell.letter];

                const showEnamelTexture = !hasInk && !hasIce && !cell.isFree && !cell.marked;
                // Match existing tactical precedence; no new assist information is exposed.
                const royalState = hasInk ? 'ink' : hasIce ? 'ice'
                  : cell.isFree ? (isUnclaimedWinning ? 'winning' : 'free')
                  : cell.marked ? (isWinning || isUnclaimedWinning ? 'winning' : 'marked')
                  : isCursedTarget ? 'cursed' : canWildTarget ? 'wild' : isSkillCell ? 'skill'
                  : scanActive && isCalledUnmarked ? 'assist' : isNearBingoCell ? 'near'
                  : isSoftAssist ? 'assist' : cell.isTreasure ? 'treasure' : 'idle';

                return (
                  <button
                    key={domCellKey}
                    data-cell-key={domCellKey}
                    data-royal-state={royalState}
                    type="button"
                    disabled={isLocked && !canWildTarget && !isSkillCell && !hasInk && !hasIce}
                    onClick={(e) => onCellClick(rIdx, cIdx, e, cardIndex)}
                    aria-label={
                      hasInk
                        ? 'Casilla manchada con tinta, toca para limpiar'
                        : hasIce
                        ? 'Casilla congelada, toca para romper hielo'
                        : cell.isFree
                        ? 'Casilla Libre'
                        : `${cell.letter} ${cell.number}${cell.marked ? ' marcada' : cell.isTreasure ? ' tesoro bendecido' : isNearBingoCell ? ' a una casilla de Bingo' : ''}`
                    }
                    className={`royal-tile relative aspect-square ${
                      compact ? 'min-h-[38px] rounded-lg text-base sm:text-lg' : 'min-h-[42px] rounded-lg sm:rounded-xl text-lg sm:text-xl'
                    } font-display font-extrabold flex items-center justify-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 select-none overflow-hidden ${tileClass} ${
                      cell.wrongShake ? 'animate-shake !bg-rose-950 !text-rose-200 !ring-2 !ring-rose-400' : ''
                    }`}
                  >
                    {cell.justMarked && !cell.isFree && (
                      <img
                        src={GAME_ASSETS.fxRunicSparkle} data-royal-fx="spark"
                        alt=""
                        referrerPolicy="no-referrer"
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-3 w-[calc(100%+24px)] h-[calc(100%+24px)] object-cover mix-blend-screen z-20 animate-rune-flash"
                      />
                    )}
                    {/* Custom Nano Banana Dark Sapphire & Gold-Bevel Tile Surface */}
                    {showEnamelTexture && (
                      <img
                        src={GAME_ASSETS.bingoTileEnamel}
                        alt=""
                        referrerPolicy="no-referrer"
                        aria-hidden="true"
                        className="royal-enamel-art pointer-events-none absolute inset-0 w-full h-full object-cover scale-[1.24] opacity-95"
                      />
                    )}

                    {/* Subtle Color Tint Overlay for Active Tactical States on Enamel Tile */}
                    {showEnamelTexture && cell.isTreasure && !isNearBingoCell && !canWildTarget && !isSkillCell && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-amber-300/22 via-transparent to-orange-500/18"
                      />
                    )}
                    {showEnamelTexture && isNearBingoCell && !canWildTarget && !isSkillCell && !(scanActive && isCalledUnmarked) && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-amber-400/16"
                      />
                    )}
                    {showEnamelTexture && (scanActive && isCalledUnmarked) && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-sky-500/25"
                      />
                    )}
                    {showEnamelTexture && isSoftAssist && !(scanActive && isCalledUnmarked) && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-sky-400/15"
                      />
                    )}
                    {showEnamelTexture && canWildTarget && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-amber-400/20"
                      />
                    )}
                    {showEnamelTexture && isSkillCell && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-emerald-500/22"
                      />
                    )}

                    {/* Ink Splatter Texture */}
                    {hasInk && (
                      <img
                        src={GAME_ASSETS.fxInkSplatter} data-royal-fx="ink"
                        alt=""
                        referrerPolicy="no-referrer"
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-85"
                      />
                    )}

                    {/* Ice Frost Texture */}
                    {hasIce && (
                      <img
                        src={GAME_ASSETS.fxFreezeFrost} data-royal-fx="frost"
                        alt=""
                        referrerPolicy="no-referrer"
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 w-full h-full object-cover mix-blend-screen opacity-95"
                      />
                    )}

                    {/* Cursed Ember Aura Texture */}
                    {isCursedTarget && !hasInk && !hasIce && (
                      <img
                        src={GAME_ASSETS.fxCursedEmber} data-royal-fx="curse"
                        alt=""
                        referrerPolicy="no-referrer"
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 w-full h-full object-cover mix-blend-screen animate-spin-slow opacity-90"
                      />
                    )}

                    {hasInk ? (
                      <div className="relative z-10 flex flex-col items-center leading-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                        <Droplets className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-200" />
                        <span className="text-[9px] sm:text-[10px] font-black text-white mt-0.5">
                          Toca ×{cell.inkHitsLeft}
                        </span>
                        <div className="flex gap-1 mt-0.5">
                          {Array.from({ length: cell.inkHitsLeft || 0 }).map((_, i) => (
                            <span
                              key={i}
                              className="w-1.5 h-1.5 rounded-full bg-indigo-200"
                            />
                          ))}
                        </div>
                      </div>
                    ) : hasIce ? (
                      <div className="relative z-10 flex flex-col items-center leading-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                        <Snowflake className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-200" />
                        <span className="text-[9px] sm:text-[10px] font-black text-white mt-0.5">
                          Toca ×{cell.iceHitsLeft}
                        </span>
                        <div className="flex gap-1 mt-0.5">
                          {Array.from({ length: cell.iceHitsLeft || 0 }).map((_, i) => (
                            <span
                              key={i}
                              className="w-1.5 h-1.5 rounded-full bg-cyan-200"
                            />
                          ))}
                        </div>
                      </div>
                    ) : cell.isFree ? (
                      <>
                        <img
                          src={GAME_ASSETS.bingoFreeEmblem}
                          alt=""
                          referrerPolicy="no-referrer"
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 w-full h-full object-cover scale-[1.15]"
                        />
                        <div className="relative z-10 flex flex-col items-center justify-end h-full pb-1 leading-none">
                          <span className="px-1.5 py-0.5 rounded bg-black/75 border border-amber-300/60 text-[9px] sm:text-[10px] font-display font-black tracking-wider text-amber-200 drop-shadow">
                            {isUnclaimedWinning ? '¡BINGO!' : 'LIBRE'}
                          </span>
                        </div>
                      </>
                    ) : cell.marked ? (
                      /* 3D Glossy Dauber Gem Stamp */
                      <div
                        style={{ background: chipBg }}
                        className={`royal-daub-gem relative z-10 w-[84%] h-[84%] rounded-full flex items-center justify-center shadow-[inset_-2px_-3px_6px_rgba(0,0,0,0.45),inset_2px_2px_4px_rgba(255,255,255,0.55),0_3px_8px_rgba(0,0,0,0.65)] border overflow-hidden ${
                          isUnclaimedWinning
                            ? 'border-emerald-100 ring-2 ring-emerald-300 animate-pulse'
                            : isWinning
                            ? 'border-emerald-200 ring-2 ring-emerald-300/85'
                            : cell.markedByWild
                            ? 'border-amber-200'
                            : 'border-white/45'
                        } ${cell.justMarked ? 'animate-pop-in' : ''}`}
                      >
                        {/* Specular Glass Highlight Arc */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute top-[10%] left-[18%] w-[45%] h-[22%] rounded-full bg-gradient-to-b from-white/70 to-white/0 -rotate-[22deg]"
                        />
                        {stampMeta.id !== 'classic' && (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 flex items-center justify-center text-lg sm:text-2xl opacity-30 select-none"
                          >
                            {stampMeta.symbol}
                          </span>
                        )}
                        <span
                          className={`royal-daub-number relative z-10 font-mono-tabular font-black text-base sm:text-xl tracking-tight drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)] ${
                            cell.markedByWild && !isWinning ? 'text-slate-950' : 'text-white'
                          }`}
                        >
                          {cell.number}
                        </span>
                      </div>
                    ) : (
                      <span
                        className={`royal-tile-number relative z-10 font-mono-tabular font-black ${
                          compact ? 'text-base sm:text-lg' : 'text-[1.1rem] sm:text-[1.45rem]'
                        } tracking-tight text-[#FFFDF5] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]`}
                      >
                        {cell.number}
                      </span>
                    )}

                    {cell.isTreasure && !cell.marked && !hasInk && !hasIce && (
                      <Gem
                        className="absolute top-1 left-1 w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-300 z-10 drop-shadow-[0_0_5px_rgba(251,191,36,0.85)]"
                        aria-hidden="true"
                      />
                    )}

                    {canWildTarget && (
                      <Sparkles className="absolute top-1.5 right-1.5 w-3.5 h-3.5 text-amber-300 z-10 drop-shadow" />
                    )}

                    {isSkillCell && !hasInk && !hasIce && (
                      <Crosshair className="absolute top-1.5 right-1.5 w-3.5 h-3.5 text-emerald-300 z-10 drop-shadow" />
                    )}

                    {isCursedTarget && !hasInk && !hasIce && (
                      <span className="absolute top-0.5 right-1 text-[11px] z-10" aria-hidden="true">
                        💀
                      </span>
                    )}

                    {isNearBingoCell && !isCursedTarget && !canWildTarget && !isSkillCell && !hasInk && !hasIce && (
                      <span
                        className="absolute top-1 right-1 text-[10px] leading-none text-amber-300 z-10 drop-shadow"
                        aria-hidden="true"
                      >
                        ✦
                      </span>
                    )}

                    {(scanActive || isSoftAssist) && isCalledUnmarked && !canWildTarget && !hasInk && !hasIce && (
                      <span
                        className={`absolute bottom-1 w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full z-10 ${
                          scanActive
                            ? 'bg-sky-300 shadow-[0_0_8px_rgba(125,211,252,0.95)]'
                            : 'bg-sky-300/80 shadow-[0_0_6px_rgba(125,211,252,0.7)]'
                        }`}
                      />
                    )}

                    {cellFloats.map((f) => (
                      <span
                        key={f.id}
                        className={`pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap font-display text-xs sm:text-sm font-black drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] animate-float-up ${f.color}`}
                      >
                        {f.text}
                      </span>
                    ))}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {isLocked && (
          <div className="mt-2 text-center text-xs font-display font-bold text-rose-200 bg-rose-950/75 border border-rose-400/50 rounded-xl py-1 relative z-10">
            Error de marcado · Espera un instante
          </div>
        )}
      </div>
    </div>
  );
}
