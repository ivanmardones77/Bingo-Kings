export type BingoLetter = 'B' | 'I' | 'N' | 'G' | 'O';

export type GamePhase = 'LOBBY' | 'MATCHMAKING' | 'PVP_WAITING' | 'PLAYING' | 'ROUND_OVER';

export type ArenaMode = 'classic' | 'mirror' | 'turbo';

export type PowerUpId =
  | 'wild'
  | 'scan'
  | 'freeze'
  | 'double'
  | 'ink'
  | 'shield'
  | 'magnet'
  | 'overdrive';

export interface PowerUpMeta {
  id: PowerUpId;
  name: string;
  shortDesc: string;
  cost: number;
  category: 'ataque' | 'defensa' | 'tablero';
}

export interface ArenaMeta {
  id: ArenaMode;
  name: string;
  subtitle: string;
  durationSec: number;
  ballIntervalMs: number;
  energyMult: number;
}

export interface BingoCell {
  row: number;
  col: number;
  letter: BingoLetter;
  number: number; // 0 for FREE
  isFree: boolean;
  marked: boolean;
  markedByWild?: boolean;
  markedAt?: number;
  justMarked?: boolean;
  wrongShake?: boolean;
  inkHitsLeft?: number; // >0 means obscured by rival ink attack, tap to scrub
  iceHitsLeft?: number; // >0 means frosted by rival freeze attack, tap to crack
}

export interface CalledBall {
  letter: BingoLetter;
  number: number;
  calledAt: number;
  isCursed?: boolean;
}

export interface BingoPattern {
  id: string;
  name: string;
  points: number;
  cells: [number, number][];
}

export interface FloatingScore {
  id: number;
  text: string;
  color: string;
  row: number;
  col: number;
}

export interface SkillChallenge {
  id: number;
  type: 'TAP_HIGHEST' | 'RAPID_CHARGE';
  title: string;
  instruction: string;
  targetRow: number;
  targetCol: number;
  clicksRequired: number;
  clicksDone: number;
  expiresAt: number;
  rewardText: string;
}

export interface RivalProfile {
  name: string;
  avatarId: string;
  trophies: number;
  league: string;
  skillFactor: number;
}

export interface RivalState {
  profile: RivalProfile;
  card: BingoCell[][];
  score: number;
  bingosClaimed: number;
  frozenUntil: number;
  inkedUntil: number;
  shieldedUntil: number;
  lastActionText: string;
  nearBingo: boolean;
  isHumanPvp?: boolean;
}

export type RelicId = 'chalice' | 'crown' | 'hourglass' | 'phoenix';

export interface MythicRelicMeta {
  id: RelicId;
  name: string;
  effectDesc: string;
  manaSpeedMult: number;
  passiveManaPerSec: number;
  scoreBonusMult: number;
  perfectWindowBonusMs: number;
  cursedBonusMult: number;
  bingoBonusMult: number;
  startManaBonus: number;
  imageKey: 'relicChalice' | 'relicCrown' | 'relicHourglass' | 'relicPhoenix';
  accentClass: string;
}

export interface ActiveRelicBonuses {
  manaSpeedMult: number;
  passiveManaPerSec: number;
  scoreBonusMult: number;
  perfectWindowBonusMs: number;
  cursedBonusMult: number;
  bingoBonusMult: number;
  startManaBonus: number;
}

export interface PlayerProfile {
  clientId: string;
  name: string;
  avatarId: string;
  trophies: number;
  coins: number;
  xp: number;
  bestScore: number;
  wins: number;
  gamesPlayed: number;
  winStreak: number;
  dailyStreak: number;
  lastClaimDate: string | null;
  freePowerTokens: number;
  loadout: PowerUpId[]; // 3 selected power-ups
  equippedRelics?: RelicId[]; // up to 2 passive Mythic Relics
  clanId?: string | null;
}

export type ClanEmblemId = 'dragon' | 'lion' | 'iron' | 'raven' | 'griffin' | 'crown';

export interface ClanMember {
  id: string;
  name: string;
  avatarId: string;
  role: 'Maestre' | 'Capitán' | 'Caballero';
  donatedGold: number;
  weeklyWarPoints: number;
  isPlayer?: boolean;
}

export interface ClanActivity {
  id: string;
  text: string;
  timestamp: number;
}

export interface MedievalClan {
  id: string;
  name: string;
  tag: string;
  motto: string;
  emblemId: ClanEmblemId;
  level: number;
  treasuryGold: number;
  warPoints: number;
  warWins: number;
  maxMembers: number;
  members: ClanMember[];
  activities: ClanActivity[];
}

export interface ClanWarState {
  weekLabel: string;
  endsAtMs: number;
  playerClanId: string | null;
  clans: MedievalClan[];
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  avatarId: string;
  trophies: number;
  bestScore: number;
  wins: number;
  country: string;
  isPlayer?: boolean;
}

export interface DailyRewardDay {
  day: number;
  label: string;
  coins: number;
  tokens: number;
  trophies: number;
  highlight?: boolean;
}

export interface ParticleBurstEvent {
  id: number;
  x: number;
  y: number;
  type:
    | 'perfect'
    | 'daub'
    | 'bingo'
    | 'freeze'
    | 'skill'
    | 'cursed'
    | 'ink'
    | 'wild'
    | 'scan'
    | 'magnet'
    | 'double'
    | 'shield'
    | 'overdrive';
}
