import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  canDouble,
  canHit,
  canSplit,
  createShoe,
  doubleDown,
  handValue,
  hit,
  isNaturalBlackjack,
  playDealer,
  settleRound,
  splitPair,
  stand,
  startRound,
  type Card,
} from './blackjackEngine';

const c = (rank: Card['rank'], suit: Card['suit'] = 'spades', id = `${rank}-${suit}`): Card => ({ rank, suit, id });
const orderedShoe = (...cards: Card[]) => cards;

test('a shoe contains six complete decks with unique card ids', () => {
  const shoe = createShoe(() => 0.42);
  assert.equal(shoe.length, 312);
  assert.equal(new Set(shoe.map(({ id }) => id)).size, 312);
});

test('aces are flexible and a natural is distinct from a split 21', () => {
  assert.deepEqual(handValue([c('A'), c('6', 'hearts')]), { total: 17, soft: true });
  assert.deepEqual(handValue([c('A'), c('6'), c('9')]), { total: 16, soft: false });
  assert.deepEqual(handValue([c('A'), c('A', 'hearts'), c('9', 'clubs')]), { total: 21, soft: true });
  assert.equal(isNaturalBlackjack({ cards: [c('A'), c('K')], fromSplit: false }), true);
  assert.equal(isNaturalBlackjack({ cards: [c('A'), c('K')], fromSplit: true }), false);
});

test('a natural pays 3:2 and returns the initial stake exactly once', () => {
  let round = startRound(orderedShoe(c('A'), c('9', 'clubs'), c('K', 'hearts'), c('7', 'diamonds'), c('2', 'clubs')), 1000, 50, 'natural');
  assert.equal(round.stage, 'dealer');
  round = playDealer(round);
  round = settleRound(round);
  assert.equal(round.hands[0].outcome, 'blackjack');
  assert.equal(round.bankroll, 1075);
  assert.equal(settleRound(round), round);
});

test('a dealer natural pushes a player natural and beats a regular hand', () => {
  let natural = startRound(orderedShoe(c('A'), c('A', 'clubs'), c('K', 'hearts'), c('Q', 'diamonds')), 500, 20, 'push-natural');
  natural = settleRound(playDealer(natural));
  assert.equal(natural.hands[0].outcome, 'push');
  assert.equal(natural.bankroll, 500);

  let regular = startRound(orderedShoe(c('10'), c('A', 'clubs'), c('9', 'hearts'), c('K', 'diamonds')), 500, 20, 'dealer-natural');
  regular = settleRound(playDealer(regular));
  assert.equal(regular.hands[0].outcome, 'loss');
  assert.equal(regular.bankroll, 480);
});

test('dealer stands on soft 17', () => {
  let round = startRound(orderedShoe(c('10'), c('A', 'clubs'), c('8', 'hearts'), c('6', 'diamonds'), c('5', 'clubs')), 500, 20, 'soft-17');
  round = stand(round);
  round = playDealer(round);
  assert.equal(round.dealerCards.length, 2);
  assert.deepEqual(handValue(round.dealerCards), { total: 17, soft: true });
});

test('hit, double and split enforce turn rules, available chips and one-card double', () => {
  const hitRound = startRound(orderedShoe(c('10'), c('5', 'clubs'), c('8', 'hearts'), c('9', 'diamonds'), c('6', 'clubs')), 100, 20, 'hit');
  assert.equal(canHit(hitRound), true);
  assert.equal(canDouble(hitRound), true);
  assert.equal(handValue(hit(hitRound).hands[0].cards).total, 24);

  const twentyOne = startRound(orderedShoe(c('10'), c('5', 'clubs'), c('6', 'hearts'), c('9', 'diamonds'), c('5', 'clubs')), 100, 20, 'twenty-one');
  const autoStand = hit(twentyOne);
  assert.equal(autoStand.hands[0].status, 'stood');
  assert.equal(autoStand.stage, 'dealer');

  const doubleRound = startRound(orderedShoe(c('5'), c('6', 'clubs'), c('6', 'hearts'), c('10', 'diamonds'), c('10', 'clubs')), 100, 20, 'double');
  const doubled = doubleDown(doubleRound);
  assert.equal(doubled.hands[0].bet, 40);
  assert.equal(doubled.hands[0].cards.length, 3);
  assert.equal(doubled.bankroll, 60);
  assert.equal(doubled.stage, 'dealer');

  const pairRound = startRound(orderedShoe(c('8'), c('6', 'clubs'), c('8', 'hearts'), c('10', 'diamonds'), c('2', 'clubs'), c('3', 'clubs')), 100, 20, 'split');
  assert.equal(canSplit(pairRound), true);
  const split = splitPair(pairRound);
  assert.equal(split.hands.length, 2);
  assert.equal(split.bankroll, 60);
  assert.equal(split.hands[0].cards.length, 2);
  assert.equal(split.hands[1].cards.length, 2);
});

test('split aces receive one card and cannot be hit or split again', () => {
  const round = startRound(orderedShoe(c('A'), c('6', 'clubs'), c('A', 'hearts'), c('10', 'diamonds'), c('K', 'clubs'), c('Q', 'clubs')), 100, 20, 'split-aces');
  const split = splitPair(round);
  assert.equal(split.stage, 'dealer');
  assert.equal(split.hands[0].splitAces, true);
  assert.equal(canHit(split), false);
  assert.equal(canSplit(split), false);
});

test('resplits stop at four hands and split 21 is not a natural payout', () => {
  const shoe = orderedShoe(
    c('8'), c('6', 'clubs'), c('8', 'hearts'), c('10', 'diamonds'),
    c('8', 'clubs'), c('Q', 'clubs'), c('8', 'diamonds'), c('9', 'diamonds'),
    c('10', 'hearts'), c('2', 'hearts'), c('3', 'hearts'), c('4', 'hearts'),
  );
  let round = splitPair(startRound(shoe, 500, 20, 'resplit'));
  assert.equal(canSplit(round), true);
  round = splitPair(round);
  assert.equal(round.hands.length, 3);
  assert.equal(canSplit(round), true);
  round = splitPair(round);
  assert.equal(round.hands.length, 4);
  assert.equal(canSplit(round), false);

  const splitTwentyOne = startRound(orderedShoe(c('A'), c('6', 'clubs'), c('A', 'hearts'), c('10', 'diamonds'), c('K', 'clubs'), c('Q', 'clubs'), c('A', 'clubs')), 100, 20, 'split-21');
  let aces = splitPair(splitTwentyOne);
  assert.equal(aces.hands[0].status, 'stood');
  assert.equal(aces.hands[0].fromSplit, true);
  assert.equal(aces.hands[0].cards.length, 2);
  aces = settleRound(playDealer(aces));
  assert.deepEqual(aces.hands.map(({ outcome }) => outcome), ['win', 'win']);
  assert.equal(aces.bankroll, 140);
});

test('even wagers are required for exact integer 3:2 payouts and negative balances are impossible', () => {
  assert.throws(() => startRound(orderedShoe(c('2'), c('3'), c('4'), c('5')), 100, 25, 'odd-bet'));
  assert.throws(() => startRound(orderedShoe(c('2'), c('3'), c('4'), c('5')), 10, 20, 'too-rich'));
});
