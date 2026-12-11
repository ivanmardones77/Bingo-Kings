import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cast,rewards,relics} from './arcana';
import {hit,stand,playDealer,startRound,settleRound,handValue,type Rank} from './blackjackEngine';
import type {PlayerProfile,PowerUpId} from '../types/game';
const shoe:Rank[]=['10','9','6','7','K','5','3','2'];
const r=startRound(shoe.map((rank,i)=>({rank,suit:'clubs',id:String(i)})),500,50,'a');
const use=(id:PowerUpId,i=0)=>cast(r,id,100,[id],i);
test('Arcana: one cast, turn, mana and equipment',()=>{
 assert.equal(cast(r,'scan',29,['scan']),r);
 assert.equal(cast(r,'scan',30,[]),r);
 const a=use('scan'); assert.equal(a.shoe[0].rank,'K');
 assert.equal(cast(a,'double',100,['double']),a);
 assert.equal(cast(stand(r),'ink',100,['ink']).spell,undefined);
});
test('Shield, magnet and siege',()=>{
 const a=hit(use('shield')); assert.equal(a.hands[0].cards.length,2);assert.equal(a.shoe[0].rank,'5');
 const b=use('magnet',1);assert.equal(handValue(b.hands[0].cards).total,21);assert.equal(b.shoe[0].rank,'3');
 assert.equal(use('overdrive').hands[0].cards[1].rank,'K');
});
test('Enchanted 21 pays 1:1, frost stops at 16, ink replaces visible card',()=>{
 assert.equal(settleRound(playDealer(use('wild',1))).bankroll,550);
 assert.equal(playDealer(stand(use('freeze'))).dealerCards.length,2);
 assert.equal(use('ink').dealerCards[0].rank,'K');
});
test('Fury, relics, quest threshold, caps and daily reset',()=>{
 const p={blackjack:{daily:{date:'a',casts:2,wins:2,duels:0,gold:440,series:0}}} as PlayerProfile;
 const b=relics(p,['chalice','crown']);assert.equal(b.chalice,10);
 const g=rewards(p,use('double'),50,'won','a',b);
 assert.equal(g.gold,10);assert.equal(g.goals,3);assert.equal(g.xp,168);
 assert.equal(rewards(p,r,0,undefined,'b',b).daily.gold,0);
 const q={...p,blackjack:{...p.blackjack!,daily:{...g.daily,series:3,gold:0}}};
 assert.equal(rewards(q,r,50,'won','a',b).gold,0);
});
