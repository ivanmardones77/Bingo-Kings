import {
  ActiveRelicBonuses,
  ArenaMeta,
  ArenaMode,
  BingoCell,
  BingoLetter,
  BingoPattern,
  CalledBall,
  CampaignBoss,
  ClanEmblemId,
  DailyBlessing,
  DailyQuestItem,
  DailyQuestMetric,
  DailyQuestsState,
  DailyRewardDay,
  DaubStampId,
  DaubStampMeta,
  LeaderboardEntry,
  MythicRelicMeta,
  PlayerProfile,
  PlayerStats,
  PowerUpId,
  PowerUpMeta,
  RelicId,
  RivalProfile,
} from '../types/game';

export const BINGO_LETTERS: BingoLetter[] = ['B', 'I', 'N', 'G', 'O'];

export const LETTER_RANGES: Record<BingoLetter, [number, number]> = {
  B: [1, 15],
  I: [16, 30],
  N: [31, 45],
  G: [46, 60],
  O: [61, 75],
};

export const LETTER_THEME: Record<
  BingoLetter,
  {
    bg: string;
    ballBg: string;
    border: string;
    text: string;
    badge: string;
  }
> = {
  B: {
    bg: 'bg-blue-600',
    ballBg: 'from-blue-400 to-blue-700',
    border: 'border-blue-400',
    text: 'text-blue-400',
    badge: 'bg-blue-500/20 text-blue-300',
  },
  I: {
    bg: 'bg-rose-600',
    ballBg: 'from-rose-400 to-rose-700',
    border: 'border-rose-400',
    text: 'text-rose-400',
    badge: 'bg-rose-500/20 text-rose-300',
  },
  N: {
    bg: 'bg-emerald-600',
    ballBg: 'from-emerald-400 to-emerald-700',
    border: 'border-emerald-400',
    text: 'text-emerald-400',
    badge: 'bg-emerald-500/20 text-emerald-300',
  },
  G: {
    bg: 'bg-amber-500',
    ballBg: 'from-amber-300 to-amber-600',
    border: 'border-amber-400',
    text: 'text-amber-300',
    badge: 'bg-amber-500/20 text-amber-300',
  },
  O: {
    bg: 'bg-violet-600',
    ballBg: 'from-violet-400 to-violet-700',
    border: 'border-violet-400',
    text: 'text-violet-400',
    badge: 'bg-violet-500/20 text-violet-300',
  },
};

export const ARENA_MODES: Record<ArenaMode, ArenaMeta> = {
  classic: {
    id: 'classic',
    name: 'Torneo del Rey',
    subtitle: '110s · Ritmo táctico · Orbes malditos',
    durationSec: 110,
    ballIntervalMs: 3200,
    energyMult: 1,
  },
  mirror: {
    id: 'mirror',
    name: 'Espejo Arcano',
    subtitle: '110s · Misma tabla exacta que tu rival',
    durationSec: 110,
    ballIntervalMs: 3100,
    energyMult: 1.15,
  },
  turbo: {
    id: 'turbo',
    name: 'Asedio Relámpago',
    subtitle: '75s · Orbes ágiles · Maná ×2',
    durationSec: 75,
    ballIntervalMs: 2250,
    energyMult: 2,
  },
};

export const POWERUP_CATALOG: PowerUpMeta[] = [
  {
    id: 'wild',
    name: 'Sello Real',
    shortDesc: 'Graba cualquier runa libre al instante.',
    microHint: 'Marca 1 libre',
    cost: 40,
    category: 'tablero',
  },
  {
    id: 'scan',
    name: 'Ojo de Oráculo',
    shortDesc: 'Revela orbes rezagados y sella 1 gratis.',
    microHint: 'Revela y sella',
    cost: 30,
    category: 'tablero',
  },
  {
    id: 'magnet',
    name: 'Imán Rúnico',
    shortDesc: 'Sella hasta 2 orbes cantados en tu mejor columna.',
    microHint: 'Sella columna',
    cost: 55,
    category: 'tablero',
  },
  {
    id: 'double',
    name: 'Furia ×2',
    shortDesc: 'Duplica todos tus puntos durante 10 segundos.',
    microHint: 'Puntos ×2 (10s)',
    cost: 35,
    category: 'tablero',
  },
  {
    id: 'freeze',
    name: 'Ventisca Rúnica',
    shortDesc: 'Congela la tabla rival 6s y rompe su racha.',
    microHint: 'Congela 6s',
    cost: 50,
    category: 'ataque',
  },
  {
    id: 'ink',
    name: 'Brea Maldita',
    shortDesc: 'Cubre 3 runas rivales con brea oscura 7s.',
    microHint: 'Tinta rival 7s',
    cost: 45,
    category: 'ataque',
  },
  {
    id: 'shield',
    name: 'Égida de Hierro',
    shortDesc: 'Purifica brea/hielo y bloquea 1 maldición.',
    microHint: 'Limpia + Escudo',
    cost: 30,
    category: 'defensa',
  },
  {
    id: 'overdrive',
    name: 'Golpe de Asedio',
    shortDesc: 'Suma +250 pts al instante y aviva tu combo.',
    microHint: '+250 pts directo',
    cost: 50,
    category: 'tablero',
  },
];

export const AVATARS = [
  { id: 'bolt', label: 'Espada', bg: 'from-amber-400 to-orange-700', symbol: '⚔️' },
  { id: 'crown', label: 'Monarca', bg: 'from-yellow-400 to-amber-700', symbol: '👑' },
  { id: 'flame', label: 'Dragón', bg: 'from-rose-500 to-red-800', symbol: '🐉' },
  { id: 'star', label: 'Archimago', bg: 'from-sky-400 to-indigo-700', symbol: '🔮' },
  { id: 'gem', label: 'Paladín', bg: 'from-emerald-400 to-teal-700', symbol: '🛡️' },
  { id: 'rocket', label: 'Fénix', bg: 'from-violet-500 to-purple-800', symbol: '🔥' },
];

export const CLAN_EMBLEMS: Record<
  ClanEmblemId,
  { id: ClanEmblemId; label: string; symbol: string; bg: string; border: string }
> = {
  dragon: {
    id: 'dragon',
    label: 'Dragón Carmesí',
    symbol: '🐉',
    bg: 'from-rose-600 to-red-950',
    border: 'border-rose-400/60',
  },
  lion: {
    id: 'lion',
    label: 'León Dorado',
    symbol: '🦁',
    bg: 'from-amber-400 to-amber-800',
    border: 'border-amber-300/70',
  },
  iron: {
    id: 'iron',
    label: 'Bastión de Hierro',
    symbol: '🛡️',
    bg: 'from-stone-500 to-stone-900',
    border: 'border-stone-300/50',
  },
  raven: {
    id: 'raven',
    label: 'Cuervo de Obsidiana',
    symbol: '🦅',
    bg: 'from-violet-600 to-indigo-950',
    border: 'border-violet-400/55',
  },
  griffin: {
    id: 'griffin',
    label: 'Forja del Grifo',
    symbol: '⚔️',
    bg: 'from-emerald-500 to-teal-900',
    border: 'border-emerald-300/60',
  },
  crown: {
    id: 'crown',
    label: 'Corona Real',
    symbol: '👑',
    bg: 'from-yellow-300 to-orange-700',
    border: 'border-yellow-200/70',
  },
};

export const CLAN_WAR_REWARDS = [
  { rank: '1.º Puesto', goldBonus: 1500, trophiesBonus: 120, sealTokens: 4 },
  { rank: '2.º – 3.º Puesto', goldBonus: 800, trophiesBonus: 60, sealTokens: 2 },
  { rank: '4.º – 6.º Puesto', goldBonus: 350, trophiesBonus: 25, sealTokens: 1 },
];

export const MYTHIC_RELICS: MythicRelicMeta[] = [
  {
    id: 'chalice',
    name: 'Cáliz de Éter Arcano',
    effectDesc: '+25% velocidad de maná, +1.4⚡/s pasivo y +10⚡ inicial.',
    manaSpeedMult: 1.25,
    passiveManaPerSec: 1.4,
    scoreBonusMult: 1.0,
    perfectWindowBonusMs: 0,
    cursedBonusMult: 1.0,
    bingoBonusMult: 1.0,
    startManaBonus: 10,
    imageKey: 'relicChalice',
    accentClass: 'text-cyan-300',
  },
  {
    id: 'crown',
    name: 'Corona de Brasas',
    effectDesc: '+20% puntos en marcados y +15% bonificación al cantar Bingo.',
    manaSpeedMult: 1.0,
    passiveManaPerSec: 0.4,
    scoreBonusMult: 1.2,
    perfectWindowBonusMs: 0,
    cursedBonusMult: 1.0,
    bingoBonusMult: 1.15,
    startManaBonus: 0,
    imageKey: 'relicCrown',
    accentClass: 'text-rose-300',
  },
  {
    id: 'hourglass',
    name: 'Reloj Cronorrúnico',
    effectDesc: '+15% velocidad de maná, +1.0⚡/s, +10% puntos y +450ms en ¡PERFECTO!.',
    manaSpeedMult: 1.15,
    passiveManaPerSec: 1.0,
    scoreBonusMult: 1.1,
    perfectWindowBonusMs: 450,
    cursedBonusMult: 1.0,
    bingoBonusMult: 1.0,
    startManaBonus: 5,
    imageKey: 'relicHourglass',
    accentClass: 'text-amber-300',
  },
  {
    id: 'phoenix',
    name: 'Sello del Fénix',
    effectDesc: '+35% puntos en Orbes Malditos, +20% en Bingos y +8% velocidad de maná.',
    manaSpeedMult: 1.08,
    passiveManaPerSec: 0.6,
    scoreBonusMult: 1.08,
    perfectWindowBonusMs: 0,
    cursedBonusMult: 1.35,
    bingoBonusMult: 1.2,
    startManaBonus: 5,
    imageKey: 'relicPhoenix',
    accentClass: 'text-orange-300',
  },
];

export const MAX_RELIC_LEVEL = 5;

export function getRelicLevel(
  relicId: RelicId,
  relicLevels?: Partial<Record<RelicId, number>>
): number {
  const raw = relicLevels?.[relicId] ?? 1;
  return Math.min(MAX_RELIC_LEVEL, Math.max(1, Math.floor(raw)));
}

export function getRelicUpgradeCost(currentLevel: number): number | null {
  if (currentLevel >= MAX_RELIC_LEVEL) return null;
  const costs: Record<number, number> = {
    1: 250,
    2: 500,
    3: 900,
    4: 1400,
  };
  return costs[currentLevel] ?? null;
}

export function getRelicStatsAtLevel(
  relic: MythicRelicMeta,
  level: number
): ActiveRelicBonuses {
  const lvl = Math.min(MAX_RELIC_LEVEL, Math.max(1, Math.floor(level)));
  const extraSteps = lvl - 1;
  const scale = 1 + extraSteps * 0.25; // +25% bonus power per forge level

  return {
    manaSpeedMult: Number((1 + (relic.manaSpeedMult - 1) * scale).toFixed(3)),
    passiveManaPerSec: Number((relic.passiveManaPerSec * scale).toFixed(2)),
    scoreBonusMult: Number((1 + (relic.scoreBonusMult - 1) * scale).toFixed(3)),
    perfectWindowBonusMs:
      relic.perfectWindowBonusMs > 0
        ? Math.round(relic.perfectWindowBonusMs * scale)
        : 0,
    cursedBonusMult: Number((1 + (relic.cursedBonusMult - 1) * scale).toFixed(3)),
    bingoBonusMult: Number((1 + (relic.bingoBonusMult - 1) * scale).toFixed(3)),
    startManaBonus:
      relic.startManaBonus > 0 ? relic.startManaBonus + extraSteps * 3 : extraSteps * 2,
  };
}

export function getActiveRelicBonuses(
  relicIds?: RelicId[],
  relicLevels?: Partial<Record<RelicId, number>>
): ActiveRelicBonuses {
  const ids = Array.isArray(relicIds) ? relicIds : [];
  const bonuses: ActiveRelicBonuses = {
    manaSpeedMult: 1,
    passiveManaPerSec: 0,
    scoreBonusMult: 1,
    perfectWindowBonusMs: 0,
    cursedBonusMult: 1,
    bingoBonusMult: 1,
    startManaBonus: 0,
  };

  for (const id of ids) {
    const relic = MYTHIC_RELICS.find((r) => r.id === id);
    if (!relic) continue;
    const lvl = getRelicLevel(id, relicLevels);
    const scaled = getRelicStatsAtLevel(relic, lvl);
    bonuses.manaSpeedMult += scaled.manaSpeedMult - 1;
    bonuses.passiveManaPerSec += scaled.passiveManaPerSec;
    bonuses.scoreBonusMult += scaled.scoreBonusMult - 1;
    bonuses.perfectWindowBonusMs += scaled.perfectWindowBonusMs;
    bonuses.cursedBonusMult += scaled.cursedBonusMult - 1;
    bonuses.bingoBonusMult += scaled.bingoBonusMult - 1;
    bonuses.startManaBonus += scaled.startManaBonus;
  }

  return bonuses;
}

export const DAILY_REWARDS: DailyRewardDay[] = [
  { day: 1, label: 'Día 1', coins: 150, tokens: 1, trophies: 10 },
  { day: 2, label: 'Día 2', coins: 250, tokens: 1, trophies: 15 },
  { day: 3, label: 'Día 3', coins: 400, tokens: 2, trophies: 20 },
  { day: 4, label: 'Día 4', coins: 550, tokens: 2, trophies: 25 },
  { day: 5, label: 'Día 5', coins: 750, tokens: 3, trophies: 35 },
  { day: 6, label: 'Día 6', coins: 1000, tokens: 4, trophies: 50 },
  { day: 7, label: 'Día 7 · Tesoro Real', coins: 2000, tokens: 6, trophies: 100, highlight: true },
];

export const RIVAL_POOL: RivalProfile[] = [
  { name: 'Lady Valeria', avatarId: 'bolt', trophies: 1420, league: 'Oro', skillFactor: 0.72 },
  { name: 'Sir Mateo', avatarId: 'flame', trophies: 1280, league: 'Acero', skillFactor: 0.68 },
  { name: 'Morgath Arcano', avatarId: 'star', trophies: 1650, league: 'Mithril', skillFactor: 0.8 },
  { name: 'Freya Escudo', avatarId: 'gem', trophies: 1510, league: 'Oro', skillFactor: 0.76 },
  { name: 'Kaelen Filo', avatarId: 'rocket', trophies: 1190, league: 'Acero', skillFactor: 0.64 },
  { name: 'Reina Camila', avatarId: 'crown', trophies: 1840, league: 'Dragón', skillFactor: 0.85 },
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getLetterForNumber(num: number): BingoLetter {
  if (num <= 15) return 'B';
  if (num <= 30) return 'I';
  if (num <= 45) return 'N';
  if (num <= 60) return 'G';
  return 'O';
}

export function generateBingoCard(): BingoCell[][] {
  const columns: number[][] = BINGO_LETTERS.map((letter) => {
    const [min, max] = LETTER_RANGES[letter];
    const nums: number[] = [];
    for (let n = min; n <= max; n++) nums.push(n);
    return shuffle(nums).slice(0, 5);
  });

  const grid: BingoCell[][] = [];
  for (let row = 0; row < 5; row++) {
    const rowCells: BingoCell[] = [];
    for (let col = 0; col < 5; col++) {
      const isFree = row === 2 && col === 2;
      rowCells.push({
        row,
        col,
        letter: BINGO_LETTERS[col],
        number: isFree ? 0 : columns[col][row],
        isFree,
        marked: isFree,
      });
    }
    grid.push(rowCells);
  }
  return grid;
}

export const DAUB_STAMPS: DaubStampMeta[] = [
  {
    id: 'classic',
    name: 'Gema Real',
    symbol: '✦',
    minWins: 0,
    rankTitle: 'Escudero',
  },
  {
    id: 'swords',
    name: 'Espadas Cruzadas',
    symbol: '⚔️',
    minWins: 0,
    rankTitle: 'Escudero',
  },
  {
    id: 'crown',
    name: 'Corona Real',
    symbol: '👑',
    minWins: 3,
    rankTitle: 'Caballero',
  },
  {
    id: 'chalice',
    name: 'Cáliz Sagrado',
    symbol: '🏆',
    minWins: 7,
    rankTitle: 'Barón',
  },
  {
    id: 'dragon',
    name: 'Fuego de Dragón',
    symbol: '🐉',
    minWins: 12,
    rankTitle: 'Duque',
  },
];

export function getNobilityRank(wins: number): {
  title: string;
  color: string;
  nextTitle: string | null;
  nextWins: number | null;
} {
  if (wins >= 20) {
    return { title: 'Rey del Bingo', color: 'text-amber-300', nextTitle: null, nextWins: null };
  }
  if (wins >= 12) {
    return { title: 'Duque', color: 'text-violet-300', nextTitle: 'Rey del Bingo', nextWins: 20 };
  }
  if (wins >= 7) {
    return { title: 'Barón', color: 'text-cyan-300', nextTitle: 'Duque', nextWins: 12 };
  }
  if (wins >= 3) {
    return { title: 'Caballero', color: 'text-emerald-300', nextTitle: 'Barón', nextWins: 7 };
  }
  return { title: 'Escudero', color: 'text-stone-200', nextTitle: 'Caballero', nextWins: 3 };
}

export const CAMPAIGN_BOSSES: CampaignBoss[] = [
  {
    stage: 1,
    id: 'boss_iron',
    name: 'Sir Cedric de Hierro',
    title: 'I · Guardián del Puente',
    avatarId: 'bolt',
    trophies: 1120,
    league: 'Acero',
    skillFactor: 0.62,
    arenaMode: 'classic',
    ruleLabel: '+15⚡ maná inicial de cortesía',
    startManaBonus: 15,
    attackFreqMult: 0.85,
    goldMult: 1,
    rewardCoins: 200,
    rewardTrophies: 25,
    rewardTokens: 1,
  },
  {
    stage: 2,
    id: 'boss_frost',
    name: 'Lady Lyra de Escarcha',
    title: 'II · Dama del Norte',
    avatarId: 'star',
    trophies: 1360,
    league: 'Plata',
    skillFactor: 0.7,
    arenaMode: 'classic',
    ruleLabel: 'Invoca ventiscas frecuentes',
    startManaBonus: 5,
    attackFreqMult: 1.35,
    goldMult: 1.15,
    rewardCoins: 300,
    rewardTrophies: 35,
    rewardTokens: 1,
  },
  {
    stage: 3,
    id: 'boss_drako',
    name: 'Barón Drako Carmesí',
    title: 'III · Señor del Bastión',
    avatarId: 'flame',
    trophies: 1590,
    league: 'Oro',
    skillFactor: 0.76,
    arenaMode: 'mirror',
    ruleLabel: 'Espejo Arcano · +35% oro de victoria',
    startManaBonus: 0,
    attackFreqMult: 1.2,
    goldMult: 1.35,
    rewardCoins: 420,
    rewardTrophies: 45,
    rewardTokens: 2,
  },
  {
    stage: 4,
    id: 'boss_aurelia',
    name: 'Duquesa Aurelia',
    title: 'IV · Maestra Relámpago',
    avatarId: 'gem',
    trophies: 1820,
    league: 'Mithril',
    skillFactor: 0.82,
    arenaMode: 'turbo',
    ruleLabel: 'Asedio Relámpago · Escudos veloces',
    startManaBonus: 10,
    attackFreqMult: 1.35,
    goldMult: 1.5,
    rewardCoins: 560,
    rewardTrophies: 60,
    rewardTokens: 2,
  },
  {
    stage: 5,
    id: 'boss_emperor',
    name: 'Rey Emperador Valerio',
    title: 'V · Trono Supremo',
    avatarId: 'crown',
    trophies: 2200,
    league: 'Leyenda',
    skillFactor: 0.88,
    arenaMode: 'classic',
    ruleLabel: 'Gran Final · Doble botín de corona',
    startManaBonus: 10,
    attackFreqMult: 1.45,
    goldMult: 2,
    rewardCoins: 900,
    rewardTrophies: 110,
    rewardTokens: 3,
  },
];

export const DAILY_BLESSINGS: DailyBlessing[] = [
  {
    id: 'mana_storm',
    name: 'Tormenta de Maná',
    effectDesc: '+35% carga de maná y +0.8⚡/s pasivo',
    manaSpeedMult: 1.35,
    passiveManaPerSec: 0.8,
    scoreMult: 1,
    goldMult: 1,
    perfectWindowBonusMs: 0,
    startManaBonus: 0,
    bingoMult: 1,
  },
  {
    id: 'gold_fever',
    name: 'Fiebre del Oro',
    effectDesc: '+60% oro en victorias y cofres',
    manaSpeedMult: 1,
    passiveManaPerSec: 0,
    scoreMult: 1,
    goldMult: 1.6,
    perfectWindowBonusMs: 0,
    startManaBonus: 0,
    bingoMult: 1,
  },
  {
    id: 'point_rain',
    name: 'Gloria Real',
    effectDesc: '+20% puntos en cada acierto',
    manaSpeedMult: 1,
    passiveManaPerSec: 0,
    scoreMult: 1.2,
    goldMult: 1,
    perfectWindowBonusMs: 0,
    startManaBonus: 0,
    bingoMult: 1.1,
  },
  {
    id: 'oracle_grace',
    name: 'Gracia del Oráculo',
    effectDesc: '+450ms ventana para ¡PERFECTO!',
    manaSpeedMult: 1.1,
    passiveManaPerSec: 0,
    scoreMult: 1,
    goldMult: 1,
    perfectWindowBonusMs: 450,
    startManaBonus: 0,
    bingoMult: 1,
  },
  {
    id: 'phoenix_fire',
    name: 'Fuego del Fénix',
    effectDesc: '+15⚡ maná inicial y +15% en Bingos',
    manaSpeedMult: 1.1,
    passiveManaPerSec: 0.4,
    scoreMult: 1,
    goldMult: 1.15,
    perfectWindowBonusMs: 0,
    startManaBonus: 15,
    bingoMult: 1.15,
  },
];

export function getDailyKingdomBlessing(dateStr: string = getTodayDateString()): DailyBlessing {
  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = (hash * 33 + dateStr.charCodeAt(i)) >>> 0;
  }
  return DAILY_BLESSINGS[hash % DAILY_BLESSINGS.length];
}

export const BATTLE_EMOTES: string[] = [
  '👑 ¡Por la Corona!',
  '⚔️ ¡Buena jugada!',
  '❄️ ¡Prueba el hielo!',
  '🛡️ ¡Égida firme!',
];

export function blessTreasureCells(card: BingoCell[][], count: number = 2): BingoCell[][] {
  const candidates = card
    .flat()
    .filter((c) => !c.isFree && !c.marked && !c.isTreasure);
  const picked = shuffle(candidates).slice(0, count);
  const pickedKeys = new Set(picked.map((c) => `${c.row}-${c.col}`));
  return card.map((row) =>
    row.map((cell) =>
      pickedKeys.has(`${cell.row}-${cell.col}`) ? { ...cell, isTreasure: true } : cell
    )
  );
}

export function cloneCard(card: BingoCell[][]): BingoCell[][] {
  return card.map((row) => row.map((c) => ({ ...c })));
}

export function generateBallDeck(): CalledBall[] {
  const all: number[] = [];
  for (let n = 1; n <= 75; n++) all.push(n);
  return shuffle(all).map((num, idx) => ({
    letter: getLetterForNumber(num),
    number: num,
    calledAt: 0,
    isCursed: idx > 2 && (idx + 1) % 5 === 0,
  }));
}

export function detectCompletedPatterns(card: BingoCell[][]): BingoPattern[] {
  const found: BingoPattern[] = [];

  for (let r = 0; r < 5; r++) {
    if (card[r].every((c) => c.marked)) {
      found.push({
        id: `row-${r}`,
        name: `Fila ${r + 1}`,
        points: 500,
        cells: [0, 1, 2, 3, 4].map((c) => [r, c] as [number, number]),
      });
    }
  }

  for (let c = 0; c < 5; c++) {
    if ([0, 1, 2, 3, 4].every((r) => card[r][c].marked)) {
      found.push({
        id: `col-${c}`,
        name: `Columna ${BINGO_LETTERS[c]}`,
        points: 500,
        cells: [0, 1, 2, 3, 4].map((r) => [r, c] as [number, number]),
      });
    }
  }

  const diagMain = [0, 1, 2, 3, 4].every((i) => card[i][i].marked);
  if (diagMain) {
    found.push({
      id: 'diag-main',
      name: 'Diagonal Principal',
      points: 650,
      cells: [0, 1, 2, 3, 4].map((i) => [i, i] as [number, number]),
    });
  }

  const diagAnti = [0, 1, 2, 3, 4].every((i) => card[i][4 - i].marked);
  if (diagAnti) {
    found.push({
      id: 'diag-anti',
      name: 'Diagonal Inversa',
      points: 650,
      cells: [0, 1, 2, 3, 4].map((i) => [i, 4 - i] as [number, number]),
    });
  }

  if (
    card[0][0].marked &&
    card[0][4].marked &&
    card[4][0].marked &&
    card[4][4].marked
  ) {
    found.push({
      id: 'corners',
      name: '4 Esquinas',
      points: 600,
      cells: [
        [0, 0],
        [0, 4],
        [4, 0],
        [4, 4],
      ],
    });
  }

  if (diagMain && diagAnti) {
    found.push({
      id: 'x-pattern',
      name: 'Patrón X',
      points: 1200,
      cells: [
        [0, 0],
        [1, 1],
        [2, 2],
        [3, 3],
        [4, 4],
        [0, 4],
        [1, 3],
        [3, 1],
        [4, 0],
      ],
    });
  }

  if (card.every((row) => row.every((c) => c.marked))) {
    const allCells: [number, number][] = [];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) allCells.push([r, c]);
    }
    found.push({
      id: 'blackout',
      name: '¡Cartón Lleno!',
      points: 2500,
      cells: allCells,
    });
  }

  return found;
}

export function getNearBingoCellKeys(card: BingoCell[][]): Set<string> {
  const keys = new Set<string>();

  // Rows
  for (let r = 0; r < 5; r++) {
    const unmarked = card[r].filter((c) => !c.marked);
    if (unmarked.length === 1) {
      keys.add(`${unmarked[0].row}-${unmarked[0].col}`);
    }
  }

  // Columns
  for (let c = 0; c < 5; c++) {
    const colCells = [0, 1, 2, 3, 4].map((r) => card[r][c]);
    const unmarked = colCells.filter((cell) => !cell.marked);
    if (unmarked.length === 1) {
      keys.add(`${unmarked[0].row}-${unmarked[0].col}`);
    }
  }

  // Main diagonal
  const mainDiag = [0, 1, 2, 3, 4].map((i) => card[i][i]);
  const unmarkedMain = mainDiag.filter((cell) => !cell.marked);
  if (unmarkedMain.length === 1) {
    keys.add(`${unmarkedMain[0].row}-${unmarkedMain[0].col}`);
  }

  // Anti diagonal
  const antiDiag = [0, 1, 2, 3, 4].map((i) => card[i][4 - i]);
  const unmarkedAnti = antiDiag.filter((cell) => !cell.marked);
  if (unmarkedAnti.length === 1) {
    keys.add(`${unmarkedAnti[0].row}-${unmarkedAnti[0].col}`);
  }

  // 4 Corners
  const corners = [card[0][0], card[0][4], card[4][0], card[4][4]];
  const unmarkedCorners = corners.filter((cell) => !cell.marked);
  if (unmarkedCorners.length === 1) {
    keys.add(`${unmarkedCorners[0].row}-${unmarkedCorners[0].col}`);
  }

  return keys;
}

export function isNearBingo(card: BingoCell[][]): boolean {
  return getNearBingoCellKeys(card).size > 0;
}

export function getLeagueInfo(trophies: number): { name: string; color: string } {
  if (trophies >= 2000) return { name: 'Leyenda', color: 'text-amber-300' };
  if (trophies >= 1500) return { name: 'Diamante', color: 'text-cyan-300' };
  if (trophies >= 1000) return { name: 'Oro', color: 'text-yellow-400' };
  if (trophies >= 600) return { name: 'Plata', color: 'text-slate-300' };
  return { name: 'Bronce', color: 'text-orange-400' };
}

export function getTodayDateString(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const DAILY_QUEST_TEMPLATES: Omit<DailyQuestItem, 'progress' | 'claimed'>[] = [
  {
    id: 'q_perfect',
    title: 'Precisión Real',
    description: 'Logra 6 aciertos ¡PERFECTO! en combate',
    metric: 'perfect_daubs',
    target: 6,
    rewardCoins: 280,
    rewardTokens: 1,
    rewardWarPoints: 90,
  },
  {
    id: 'q_spells',
    title: 'Maestro del Grimorio',
    description: 'Lanza 4 hechizos tácticos en batalla',
    metric: 'spells_cast',
    target: 4,
    rewardCoins: 240,
    rewardTokens: 1,
    rewardWarPoints: 80,
  },
  {
    id: 'q_bingos',
    title: 'Heraldo del Bingo',
    description: 'Canta 3 Bingos de cualquier patrón',
    metric: 'bingos_claimed',
    target: 3,
    rewardCoins: 320,
    rewardTokens: 2,
    rewardWarPoints: 110,
  },
  {
    id: 'q_diagonal',
    title: 'Cruz del Conquistador',
    description: 'Canta 1 Bingo en Diagonal o Patrón X',
    metric: 'diagonal_bingos',
    target: 1,
    rewardCoins: 350,
    rewardTokens: 2,
    rewardWarPoints: 120,
  },
  {
    id: 'q_cursed',
    title: 'Purificador de Orbes',
    description: 'Purifica 2 Orbes Malditos antes de expirar',
    metric: 'cursed_purified',
    target: 2,
    rewardCoins: 300,
    rewardTokens: 1,
    rewardWarPoints: 100,
  },
  {
    id: 'q_wins',
    title: 'Campeón de la Arena',
    description: 'Gana 2 duelos (vs IA o PvP en vivo)',
    metric: 'matches_won',
    target: 2,
    rewardCoins: 420,
    rewardTokens: 2,
    rewardWarPoints: 150,
  },
  {
    id: 'q_matches',
    title: 'Guardia Constante',
    description: 'Completa 3 partidas en cualquier arena',
    metric: 'matches_played',
    target: 3,
    rewardCoins: 260,
    rewardTokens: 1,
    rewardWarPoints: 85,
  },
];

export function ensureDailyQuests(
  existing: DailyQuestsState | undefined,
  dateStr: string = getTodayDateString()
): DailyQuestsState {
  if (existing && existing.date === dateStr && Array.isArray(existing.quests) && existing.quests.length === 3) {
    return existing;
  }

  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = (hash * 31 + dateStr.charCodeAt(i)) >>> 0;
  }

  const pool = [...DAILY_QUEST_TEMPLATES];
  const picked: DailyQuestItem[] = [];
  for (let i = 0; i < 3; i++) {
    const idx = (hash + i * 3) % pool.length;
    const tpl = pool.splice(idx, 1)[0];
    picked.push({
      ...tpl,
      progress: 0,
      claimed: false,
    });
  }

  return {
    date: dateStr,
    quests: picked,
  };
}

export function advanceDailyQuests(
  state: DailyQuestsState | undefined,
  increments: Partial<Record<DailyQuestMetric, number>>,
  dateStr: string = getTodayDateString()
): DailyQuestsState {
  const current = ensureDailyQuests(state, dateStr);
  return {
    date: current.date,
    quests: current.quests.map((q) => {
      const add = increments[q.metric] || 0;
      if (add <= 0 || q.claimed) return q;
      return {
        ...q,
        progress: Math.min(q.target, q.progress + add),
      };
    }),
  };
}

function generateClientId(): string {
  return 'p_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export const DEFAULT_PLAYER_STATS: PlayerStats = {
  totalPerfects: 0,
  totalBingos: 0,
  totalDaubs: 0,
  totalTreasures: 0,
  totalCoinsEarned: 0,
  bestWinStreak: 0,
  highestCombo: 0,
};

export function loadPlayerProfile(): PlayerProfile {
  const validRelicIds = new Set<RelicId>(['chalice', 'crown', 'hourglass', 'phoenix']);
  const validStamps = new Set<DaubStampId>(['classic', 'swords', 'crown', 'chalice', 'dragon']);
  const today = getTodayDateString();
  const defaults: PlayerProfile = {
    clientId: generateClientId(),
    name: 'Jugador Pro',
    avatarId: 'bolt',
    trophies: 1050,
    coins: 500,
    xp: 120,
    bestScore: 0,
    wins: 0,
    gamesPlayed: 0,
    winStreak: 0,
    dailyStreak: 0,
    lastClaimDate: null,
    freePowerTokens: 2,
    loadout: ['wild', 'freeze', 'shield'],
    equippedRelics: ['chalice', 'crown'],
    relicLevels: { chalice: 1, crown: 1, hourglass: 1, phoenix: 1 },
    dailyQuests: ensureDailyQuests(undefined, today),
    preferredCardCount: 1,
    softAssistEnabled: true,
    relaxedMode: false,
    daubStamp: 'classic',
    campaignStage: 0,
    stats: { ...DEFAULT_PLAYER_STATS },
    matchHistory: [],
  };
  try {
    const raw = localStorage.getItem('bingo75_profile');
    if (!raw) {
      savePlayerProfile(defaults);
      return defaults;
    }
    const parsed = JSON.parse(raw);
    const parsedRelics = Array.isArray(parsed.equippedRelics)
      ? (parsed.equippedRelics as RelicId[]).filter((r) => validRelicIds.has(r)).slice(0, 2)
      : defaults.equippedRelics;
    const merged: PlayerProfile = {
      ...defaults,
      ...parsed,
      clientId: parsed.clientId || generateClientId(),
      loadout:
        Array.isArray(parsed.loadout) && parsed.loadout.length === 3
          ? parsed.loadout
          : defaults.loadout,
      equippedRelics:
        parsedRelics && parsedRelics.length > 0 ? parsedRelics : defaults.equippedRelics,
      relicLevels: {
        chalice: 1,
        crown: 1,
        hourglass: 1,
        phoenix: 1,
        ...(parsed.relicLevels || {}),
      },
      dailyQuests: ensureDailyQuests(parsed.dailyQuests, today),
      preferredCardCount: parsed.preferredCardCount === 2 ? 2 : 1,
      softAssistEnabled:
        typeof parsed.softAssistEnabled === 'boolean' ? parsed.softAssistEnabled : true,
      relaxedMode: Boolean(parsed.relaxedMode),
      daubStamp: validStamps.has(parsed.daubStamp) ? parsed.daubStamp : 'classic',
      campaignStage:
        typeof parsed.campaignStage === 'number'
          ? Math.max(0, Math.min(5, Math.floor(parsed.campaignStage)))
          : 0,
      stats: {
        ...DEFAULT_PLAYER_STATS,
        ...(parsed.stats || {}),
      },
      matchHistory: Array.isArray(parsed.matchHistory) ? parsed.matchHistory.slice(0, 12) : [],
    };
    return merged;
  } catch {
    return defaults;
  }
}

export function savePlayerProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem('bingo75_profile', JSON.stringify(profile));
  } catch {
    // ignore storage errors
  }
}

export function mergeLeaderboardWithPlayer(
  serverEntries: LeaderboardEntry[],
  profile: PlayerProfile,
  sortBy: 'trophies' | 'bestScore'
): LeaderboardEntry[] {
  const filtered = serverEntries.filter((e) => e.id !== profile.clientId);
  const playerEntry: LeaderboardEntry = {
    id: profile.clientId,
    name: profile.name || 'Jugador Pro',
    avatarId: profile.avatarId,
    trophies: profile.trophies,
    bestScore: profile.bestScore,
    wins: profile.wins,
    country: 'TÚ',
    isPlayer: true,
  };

  return [...filtered, playerEntry].sort((a, b) =>
    sortBy === 'trophies' ? b.trophies - a.trophies : b.bestScore - a.bestScore
  );
}
