import {test} from 'node:test';
import assert from 'node:assert/strict';
import {trick,conquest} from './conquest';
import {cast} from './arcana';
import {startRound,stand,playDealer,handValue,type Rank} from './blackjackEngine';
import type {PlayerProfile} from '../types/game';
const ranks:Rank[]=['10','9','8','7','K','4','3'];
const r=startRound(ranks.map((rank,i)=>({rank,suit:'hearts',id:String(i)})),500,10,'deal');
test('Smith discards one bust card, archer picks best draw only on designated rounds',()=>{
 for(const [boss,n] of [[0,3],[1,2]]){
 const a=playDealer({...stand(r),trick:trick(boss,n)});
 assert.equal(handValue(a.dealerCards).total,20);assert.equal(a.shoe.length,1);
 }
 assert.equal(trick(0,2),'none');assert.equal(trick(1,3),'none');
 assert.equal(handValue(playDealer(stand(r)).dealerCards).total,26);
});
test('Corsair trades only if better, Morgath locks the correct power',()=>{
 const a=playDealer({...stand(r),trick:trick(2,1)});
 assert.equal(a.dealerCards[0].rank,'K');assert.equal(a.trickUsed,true);
 const sealed={...r,sealed:'scan' as const};
 assert.equal(cast(sealed,'scan',100,['scan']),sealed);
 assert.deepEqual([1,2,3,4,5].map(n=>trick(4,n)),['guard','aim','swap','seal','guard']);
});
test('First clears only, cap fallback and separate Bingo progress',()=>{
 const profile={campaignStage:2,relicLevels:{crown:5}} as PlayerProfile;
 assert.equal(conquest(profile,1,'won').gold,0);
 assert.equal(conquest(profile,0,'draw').gold,0);
 for(let i=0;i<5;i++){
 const result=conquest(profile,i,'won');
 assert.equal(result.gold,500);assert.equal(result.cleared,i+1);
 if(i>=3)assert.equal(result.tokens,2);
 profile.blackjack={cleared:result.cleared} as PlayerProfile['blackjack'];
 assert.equal(conquest(profile,i,'won').gold,0);
 }
 assert.equal(profile.campaignStage,2);
});
