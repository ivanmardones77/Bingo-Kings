import {RoyalCard} from './RoyalCard';
import {CardBazaar} from './CardBazaar';
import {equippedDeck} from '../cards/collection';
import {PlayerProfile} from '../types/game';
import {useState,useEffect,useRef} from 'react';
import {best,Card} from '../poker/engine';
import {startTable,tableAct,aiAction,realms,Table} from '../poker/kingdoms';
import './poker.css';
export function PokerScreen({profile,onChange,onExit,onFinish}:{profile:PlayerProfile;onChange:(fn:(p:PlayerProfile)=>PlayerProfile)=>void;onExit:()=>void;onFinish:(h:Table)=>void}){
 const [bazaar,setBazaar]=useState(false);
 const [h,set]=useState(()=>startTable()),[help,show]=useState(false);const sent=useRef('');
 useEffect(()=>{if(h.status!=='play'&&sent.current!==h.id){sent.current=h.id;onFinish(h)}},[h,onFinish]);
 useEffect(()=>{if(h.status!=='play'||h.turn===0)return;const id=h.id,turn=h.turn;const timer=setTimeout(()=>set(current=>current.id===id&&current.turn===turn&&current.status==='play'?tableAct(current,aiAction(current)):current),850);return()=>clearTimeout(timer)},[h]);
 const over=h.status!=='play',you=h.seats[0],evaluation=best([...you.cards,...h.board]),due=Math.min(you.stack,h.target-you.streetPaid),myTurn=!over&&h.turn===0;
 const card=(c:Card|undefined,key:number,hidden=false,highlight=false)=> <RoyalCard key={key} rank={c?.rank} suit={c?.suit} hidden={hidden} placeholder={!c&&!hidden} selected={highlight&&!hidden&&!!c&&evaluation.cards.some(x=>x.rank===c.rank&&x.suit===c.suit)}/>;
 const seat=(i:number)=>{const s=h.seats[i];return <article className={'pkSeat pkSeat'+i+(h.turn===i?' pkTurn':'')+(s.folded?' pkFolded':'')} key={i} aria-label={realms[i]}>
 <div className="pkPlayerHeading"><span className={'pkPortrait pkPortrait'+i} aria-hidden="true"/><div><strong>{i===0?profile.name:realms[i]}</strong><small>{i===0?'Tu reino':'Reino rival · IA'}</small></div>{h.dealer===i&&<span className="pkDealer" title="Botón de reparto">D</span>}</div>
 <div className="pkPlayerStack"><b>{s.stack.toLocaleString('es-ES')} ◆</b><span>{h.turn===i?(i===0?'Tu turno':'Pensando…'):s.action}</span></div>
 <div className="pkCards">{s.cards.map((c,k)=>card(c,k,i>0&&(!over||s.folded),i===0))}</div>
 {over&&!s.folded&&h.board.length===5&&<small className="pkHandLabel">{best([...s.cards,...h.board]).name}{h.payout[i]>0?` · +${h.payout[i]} ◆`:''}</small>}
 </article>};
 return <main data-card-theme={equippedDeck(profile)} className="poker pkFour">{bazaar&&<CardBazaar profile={profile} onChange={onChange} onClose={()=>setBazaar(false)}/>}<header><button onClick={onExit}>‹ Lobby</button><h1>Duelo de Reinos</h1><div className="pkMenu"><button onClick={()=>setBazaar(true)}>♧ Bazar</button><button onClick={()=>show(!help)}>Reglas</button></div></header>
 {help&&<aside className="pkHelp"><button onClick={()=>show(false)}>Cerrar</button><ol aria-label="Últimas acciones">{h.log.map((line,i)=><li key={i}>{line}</li>)}</ol><p>Texas Hold’em de cuatro reinos, tú y tres rivales de IA. Fichas de práctica independientes del oro. Cada reino aporta 10 por mano. Una apertura de hasta 40 por ronda, sin subidas. Puedes pasar, apostar, igualar o retirarte cuando sea tu turno. El botón D rota en cada mano y habla primero quien está a su izquierda.</p><p>Ganan las cinco mejores cartas entre las dos propias y las cinco comunitarias. De mayor a menor, escalera de color, póker, full house, color, escalera, trío, doble pareja, pareja y carta alta. Los all-in generan botes secundarios según lo aportado. Los empates reparten el bote y la ficha sobrante sigue el orden desde la izquierda del botón.</p><p>Las manos completadas cuentan en perfil y misiones de partidas y victorias y conceden 10 XP. Si te retiras, la mesa continúa hasta resolver la mano. Los reinos sin fichas quedan eliminados. La sesión termina al quedar un reino o agotarse tus fichas y puedes empezar otra con 1000 por reino.</p></aside>}
 <section className="pkTable" aria-label="Mesa de cuatro reinos">{[1,2,3,0].map(seat)}<div className="pkCommunity"><small>{['PRE FLOP','FLOP','TURN','RIVER'][h.street]}</small><p className="pkPot">Bote {h.pot} ◆</p><div className="pkCards pkBoard">{Array.from({length:5},(_,i)=>card(h.board[i],i,false,true))}</div><strong>{evaluation.name}</strong></div></section>
 <section className={'pkResult '+(over?h.status:'')} role="status" aria-live="polite"><strong>{over?{play:'',win:'Tu reino gana',loss:'Tu reino pierde',draw:'Bote compartido'}[h.status]:`${realms[h.turn]} · ${myTurn?'Tu turno':'Pensando…'}`}</strong><span>{h.message}{over&&` · Balance ${h.net>0?'+':''}${h.net}`}</span></section>
 <nav className="pkActions" aria-label="Acciones de póker">{over?<button onClick={()=>set(startTable(you.stack>0&&h.seats.filter(s=>s.stack>0).length>1?h.seats.map(s=>s.stack):undefined,(h.dealer+1)%4))}>{you.stack===0||h.seats.filter(s=>s.stack>0).length===1?'Nueva sesión · 1000 por reino':'Siguiente mano'}</button>:<><button disabled={!myTurn} onClick={()=>set(tableAct(h,'fold'))}>Retirarse</button><button disabled={!myTurn} onClick={()=>set(tableAct(h,due?'call':'check'))}>{due?`Igualar ${due}`:'Pasar'}</button><button disabled={!myTurn||h.target>0||you.stack===0} onClick={()=>set(tableAct(h,'bet'))}>Apostar {Math.min(40,you.stack)}</button></>}</nav><footer>Poker Kings · 4 reinos · Fichas de práctica</footer></main>
}
