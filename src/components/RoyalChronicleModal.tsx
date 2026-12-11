import { Award, Check, Crown, Flame, Gem, History, Lock, Sparkles, Trophy, X } from 'lucide-react';
import { DaubStampId, PlayerProfile } from '../types/game';
import {
  DAUB_STAMPS,
  DEFAULT_PLAYER_STATS,
  getNobilityRank,
} from '../utils/bingoEngine';

interface RoyalChronicleModalProps {
  profile: PlayerProfile;
  onSelectStamp: (stampId: DaubStampId) => void;
  onClose: () => void;
}

export function RoyalChronicleModal({
  profile,
  onSelectStamp,
  onClose,
}: RoyalChronicleModalProps) {
  const rank = getNobilityRank(profile.wins);
  const stats = profile.stats || DEFAULT_PLAYER_STATS;
  const history = profile.matchHistory || [];
  const activeStamp = profile.daubStamp || 'classic';
  const precisionPct =
    stats.totalDaubs > 0
      ? Math.round((stats.totalPerfects / stats.totalDaubs) * 100)
      : 0;
  const progressPct = rank.nextWins
    ? Math.min(100, Math.round((profile.wins / rank.nextWins) * 100))
    : 100;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Crónica Real y Sellos de Nobleza"
    >
      <div className="w-full max-w-2xl rounded-[26px] p-[3px] bg-gradient-to-b from-amber-300/75 via-amber-700/45 to-stone-950 shadow-[0_24px_54px_rgba(0,0,0,0.88)] animate-pop-in">
        <div className="rounded-[23px] bg-gradient-to-b from-[#241B27] via-[#16121B] to-[#0D0A10] p-5 sm:p-6 shadow-[inset_0_2px_4px_rgba(255,220,165,0.16)] max-h-[88vh] flex flex-col">
          {/* Modal Header */}
          <div className="flex items-center justify-between gap-3 pb-3.5 mb-4 border-b border-amber-400/20 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-b from-amber-300 to-amber-600 border-b-2 border-amber-950 flex items-center justify-center shadow shrink-0">
                <Crown className="w-4 h-4 text-stone-950" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-lg font-black text-[#FAF3E0] truncate">
                  Crónica Real y Nobleza
                </h2>
                <p className="text-xs text-stone-300">
                  Sellos de marcado, estadísticas históricas y hazañas de guerra
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar crónica real"
              className="p-2 rounded-xl bg-[#09070B] border border-amber-400/20 text-stone-300 hover:text-amber-100 hover:border-amber-400/50 transition-colors shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-5 overflow-y-auto pr-1">
            {/* Nobility Rank Progress */}
            <div className="rounded-2xl bg-[#09070B] border border-amber-400/25 p-4 shadow-[inset_0_3px_10px_rgba(0,0,0,0.85)]">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs text-stone-400">Título de Nobleza Actual</div>
                  <div className={`font-display font-black text-xl ${rank.color}`}>
                    {rank.title}
                  </div>
                </div>
                <div className="text-right font-mono-tabular">
                  <div className="text-xs text-stone-400">Victorias Totales</div>
                  <div className="font-black text-lg text-[#FAF3E0]">{profile.wins}</div>
                </div>
              </div>

              <div className="mt-3 h-2.5 rounded-full bg-[#15111A] border border-amber-400/20 p-0.5 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-300 to-orange-500 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="mt-1.5 text-[11px] text-stone-300 flex justify-between">
                <span>
                  {rank.nextTitle
                    ? `Próximo rango: ${rank.nextTitle} (${profile.wins}/${rank.nextWins} victorias)`
                    : '¡Has alcanzado el rango supremo del reino!'}
                </span>
                <span className="font-mono-tabular font-bold text-amber-300">
                  {progressPct}%
                </span>
              </div>
            </div>

            {/* Custom Daub Stamp Selector */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <h3 className="font-display font-extrabold text-sm text-[#FAF3E0] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>Sellos de Marcado en Cartón</span>
                </h3>
                <span className="text-[11px] text-stone-400">
                  Se graba al marcar números
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {DAUB_STAMPS.map((stamp) => {
                  const unlocked = profile.wins >= stamp.minWins;
                  const selected = activeStamp === stamp.id;
                  return (
                    <button
                      key={stamp.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => onSelectStamp(stamp.id)}
                      className={`rounded-xl p-2.5 text-center border-b-[3px] transition-all flex flex-col items-center gap-1 ${
                        selected
                          ? 'bg-gradient-to-b from-amber-400/25 to-[#1B1316] border border-amber-300 border-b-amber-800 text-[#FAF3E0] shadow'
                          : unlocked
                          ? 'bg-[#120E16] hover:bg-[#1B1522] border border-amber-400/20 border-b-black text-stone-200'
                          : 'bg-[#09070B] border border-white/10 border-b-black text-stone-500 cursor-not-allowed opacity-70'
                      }`}
                    >
                      <span className="text-xl leading-none">{stamp.symbol}</span>
                      <span className="font-display font-bold text-[11px] leading-tight">
                        {stamp.name}
                      </span>
                      <span className="text-[10px] font-mono-tabular text-amber-300/90 flex items-center gap-0.5">
                        {selected ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-300" />
                            <span className="text-emerald-300">Activo</span>
                          </>
                        ) : unlocked ? (
                          'Equipar'
                        ) : (
                          <>
                            <Lock className="w-2.5 h-2.5" />
                            <span>{stamp.minWins} vic.</span>
                          </>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Career Stats Grid */}
            <div>
              <h3 className="font-display font-extrabold text-sm text-[#FAF3E0] mb-2.5 flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-amber-300" />
                <span>Estadísticas del Campeón</span>
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <div className="rounded-xl bg-[#09070B] border border-amber-400/15 p-3">
                  <div className="text-[11px] text-stone-400">Precisión ¡PERFECTO!</div>
                  <div className="font-mono-tabular font-black text-lg text-amber-300 mt-0.5">
                    {precisionPct}% ({stats.totalPerfects})
                  </div>
                </div>
                <div className="rounded-xl bg-[#09070B] border border-amber-400/15 p-3">
                  <div className="text-[11px] text-stone-400">Bingos Cantados</div>
                  <div className="font-mono-tabular font-black text-lg text-emerald-300 mt-0.5 flex items-center gap-1">
                    <Award className="w-4 h-4" />
                    <span>{stats.totalBingos}</span>
                  </div>
                </div>
                <div className="rounded-xl bg-[#09070B] border border-amber-400/15 p-3">
                  <div className="text-[11px] text-stone-400">Mejor Puntuación</div>
                  <div className="font-mono-tabular font-black text-lg text-[#FAF3E0] mt-0.5">
                    {profile.bestScore.toLocaleString('es-ES')}
                  </div>
                </div>
                <div className="rounded-xl bg-[#09070B] border border-amber-400/15 p-3">
                  <div className="text-[11px] text-stone-400">Tesoros Hallados</div>
                  <div className="font-mono-tabular font-black text-lg text-amber-200 mt-0.5 flex items-center gap-1">
                    <Gem className="w-4 h-4 text-amber-300" />
                    <span>{stats.totalTreasures}</span>
                  </div>
                </div>
                <div className="rounded-xl bg-[#09070B] border border-amber-400/15 p-3">
                  <div className="text-[11px] text-stone-400">Racha Máx. Victorias</div>
                  <div className="font-mono-tabular font-black text-lg text-orange-300 mt-0.5 flex items-center gap-1">
                    <Flame className="w-4 h-4" />
                    <span>{Math.max(stats.bestWinStreak, profile.winStreak)}</span>
                  </div>
                </div>
                <div className="rounded-xl bg-[#09070B] border border-amber-400/15 p-3">
                  <div className="text-[11px] text-stone-400">Combo Furia Máx.</div>
                  <div className="font-mono-tabular font-black text-lg text-sky-300 mt-0.5">
                    ×{stats.highestCombo}
                  </div>
                </div>
              </div>
            </div>

            {/* Match History */}
            <div>
              <h3 className="font-display font-extrabold text-sm text-[#FAF3E0] mb-2.5 flex items-center gap-1.5">
                <History className="w-4 h-4 text-amber-300" />
                <span>Últimas Batallas ({history.length})</span>
              </h3>
              {history.length === 0 ? (
                <div className="rounded-xl bg-[#09070B] border border-amber-400/15 p-4 text-center text-xs text-stone-400">
                  Aún no hay batallas registradas en tu Crónica Real.
                </div>
              ) : (
                <div className="space-y-2">
                  {history.map((entry) => (
                    <div
                      key={entry.id}
                      className="rounded-xl bg-[#09070B] border border-amber-400/15 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 font-display font-extrabold">
                          <span
                            className={
                              entry.won
                                ? 'text-emerald-300'
                                : entry.draw
                                ? 'text-amber-300'
                                : 'text-rose-400'
                            }
                          >
                            {entry.won ? 'Victoria' : entry.draw ? 'Empate' : 'Derrota'}
                          </span>
                          <span className="text-stone-500" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-[#FAF3E0] truncate">
                            vs {entry.opponentName}
                          </span>
                        </div>
                        <div className="text-[11px] text-stone-400 mt-0.5">
                          {entry.arenaName}{!entry.blackjackHands && <> · {entry.bingosCount} Bingos · {entry.perfects} ¡Perfecto!</>}
                          {entry.wasPvp
                            ? ' · PvP'
                            : entry.bossStage
                            ? ` · Señor ${entry.bossStage}/5`
                            : ''}
                        </div>
                      </div>
                      <div className="font-mono-tabular font-black text-right shrink-0 text-[#FAF3E0]">
                        {entry.blackjackHands || entry.playerScore.toLocaleString('es-ES')}{' '}
                        <span className="text-stone-500">vs</span>{' '}
                        <span className="text-rose-300">
                          {entry.rivalScore.toLocaleString('es-ES')}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
