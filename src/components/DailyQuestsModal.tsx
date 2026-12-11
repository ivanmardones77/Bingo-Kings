import {getTodayDateString} from '../utils/bingoEngine';
import { Check, Coins, ScrollText, Shield, Sparkles, X, Zap } from 'lucide-react';
import { DailyQuestItem, PlayerProfile } from '../types/game';

interface DailyQuestsModalProps {
  profile: PlayerProfile;
  quests: DailyQuestItem[];
  onClaimQuest: (questId: string) => void;
  onClose: () => void;
}

export function DailyQuestsModal({
  profile,
  quests,
  onClaimQuest,
  onClose,
}: DailyQuestsModalProps) {
  const day=profile.blackjack?.daily;
  const bj=day?.date===getTodayDateString()?day:undefined;
  const readyCount = quests.filter((q) => !q.claimed && q.progress >= q.target).length;
  const hasClan = Boolean(profile.clanId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Misiones Diarias del Reino"
    >
      <div className="w-full max-w-lg rounded-[26px] p-[3px] bg-gradient-to-b from-amber-300/75 via-amber-700/45 to-stone-950 shadow-[0_24px_54px_rgba(0,0,0,0.88)] animate-pop-in">
        <div className="max-h-[90dvh] overflow-y-auto rounded-[23px] bg-gradient-to-b from-[#241B27] via-[#16121B] to-[#0D0A10] p-5 sm:p-6 shadow-[inset_0_2px_4px_rgba(255,220,165,0.16)]">
          <div className="flex items-center justify-between gap-3 pb-3.5 mb-4 border-b border-amber-400/20">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-b from-amber-300 to-amber-600 border-b-2 border-amber-950 flex items-center justify-center shadow shrink-0">
                <ScrollText className="w-4 h-4 text-stone-950" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-lg font-black text-[#FAF3E0] truncate">
                  Misiones Diarias del Reino
                </h2>
                <p className="text-xs text-stone-300">
                  {readyCount > 0
                    ? `${readyCount} recompensa${readyCount > 1 ? 's' : ''} lista${readyCount > 1 ? 's' : ''} para reclamar`
                    : 'Completa encargos hoy para ganar oro, sellos y gloria'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar misiones"
              className="p-2 rounded-xl bg-[#09070B] border border-amber-400/20 text-stone-300 hover:text-amber-100 hover:border-amber-400/50 transition-colors shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-3">
            <section className="p-3 rounded-xl bg-black/30 border border-amber-300/30 text-sm text-amber-100">
              <strong>Blackjack Kings · {bj?.gold??0}/450 de oro hoy</strong>
              <p>Victorias {Math.min(3,bj?.wins??0)}/3 · Hechizos {Math.min(3,bj?.casts??0)}/3 · Duelo {Math.min(1,bj?.duels??0)}/1</p>
              <small>25 de oro por objetivo, abonados automáticamente hasta el límite diario.</small>
            </section>
            {quests.map((q) => {
              const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
              const isDone = q.progress >= q.target;
              const canClaim = isDone && !q.claimed;

              return (
                <div
                  key={q.id}
                  className={`rounded-2xl p-3.5 sm:p-4 border transition-all ${
                    q.claimed
                      ? 'bg-[#0C0A0F]/80 border-white/10 opacity-75'
                      : canClaim
                      ? 'bg-gradient-to-b from-emerald-500/18 via-emerald-950/35 to-[#0D1312] border-emerald-400/70 shadow-[0_0_20px_rgba(16,185,129,0.2)]'
                      : 'bg-[#09070B]/95 border-amber-400/20 shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-display font-extrabold text-sm text-[#FAF3E0]">
                        {q.title}
                      </div>
                      <div className="text-xs text-stone-300 mt-0.5">{q.description}</div>
                    </div>
                    <span className="font-mono-tabular font-black text-xs text-amber-300 shrink-0">
                      {q.progress}/{q.target}
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-2.5 h-2.5 rounded-full bg-[#060508] border border-amber-400/20 p-0.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isDone
                          ? 'bg-gradient-to-r from-emerald-300 to-teal-400'
                          : 'bg-gradient-to-r from-amber-300 to-orange-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  {/* Rewards & Claim Action */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono-tabular font-bold">
                      <span className="inline-flex items-center gap-1 text-amber-300">
                        <Coins className="w-3.5 h-3.5" />+{q.rewardCoins} oro
                      </span>
                      <span className="inline-flex items-center gap-1 text-sky-300">
                        <Zap className="w-3.5 h-3.5" />+{q.rewardTokens} sello{q.rewardTokens > 1 ? 's' : ''}
                      </span>
                      {hasClan && (
                        <span className="inline-flex items-center gap-1 text-emerald-300">
                          <Shield className="w-3.5 h-3.5" />+{q.rewardWarPoints} guerra
                        </span>
                      )}
                    </div>

                    {q.claimed ? (
                      <span className="inline-flex items-center gap-1 text-xs font-display font-bold text-emerald-300">
                        <Check className="w-4 h-4" />
                        Reclamada
                      </span>
                    ) : canClaim ? (
                      <button
                        type="button"
                        onClick={() => onClaimQuest(q.id)}
                        className="px-3.5 py-1.5 rounded-xl bg-gradient-to-b from-emerald-300 via-emerald-500 to-teal-700 hover:from-emerald-200 hover:to-teal-600 border-b-[3px] border-teal-950 text-stone-950 font-display font-black text-xs flex items-center gap-1.5 shadow transition-all active:translate-y-[1px]"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Reclamar Botín</span>
                      </button>
                    ) : (
                      <span className="text-[11px] font-display font-semibold text-stone-400">
                        En progreso
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
