import { RoyalChampionArt, resolveChampionArt } from './RoyalChampionArt';
import { RoyalRivalActing } from './RoyalRivalActing';
import type { LegendView } from '../utils/legendsModel';
import { Snowflake, AlertTriangle, Trophy, Droplets, Shield, MessageSquare } from 'lucide-react';
import { RivalState } from '../types/game';
import { AVATARS, BATTLE_EMOTES } from '../utils/bingoEngine';
import { GAME_ASSETS } from '../utils/visualAssets';

interface RivalPanelProps {
  rival: RivalState;
  playerScore: number;
  nowMs: number;
  playerBingos?: number;
  legendView?: LegendView;
  playerReaction?: string | null;
  rivalReaction?: string | null;
  onSendEmote?: (text: string) => void;
}

export function RivalPanel({
  rival,
  playerScore,
  nowMs,
  playerBingos = 0,
  legendView,
  playerReaction,
  rivalReaction,
  onSendEmote,
}: RivalPanelProps) {
  const isFrozen = nowMs < rival.frozenUntil;
  const isInked = nowMs < rival.inkedUntil;
  const isShielded = nowMs < rival.shieldedUntil;
  const isShieldImpact = Boolean(
    rival.shieldImpactAt && nowMs - rival.shieldImpactAt < 1300
  );
  const freezeSecs = isFrozen
    ? Math.ceil((rival.frozenUntil - nowMs) / 1000)
    : 0;
  const inkSecs = isInked
    ? Math.ceil((rival.inkedUntil - nowMs) / 1000)
    : 0;
  const shieldSecs = isShielded
    ? Math.ceil((rival.shieldedUntil - nowMs) / 1000)
    : 0;

  const avatar = AVATARS.find((a) => a.id === rival.profile.avatarId) || AVATARS[0];
  const actor = resolveChampionArt(rival.profile.name, avatar.id, Boolean(rival.isHumanPvp));
  const totalMarked = rival.card.flat().filter((c) => c.marked).length;
  const scoreLead = playerScore - rival.score;

  const frameClass = isShieldImpact
    ? 'bg-gradient-to-b from-amber-200 via-yellow-400 to-amber-700 shadow-[0_0_34px_rgba(251,191,36,0.8)]'
    : isShielded
    ? 'bg-gradient-to-b from-cyan-300 via-teal-400 to-cyan-900 animate-rival-shield-pulse'
    : isFrozen
    ? 'bg-gradient-to-b from-sky-300 via-cyan-500 to-sky-950 animate-rival-freeze-pulse'
    : isInked
    ? 'bg-gradient-to-b from-indigo-400 via-purple-600 to-indigo-950 animate-rival-ink-pulse'
    : 'bg-gradient-to-b from-rose-500/70 via-amber-700/45 to-stone-950 shadow-[0_16px_34px_rgba(0,0,0,0.72)]';

  const sweepClass = isShieldImpact
    ? 'from-transparent via-amber-200/75 to-transparent'
    : isShielded
    ? 'from-transparent via-cyan-200/45 to-transparent'
    : isFrozen
    ? 'from-transparent via-sky-200/45 to-transparent'
    : 'from-transparent via-indigo-300/40 to-transparent';

  return (
    <div data-royal-rival-state={isShieldImpact ? 'impact' : isShielded ? 'shield' : isFrozen ? 'ice' : isInked ? 'ink' : 'normal'} className={`royal-rival relative rounded-[22px] p-[2px] transition-colors overflow-hidden ${frameClass}`}>
      <div className="relative rounded-[20px] bg-gradient-to-b from-[#251721]/95 via-[#171119]/95 to-[#0D0A10]/95 p-3.5 shadow-[inset_0_2px_4px_rgba(255,220,180,0.12),inset_0_-6px_14px_rgba(0,0,0,0.7)] flex flex-col gap-3 overflow-hidden">
        {/* Status Aura Flash Sweep Overlay */}
        {(isShielded || isFrozen || isInked || isShieldImpact) && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r ${sweepClass} animate-rival-flash-sweep z-20`}
          />
        )}

        {/* Golden Concentric Barrier Absorption Waves & Runic Flash */}
        {isShieldImpact && (
          <div
            key={`shield-impact-${rival.shieldImpactAt}`}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center overflow-hidden rounded-[20px]"
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(251,191,36,0.34),rgba(245,158,11,0.12)_50%,transparent_75%)]" />
            <div className="absolute w-36 h-36 rounded-full border-[3px] border-amber-200 shadow-[0_0_24px_rgba(251,191,36,0.9),inset_0_0_16px_rgba(253,224,71,0.55)] animate-rival-barrier-ripple" />
            <div className="absolute w-36 h-36 rounded-full border-2 border-yellow-300/90 shadow-[0_0_18px_rgba(245,158,11,0.75)] animate-rival-barrier-ripple-d1" />
            <div className="absolute w-36 h-36 rounded-full border border-amber-400/80 shadow-[0_0_14px_rgba(251,191,36,0.65)] animate-rival-barrier-ripple-d2" />
            <svg
              viewBox="0 0 120 120"
              className="relative w-28 h-28 text-amber-200 drop-shadow-[0_0_18px_rgba(251,191,36,0.95)] animate-rival-barrier-rune"
              fill="none"
            >
              <circle
                cx="60"
                cy="60"
                r="46"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeDasharray="6 4"
                opacity="0.95"
              />
              <polygon
                points="60,8 73,47 112,60 73,73 60,112 47,73 8,60 47,47"
                stroke="#FDE68A"
                strokeWidth="2"
                fill="rgba(251, 191, 36, 0.16)"
              />
              <rect
                x="33"
                y="33"
                width="54"
                height="54"
                rx="4"
                transform="rotate(45 60 60)"
                stroke="#FBBF24"
                strokeWidth="1.8"
                opacity="0.9"
              />
              <circle cx="60" cy="60" r="14" stroke="#FEF08A" strokeWidth="2" />
            </svg>
          </div>
        )}

        {/* Header */}
        <div className="flex items-center justify-between gap-2 relative z-10">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`royal-rival-portrait relative w-11 h-11 rounded-xl bg-gradient-to-br ${avatar.bg} border border-amber-300/50 shadow-[inset_0_2px_3px_rgba(255,255,255,0.4),0_4px_10px_rgba(0,0,0,0.55)] flex items-center justify-center text-lg shrink-0`}
            >
              <RoyalChampionArt name={rival.profile.name} avatarId={avatar.id} isHuman={Boolean(rival.isHumanPvp)} eager />
              {actor && <RoyalRivalActing key={actor.id} sample={{
                id: actor.id, enabled: !rival.isHumanPvp, now: nowMs,
                playerBingos, rivalBingos: rival.bingosClaimed,
                frozenUntil: rival.frozenUntil, inkedUntil: rival.inkedUntil,
                shieldedUntil: rival.shieldedUntil, shieldImpactAt: rival.shieldImpactAt,
                legendStatus: legendView?.status, legendIndex: legendView?.index,
              }} />}
              {isShielded && (
                <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-md bg-cyan-400 text-stone-950 border border-white/70 flex items-center justify-center shadow animate-pulse">
                  <Shield className="w-3 h-3" />
                </span>
              )}
              {!isShielded && isFrozen && (
                <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-md bg-sky-400 text-stone-950 border border-white/70 flex items-center justify-center shadow animate-pulse">
                  <Snowflake className="w-3 h-3" />
                </span>
              )}
              {!isShielded && !isFrozen && isInked && (
                <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-md bg-indigo-400 text-stone-950 border border-white/70 flex items-center justify-center shadow animate-pulse">
                  <Droplets className="w-3 h-3" />
                </span>
              )}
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

        {/* Live Medieval Reaction Banners */}
        {(rivalReaction || playerReaction) && (
          <div className="relative z-10 space-y-1">
            {rivalReaction && (
              <div className="rounded-xl bg-rose-950/90 border border-rose-400/60 px-2.5 py-1 text-xs font-display font-bold text-rose-100 animate-pop-in">
                {rival.profile.name}: {rivalReaction}
              </div>
            )}
            {playerReaction && (
              <div className="rounded-xl bg-amber-950/90 border border-amber-300/65 px-2.5 py-1 text-xs font-display font-bold text-amber-100 text-right animate-pop-in">
                Tú: {playerReaction}
              </div>
            )}
          </div>
        )}

        {/* 3D Recessed War Balance Bar */}
        <div className="relative z-10">
          <div className="flex justify-between text-[11px] font-bold mb-1">
            <span className={scoreLead === 0 ? 'text-stone-300' : scoreLead > 0 ? 'text-emerald-300' : 'text-rose-300'}>
              {scoreLead === 0
                ? 'Empate'
                : scoreLead > 0
                ? `Ventaja +${scoreLead.toLocaleString('es-ES')}`
                : `Desventaja ${scoreLead.toLocaleString('es-ES')}`}
            </span>
            <span className="text-stone-300 font-mono-tabular">{totalMarked}/25 runas</span>
          </div>
          <div className="royal-duel-balance h-3 rounded-full bg-[#09070B] p-0.5 border border-amber-400/20 shadow-[inset_0_2px_5px_rgba(0,0,0,0.9)] overflow-hidden flex">
            {(() => {
              const own = Math.max(0, playerScore);
              const enemy = Math.max(0, rival.score);
              const total = own + enemy;
              const playerPct = total === 0 ? 50 : (own / total) * 100;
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
        <div className="royal-enemy-label"><span>Cartón rival</span><span aria-hidden="true">◆</span></div>
        <div className="royal-rival-board relative z-10 rounded-xl bg-[#09070B] p-2 border border-amber-400/20 shadow-[inset_0_4px_10px_rgba(0,0,0,0.85)] overflow-hidden">
          <div className="grid grid-cols-5 gap-1">
            {rival.card.map((row, r) =>
              row.map((cell, c) => (
                <div
                  key={`${r}-${c}`}
                  data-rival-rune={cell.isFree ? 'free' : cell.marked ? 'marked' : 'idle'}
                  aria-hidden="true"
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

          {isShielded && (
            <div className="absolute inset-0 rounded-xl bg-cyan-950/55 border-2 border-cyan-300/85 flex flex-col items-center justify-center gap-1 overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(34,211,238,0.35),rgba(251,191,36,0.12)_55%,transparent_75%)]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute w-24 h-24 rounded-full border border-amber-300/65 shadow-[0_0_12px_rgba(251,191,36,0.45)] animate-rival-barrier-ambient"
              />
              <Shield className="w-7 h-7 text-cyan-200 relative z-10 drop-shadow-[0_0_10px_rgba(103,232,249,0.9)]" />
              <span className="font-display font-bold text-xs text-cyan-100 relative z-10 drop-shadow">
                Égida Activa · {shieldSecs}s
              </span>
            </div>
          )}

          {!isShielded && isFrozen && (
            <div className="absolute inset-0 rounded-xl bg-cyan-950/75 border-2 border-cyan-400/90 flex flex-col items-center justify-center gap-1 overflow-hidden">
              <img
                src={GAME_ASSETS.fxFreezeFrost} data-royal-fx="frost"
                alt=""
                referrerPolicy="no-referrer"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 w-full h-full object-cover mix-blend-screen opacity-90 animate-pulse"
              />
              <Snowflake className="w-6 h-6 text-cyan-200 relative z-10 animate-pulse" />
              <span className="font-display font-bold text-xs text-white relative z-10 drop-shadow">
                Congelado · {freezeSecs}s
              </span>
            </div>
          )}

          {!isShielded && !isFrozen && isInked && (
            <div className="absolute inset-0 rounded-xl bg-[#120E1D]/85 border-2 border-indigo-400/90 flex flex-col items-center justify-center gap-1 overflow-hidden">
              <img
                src={GAME_ASSETS.fxInkSplatter} data-royal-fx="ink"
                alt=""
                referrerPolicy="no-referrer"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-85 animate-pulse"
              />
              <Droplets className="w-6 h-6 text-indigo-200 relative z-10 animate-pulse" />
              <span className="font-display font-bold text-xs text-white relative z-10 drop-shadow">
                Brea Maldita · {inkSecs}s
              </span>
            </div>
          )}
        </div>

        {/* Live rival status line */}
        <div className="relative z-10 flex items-center justify-between text-xs min-h-[20px]">
          {isShielded ? (
            <span className="flex items-center gap-1.5 font-semibold text-cyan-300 animate-pulse">
              <Shield className="w-3.5 h-3.5 shrink-0" />
              Rival protegido con Égida ({shieldSecs}s)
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

        {/* Quick Medieval Battle Emotes */}
        {onSendEmote && (
          <div className="relative z-10 pt-2 border-t border-amber-400/15">
            <div className="text-[10px] font-display font-bold text-stone-400 mb-1.5 flex items-center gap-1">
              <MessageSquare className="w-3 h-3 text-amber-300" />
              <span>Estandartes rápidos</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {BATTLE_EMOTES.map((emote) => (
                <button
                  key={emote}
                  type="button"
                  onClick={() => onSendEmote(emote)}
                  className="px-2 py-1.5 rounded-lg bg-[#09070B] hover:bg-[#191320] border border-amber-400/20 hover:border-amber-300/50 text-[11px] font-display font-bold text-[#EDE4D3] truncate transition-colors active:scale-95"
                >
                  {emote}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

