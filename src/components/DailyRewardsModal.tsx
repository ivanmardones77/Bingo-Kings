import { X, Gift, Check, Coins, Zap, Trophy } from 'lucide-react';
import { DailyRewardDay, PlayerProfile } from '../types/game';
import { DAILY_REWARDS, getTodayDateString } from '../utils/bingoEngine';

interface DailyRewardsModalProps {
  profile: PlayerProfile;
  onClaim: (reward: DailyRewardDay) => void;
  onClose: () => void;
}

export function DailyRewardsModal({
  profile,
  onClaim,
  onClose,
}: DailyRewardsModalProps) {
  const today = getTodayDateString();
  const alreadyClaimedToday = profile.lastClaimDate === today;
  const currentDayIndex = profile.dailyStreak % 7;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="daily-rewards-title"
    >
      <div className="w-full max-w-2xl rounded-[26px] p-[3px] bg-gradient-to-b from-amber-300/75 via-emerald-500/40 to-stone-950 shadow-[0_24px_54px_rgba(0,0,0,0.85)]">
        <div className="rounded-[23px] bg-gradient-to-b from-[#231B26] via-[#16121A] to-[#0D0A10] shadow-[inset_0_2px_4px_rgba(255,220,165,0.14)] overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-amber-400/20 bg-[#120E15]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-b from-amber-300 to-amber-600 border-b-2 border-amber-900 shadow flex items-center justify-center">
                <Gift className="w-5 h-5 text-stone-950" />
              </div>
              <h2
                id="daily-rewards-title"
                className="font-display text-lg sm:text-xl font-black text-[#FAF3E0] drop-shadow"
              >
                Tesoro del Reino · Racha de 7 Días
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar recompensas"
              className="p-2 rounded-xl bg-[#0A080C] border border-amber-400/20 text-stone-300 hover:text-white hover:border-amber-400/60 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="p-5">
            <div className="rounded-xl bg-[#0A080C] border border-amber-400/15 px-4 py-2.5 mb-4 flex flex-wrap items-center justify-between gap-2 shadow-[inset_0_2px_6px_rgba(0,0,0,0.8)]">
              <span className="text-xs sm:text-sm text-stone-300">
                Regresa cada día para reclamar el botín de la corona.
              </span>
              <span className="font-display font-extrabold text-xs sm:text-sm text-amber-300">
                Racha actual: {profile.dailyStreak}{' '}
                {profile.dailyStreak === 1 ? 'día' : 'días'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {DAILY_REWARDS.map((reward, idx) => {
                const isClaimed = alreadyClaimedToday
                  ? idx <
                    (profile.dailyStreak % 7 === 0 && profile.dailyStreak > 0
                      ? 7
                      : profile.dailyStreak % 7)
                  : idx < currentDayIndex;
                const isClaimableNow = !alreadyClaimedToday && idx === currentDayIndex;

                return (
                  <div
                    key={reward.day}
                    className={`rounded-2xl p-3.5 border-b-4 flex flex-col justify-between gap-2.5 transition-all ${
                      reward.highlight ? 'col-span-2' : ''
                    } ${
                      isClaimableNow
                        ? 'bg-gradient-to-b from-emerald-600/25 to-emerald-950/60 border-emerald-600 ring-2 ring-emerald-400/80 shadow-[0_0_24px_rgba(16,185,129,0.25)]'
                        : isClaimed
                        ? 'bg-[#09070B]/85 border-[#040306] opacity-70'
                        : reward.highlight
                        ? 'bg-gradient-to-b from-amber-500/25 to-[#161014] border-amber-800 ring-1 ring-amber-400/45'
                        : 'bg-gradient-to-b from-[#251C28] to-[#17121A] border-[#0A070C]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display font-extrabold text-sm text-[#FAF3E0]">
                        {reward.label}
                      </span>
                      {isClaimed && (
                        <div className="w-5 h-5 rounded-full bg-emerald-400 flex items-center justify-center">
                          <Check className="w-3.5 h-3.5 text-stone-950 stroke-[3]" />
                        </div>
                      )}
                    </div>

                    <div className="space-y-1 text-xs rounded-xl bg-[#09070B]/85 p-2.5 border border-amber-400/10">
                      <div className="flex items-center gap-1.5 text-amber-300 font-mono-tabular font-bold">
                        <Coins className="w-3.5 h-3.5 shrink-0" />
                        <span>+{reward.coins} oro</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-sky-300 font-mono-tabular font-bold">
                        <Zap className="w-3.5 h-3.5 shrink-0" />
                        <span>+{reward.tokens} cargas de maná</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-emerald-300 font-mono-tabular font-bold">
                        <Trophy className="w-3.5 h-3.5 shrink-0" />
                        <span>+{reward.trophies} trofeos</span>
                      </div>
                    </div>

                    {isClaimableNow ? (
                      <button
                        type="button"
                        onClick={() => onClaim(reward)}
                        className="w-full py-2 px-3 rounded-xl bg-gradient-to-b from-emerald-300 via-emerald-400 to-emerald-600 border-b-4 border-emerald-900 hover:brightness-105 active:translate-y-[2px] active:border-b-2 text-stone-950 font-display font-black text-xs transition-all whitespace-nowrap shadow-lg"
                      >
                        Reclamar Hoy
                      </button>
                    ) : (
                      <div className="text-[11px] font-bold text-stone-400">
                        {isClaimed ? 'Reclamado' : 'Próximamente'}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {alreadyClaimedToday && (
              <div className="mt-4 rounded-xl bg-[#0A080C] border border-amber-400/15 px-4 py-3 text-xs text-stone-300 flex items-center justify-between gap-3">
                <span>Ya reclamaste tu botín de hoy. ¡Nos vemos mañana!</span>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-1.5 rounded-xl bg-gradient-to-b from-stone-600 to-stone-800 border-b-2 border-stone-950 text-white font-display font-bold whitespace-nowrap shrink-0"
                >
                  Continuar
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
