// Royal Legends 16. The encounter clock is measured in active game seconds,
// never wall-clock intervals. This module has no React, storage or game effects.
export type LegendPower = 'shield' | 'freeze' | 'ink' | 'mana' | 'combo' | 'haste';
export interface LegendCast {at:number; power:LegendPower; title:string; amount:number; hint:string}
export interface LegendPlan {id:string; name:string; area:string; motto:string; duration:number; color:string; casts:readonly LegendCast[]}
export type LegendResolution = {status:'cast'|'blocked'|'interrupted'|'skipped';detail:string};
export interface LegendRuntime {index:number;warnedAt:number|null;last:{at:number;result:LegendResolution}|null}
export const WARNING_SECONDS = 4;
export const MIN_WARNING_SECONDS = 3;
const cast=(at:number,power:LegendPower,title:string,amount:number,hint:string):LegendCast=>({at,power,title,amount,hint});
const repeated=(times:number[],power:LegendPower,title:string,amount:number,hint:string)=>times.map(t=>cast(t,power,title,amount,hint));
const defense='Congela al rival antes del conjuro.';
const offense='Égida bloquea el hechizo; congelar al rival lo interrumpe.';
export const LEGEND_PLANS:Readonly<Record<string,LegendPlan>>={
 boss_iron:{id:'boss_iron',name:'Sir Cedric de Hierro',area:'Puente de Hierro',motto:'Una fortaleza no cae con un solo golpe.',duration:110,color:'steel',casts:repeated([22,52,82],'shield','Bastión de acero',5000,defense)},
 boss_frost:{id:'boss_frost',name:'Lady Lyra de Escarcha',area:'Cumbre de Escarcha',motto:'Cada runa guarda el silencio del invierno.',duration:110,color:'frost',casts:repeated([18,46,74],'freeze','Corazón del invierno',0,offense)},
 boss_drako:{id:'boss_drako',name:'Barón Drako Carmesí',area:'Bastión Carmesí',motto:'La sombra también tiene su propia escritura.',duration:110,color:'ember',casts:repeated([20,48,76],'ink','Maldición carmesí',0,offense)},
 boss_aurelia:{id:'boss_aurelia',name:'Duquesa Aurelia',area:'Ciudadela del Trueno',motto:'El instante decisivo dura menos que un rayo.',duration:75,color:'storm',casts:repeated([14,36,58],'mana','Descarga eléctrica',12,offense)},
 boss_emperor:{id:'boss_emperor',name:'Rey Emperador Valerio',area:'Capital de la Corona',motto:'Los cuatro poderes del reino obedecen a la corona.',duration:110,color:'gold',casts:[cast(18,'freeze','Edicto de escarcha',0,offense),cast(42,'shield','Mandato imperial',6000,defense),cast(66,'ink','Sello de las sombras',0,offense),cast(90,'mana','Tributo de la corona',16,offense)]},
 valeria:{id:'valeria',name:'Lady Valeria',area:'Bosque de los Juramentos',motto:'El orgullo es el enemigo de la precisión.',duration:110,color:'forest',casts:repeated([20,50,80],'combo','Corte de la furia',2,offense)},
 morgath:{id:'morgath',name:'Morgath Arcano',area:'Observatorio Arcano',motto:'Toda magia tiene un precio.',duration:110,color:'arcane',casts:repeated([18,45,72],'mana','Sifón astral',18,offense)},
 kaelen:{id:'kaelen',name:'Kaelen Filo',area:'Puerto de las Mareas',motto:'La marea no espera a nadie.',duration:75,color:'sea',casts:repeated([14,35,56],'haste','Viento de popa',9000,defense)},
};
export function legendPlan(id:unknown):LegendPlan|undefined{return typeof id==='string'&&Object.prototype.hasOwnProperty.call(LEGEND_PLANS,id)?LEGEND_PLANS[id]:undefined;}
export const initialLegendRuntime=():LegendRuntime=>({index:0,warnedAt:null,last:null});
export function legendElapsed(plan:LegendPlan,left:unknown):number {return typeof left==='number'&&Number.isFinite(left)?Math.max(0,Math.min(plan.duration,plan.duration-Math.floor(left))):0;}
export function describePower(c:LegendCast):string {
 switch(c.power){case 'shield':return `Escudo rival durante ${c.amount/1000}s`;case 'freeze':return 'Hielo en runas libres';case 'ink':return 'Tinta en runas libres';case 'mana':return `Hasta −${c.amount} maná`;case 'combo':return `Hasta −${c.amount} de combo`;case 'haste':return `Rival: aciertos garantizados ${c.amount/1000}s`;}
}
export function hostilePower(c:LegendCast){return c.power!=='shield'&&c.power!=='haste';}
export function interruption(c:LegendCast,now:number,frozenUntil:number,shieldUntil:number):'interrupted'|'blocked'|null {
 if(now<frozenUntil)return 'interrupted';
 if(hostilePower(c)&&now<shieldUntil)return 'blocked';
 return null;
}
// Returns at most one cast; missed warnings never turn into surprise attacks.
// A cast is consumed before any gameplay side effect is invoked by the caller.
export function stepLegend(plan:LegendPlan,state:LegendRuntime,elapsed:number):{state:LegendRuntime;cast?:LegendCast} {
 if(!Number.isFinite(elapsed)||elapsed<0)return {state};
 if(elapsed>=plan.duration)return state.index===plan.casts.length?{state}:{state:{...state,index:plan.casts.length,warnedAt:null}};
 let next=state;
 while(next.index<plan.casts.length){
  const c=plan.casts[next.index];
  if(elapsed<c.at){
   if(elapsed>=c.at-WARNING_SECONDS&&next.warnedAt===null)next={...next,warnedAt:elapsed};
   return {state:next};
  }
  const warned=next.warnedAt!==null&&elapsed-next.warnedAt>=MIN_WARNING_SECONDS;
  const index=next.index+1;
  if(warned&&elapsed<=c.at+1)return {state:{...next,index,warnedAt:null},cast:c};
  next={index,warnedAt:null,last:{at:elapsed,result:{status:'skipped',detail:'Conjuro omitido: aviso incompleto.'}}};
 }
 return {state:next};
}
export function recordLegendResult(state:LegendRuntime,elapsed:number,result:LegendResolution):LegendRuntime{return {...state,last:{at:elapsed,result}};}
export type LegendView={status:'idle'|'warning'|'complete'|'cast'|'blocked'|'interrupted'|'skipped';title:string;detail:string;seconds:number;power?:LegendPower;index:number;total:number};
export function legendView(plan:LegendPlan,state:LegendRuntime,elapsed:number):LegendView {
 const c=plan.casts[state.index],common={index:Math.min(state.index,plan.casts.length),total:plan.casts.length};
 if(c&&elapsed>=c.at-WARNING_SECONDS&&elapsed<c.at)return {...common,status:'warning',title:c.title,detail:describePower(c),seconds:Math.max(1,c.at-elapsed),power:c.power};
 if(state.last&&elapsed-state.last.at>=0&&elapsed-state.last.at<4)return {...common,status:state.last.result.status,title:state.last.result.status==='blocked'?'¡Hechizo bloqueado!':state.last.result.status==='interrupted'?'¡Conjuro interrumpido!':state.last.result.status==='skipped'?'Conjuro omitido':'Poder ejecutado',detail:state.last.result.detail,seconds:0};
 if(!c)return {...common,status:'complete',title:'Poderes agotados',detail:'El duelo continúa.',seconds:0};
 return {...common,status:'idle',title:c.title,detail:'Próximo conjuro',seconds:Math.max(0,c.at-elapsed),power:c.power};
}
export function rivalMarkChance(base:number,now:number,hasteUntil:number):number {const safe=Number.isFinite(base)?Math.min(1,Math.max(0,base)):0;return now<hasteUntil?1:safe;}
export const subtractBounded=(value:number,amount:number)=>Math.max(0,value-amount);
