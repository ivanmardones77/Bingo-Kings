import type { PlayerProfile } from '../types/game';

// XP is lifetime experience, not a spendable currency. Level 1 starts at 0.
// Cost of entering levels 2-5: 200; 6-10: 350; 11-20: 500; thereafter: 750.
export const MAX_XP = Number.MAX_SAFE_INTEGER;
const MAX_LEVEL = 20 + Math.floor((MAX_XP - 7550) / 750);
const int = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
const positiveLevel = (v: unknown): v is number => int(v) && v >= 1 && v <= MAX_LEVEL;
export const xpCount = (v: unknown): number => int(v) ? v : 0;
export function xpThreshold(level: number): number {
  if (!positiveLevel(level)) return Infinity;
  if (level <= 5) return (level - 1) * 200;
  if (level <= 10) return 800 + (level - 5) * 350;
  if (level <= 20) return 2550 + (level - 10) * 500;
  return 7550 + (level - 20) * 750;
}
export function levelForXP(value: unknown): number {
  const xp = xpCount(value);
  if (xp < 800) return 1 + Math.floor(xp / 200);
  if (xp < 2550) return 5 + Math.floor((xp - 800) / 350);
  if (xp < 7550) return 10 + Math.floor((xp - 2550) / 500);
  return Math.min(MAX_LEVEL, 20 + Math.floor((xp - 7550) / 750));
}
export function levelReward(level: number) {
  if (!positiveLevel(level) || level === 1) return { gold: 0, tokens: 0 };
  return { gold: 40 + (level % 5 === 0 ? 40 : 0), tokens: level % 10 === 0 ? 1 : 0 };
}
// Closed-form sum; no loop proportional to XP or number of levels.
export function rewardBetween(claimed: number, earned: number) {
  if (!positiveLevel(claimed) || !positiveLevel(earned) || earned <= claimed) return { gold: 0, tokens: 0, levels: 0 };
  const levels = earned - claimed;
  return { levels, gold: 40 * (levels + Math.floor(earned / 5) - Math.floor(claimed / 5)), tokens: Math.floor(earned / 10) - Math.floor(claimed / 10) };
}
export function progression(profile: Pick<PlayerProfile,'xp'|'progressionClaimedLevel'>) {
  const xp = xpCount(profile.xp), level = levelForXP(xp), floor = xpThreshold(level), ceiling = xpThreshold(level + 1);
  const marker = profile.progressionClaimedLevel;
  // An absent marker is a legacy save, not an error. A corrupt marker must never be reset to 1 to grant rewards again.
  const valid = int(profile.xp) && (marker === undefined || positiveLevel(marker));
  const claimed = marker === undefined ? 1 : positiveLevel(marker) ? marker : level;
  const pending = valid ? rewardBetween(claimed, level) : { levels: 0, gold: 0, tokens: 0 };
  const maxed = !Number.isFinite(ceiling);
  return { xp, level, floor, ceiling, maxed, into: xp-floor, needed: maxed ? 0 : ceiling-floor, remaining: maxed ? 0 : ceiling-xp, percent: maxed ? 100 : Math.floor(100 * (xp-floor)/(ceiling-floor)), claimed, valid, pending };
}
export function applyProgressionClaim<T extends PlayerProfile>(profile: T): T {
  const p = progression(profile);
  if (!p.valid || p.pending.levels === 0 || !int(profile.coins) || !int(profile.freePowerTokens)) return profile;
  const coins=profile.coins+p.pending.gold, freePowerTokens=profile.freePowerTokens+p.pending.tokens;
  if (!int(coins) || !int(freePowerTokens)) return profile;
  return {...profile, coins, freePowerTokens, progressionClaimedLevel:p.level};
}
export type ProgressionStorage = Pick<Storage,'getItem'|'setItem'>;
export type ClaimResult = {ok:true;profile:PlayerProfile;gold:number;tokens:number;levels:number}|{ok:false;reason:'none'|'stale'|'storage'|'invalid'};
const SAVE_KEY = 'bingo75_profile';
// Claims are synchronous in a single active game. Preserve unknown saved fields,
// check the stored reward ledger and balances, and commit all three values in one setItem.
// This does not turn localStorage into an authoritative cross-device/multi-tab backend.
export function claimSavedProgression(profile:PlayerProfile, storage:ProgressionStorage):ClaimResult {
  const summary=progression(profile);
  if(!summary.valid) return {ok:false,reason:'invalid'};
  if(!summary.pending.levels) return {ok:false,reason:'none'};
  const next=applyProgressionClaim(profile);
  if(next===profile) return {ok:false,reason:'invalid'};
  try {
    const raw=storage.getItem(SAVE_KEY);
    if(raw===null) return {ok:false,reason:'stale'};
    const saved=JSON.parse(raw);
    if(!saved || typeof saved!=='object' || Array.isArray(saved)) return {ok:false,reason:'invalid'};
    // Compare reward-critical inputs; preserve other persisted fields verbatim.
    if(typeof profile.clientId!=='string' || !profile.clientId || saved.clientId!==profile.clientId || saved.xp!==profile.xp || saved.coins!==profile.coins || saved.freePowerTokens!==profile.freePowerTokens || saved.progressionClaimedLevel!==profile.progressionClaimedLevel) return {ok:false,reason:'stale'};
    if(storage.getItem(SAVE_KEY)!==raw) return {ok:false,reason:'stale'};
    storage.setItem(SAVE_KEY,JSON.stringify({...saved,coins:next.coins,freePowerTokens:next.freePowerTokens,progressionClaimedLevel:next.progressionClaimedLevel}));
    return {ok:true,profile:next,...summary.pending};
  } catch {return {ok:false,reason:'storage'};}
}
