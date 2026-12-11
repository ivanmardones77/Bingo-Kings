import {PlayerProfile} from '../types/game';
export const decks=[{id:'royal',name:'Baraja Real',detail:'La baraja original del reino',kind:'free',price:0},{id:'iron',name:'Corona de Hierro',detail:'250 de oro · Bordes de acero y dorso de hierro',kind:'buy',price:250},{id:'emerald',name:'Bosque Esmeralda',detail:'Misión · Completa 10 manos de póker',kind:'mission',price:0},{id:'crimson',name:'Corte Carmesí',detail:'Evento diario · Gana 3 manos de póker hoy',kind:'event',price:0}] as const;
export type DeckId=typeof decks[number]['id'];
export function inventory(p:PlayerProfile):DeckId[]{return [...new Set<DeckId>(['royal',...(p.cardCollection?.owned||[]).filter((id):id is Exclude<DeckId,'royal'>=>id!=='royal'&&decks.some(d=>d.id===id))])]}
export function equippedDeck(p:PlayerProfile){return inventory(p).includes(p.cardCollection?.equipped as DeckId)?p.cardCollection!.equipped:'royal'}
export function collect(p:PlayerProfile,id:DeckId,today:string):{profile:PlayerProfile;message:string}{
 const d=decks.find(d=>d.id===id);if(!d)return{profile:p,message:'Baraja desconocida'};
 const owned=inventory(p);if(owned.includes(id))return{profile:{...p,cardCollection:{...p.cardCollection,owned,equipped:id}},message:d.name+' equipada'};
 const progress=p.cardCollection;
 const allowed=d.kind==='buy'?p.coins>=d.price:d.kind==='mission'?(progress?.hands||0)>=10:d.kind==='event'?progress?.date===today&&(progress?.dailyWins||0)>=3:true;
 if(!allowed)return{profile:p,message:d.kind==='buy'?'Necesitas 250 de oro':'Objetivo pendiente'};
 return{profile:{...p,coins:p.coins-d.price,cardCollection:{...progress,owned:[...owned,id],equipped:id}},message:d.name+' conseguida y equipada'};
}
export function cardProgress(p:PlayerProfile,won:boolean,today:string){const c=p.cardCollection;return{...c,hands:(c?.hands||0)+1,date:today,dailyWins:(c?.date===today?c.dailyWins||0:0)+Number(won)}}
