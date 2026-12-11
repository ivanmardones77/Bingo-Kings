import type {PowerUpId,PlayerProfile,RelicId} from '../types/game';
import {canHit,hit,stand,handValue,type BlackjackRound as Round} from './blackjackEngine';

export const spells:Record<PowerUpId,[number,string,string]>={
 scan:[30,'Oráculo','Revela la siguiente carta sin consumirla.'],
 shield:[45,'Égida','Descarta la próxima carta si te pasas al pedir o doblar.'],
 magnet:[55,'Imán','Elige una de las dos próximas cartas y descarta la otra.'],
 wild:[80,'Sello','Convierte una carta del 2 al 10 en as. Un 21 mágico paga como victoria normal.'],
 freeze:[60,'Ventisca','El crupier se planta desde 16.'],
 ink:[50,'Brea','Sustituye la carta visible del crupier por la siguiente del mazo.'],
 double:[35,'Furia','Duplica la XP de este reparto si ganas.'],
 overdrive:[50,'Asedio','Reemplaza tu última carta por la siguiente.']
};
export function cast(r:Round,id:PowerUpId,mana:number,equipped:PowerUpId[],pick=0):Round{
 if(!canHit(r)||r.sealed===id||r.spell||!equipped.includes(id)||mana<spells[id][0]||r.shoe.length<2)return r;
 const h=r.hands[r.activeHandIndex];
 const next={...r,spell:id};
 if(id==='magnet'){
   if(pick!==0&&pick!==1)return r;
   return hit({...next,shoe:[r.shoe[pick],...r.shoe.slice(2)]});
 }
 if(id==='ink')return {...next,dealerCards:[r.shoe[0],...r.dealerCards.slice(1)],shoe:r.shoe.slice(1)};
 if(id==='wild'||id==='overdrive'){
   const i=id==='wild'?pick:h.cards.length-1;
   if(!h.cards[i]||(id==='wild'&&!Number(h.cards[i].rank)))return r;
   const cards=h.cards.slice();
   cards[i]=id==='wild'?{...cards[i],rank:'A'}:r.shoe[0];
   const total=handValue(cards).total;
   const hands=r.hands.slice();
   hands[r.activeHandIndex]={...h,cards,firstAction:false,enchanted:true};
   const changed={...next,hands,shoe:id==='wild'?r.shoe:r.shoe.slice(1)};
   if(total<21)return changed;
   const done=stand(changed);
   if(total>21)done.hands[r.activeHandIndex]={...hands[r.activeHandIndex],status:'busted'};
   return done;
 }
 return next;
}
export function relics(p:PlayerProfile,ids:RelicId[]){
 const level=(id:RelicId)=>ids.includes(id)?Math.max(1,Math.min(5,p.relicLevels?.[id]||1)):0;
 return {chalice:level('chalice')?8+2*level('chalice'):0,crown:level('crown')*2,hourglass:level('hourglass')*2,phoenix:level('phoenix')*3};
}
export type Finish='won'|'lost'|'draw'|undefined;
export function rewards(p:PlayerProfile,r:Round,net:number,end:Finish,date:string,bonus:ReturnType<typeof relics>){
 const prev=p.blackjack;
 const daily=prev?.daily?.date===date?prev.daily:{date,gold:0,casts:0,duels:0,wins:0,series:0};
 const casts=daily.casts+Number(!!r.spell),duels=daily.duels+Number(!!end),wins=daily.wins+Number(net>0);
 const goals=[casts===3&&!!r.spell,duels===1&&!!end,wins===3&&net>0].filter(Boolean).length;
 const series=daily.series+Number(!!end);
 const eligible=!!end&&series<=3;
 const gold=Math.min(Math.max(0,450-daily.gold),goals*25+(eligible&&end==='won'?100+bonus.crown:0)+(r.hands[0].status==='blackjack'?15:0));
 const xp=(net>0?14*(r.spell==='double'?2:1):6)+(eligible?(end==='won'?140:60):0);
 return {gold,xp,goals,daily:{date,casts,duels,wins,series,gold:daily.gold+gold}};
}
