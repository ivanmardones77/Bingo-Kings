import {Table} from './kingdoms';
export const pokerPowers=[{id:'scan',name:'Visión Real',cost:30,hint:'Revela la próxima comunitaria'},{id:'wild',name:'Cambio Rúnico',cost:40,hint:'Cambia tu carta más baja'},{id:'shield',name:'Égida Real',cost:50,hint:'Devuelve media pérdida, máximo 20 oro'}] as const;
export type PokerSpell=typeof pokerPowers[number]['id'];
export function castPoker(h:Table,id:PokerSpell):Table{
 const power=pokerPowers.find(p=>p.id===id);if(!power||h.turn!==0||h.status!=='play'||h.spell||h.seats[0].folded)return h;
 if(id==='scan'&&h.board.length===5)return h;
 const next={...h,spell:id,message:power.name+' activada',log:[power.name+' activada',...h.log].slice(0,8)};
 if(id==='wild'){const seats=h.seats.map(s=>({...s,cards:[...s.cards]}));const index=seats[0].cards[0].rank<=seats[0].cards[1].rank?0:1;seats[0].cards[index]=h.shoe[0];return{...next,seats,shoe:h.shoe.slice(1)}}
 return next;
}
