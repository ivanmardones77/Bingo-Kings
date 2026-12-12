import type { PlayerProfile } from '../types/game';

export type DisciplineId = 'bingo' | 'blackjack' | 'poker' | 'defense' | 'catapult';
export type DisciplineAvailability = 'available' | 'coming-soon';

export interface DisciplineDefinition {
  id: DisciplineId;
  title: string;
  subtitle: string;
  availability: DisciplineAvailability;
  plannedVersion?: number;
}

export const KINGDOM_DISCIPLINES: readonly DisciplineDefinition[] = [
  { id: 'bingo', title: 'BINGO KINGS', subtitle: 'Duelos, hechizos y velocidad mental', availability: 'available' },
  { id: 'blackjack', title: 'BLACKJACK KINGS', subtitle: 'Estrategia, valor y duelo contra el crupier', availability: 'available' },
  { id: 'defense', title:'ASEDIO REAL',subtitle:'Tres caminos y una fortaleza',availability:'available' },
  { id: 'catapult', title:'CATAPULTA DEL REY',subtitle:'Puntería y asedio',availability:'available' },
  { id: 'poker', title: 'POKER KINGS', subtitle: 'Texas Hold’em y estrategia', availability: 'available' },
] as const;

export interface KingdomSaveV1 {
  schemaVersion: 1;
  player: PlayerProfile;
  disciplineStats: Record<DisciplineId, { gamesPlayed: number; wins: number } | null>;
}

/** Pure adapter: callers can preview the shared save shape without writing or mutating legacy saves. */
export function migrateLegacyProfileToKingdomSave(value: unknown): KingdomSaveV1 | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const player = value as Partial<PlayerProfile>;
  if (typeof player.clientId !== 'string' || typeof player.name !== 'string') return null;
  const safeCount = (n: unknown) => typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
  return {
    schemaVersion: 1,
    player: value as PlayerProfile,
    disciplineStats: {
      bingo: { gamesPlayed: safeCount(player.gamesPlayed), wins: safeCount(player.wins) },
      blackjack: { gamesPlayed: 0, wins: 0 },
      poker: null,defense:null,catapult:null,
    },
  };
}
