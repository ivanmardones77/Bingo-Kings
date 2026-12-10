import { Snowflake, AlertTriangle, Trophy, Droplets, Shield } from 'lucide-react';
import { RivalState } from '../types/game';
import { AVATARS } from '../utils/bingoEngine';
import { GAME_ASSETS } from '../utils/visualAssets';

interface RivalPanelProps {
  rival: RivalState;
  playerScore: number;
  nowMs: number;
}

export function RivalPanel({ rival, playerScore, nowMs }: RivalPanelProps) {
  const isFrozen = nowMs < rival.frozenUntil;
  const isInked = nowMs < rival.inkedUntil;
  const isShielded = nowMs < rival.shieldedUntil;
  const freezeSecs = isFrozen
    ? Math.ceil((rival.frozenUntil - nowMs) / 1000)
    : 0;
  const inkSecs = isInked
    ? Math.ceil((rival.inkedUntil - nowMs) / 1000)
    : 0;

  const avatar = AVATARS.find((a) => a.id === rival.profile.avatarId) || AVATARS[0];
  const totalMarked = rival.card.flat().filter((c) => c.marked).length;
  const scoreLead = playerScore - rival.score;

  return (
    <div className="rounded-[22px] p-[2px] bg-gradient-to-b from-rose-500/70 via-amber-700/45 to-stone-950 shadow-[0_16px_34px_rgba(0,0,0,0.72)]">
      <div className="rounded-[20px] bg-gradient-to-b from-[#251721]/95 via-[#171119]/95 to-[#0D0A10]/95 p-3.5 shadow-[inset_0_2px_4px_rgba(255,220,180,0.12),inset_0_-6px_14px_rgba(0,0,0,0.7)] flex flex-col gap-3">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-11 h-11 rounded-xl bg-gradient-to-br ${avatar.bg} border border-amber-300/50 shadow-[inset_0_2px_3px_rgba(255,255,255,0.4),0_4px_10px_rgba(0,0,0,0.55)] flex items-center justify-center text-lg shrink-0`}
            >
              {avatar.symbol}
            </div>
            <div className="min-w-0">
              <div className="font-display font-extrabold text-sm text-[#FAF3E0] truncate">
                {rival.profile.name}
              </div>
              <div className="text-xs text-stone-300 flex items-center gap-1.5">
                <span>{rival.isHumanPvp ? 'Duelo PvP' : `Rango ${rival.profile.league}`}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular text-amber-300 font-bold">
                  {rival.profile.trophies} 🏆
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-[#0A080C] border border-amber-500/20 px-2.5 py-1.5 shadow-[inset_0_2px_6px_rgba(0,0,0,0.8)] text-right shrink-0">
            <div className="font-mono-tabular font-black text-lg text-[#FAF3E0] leading-none">
              {rival.score.toLocaleString('es-ES')}
            </div>
            <div className="text-[11px] text-rose-300 font-semibold mt-0.5">
              {rival.bingosClaimed} {rival.bingosClaimed === 1 ? 'Hazaña' : 'Hazañas'}
            </div>
          </div>
        </div>

        {/* 3D Recessed War Balance Bar */}
        <div>
          <div className="flex justify-between text-[11px] font-bold mb-1">
            <span className={scoreLead >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
              {scoreLead >= 0
                ? `Ventaja +${scoreLead.toLocaleString('es-ES')}`
                : `Desventaja ${scoreLead.toLocaleString('es-ES')}`}
            </span>
            <span className="text-stone-300 font-mono-tabular">{totalMarked}/25 runas</span>
          </div>
          <div className="h-3 rounded-full bg-[#09070B] p-0.5 border border-amber-400/20 shadow-[inset_0_2px_5px_rgba(0,0,0,0.9)] overflow-hidden flex">
            {(() => {
              const total = Math.max(1, playerScore + rival.score);
              const playerPct = Math.min(88, Math.max(12, (playerScore / total) * 100));
              return (
                <>
                  <div
                    className="rounded-l-full bg-gradient-to-b from-emerald-300 to-emerald-600 transition-all duration-300 shadow-[0_0_8px_rgba(16,185,129,0.45)]"
                    style={{ width: `${playerPct}%` }}
                  />
                  <div className="rounded-r-full bg-gradient-to-b from-rose-400 to-rose-700 flex-1" />
                </>
              );
            })()}
          </div>
        </div>

        {/* Mini Obsidian Enemy Tablet */}
        <div className="relative rounded-xl bg-[#09070B] p-2 border border-amber-400/20 shadow-[inset_0_4px_10px_rgba(0,0,0,0.85)] overflow-hidden">
          <div className="grid grid-cols-5 gap-1">
            {rival.card.map((row, r) =>
              row.map((cell, c) => (
                <div
                  key={`${r}-${c}`}
                  className={`aspect-square rounded-[5px] transition-all duration-200 ${
                    cell.isFree
                      ? 'bg-gradient-to-b from-amber-300 to-amber-600 shadow-[inset_0_1px_1px_rgba(255,255,255,0.6)]'
                      : cell.marked
                      ? 'bg-gradient-to-b from-rose-500 to-red-800 shadow-[inset_0_1px_1px_rgba(255,255,255,0.4),0_1px_3px_rgba(0,0,0,0.6)]'
                      : 'bg-[#1D1822] border-b border-black'
                  }`}
                />
              ))
            )}
          </div>

          {isFrozen && (
            <div className="absolute inset-0 rounded-xl bg-cyan-950/75 border border-cyan-400/80 flex flex-col items-center justify-center gap-1 overflow-hidden">
              <img
                src={GAME_ASSETS.fxFreezeFrost}
                alt=""
                referrerPolicy="no-referrer"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 w-full h-full object-cover mix-blend-screen opacity-90"
              />
              <Snowflake className="w-6 h-6 text-cyan-200 relative z-10" />
              <span className="font-display font-bold text-xs text-white relative z-10 drop-shadow">
                Congelado · {freezeSecs}s
              </span>
            </div>
          )}

          {!isFrozen && isInked && (
            <div className="absolute inset-0 rounded-xl bg-[#120E1D]/85 border border-indigo-400/80 flex flex-col items-center justify-center gap-1 overflow-hidden">
              <img
                src={GAME_ASSETS.fxInkSplatter}
                alt=""
                referrerPolicy="no-referrer"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-80"
              />
              <Droplets className="w-6 h-6 text-indigo-200 relative z-10" />
              <span className="font-display font-bold text-xs text-white relative z-10 drop-shadow">
                Brea Maldita · {inkSecs}s
              </span>
            </div>
          )}
        </div>

        {/* Live rival status line */}
        <div className="flex items-center justify-between text-xs min-h-[20px]">
          {isShielded ? (
            <span className="flex items-center gap-1.5 font-semibold text-cyan-300">
              <Shield className="w-3.5 h-3.5 shrink-0" />
              Rival protegido con Égida
            </span>
          ) : rival.nearBingo && !isFrozen ? (
            <span className="flex items-center gap-1.5 font-bold text-amber-300">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              ¡Enemigo a 1 runa de cantar Bingo!
            </span>
          ) : (
            <span className="text-stone-300 flex items-center gap-1.5 truncate">
              <Trophy className="w-3.5 h-3.5 text-amber-400/85 shrink-0" />
              {rival.lastActionText}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
