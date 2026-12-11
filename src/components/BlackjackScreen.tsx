import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, Crown, RotateCcw, Shield, Sparkles } from 'lucide-react';
import morgathArt from '../assets/royal-champions/morgath.webp';
import {
  canDouble,
  canHit,
  canSplit,
  createShoe,
  doubleDown,
  handValue,
  hit,
  playDealer,
  settleRound,
  splitPair,
  stand,
  startRound,
  type BlackjackRound,
  type Card,
  type Hand,
  type HandOutcome,
} from '../blackjack/blackjackEngine';

const STATS_KEY = 'royal_kingdoms_blackjack_stats_v1';
const STARTING_CHIPS = 500;
const TARGET_WINS = 2;

interface BlackjackStats {
  schemaVersion: 1;
  handsPlayed: number;
  handsWon: number;
  handsLost: number;
  handsPushed: number;
  blackjacks: number;
  duelsWon: number;
  duelsPlayed: number;
}

interface DuelScore {
  player: number;
  guardian: number;
  rounds: number;
}

const EMPTY_STATS: BlackjackStats = {
  schemaVersion: 1, handsPlayed: 0, handsWon: 0, handsLost: 0,
  handsPushed: 0, blackjacks: 0, duelsWon: 0, duelsPlayed: 0,
};

function safeCount(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
}

function loadStats(): BlackjackStats {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STATS_KEY) ?? 'null');
    if (!parsed || typeof parsed !== 'object') return EMPTY_STATS;
    const data = parsed as Partial<BlackjackStats>;
    if (data.schemaVersion !== 1) return EMPTY_STATS;
    return {
      schemaVersion: 1,
      handsPlayed: safeCount(data.handsPlayed), handsWon: safeCount(data.handsWon),
      handsLost: safeCount(data.handsLost), handsPushed: safeCount(data.handsPushed),
      blackjacks: safeCount(data.blackjacks), duelsWon: safeCount(data.duelsWon),
      duelsPlayed: safeCount(data.duelsPlayed),
    };
  } catch { return EMPTY_STATS; }
}

function saveStats(stats: BlackjackStats) {
  try { window.localStorage.setItem(STATS_KEY, JSON.stringify(stats)); } catch { /* Local record is optional. */ }
}

function suitMark(suit: Card['suit']): string {
  return ({ clubs: '♣', diamonds: '♦', hearts: '♥', spades: '♠' })[suit];
}

function isRed(suit: Card['suit']): boolean {
  return suit === 'hearts' || suit === 'diamonds';
}

function PlayingCard({ card, hidden = false }: { card?: Card; hidden?: boolean }) {
  if (hidden) return (
    <div aria-label="Carta oculta" className="relative flex h-24 w-16 sm:h-28 sm:w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-amber-300/70 bg-gradient-to-br from-indigo-950 via-[#20142d] to-rose-950 shadow-[0_8px_18px_rgba(0,0,0,0.5)]">
      <div className="absolute inset-1 rounded-lg border border-amber-300/40" />
      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-amber-300/50 text-amber-200"><Crown className="h-6 w-6" /></div>
    </div>
  );
  if (!card) return null;
  const tone = isRed(card.suit) ? 'text-rose-700' : 'text-stone-900';
  return (
    <div aria-label={`${card.rank} ${card.suit}`} className={`relative flex h-24 w-16 sm:h-28 sm:w-20 shrink-0 flex-col justify-between rounded-xl border border-amber-900/20 bg-gradient-to-br from-[#fffdf5] to-[#e9dfc9] p-1.5 sm:p-2 shadow-[0_8px_18px_rgba(0,0,0,0.5)] ${tone}`}>
      <span className="font-display text-sm sm:text-base font-black leading-none">{card.rank}<span className="ml-0.5 text-xs">{suitMark(card.suit)}</span></span>
      <span aria-hidden="true" className="self-center font-serif text-3xl sm:text-4xl leading-none opacity-90">{suitMark(card.suit)}</span>
      <span aria-hidden="true" className="self-end rotate-180 font-display text-sm sm:text-base font-black leading-none">{card.rank}<span className="ml-0.5 text-xs">{suitMark(card.suit)}</span></span>
    </div>
  );
}

function outcomeLabel(outcome?: HandOutcome): string {
  if (outcome === 'blackjack') return '¡Blackjack! · paga 3:2';
  if (outcome === 'win') return 'Mano ganada';
  if (outcome === 'push') return 'Empate · apuesta devuelta';
  if (outcome === 'loss') return 'Mano perdida';
  return '';
}

function PlayerHand({ hand, index, active, dealer = false }: { hand: Hand; index: number; active?: boolean; dealer?: boolean }) {
  const value = handValue(hand.cards);
  return (
    <div className={`min-w-0 rounded-2xl border p-3 sm:p-4 transition-colors ${active ? 'border-amber-300/80 bg-amber-300/10 shadow-[0_0_24px_rgba(245,158,11,0.12)]' : 'border-white/10 bg-black/10'}`}>
      <div className="mb-2 flex min-h-5 items-center justify-between gap-2 text-xs text-stone-300">
        <span className="font-display font-bold text-amber-100">{dealer ? 'Crupier' : `Tu mano ${index + 1}`}</span>
        <span>{!dealer && `Apuesta ${hand.bet} fichas`}</span>
      </div>
      <div className="flex min-h-24 flex-wrap items-center justify-center gap-2 sm:min-h-28">
        {hand.cards.map((card) => <PlayingCard key={card.id} card={card} />)}
      </div>
      <div className="mt-2 flex min-h-5 items-center justify-between text-xs">
        <span className="font-mono-tabular font-bold text-stone-200">{value.total}{value.soft && value.total < 21 ? ' suave' : ''}</span>
        <span className={hand.outcome === 'loss' || hand.status === 'busted' ? 'text-rose-300' : hand.outcome === 'win' || hand.outcome === 'blackjack' ? 'text-emerald-300' : 'text-amber-200'}>
          {hand.outcome ? outcomeLabel(hand.outcome) : hand.status === 'busted' ? 'Pasado' : hand.status === 'blackjack' ? 'Blackjack natural' : active ? 'Tu turno' : hand.status === 'stood' ? 'Plantado' : ''}
        </span>
      </div>
    </div>
  );
}

export function BlackjackScreen({ onExit }: { onExit: () => void }) {
  const [shoe, setShoe] = useState<Card[]>(() => createShoe());
  const [chips, setChips] = useState(STARTING_CHIPS);
  const [bet, setBet] = useState(50);
  const [round, setRound] = useState<BlackjackRound | null>(null);
  const [mode, setMode] = useState<'practice' | 'duel'>('practice');
  const [duel, setDuel] = useState<DuelScore>({ player: 0, guardian: 0, rounds: 0 });
  const [stats, setStats] = useState<BlackjackStats>(() => loadStats());
  const [showRules, setShowRules] = useState(false);
  const recordedRound = useRef<string | null>(null);
  const recordedDuel = useRef(false);
  const duelComplete = mode === 'duel' && (duel.player >= TARGET_WINS || duel.guardian >= TARGET_WINS || duel.rounds >= 3);
  const currentBankroll = round?.bankroll ?? chips;

  useEffect(() => {
    if (!round || round.stage !== 'dealer') return;
    setRound(playDealer(round));
  }, [round]);

  useEffect(() => {
    if (!round || round.stage !== 'paid' || round.hands.every((hand) => hand.outcome)) return;
    setRound(settleRound(round));
  }, [round]);

  useEffect(() => {
    if (!round || round.stage !== 'paid' || !round.hands.every((hand) => hand.outcome) || recordedRound.current === round.id) return;
    recordedRound.current = round.id;
    setShoe(round.shoe);
    const result = round.hands.reduce((acc, hand) => {
      if (hand.outcome === 'win' || hand.outcome === 'blackjack') acc.wins += 1;
      else if (hand.outcome === 'loss') acc.losses += 1;
      else acc.pushes += 1;
      if (hand.outcome === 'blackjack') acc.blackjacks += 1;
      return acc;
    }, { wins: 0, losses: 0, pushes: 0, blackjacks: 0 });
    setChips(round.bankroll);
    setStats((previous) => {
      const next = {
        ...previous,
        handsPlayed: previous.handsPlayed + round.hands.length,
        handsWon: previous.handsWon + result.wins,
        handsLost: previous.handsLost + result.losses,
        handsPushed: previous.handsPushed + result.pushes,
        blackjacks: previous.blackjacks + result.blackjacks,
      };
      saveStats(next);
      return next;
    });
    if (mode === 'duel') {
      const playerWins = result.wins > result.losses;
      const guardianWins = result.losses > result.wins;
      setDuel((previous) => ({
        player: previous.player + (playerWins ? 1 : 0),
        guardian: previous.guardian + (guardianWins ? 1 : 0),
        rounds: previous.rounds + 1,
      }));
    }
  }, [round, mode]);

  useEffect(() => {
    if (!duelComplete || recordedDuel.current) return;
    recordedDuel.current = true;
    const playerWon = duel.player >= TARGET_WINS;
    setStats((previous) => {
      const next = { ...previous, duelsPlayed: previous.duelsPlayed + 1, duelsWon: previous.duelsWon + (playerWon ? 1 : 0) };
      saveStats(next);
      return next;
    });
  }, [duelComplete, duel.player]);

  const start = () => {
    if (round && !round.hands.every((hand) => hand.outcome)) return;
    const nextShoe = shoe.length < 52 ? createShoe() : shoe;
    try {
      const next = startRound(nextShoe, currentBankroll, bet, `bj-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
      setShoe(next.shoe);
      setRound(next);
    } catch { /* The table displays the available chip balance and never alters kingdom gold. */ }
  };

  const perform = (action: (current: BlackjackRound) => BlackjackRound) => {
    setRound((current) => current ? action(current) : current);
  };

  const newDuel = () => {
    setMode('duel');
    recordedDuel.current = false;
    setDuel({ player: 0, guardian: 0, rounds: 0 });
    setRound(null);
    setBet(50);
  };

  const beginPractice = () => {
    setMode('practice');
    recordedDuel.current = false;
    setDuel({ player: 0, guardian: 0, rounds: 0 });
    setRound(null);
  };

  const currentHand = round?.hands[round.activeHandIndex];
  const hiddenHoleCard = round?.stage === 'player';
  const dealerHand: Hand | null = round ? {
    id: `${round.id}-dealer`, cards: hiddenHoleCard ? round.dealerCards.slice(0, 1) : round.dealerCards,
    bet: 0, status: 'stood', fromSplit: false, splitAces: false, firstAction: false,
  } : null;
  const message = round?.stage === 'player' ? 'Elige tu acción.'
    : round?.stage === 'dealer' ? 'El crupier revela su mano…'
    : round?.stage === 'paid' ? 'Reparto liquidado.'
    : 'Elige tu apuesta y reparte.';

  return (
    <main className="fixed inset-0 z-[60] overflow-y-auto bg-[#09080b] text-[#FAF5E8]">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_50%_25%,rgba(128,75,31,0.22),transparent_58%),linear-gradient(180deg,#100d12,#08070a)]" />
      <div className="relative mx-auto flex min-h-full w-full max-w-6xl flex-col px-3 pb-5 sm:px-6 sm:pb-8">
        <header className="flex items-center justify-between gap-2 border-b border-amber-200/20 py-3 sm:py-4">
          <button type="button" onClick={onExit} className="flex min-h-10 items-center gap-2 rounded-xl border border-amber-200/20 bg-black/25 px-3 text-xs sm:text-sm text-stone-200 hover:text-amber-100" aria-label="Volver al bingo">
            <ArrowLeft className="h-4 w-4" /><span className="hidden xs:inline">Volver al Reino</span><span className="xs:hidden">Salir</span>
          </button>
          <div className="text-center">
            <div className="font-display text-[10px] sm:text-xs font-bold tracking-[0.22em] text-amber-300/80">ROYAL KINGDOMS</div>
            <h1 className="font-display text-base sm:text-xl font-black tracking-wide">BLACKJACK <span className="text-amber-300">KINGS</span></h1>
          </div>
          <button type="button" onClick={() => setShowRules((value) => !value)} className="flex min-h-10 items-center gap-2 rounded-xl border border-amber-200/20 bg-black/25 px-3 text-xs sm:text-sm text-stone-200 hover:text-amber-100" aria-expanded={showRules}>
            <BookOpen className="h-4 w-4" /><span className="hidden sm:inline">Reglas</span>
          </button>
        </header>

        <section className="my-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200/15 bg-[#151118]/85 px-3 py-2.5 sm:my-4 sm:px-5">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-amber-200/40 bg-amber-300/10 text-amber-200"><Sparkles className="h-4 w-4" /></span>
            <div><div className="text-[10px] uppercase tracking-[0.12em] text-stone-400">Fichas de práctica</div><div className="font-mono-tabular text-lg font-black text-amber-100">{currentBankroll.toLocaleString('es-ES')}</div></div>
          </div>
          <div className="flex items-center gap-2 text-[10px] sm:text-xs text-stone-400"><Shield className="h-4 w-4 text-emerald-300" /><span>No son oro y no se convierten en moneda.</span></div>
          <div className="hidden sm:block text-right text-[10px] text-stone-500">Récord local · {stats.handsWon} ganadas / {stats.handsPlayed} manos</div>
        </section>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-center">
          <button type="button" onClick={beginPractice} disabled={Boolean(round && !round.hands.every((hand) => hand.outcome))} aria-pressed={mode === 'practice'} className={`rounded-xl border px-4 py-2 text-xs sm:text-sm font-bold transition-colors ${mode === 'practice' ? 'border-amber-300/60 bg-amber-300/15 text-amber-100' : 'border-white/10 bg-black/20 text-stone-400'} disabled:opacity-40`}>Práctica</button>
          <button type="button" onClick={newDuel} disabled={Boolean(round && !round.hands.every((hand) => hand.outcome))} aria-pressed={mode === 'duel'} className={`rounded-xl border px-4 py-2 text-xs sm:text-sm font-bold transition-colors ${mode === 'duel' ? 'border-amber-300/60 bg-amber-300/15 text-amber-100' : 'border-white/10 bg-black/20 text-stone-400'} disabled:opacity-40`}>Duelo · primero en ganar 2</button>
        </div>

        {showRules && <aside className="my-3 rounded-2xl border border-amber-200/25 bg-[#17131a]/95 p-4 text-xs leading-relaxed text-stone-300 sm:text-sm">
          <h2 className="mb-2 font-display font-bold text-amber-100">Reglas de esta mesa</h2>
          <p>Zapato de 6 barajas. El crupier se planta en todo 17, incluido 17 suave. Blackjack natural paga 3:2; empate devuelve la apuesta. Puedes pedir, plantarte, doblar en tus dos primeras cartas y dividir parejas hasta cuatro manos. Se permite doblar después de dividir; los ases divididos reciben una carta y se plantan. Un 21 tras dividir no cuenta como blackjack natural. Sin seguro ni rendición.</p>
        </aside>}

        <section className="relative my-3 flex-1 overflow-hidden rounded-[2rem] border border-amber-200/25 bg-[radial-gradient(ellipse_at_center,#1b563d_0%,#12402f_52%,#0a241b_100%)] p-3 shadow-[inset_0_0_70px_rgba(0,0,0,0.42),0_18px_45px_rgba(0,0,0,0.4)] sm:my-4 sm:rounded-[3rem] sm:p-6">
          <div aria-hidden="true" className="pointer-events-none absolute inset-3 rounded-[1.5rem] border border-amber-200/15 sm:inset-5 sm:rounded-[2.4rem]" />
          <div className="relative mx-auto flex max-w-4xl flex-col gap-3 sm:gap-4">
            <div className="flex min-h-32 items-center gap-3 rounded-2xl border border-white/10 bg-black/10 p-2.5 sm:min-h-40 sm:gap-5 sm:p-4">
              <img src={morgathArt} alt="Morgath, guardián de la mesa" className="h-20 w-16 shrink-0 rounded-xl border border-amber-200/30 object-cover object-top sm:h-28 sm:w-24" />
              <div className="min-w-0 flex-1">
                <div className="mb-2 flex flex-wrap items-center gap-2"><span className="font-display text-sm font-bold text-amber-100 sm:text-lg">Morgath</span><span className="rounded-full border border-rose-200/20 bg-rose-950/30 px-2 py-0.5 text-[9px] uppercase tracking-wider text-rose-100/80">Guardián · crupier S17</span></div>
                <div className="flex flex-wrap gap-2">{dealerHand?.cards.map((card) => <PlayingCard key={card.id} card={card} />)}{hiddenHoleCard && <PlayingCard hidden />}</div>
                {dealerHand && !hiddenHoleCard && <div className="mt-1 text-[10px] text-stone-200">Total {handValue(round!.dealerCards).total}{handValue(round!.dealerCards).soft ? ' suave' : ''}</div>}
              </div>
              {mode === 'duel' && <div className="hidden min-w-20 text-center sm:block"><div className="font-display text-[10px] uppercase tracking-widest text-stone-300">Duelo</div><div className="font-mono-tabular text-2xl font-black text-amber-100">{duel.player} : {duel.guardian}</div></div>}
            </div>

            <div className="mx-auto flex items-center gap-2 text-[10px] uppercase tracking-[0.22em] text-amber-100/65"><span className="h-px w-8 bg-amber-100/20" /> Mesa real · sin apuestas reales <span className="h-px w-8 bg-amber-100/20" /></div>

            <div className="grid gap-2 sm:grid-cols-2">
              {round?.hands.map((hand, index) => <PlayerHand key={hand.id} hand={hand} index={index} active={round.stage === 'player' && index === round.activeHandIndex} />)}
              {!round && <div className="col-span-full flex min-h-36 flex-col items-center justify-center rounded-2xl border border-amber-100/10 bg-black/10 text-center">
                <Crown className="mb-2 h-7 w-7 text-amber-200/80" /><p className="font-display text-sm font-bold text-amber-100">La mesa está lista</p><p className="mt-1 text-xs text-stone-300">Elige una apuesta y reparte para empezar.</p>
              </div>}
            </div>
          </div>
        </section>

        <footer className="rounded-2xl border border-white/10 bg-[#151118]/90 p-3 sm:p-4">
          <div className="flex min-h-5 items-center justify-between gap-2 text-xs text-stone-300"><span>{message}</span>{round && round.stage === 'player' && <span className="font-mono-tabular text-amber-200">Mano {round.activeHandIndex + 1} / {round.hands.length}</span>}</div>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {!round || round.hands.every((hand) => hand.outcome) ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-1 text-xs text-stone-400">Apuesta</span>
                {[20, 50, 100].map((amount) => <button key={amount} type="button" disabled={mode === 'duel'} onClick={() => setBet(amount)} aria-pressed={bet === amount} className={`min-h-10 rounded-xl border px-3 text-xs font-bold ${bet === amount ? 'border-amber-300/60 bg-amber-300/15 text-amber-100' : 'border-white/10 bg-black/20 text-stone-300'} disabled:opacity-70`}>{amount}</button>)}
                <span className="text-[10px] text-stone-500">fichas</span>
              </div>
            ) : <div className="text-xs text-stone-400">Apuesta actual: <span className="font-mono-tabular font-bold text-amber-100">{currentHand?.bet ?? bet}</span> fichas</div>}
            {round && round.hands.every((hand) => hand.outcome) && mode === 'duel' && <div className="text-xs font-bold text-amber-100">{duelComplete ? (duel.player >= TARGET_WINS ? '¡Has vencido a Morgath!' : 'Morgath conserva la mesa.') : `Duelo ${duel.player} : ${duel.guardian}`}</div>}
          </div>

          {chips < bet && (!round || round.hands.every((hand) => hand.outcome)) && <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-300/20 bg-rose-950/20 px-3 py-2 text-xs text-rose-100/80"><span>Se agotaron las fichas de práctica.</span><button type="button" onClick={() => setChips(STARTING_CHIPS)} className="rounded-lg border border-amber-200/30 px-3 py-1.5 font-bold text-amber-100">Reponer 500 fichas</button></div>}

          <div className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:justify-center">
            {(!round || round.hands.every((hand) => hand.outcome)) ? <>
              {mode === 'duel' && duelComplete ? <button type="button" onClick={newDuel} className="col-span-2 flex min-h-11 items-center justify-center gap-2 rounded-xl border border-amber-200/40 bg-amber-300/15 px-5 font-display text-sm font-black text-amber-100 sm:min-w-52"><RotateCcw className="h-4 w-4" /> Nuevo duelo</button>
                : <button type="button" onClick={start} disabled={chips < bet} className="col-span-2 flex min-h-11 items-center justify-center gap-2 rounded-xl border border-amber-200/70 border-b-4 border-b-amber-950 bg-gradient-to-b from-amber-200 via-amber-400 to-orange-700 px-5 font-display text-sm font-black text-stone-950 shadow-lg disabled:cursor-not-allowed disabled:opacity-50 sm:min-w-52"><Sparkles className="h-4 w-4" /> Repartir</button>}
            </> : <>
              <button type="button" onClick={() => perform(hit)} disabled={!round || !canHit(round)} className="min-h-11 rounded-xl border border-amber-200/40 bg-[#211b24] px-4 font-display text-sm font-bold text-amber-100 disabled:opacity-40">Pedir carta</button>
              <button type="button" onClick={() => perform(stand)} disabled={!round || !canHit(round)} className="min-h-11 rounded-xl border border-white/15 bg-black/25 px-4 font-display text-sm font-bold text-stone-100 disabled:opacity-40">Plantarse</button>
              <button type="button" onClick={() => perform(doubleDown)} disabled={!round || !canDouble(round)} className="min-h-11 rounded-xl border border-emerald-200/25 bg-emerald-950/35 px-4 font-display text-sm font-bold text-emerald-100 disabled:opacity-35">Doblar</button>
              <button type="button" onClick={() => perform(splitPair)} disabled={!round || !canSplit(round)} className="min-h-11 rounded-xl border border-violet-200/25 bg-violet-950/30 px-4 font-display text-sm font-bold text-violet-100 disabled:opacity-35">Dividir</button>
            </>}
          </div>
          <div className="mt-2 flex items-center justify-center gap-1 text-center text-[9px] text-stone-500 sm:text-[10px]">{mode === 'duel' ? 'Gana 2 de hasta 3 manos para vencer a Morgath. Sin recompensas de oro.' : 'La práctica no altera tu oro, perfil ni progreso de Bingo.'}</div>
        </footer>
      </div>
    </main>
  );
}
