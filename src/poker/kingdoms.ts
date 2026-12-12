import {best,compare,deck,Card} from './engine';
export const realms=['Tu reino','Bosque Esmeralda','Corona de Hierro','Corte Carmesí'];
export type Seat={cards:Card[];stack:number;total:number;streetPaid:number;folded:boolean;action:string};
export type Table={spell?:import('./powers').PokerSpell;id:string;seats:Seat[];shoe:Card[];board:Card[];street:number;dealer:number;turn:number;pending:number[];target:number;pot:number;status:'play'|'win'|'loss'|'draw';net:number;message:string;log:string[];payout:number[]};
export function startTable(stacks=[1000,1000,1000,1000],dealer=0):Table{
 const shoe=deck();const seats=stacks.map(stack=>{const ante=Math.min(10,stack);return{cards:shoe.splice(0,2),stack:stack-ante,total:ante,streetPaid:0,folded:stack===0,action:stack===0?'Eliminado':'Ante '+ante}});
 const pending=Array.from({length:4},(_,i)=>(dealer+1+i)%4).filter(i=>!seats[i].folded&&seats[i].stack>0);
 const h:Table={id:crypto.randomUUID(),seats,shoe,board:[],street:0,dealer,turn:pending[0]??-1,pending,target:0,pot:seats.reduce((n,s)=>n+s.total,0),status:'play',net:0,message:'Cada reino aporta 10 fichas. Sin subidas, una apertura por ronda.',log:[],payout:[0,0,0,0]};
 return progress(h);
}
// Each contribution level defines a pot. Folded players contribute but cannot win.
export function distribute(seats:Seat[],board:Card[],dealer=0){
 const payouts=[0,0,0,0];const levels=[...new Set(seats.map(s=>s.total).filter(Boolean))].sort((a,b)=>a-b);let previous=0;
 for(const level of levels){const contributors=seats.map((s,i)=>s.total>=level?i:-1).filter(i=>i>=0);const amount=(level-previous)*contributors.length;previous=level;
 const eligible=contributors.filter(i=>!seats[i].folded);if(!eligible.length){for(const i of contributors)payouts[i]+=amount/contributors.length;continue}
 let winners=[eligible[0]];for(const i of eligible.slice(1)){const c=compare(best([...seats[i].cards,...board]).score,best([...seats[winners[0]].cards,...board]).score);if(c>0)winners=[i];else if(c===0)winners.push(i)}
 const share=Math.floor(amount/winners.length);for(const i of winners)payouts[i]+=share;
 let remainder=amount-share*winners.length;for(let j=1;j<=4&&remainder;j++){const i=(dealer+j)%4;if(winners.includes(i)){payouts[i]++;remainder--}}
 }
 return payouts;
}
function settle(h:Table):Table{
 const payout=distribute(h.seats,h.board,h.dealer),won=payout[0]>0;
 const shared=won&&h.seats.some((s,i)=>i>0&&!s.folded&&compare(best([...s.cards,...h.board]).score,best([...h.seats[0].cards,...h.board]).score)===0&&payout[i]>0);
 const message=payout.map((n,i)=>n?`${realms[i]} recoge ${n}`:'').filter(Boolean).join(' · ');
 return{...h,seats:h.seats.map((s,i)=>({...s,stack:s.stack+payout[i]})),payout,turn:-1,pending:[],net:payout[0]-h.seats[0].total,status:won?shared?'draw':'win':'loss',message,log:[message,...h.log].slice(0,8)};
}
function progress(h:Table):Table{
 const live=h.seats.filter(s=>!s.folded);if(live.length<=1)return settle(h);
 const funded=h.seats.filter(s=>!s.folded&&s.stack>0).length;
 const pending=h.pending.filter(i=>!h.seats[i].folded&&h.seats[i].stack>0&&(funded>1||h.seats[i].streetPaid<h.target));
 if(pending.length)return{...h,pending,turn:pending[0]};
 if(h.street===3)return settle(h);
 // With fewer than two funded participants, only unmatched calls need action.
 const actionable=h.seats.filter(s=>!s.folded&&s.stack>0).length;
 const shoe=[...h.shoe];shoe.shift();const board=[...h.board,...shoe.splice(0,h.street===0?3:1)];
 const seats=h.seats.map(s=>({...s,streetPaid:0,action:s.folded?s.action:s.stack===0?'All-in':'En espera'}));
 const next=Array.from({length:4},(_,i)=>(h.dealer+1+i)%4).filter(i=>!seats[i].folded&&seats[i].stack>0);
 return progress({...h,shoe,board,seats,street:h.street+1,target:0,pending:actionable>=2?next:[]});
}
export function tableAct(h:Table,action:'fold'|'check'|'call'|'bet'):Table{
 if(h.status!=='play'||h.turn<0)return h;const i=h.turn,s=h.seats[i],due=h.target-s.streetPaid;
 if(action==='check'&&due>0||action==='call'&&due<=0||action==='bet'&&(h.target>0||s.stack===0))return h;
 const seats=h.seats.map(s=>({...s})),actor=seats[i];let target=h.target;
 if(action==='fold'){actor.folded=true;actor.action='Retirado'}else{const amount=Math.min(actor.stack,action==='bet'?40:action==='call'?due:0);actor.stack-=amount;actor.total+=amount;actor.streetPaid+=amount;if(action==='bet')target=actor.streetPaid;actor.action=actor.stack===0?'All-in':action==='bet'?`Apuesta ${amount}`:action==='call'?`Iguala ${amount}`:'Pasa'}
 let pending=h.pending.slice(1);if(action==='bet')pending=Array.from({length:3},(_,j)=>(i+1+j)%4).filter(j=>!seats[j].folded&&seats[j].stack>0&&seats[j].streetPaid<target);
 const message=`${realms[i]} · ${actor.action}`;
 return progress({...h,seats,pending,target,pot:seats.reduce((n,s)=>n+s.total,0),message,log:[message,...h.log].slice(0,8)});
}
export function aiAction(h:Table,random=Math.random):'fold'|'check'|'call'|'bet'{
 const s=h.seats[h.turn],due=h.target-s.streetPaid;
 const strength=h.board.length?best([...s.cards,...h.board]).score[0]:s.cards[0].rank===s.cards[1].rank?2:Math.max(...s.cards.map(c=>c.rank))>=12?1:0;
 const roll=random();if(due>0)return strength===0&&roll<.28?'fold':'call';
 return strength>=1&&roll<.5||roll<.12?'bet':'check';
}
