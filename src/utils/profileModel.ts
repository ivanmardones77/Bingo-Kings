import type { MatchHistoryEntry, PlayerProfile } from '../types/game';
import { AVATARS, DAUB_STAMPS, DEFAULT_PLAYER_STATS, getLeagueInfo, getNobilityRank } from './bingoEngine';

// Read-only presentation model. No migrations, reward grants or storage writes.
export type ProfileTab = 'overview' | 'identity' | 'history' | 'collection' | 'achievements' | 'progression';
export type HistoryFilter = 'all' | 'won' | 'draw' | 'lost';
export const count = (n: unknown) => typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
export const fmt = (n: unknown) => count(n).toLocaleString('es-ES');
export const percent = (n: unknown, d: unknown): number | null => count(d) === 0 ? null : Math.min(100, Math.round(100 * count(n) / count(d)));
export function normalizedIdentity(name: string, avatarId: string) {
  const clean = name.trim().slice(0, 18);
  return clean && AVATARS.some(a => a.id === avatarId) ? {name: clean, avatarId} : null;
}
export function canEquipStamp(profile: PlayerProfile, id: string) {
  return DAUB_STAMPS.some(s => s.id === id && count(profile.wins) >= s.minWins);
}
export function career(profile: PlayerProfile) {
  const wins = count(profile.wins), games = count(profile.gamesPlayed);
  const stats = {...DEFAULT_PLAYER_STATS, ...profile.stats};
  const rank = getNobilityRank(wins);
  return {
    wins, games, rank, league: getLeagueInfo(count(profile.trophies)),
    winRate: percent(wins, games), precision: percent(stats.totalPerfects, stats.totalDaubs),
    stats, campaign: Math.min(5, count(profile.campaignStage)),
    nextRankProgress: rank.nextWins === null ? 100 : percent(wins, rank.nextWins) ?? 0,
    remainingWins: rank.nextWins === null ? 0 : Math.max(0, rank.nextWins - wins),
    streak: Math.max(count(stats.bestWinStreak), count(profile.winStreak)),
  };
}
export function historyOutcome(entry: MatchHistoryEntry): Exclude<HistoryFilter, 'all'> {
  return entry.won ? 'won' : entry.draw ? 'draw' : 'lost';
}
export function visibleHistory(profile: PlayerProfile, filter: HistoryFilter) {
  const history = Array.isArray(profile.matchHistory) ? profile.matchHistory.slice(0, 12) : [];
  return filter === 'all' ? history : history.filter(e => historyOutcome(e) === filter);
}
