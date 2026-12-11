export const DECK_COUNT = 6;
export const MAX_SPLIT_HANDS = 4;
export const BLACKJACK_PAYOUT_NUMERATOR = 5;
export const BLACKJACK_PAYOUT_DENOMINATOR = 2;

export type Suit = 'clubs' | 'diamonds' | 'hearts' | 'spades';
export type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';
export type HandStatus = 'playing' | 'stood' | 'busted' | 'blackjack';
export type HandOutcome = 'win' | 'loss' | 'push' | 'blackjack';
export type RoundStage = 'player' | 'dealer' | 'paid';

export interface Card {
  id: string;
  rank: Rank;
  suit: Suit;
}

export interface Hand {
  id: string;
  cards: Card[];
  enchanted?: boolean;
  bet: number;
  status: HandStatus;
  fromSplit: boolean;
  splitAces: boolean;
  firstAction: boolean;
  outcome?: HandOutcome;
}

export interface BlackjackRound {
  id: string;
  shoe: Card[];
  dealerCards: Card[];
  hands: Hand[];
  activeHandIndex: number;
  stage: RoundStage;
  bankroll: number;
  spell?: import('../types/game').PowerUpId;
  shieldUsed?: boolean;
  trick?:import('./conquest').Trick;
  trickUsed?:boolean;
  sealed?:import('../types/game').PowerUpId;
  initialBet: number;
}

export interface HandValue {
  total: number;
  soft: boolean;
}

const SUITS: Suit[] = ['clubs', 'diamonds', 'hearts', 'spades'];
const RANKS: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export function createShoe(random: () => number = Math.random, deckCount = DECK_COUNT): Card[] {
  if (!Number.isInteger(deckCount) || deckCount < 1 || deckCount > 8) throw new RangeError('Deck count must be between 1 and 8.');
  const cards: Card[] = [];
  for (let deck = 0; deck < deckCount; deck += 1) {
    for (const suit of SUITS) {
      for (const rank of RANKS) cards.push({ id: `${deck}-${suit}-${rank}`, rank, suit });
    }
  }
  for (let i = cards.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

export function cardPoints(rank: Rank): number {
  if (rank === 'A') return 11;
  if (rank === 'K' || rank === 'Q' || rank === 'J') return 10;
  return Number(rank);
}

export function handValue(cards: readonly Card[]): HandValue {
  let total = 0;
  let aces = 0;
  for (const card of cards) {
    total += cardPoints(card.rank);
    if (card.rank === 'A') aces += 1;
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return { total, soft: aces > 0 };
}

export function isNaturalBlackjack(hand: Pick<Hand, 'cards' | 'fromSplit'>): boolean {
  return !hand.fromSplit && hand.cards.length === 2 && handValue(hand.cards).total === 21;
}

export function isDealerBlackjack(cards: readonly Card[]): boolean {
  return cards.length === 2 && handValue(cards).total === 21;
}

function draw(shoe: readonly Card[]): [Card, Card[]] {
  const card = shoe[0];
  if (!card) throw new Error('The shoe is empty. Shuffle before starting the next round.');
  return [card, shoe.slice(1)];
}

function isPair(cards: readonly Card[]): boolean {
  return cards.length === 2 && cardPoints(cards[0].rank) === cardPoints(cards[1].rank);
}

function advance(round: BlackjackRound, index: number, hands = round.hands): BlackjackRound {
  const next = hands.findIndex((hand, i) => i > index && hand.status === 'playing');
  if (next >= 0) return { ...round, hands, activeHandIndex: next };
  return { ...round, hands, activeHandIndex: -1, stage: 'dealer' };
}

export function canHit(round: BlackjackRound): boolean {
  const hand = round.hands[round.activeHandIndex];
  return round.stage === 'player' && Boolean(hand && hand.status === 'playing' && !hand.splitAces);
}

export function canStand(round: BlackjackRound): boolean {
  return canHit(round);
}

export function canDouble(round: BlackjackRound): boolean {
  const hand = round.hands[round.activeHandIndex];
  return canHit(round) && Boolean(hand && hand.firstAction && hand.cards.length === 2 && round.bankroll >= hand.bet);
}

export function canSplit(round: BlackjackRound): boolean {
  const hand = round.hands[round.activeHandIndex];
  return canHit(round)
    && Boolean(hand && hand.firstAction && isPair(hand.cards))
    && round.hands.length < MAX_SPLIT_HANDS
    && round.bankroll >= (hand?.bet ?? Number.MAX_SAFE_INTEGER)
    && !hand?.splitAces;
}

export function startRound(shoe: readonly Card[], bankroll: number, bet: number, roundId: string): BlackjackRound {
  if (!Number.isInteger(bankroll) || bankroll < 0) throw new RangeError('Bankroll must be a non-negative integer.');
  if (!Number.isInteger(bet) || bet < 2 || bet % 2 !== 0) throw new RangeError('Bet must be a positive even number of practice chips.');
  if (bankroll < bet) throw new RangeError('Not enough practice chips for this bet.');
  if (shoe.length < 4) throw new RangeError('The shoe needs at least four cards to deal a round.');

  let cardsLeft = [...shoe];
  let playerCard1: Card, dealerCard1: Card, playerCard2: Card, dealerCard2: Card;
  [playerCard1, cardsLeft] = draw(cardsLeft);
  [dealerCard1, cardsLeft] = draw(cardsLeft);
  [playerCard2, cardsLeft] = draw(cardsLeft);
  [dealerCard2, cardsLeft] = draw(cardsLeft);

  const playerHand: Hand = {
    id: `${roundId}-hand-1`,
    cards: [playerCard1, playerCard2],
    bet,
    status: 'playing',
    fromSplit: false,
    splitAces: false,
    firstAction: true,
  };
  if (isNaturalBlackjack(playerHand)) playerHand.status = 'blackjack';
  const dealerCards = [dealerCard1, dealerCard2];
  const dealerNatural = isDealerBlackjack(dealerCards);
  const playerNatural = playerHand.status === 'blackjack';

  return {
    id: roundId,
    shoe: cardsLeft,
    dealerCards,
    hands: [playerHand],
    activeHandIndex: playerNatural || dealerNatural ? -1 : 0,
    stage: playerNatural || dealerNatural ? 'dealer' : 'player',
    bankroll: bankroll - bet,
    initialBet: bet,
  };
}

export function hit(round: BlackjackRound): BlackjackRound {
  if (!canHit(round)) return round;
  const hand = round.hands[round.activeHandIndex];
  const [card, shoe] = draw(round.shoe);
  if(round.spell==='shield'&&!round.shieldUsed){
    const protectedRound={...round,shieldUsed:true};
    if(handValue([...hand.cards,card]).total>21)return {...protectedRound,shoe};
    round=protectedRound;
  }
  const hands = round.hands.map((item, index) => index === round.activeHandIndex
    ? {
      ...item,
      cards: [...item.cards, card],
      firstAction: false,
      status: handValue([...item.cards, card]).total > 21 ? 'busted' as const
        : handValue([...item.cards, card]).total === 21 ? 'stood' as const : 'playing' as const,
    }
    : item);
  const updated = { ...round, shoe };
  return hands[round.activeHandIndex].status !== 'playing' ? advance(updated, round.activeHandIndex, hands) : { ...updated, hands };
}

export function stand(round: BlackjackRound): BlackjackRound {
  if (!canStand(round)) return round;
  const hands = round.hands.map((item, index) => index === round.activeHandIndex
    ? { ...item, status: 'stood' as const, firstAction: false }
    : item);
  return advance(round, round.activeHandIndex, hands);
}

export function doubleDown(round: BlackjackRound): BlackjackRound {
  if (!canDouble(round)) return round;
  const hand = round.hands[round.activeHandIndex];
  const [card, shoe] = draw(round.shoe);
  const shield=round.spell==='shield'&&!round.shieldUsed;
  const cards = shield && handValue([...hand.cards,card]).total>21 ? hand.cards : [...hand.cards,card];
  if(shield)round={...round,shieldUsed:true};
  const busted = handValue(cards).total > 21;
  const hands = round.hands.map((item, index) => index === round.activeHandIndex
    ? { ...item, cards, bet: item.bet * 2, status: busted ? 'busted' as const : 'stood' as const, firstAction: false }
    : item);
  return advance({ ...round, shoe, bankroll: round.bankroll - hand.bet }, round.activeHandIndex, hands);
}

export function splitPair(round: BlackjackRound): BlackjackRound {
  if (!canSplit(round)) return round;
  const index = round.activeHandIndex;
  const original = round.hands[index];
  const isAces = original.cards[0].rank === 'A' && original.cards[1].rank === 'A';
  let shoe = round.shoe;
  let firstExtra: Card, secondExtra: Card;
  [firstExtra, shoe] = draw(shoe);
  [secondExtra, shoe] = draw(shoe);
  const first: Hand = {
    ...original,
    id: `${original.id}-a`,
    cards: [original.cards[0], firstExtra],
    fromSplit: true,
    splitAces: isAces,
    firstAction: true,
    status: isAces ? 'stood' : 'playing',
  };
  const second: Hand = {
    ...original,
    id: `${original.id}-b`,
    cards: [original.cards[1], secondExtra],
    fromSplit: true,
    splitAces: isAces,
    firstAction: true,
    status: isAces ? 'stood' : 'playing',
  };
  const hands = [...round.hands.slice(0, index), first, second, ...round.hands.slice(index + 1)];
  const updated = { ...round, shoe, bankroll: round.bankroll - original.bet, hands, activeHandIndex: index };
  return isAces ? advance(updated, index, hands) : updated;
}

export function playDealer(round: BlackjackRound): BlackjackRound {
  if (round.stage !== 'dealer') return round;
  let dealerCards = [...round.dealerCards];
  let shoe = [...round.shoe];
  let trickUsed=false;
  const score=(cards:Card[])=>{const n=handValue(cards).total;return n>21?-1:n};
  if(round.trick==='swap'&&shoe.length&&!isDealerBlackjack(dealerCards)){
    const candidate=[shoe[0],dealerCards[1]];
    if(score(candidate)>score(dealerCards)){
      dealerCards=candidate;shoe.shift();trickUsed=true;
    }
  }
  if (!isDealerBlackjack(dealerCards)) {
    while (true) {
      const { total } = handValue(dealerCards);
      if (total >= (round.spell==='freeze'?16:17)) break;
      if(!trickUsed&&shoe.length>1){
        if(round.trick==='guard'&&score([...dealerCards,shoe[0]])<0){
          shoe.shift();trickUsed=true;
        }else if(round.trick==='aim'){
          const choice=Number(score([...dealerCards,shoe[1]])>score([...dealerCards,shoe[0]]));
          shoe=[shoe[choice],...shoe.slice(2)];trickUsed=true;
        }
      }
      const [card, rest] = draw(shoe);
      dealerCards.push(card);
      shoe = rest;
    }
  }
  return { ...round, dealerCards, shoe, trickUsed, stage: 'paid' };
}

export function settleRound(round: BlackjackRound): BlackjackRound {
  if (round.stage !== 'paid' || round.hands.some((hand) => hand.outcome !== undefined)) return round;
  const dealerValue = handValue(round.dealerCards).total;
  const dealerNatural = !(round.trick==='swap'&&round.trickUsed) && isDealerBlackjack(round.dealerCards);
  let bankroll = round.bankroll;
  const hands = round.hands.map((hand) => {
    const playerValue = handValue(hand.cards).total;
    let outcome: HandOutcome;
    let payout = 0;
    if (!hand.enchanted && isNaturalBlackjack(hand)) {
      if (dealerNatural) { outcome = 'push'; payout = hand.bet; }
      else { outcome = 'blackjack'; payout = hand.bet * BLACKJACK_PAYOUT_NUMERATOR / BLACKJACK_PAYOUT_DENOMINATOR; }
    } else if (hand.status === 'busted' || dealerNatural) {
      outcome = 'loss';
    } else if (dealerValue > 21 || playerValue > dealerValue) {
      outcome = 'win'; payout = hand.bet * 2;
    } else if (playerValue === dealerValue) {
      outcome = 'push'; payout = hand.bet;
    } else {
      outcome = 'loss';
    }
    bankroll += payout;
    return { ...hand, outcome };
  });
  return { ...round, hands, bankroll, stage: 'paid' };
}

