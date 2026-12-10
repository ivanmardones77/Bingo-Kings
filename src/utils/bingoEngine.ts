import {
  ActiveRelicBonuses,
  ArenaMeta,
  ArenaMode,
  BingoCell,
  BingoLetter,
  BingoPattern,
  CalledBall,
  ClanEmblemId,
  DailyRewardDay,
  LeaderboardEntry,
  MythicRelicMeta,
  PlayerProfile,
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
    subtitle: '90s · Tablas únicas · Orbes malditos',
    durationSec: 90,
    ballIntervalMs: 2200,
    energyMult: 1,
  },
  mirror: {
    id: 'mirror',
    name: 'Espejo Arcano',
    subtitle: '90s · Misma tabla exacta que tu rival',
    durationSec: 90,
    ballIntervalMs: 2150,
    energyMult: 1.15,
  },
  turbo: {
    id: 'turbo',
    name: 'Asedio Relámpago',
    subtitle: '60s · Orbes veloces · Maná ×2',
    durationSec: 60,
    ballIntervalMs: 1550,
    energyMult: 2,
  },
};

export const POWERUP_CATALOG: PowerUpMeta[] = [
  {
    id: 'wild',
    name: 'Sello Real',
    shortDesc: 'Graba cualquier runa libre al instante.',
    cost: 40,
    category: 'tablero',
  },
  {
    id: 'scan',
    name: 'Ojo de Oráculo',
    shortDesc: 'Revela orbes rezagados y sella 1 gratis.',
    cost: 30,
    category: 'tablero',
  },
  {
    id: 'magnet',
    name: 'Imán Rúnico',
    shortDesc: 'Sella hasta 2 orbes cantados en tu mejor columna.',
    cost: 55,
    category: 'tablero',
  },
  {
    id: 'double',
    name: 'Furia ×2',
    shortDesc: 'Duplica todos tus puntos durante 10 segundos.',
    cost: 35,
    category: 'tablero',
  },
  {
    id: 'freeze',
    name: 'Ventisca Rúnica',
    shortDesc: 'Congela la tabla rival 6s y rompe su racha.',
    cost: 50,
    category: 'ataque',
  },
  {
    id: 'ink',
    name: 'Brea Maldita',
    shortDesc: 'Cubre 3 runas rivales con brea oscura 7s.',
    cost: 45,
    category: 'ataque',
  },
  {
    id: 'shield',
    name: 'Égida de Hierro',
    shortDesc: 'Purifica brea/hielo y bloquea 1 maldición.',
    cost: 30,
    category: 'defensa',
  },
  {
    id: 'overdrive',
    name: 'Golpe de Asedio',
    shortDesc: 'Suma +250 pts al instante y aviva tu combo.',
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

export function getActiveRelicBonuses(relicIds?: RelicId[]): ActiveRelicBonuses {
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
    bonuses.manaSpeedMult += relic.manaSpeedMult - 1;
    bonuses.passiveManaPerSec += relic.passiveManaPerSec;
    bonuses.scoreBonusMult += relic.scoreBonusMult - 1;
    bonuses.perfectWindowBonusMs += relic.perfectWindowBonusMs;
    bonuses.cursedBonusMult += relic.cursedBonusMult - 1;
    bonuses.bingoBonusMult += relic.bingoBonusMult - 1;
    bonuses.startManaBonus += relic.startManaBonus;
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

export function isNearBingo(card: BingoCell[][]): boolean {
  for (let r = 0; r < 5; r++) {
    if (card[r].filter((c) => c.marked).length === 4) return true;
  }
  for (let c = 0; c < 5; c++) {
    if ([0, 1, 2, 3, 4].filter((r) => card[r][c].marked).length === 4) return true;
  }
  return false;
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

function generateClientId(): string {
  return 'p_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export function loadPlayerProfile(): PlayerProfile {
  const validRelicIds = new Set<RelicId>(['chalice', 'crown', 'hourglass', 'phoenix']);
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
