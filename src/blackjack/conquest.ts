import type {Finish} from './arcana';
import type {PlayerProfile,RelicId} from '../types/game';
export const court=[
 {name:'Herrero',art:'smith',land:'La fragua',gift:'chalice',prize:'Cáliz',hint:'En la tercera ronda descarta una carta que le haría pasar de 21.'},
 {name:'Arquera',art:'archer',land:'El robledal',gift:'hourglass',prize:'Reloj',hint:'En rondas pares elige el mejor de dos robos. Ventisca puede evitar que robe.'},
 {name:'Corsaria',art:'captain',land:'Puerto del Sol',gift:'phoenix',prize:'Fénix',hint:'En rondas impares puede cambiar su carta visible al revelar si mejora su total.'},
 {name:'Morgath',art:'scribe',land:'El observatorio',gift:'crown',prize:'Corona',hint:'Sella un hueco distinto cada ronda. Reordena el Grimorio antes de repartir.'},
 {name:'El Rey',art:'sovereign',land:'Salón del trono',gift:'crown',prize:'Corona',hint:'Alterna escudo, puntería, intercambio y sello. En la quinta ronda repite escudo.'}
] as const;
export type Trick='guard'|'aim'|'swap'|'seal'|'none';
export const warning={guard:'Escudo · evita una pasada',aim:'Puntería · elige entre dos robos',swap:'Trueque · puede cambiar su carta',seal:'Silencio · hueco bloqueado',none:'Sin habilidad'};
export function trick(stage:number,n:number):Trick{
 if(stage===4)return (['guard','aim','swap','seal'] as const)[(n-1)%4];
 if(stage===3)return 'seal';
 if(stage===2&&n%2)return 'swap';
 if(stage===1&&n%2===0)return 'aim';
 if(stage===0&&n===3)return 'guard';
 return 'none';
}
export function conquest(p:PlayerProfile,stage:number,end:Finish){
 const cleared=p.blackjack?.cleared??0;
 const boss=court[stage];
 if(!boss||stage!==cleared||end!=='won')return {cleared,gold:0,levels:p.relicLevels,tokens:0};
 const id:RelicId=boss.gift;
 const level=p.relicLevels?.[id]??1;
 return {cleared:cleared+1,gold:500,levels:{...p.relicLevels,[id]:Math.min(5,level+1)},tokens:level>=5?2:0};
}
