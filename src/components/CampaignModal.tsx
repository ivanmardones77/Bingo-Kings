import { RoyalChampionArt } from './RoyalChampionArt';
import { Check, Coins, Crown, Lock, Play, Swords, X, Zap } from 'lucide-react';
import { CampaignBoss, PlayerProfile } from '../types/game';
import { ARENA_MODES, AVATARS, CAMPAIGN_BOSSES } from '../utils/bingoEngine';

interface CampaignModalProps {
  profile: PlayerProfile;
  onChallengeBoss: (boss: CampaignBoss) => void;
  onClose: () => void;
}

export function CampaignModal({
  profile,
  onChallengeBoss,
  onClose,
}: CampaignModalProps) {
  const clearedCount = Math.min(5, Math.max(0, profile.campaignStage ?? 0));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Campaña de los Cinco Señores"
    >
      <div className="w-full max-w-2xl rounded-[26px] p-[3px] bg-gradient-to-b from-amber-300/75 via-amber-700/45 to-stone-950 shadow-[0_24px_54px_rgba(0,0,0,0.88)] animate-pop-in">
        <div className="rounded-[23px] bg-gradient-to-b from-[#241B27] via-[#16121B] to-[#0D0A10] p-5 sm:p-6 shadow-[inset_0_2px_4px_rgba(255,220,165,0.16)] max-h-[88vh] flex flex-col">
          <div className="flex items-center justify-between gap-3 pb-3.5 mb-4 border-b border-amber-400/20 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-b from-amber-300 to-amber-600 border-b-2 border-amber-950 flex items-center justify-center shadow shrink-0">
                <Crown className="w-4 h-4 text-stone-950" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-lg font-black text-[#FAF3E0] truncate">
                  Campaña de los Cinco Señores
                </h2>
                <p className="text-xs text-stone-300">
                  {clearedCount}/5 señores derrotados · Conquista cada bastión para abrir el Trono
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar campaña"
              className="p-2 rounded-xl bg-[#09070B] border border-amber-400/20 text-stone-300 hover:text-amber-100 hover:border-amber-400/50 transition-colors shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-3 overflow-y-auto pr-1">
            {CAMPAIGN_BOSSES.map((boss, idx) => {
              const isCleared = idx < clearedCount;
              const isCurrent = idx === clearedCount || (clearedCount >= 5 && idx === 4);
              const isUnlocked = idx <= clearedCount;
              const avatar = AVATARS.find((a) => a.id === boss.avatarId) || AVATARS[0];
              const arenaName = ARENA_MODES[boss.arenaMode].name;

              return (
                <div
                  key={boss.id}
                  className={`royal-campaign-row rounded-2xl p-3.5 sm:p-4 border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isCurrent && !isCleared
                      ? 'bg-gradient-to-b from-amber-500/20 via-amber-900/25 to-[#120E15] border-amber-300/80 shadow-[0_0_24px_rgba(245,158,11,0.2)]'
                      : isCleared
                      ? 'bg-[#0D1311]/90 border-emerald-400/35'
                      : 'bg-[#09070B]/95 border-white/10 opacity-65'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`royal-campaign-portrait w-12 h-12 rounded-xl bg-gradient-to-br ${avatar.bg} border border-amber-200/50 flex items-center justify-center text-2xl shrink-0 shadow`}
                    >
                      <RoyalChampionArt name={boss.name} avatarId={avatar.id} bossId={boss.id} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-display font-bold text-amber-300">
                        {boss.title} · {arenaName}
                      </div>
                      <div className="royal-champion-name font-display font-black text-sm sm:text-base text-[#FAF3E0] truncate">
                        {boss.name}
                      </div>
                      <div className="text-xs text-stone-300 mt-0.5">{boss.ruleLabel}</div>
                      <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-mono-tabular font-bold mt-1.5">
                        <span className="text-amber-300 inline-flex items-center gap-1">
                          <Coins className="w-3 h-3" />+{boss.rewardCoins} oro
                        </span>
                        <span className="text-emerald-300">+{boss.rewardTrophies} 🏆</span>
                        <span className="text-sky-300 inline-flex items-center gap-1">
                          <Zap className="w-3 h-3" />+{boss.rewardTokens} sellos
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 justify-end">
                    {isCleared && (
                      <span className="inline-flex items-center gap-1 text-xs font-display font-bold text-emerald-300 mr-1">
                        <Check className="w-4 h-4" />
                        Vencido
                      </span>
                    )}
                    {isUnlocked ? (
                      <button
                        type="button"
                        onClick={() => onChallengeBoss(boss)}
                        className={`px-4 py-2 rounded-xl border-b-[3px] font-display font-black text-xs flex items-center gap-1.5 transition-all active:translate-y-[1px] whitespace-nowrap ${
                          isCurrent && !isCleared
                            ? 'bg-gradient-to-b from-amber-300 via-amber-500 to-orange-700 hover:from-amber-200 hover:to-orange-600 border-amber-950 text-stone-950 shadow'
                            : 'bg-[#1D1622] hover:bg-[#2B2032] border border-amber-400/30 border-b-black text-[#FAF3E0]'
                        }`}
                      >
                        {isCleared ? <Swords className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-stone-950" />}
                        <span>{isCleared ? 'Revancha' : 'Desafiar'}</span>
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#09070B] border border-white/10 text-xs font-display font-bold text-stone-500 whitespace-nowrap">
                        <Lock className="w-3.5 h-3.5" />
                        <span>Bloqueado</span>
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
