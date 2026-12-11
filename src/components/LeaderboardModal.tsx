import { RoyalEmblem } from './RoyalEmblem';
import { useEffect, useState } from 'react';
import { X, Trophy, Medal, Flame } from 'lucide-react';
import { LeaderboardEntry, PlayerProfile } from '../types/game';
import {
  AVATARS,
  getLeagueInfo,
  mergeLeaderboardWithPlayer,
} from '../utils/bingoEngine';

interface LeaderboardModalProps {
  profile: PlayerProfile;
  onClose: () => void;
}

export function LeaderboardModal({ profile, onClose }: LeaderboardModalProps) {
  const [sortBy, setSortBy] = useState<'trophies' | 'bestScore'>('trophies');
  const [serverEntries, setServerEntries] = useState<LeaderboardEntry[]>([]);
  const [connection, setConnection] = useState<'loading' | 'online' | 'offline'>('loading');

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    fetch('/api/leaderboard', { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error('Ranking unavailable');
        return res.json();
      })
      .then((data) => {
        if (!Array.isArray(data?.entries)) throw new Error('Invalid ranking response');
        if (active) {
          setServerEntries(data.entries);
          setConnection('online');
        }
      })
      .catch(() => {
        if (active) setConnection('offline');
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, []);

  const loading = connection === 'loading';
  const entries = mergeLeaderboardWithPlayer(serverEntries, profile, sortBy);
  const playerRank = connection === 'online' ? entries.findIndex((e) => e.isPlayer) + 1 : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="leaderboard-title"
    >
      <div className="w-full max-w-xl rounded-[26px] p-[3px] bg-gradient-to-b from-amber-300/75 via-amber-700/50 to-stone-950 shadow-[0_24px_54px_rgba(0,0,0,0.85)]">
        <div className="rounded-[23px] bg-gradient-to-b from-[#231B26] via-[#16121A] to-[#0D0A10] shadow-[inset_0_2px_4px_rgba(255,220,165,0.14)] overflow-hidden flex flex-col max-h-[86vh]">
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-amber-400/20 bg-[#120E15]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-b from-amber-300 to-amber-600 border-b-2 border-amber-900 shadow flex items-center justify-center">
                <Trophy className="w-5 h-5 text-stone-950" />
              </div>
              <h2
                id="leaderboard-title"
                className="font-display text-lg sm:text-xl font-black text-[#FAF3E0] drop-shadow"
              >
                Salón de Leyendas · {connection === 'online' ? 'En Vivo' : loading ? 'Conectando' : 'Local'}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar ranking"
              className="p-2 rounded-xl bg-[#0A080C] border border-amber-400/20 text-stone-300 hover:text-white hover:border-amber-400/60 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* 3D Segmented Filter Bar */}
          <div className="px-5 py-3 bg-[#0E0B11] border-b border-amber-400/15 flex flex-wrap items-center justify-between gap-3 shadow-[inset_0_2px_6px_rgba(0,0,0,0.65)]">
            <div className="flex items-center gap-1.5 p-1 bg-[#08060A] rounded-xl border border-amber-400/15">
              <button
                type="button"
                onClick={() => setSortBy('trophies')}
                className={`px-3.5 py-1.5 text-xs font-display font-extrabold rounded-lg transition-all whitespace-nowrap shrink-0 ${
                  sortBy === 'trophies'
                    ? 'bg-gradient-to-b from-amber-300 to-amber-600 text-stone-950 border-b-2 border-amber-900 shadow'
                    : 'text-stone-300 hover:text-white'
                }`}
              >
                Trofeos del Reino
              </button>
              <button
                type="button"
                onClick={() => setSortBy('bestScore')}
                className={`px-3.5 py-1.5 text-xs font-display font-extrabold rounded-lg transition-all whitespace-nowrap shrink-0 ${
                  sortBy === 'bestScore'
                    ? 'bg-gradient-to-b from-amber-300 to-amber-600 text-stone-950 border-b-2 border-amber-900 shadow'
                    : 'text-stone-300 hover:text-white'
                }`}
              >
                Récord de Gloria
              </button>
            </div>

            <div className="rounded-xl bg-[#08060A] border border-amber-400/30 px-3 py-1.5 text-xs text-stone-300 flex items-center gap-2">
              <span>Tu rango:</span>
              <span className="font-mono-tabular font-black text-amber-300 text-sm">
                {playerRank === null ? '—' : `#${playerRank}`}
              </span>
            </div>
          </div>

          {connection === 'offline' && (
            <p role="status" className="px-5 py-3 bg-amber-950/40 text-xs text-amber-200 border-b border-amber-400/20">
              Ranking en vivo no disponible. Se muestran tus estadísticas locales, sin posición global.
            </p>
          )}

          {/* List */}
          <div className="overflow-y-auto p-4 space-y-2.5">
            {loading ? (
              <div className="py-10 text-center text-sm text-stone-400">
                Consultando pergaminos del reino...
              </div>
            ) : (
              entries.map((entry, idx) => {
                const rank = connection === 'online' ? idx + 1 : null;
                const avatar =
                  AVATARS.find((a) => a.id === entry.avatarId) || AVATARS[0];
                const league = getLeagueInfo(entry.trophies);

                return (
                  <div
                    key={entry.id}
                    className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl border-b-4 transition-colors ${
                      entry.isPlayer
                        ? 'bg-gradient-to-r from-amber-500/20 via-amber-700/15 to-[#16111B] border-amber-600 ring-1 ring-amber-400/65 shadow-lg'
                        : rank !== null && rank <= 3
                        ? 'bg-gradient-to-b from-[#2A202D] to-[#1A141E] border-[#0A070C] shadow-md'
                        : 'bg-[#120E16]/90 border-[#07050A]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center font-mono-tabular font-black text-xs shrink-0 shadow-inner ${
                          rank === 1
                            ? 'bg-gradient-to-b from-amber-300 to-amber-600 text-stone-950'
                            : rank === 2
                            ? 'bg-gradient-to-b from-stone-200 to-stone-400 text-stone-950'
                            : rank === 3
                            ? 'bg-gradient-to-b from-orange-300 to-orange-700 text-stone-950'
                            : 'bg-[#09070B] text-stone-400 border border-amber-400/15'
                        }`}
                      >
                        {rank === null ? '—' : rank <= 3 ? <Medal className="w-4 h-4" /> : `#${rank}`}
                      </div>

                      <div
                        className={`w-10 h-10 rounded-xl bg-gradient-to-br ${avatar.bg} border border-amber-200/40 shadow-[inset_0_2px_2px_rgba(255,255,255,0.4)] flex items-center justify-center text-base shrink-0`}
                      >
                        <RoyalEmblem id={avatar.id} />
                      </div>

                      <div className="min-w-0">
                        <div className="font-display font-extrabold text-sm text-[#FAF3E0] truncate flex items-center gap-2">
                          <span>{entry.name}</span>
                          {entry.isPlayer && (
                            <span className="text-[11px] font-bold text-amber-300">
                              · Tú
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-stone-300 flex items-center gap-1.5">
                          <span className={league.color}>{league.name}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">{entry.wins} victorias</span>
                          <span aria-hidden="true">·</span>
                          <span>{entry.country}</span>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#09070B] border border-amber-400/15 px-3 py-1.5 text-right shrink-0 shadow-[inset_0_2px_5px_rgba(0,0,0,0.85)]">
                      <div className="font-mono-tabular font-black text-sm text-[#FAF3E0] flex items-center justify-end gap-1">
                        {sortBy === 'trophies' ? (
                          <>
                            <span>{entry.trophies.toLocaleString('es-ES')}</span>
                            <span className="text-amber-400">🏆</span>
                          </>
                        ) : (
                          <>
                            <Flame className="w-3.5 h-3.5 text-rose-400" />
                            <span>{entry.bestScore.toLocaleString('es-ES')}</span>
                          </>
                        )}
                      </div>
                      <div className="text-[11px] text-stone-400 font-mono-tabular">
                        {sortBy === 'trophies'
                          ? `Récord ${entry.bestScore.toLocaleString('es-ES')}`
                          : `${entry.trophies.toLocaleString('es-ES')} trofeos`}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
