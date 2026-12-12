import {PlayerProfile} from '../types/game';
export type GoldCommit=(game:'poker'|'blackjack',id:string,balance:number,opening:number,state:unknown,done:boolean)=>void;
export function commitTableGold(p:PlayerProfile,game:'poker'|'blackjack',id:string,balance:number,opening:number,state:unknown,done:boolean):PlayerProfile{
 const previous=p.goldTable;
 if(!Number.isFinite(balance)||balance<0||!Number.isFinite(opening))throw Error('Saldo de mesa inválido');
 if(previous?.id!==id&&p.goldReceipts?.includes(id))return p;
 const base=previous?.id===id?previous.balance:opening,delta=balance-base;
 if(p.coins+delta<0)throw Error('Oro insuficiente');
 return{...p,coins:p.coins+delta,goldTable:{game,id,balance,opening:previous?.id===id?previous.opening:opening,state,done},goldReceipts:done?[...new Set([id,...(p.goldReceipts||[])])].slice(0,100):p.goldReceipts};
}
export function goldTotals(p:PlayerProfile,staked:number,net:number){return{...(p.stats!),goldWagered:(p.stats?.goldWagered||0)+staked,goldWon:(p.stats?.goldWon||0)+Math.max(0,net),goldLost:(p.stats?.goldLost||0)+Math.max(0,-net),totalCoinsEarned:(p.stats?.totalCoinsEarned||0)+Math.max(0,net)}}
