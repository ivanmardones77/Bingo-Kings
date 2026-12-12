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
  microHint: string;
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
  isTreasure?: boolean;
  markedByWild?: boolean;
  markedAt?: number;
  justMarked?: boolean;
  wrongShake?: boolean;
  inkHitsLeft?: number; // >0 means obscured by rival ink attack, tap to scrub
  iceHitsLeft?: number; // >0 means frosted by rival freeze attack, tap to crack
}

export type DaubStampId = 'classic' | 'swords' | 'crown' | 'chalice' | 'dragon';

export interface DaubStampMeta {
  id: DaubStampId;
  name: string;
  symbol: string;
  minWins: number;
  rankTitle: string;
}

export interface CampaignBoss {
  stage: number; // 1..5
  id: string;
  name: string;
  title: string;
  avatarId: string;
  trophies: number;
  league: string;
  skillFactor: number;
  arenaMode: ArenaMode;
  ruleLabel: string;
  startManaBonus: number;
  attackFreqMult: number;
  goldMult: number;
  rewardCoins: number;
  rewardTrophies: number;
  rewardTokens: number;
}

export interface DailyBlessing {
  id: string;
  name: string;
  effectDesc: string;
  manaSpeedMult: number;
  passiveManaPerSec: number;
  scoreMult: number;
  goldMult: number;
  perfectWindowBonusMs: number;
  startManaBonus: number;
  bingoMult: number;
}

export interface MatchHistoryEntry {
  siegeLevel?:number;
  blackjackHands?: string;
  goldNet?:number;goldStaked?:number;
  id: string;
  playedAt: number;
  opponentName: string;
  arenaName: string;
  playerScore: number;
  rivalScore: number;
  won: boolean;
  draw: boolean;
  bingosCount: number;
  perfects: number;
  wasPvp: boolean;
  bossStage?: number;
  adventureId?: string; // Encounter identity, absent in legacy history.
}

export interface PlayerStats {
  goldWagered?:number;goldWon?:number;goldLost?:number;
  totalPerfects: number;
  totalBingos: number;
  totalDaubs: number;
  totalTreasures: number;
  totalCoinsEarned: number;
  bestWinStreak: number;
  highestCombo: number;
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
  cardIndex?: number;
}

export interface FloatingScore {
  id: number;
  text: string;
  color: string;
  row: number;
  col: number;
  cardIndex?: number;
}

export interface SkillChallenge {
  id: number;
  type: 'TAP_HIGHEST' | 'RAPID_CHARGE';
  title: string;
  instruction: string;
  cardIndex: number;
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
  shieldImpactAt?: number;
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

export type DailyQuestMetric =
  | 'matches_played'
  | 'matches_won'
  | 'perfect_daubs'
  | 'spells_cast'
  | 'diagonal_bingos'
  | 'bingos_claimed'
  | 'cursed_purified';

export interface DailyQuestItem {
  id: string;
  title: string;
  description: string;
  metric: DailyQuestMetric;
  target: number;
  progress: number;
  rewardCoins: number;
  rewardTokens: number;
  rewardWarPoints: number;
  claimed: boolean;
}

export interface DailyQuestsState {
  date: string;
  quests: DailyQuestItem[];
}

export interface PlayerProfile {
  siegeProgress?:{defense?:number[];catapult?:number[]};
  siegeStats?:{defense:{games:number;wins:number};catapult:{games:number;wins:number}};
  goldTable?:{game:'poker'|'blackjack';id:string;balance:number;opening:number;state:unknown;done:boolean};
  goldReceipts?:string[];
  cardCollection?: {owned?:string[];equipped?:string;hands?:number;date?:string;dailyWins?:number};
  clientId: string;
  name: string;
  avatarId: string;
  trophies: number;
  coins: number;
  xp: number;
  progressionClaimedLevel?: number; // Highest XP-level reward already collected; absent in legacy saves.
  bestScore: number;
  wins: number;
  blackjack?: { games:number; wins:number; draws:number; naturals:number; lastId:string; cleared?:number; duelsWon?:number; casts?:number;
    daily?:{date:string;gold:number;casts:number;duels:number;wins:number;series:number} };
  gamesPlayed: number;
  winStreak: number;
  dailyStreak: number;
  lastClaimDate: string | null;
  freePowerTokens: number;
  loadout: PowerUpId[]; // 3 selected power-ups
  equippedRelics?: RelicId[]; // up to 2 passive Mythic Relics
  relicLevels?: Partial<Record<RelicId, number>>; // level 1..5 per relic
  dailyQuests?: DailyQuestsState;
  preferredCardCount?: 1 | 2;
  softAssistEnabled?: boolean;
  relaxedMode?: boolean;
  daubStamp?: DaubStampId;
  campaignStage?: number; // 0..5 defeated lords
  adventureCleared?: string[]; // Optional route conquests; independent of the five lords.
  stats?: PlayerStats;
  matchHistory?: MatchHistoryEntry[];
  clanId?: string | null;
  cosmetics?: Partial<Record<'portrait' | 'title' | 'frame' | 'banner', string>>; // optional local cosmetic selections
  forgeOwned?: string[]; // Permanent cosmetic purchases from Royal Forge; absent in legacy saves.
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
