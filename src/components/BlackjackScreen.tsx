import { useEffect, useRef, useState } from 'react';
import './blackjack.css';
import {
  canDouble,
  canHit,
  canSplit,
  createShoe,
  doubleDown,
  handValue,
  hit,
  playDealer,
  settleRound,
  splitPair,
  stand,
  startRound,
  type BlackjackRound,
  type Card,
  type Hand,
  type HandOutcome,
} from '../blackjack/blackjackEngine';

const STATS_KEY = 'royal_kingdoms_blackjack_stats_v1';
const STARTING_CHIPS = 500;
const TARGET_WINS = 2;

interface BlackjackStats {
  schemaVersion: 1;
  handsPlayed: number;
  handsWon: number;
  handsLost: number;
  handsPushed: number;
  blackjacks: number;
  duelsWon: number;
  duelsPlayed: number;
}

interface DuelScore {
  player: number;
  guardian: number;
  rounds: number;
}

const EMPTY_STATS: BlackjackStats = {
  schemaVersion: 1, handsPlayed: 0, handsWon: 0, handsLost: 0,
  handsPushed: 0, blackjacks: 0, duelsWon: 0, duelsPlayed: 0,
};

function safeCount(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
}

function loadStats(): BlackjackStats {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STATS_KEY) ?? 'null');
    if (!parsed || typeof parsed !== 'object') return EMPTY_STATS;
    const data = parsed as Partial<BlackjackStats>;
    if (data.schemaVersion !== 1) return EMPTY_STATS;
    return {
      schemaVersion: 1,
      handsPlayed: safeCount(data.handsPlayed), handsWon: safeCount(data.handsWon),
      handsLost: safeCount(data.handsLost), handsPushed: safeCount(data.handsPushed),
      blackjacks: safeCount(data.blackjacks), duelsWon: safeCount(data.duelsWon),
      duelsPlayed: safeCount(data.duelsPlayed),
    };
  } catch { return EMPTY_STATS; }
}

function saveStats(stats: BlackjackStats) {
  try { window.localStorage.setItem(STATS_KEY, JSON.stringify(stats)); } catch { /* Local record is optional. */ }
}

function suitMark(suit: Card['suit']): string {
  return ({ clubs: '♣', diamonds: '♦', hearts: '♥', spades: '♠' })[suit];
}

function isRed(suit: Card['suit']): boolean {
  return suit === 'hearts' || suit === 'diamonds';
}

function Face({c}:{c?:Card}) {
  if(!c) return <div className="bjCard back" aria-label="Carta oculta"/>;
  const x = ['spades','hearts','clubs','diamonds'].indexOf(c.suit);
  const y = ['A','K','Q','J'].indexOf(c.rank);
  const label = c.rank+' '+suitMark(c.suit);
  if(y>=0) return <div role="img" aria-label={label} className="bjCard face" style={{backgroundPosition:(x*256+6)/7.8+'% '+(y*384+8)/11.68+'%'}}/>;
  return <div className="bjCard paper" aria-label={label} style={{color:isRed(c.suit)?'#831c15':'#241814'}}>
    <b>{c.rank}<br/>{suitMark(c.suit)}</b><strong>{suitMark(c.suit)}</strong><b>{c.rank}<br/>{suitMark(c.suit)}</b>
  </div>
}
function netOf(h:Hand){
  return h.outcome==='blackjack'?1.5*h.bet:h.outcome==='win'?h.bet:h.outcome==='loss'?-h.bet:0
}
function Row({cards,title,hidden=false,active=false,h}:{cards:Card[],title:string,hidden?:boolean,active?:boolean,h?:Hand}){
  const {total,soft}=handValue(cards);
  let high=soft;
  const sum=cards.map(c=>{
    if(c.rank!=='A')return Number(c.rank)||10;
    if(!high)return 1;
    high=false;return 11
  }).join(' + ');
  return <section className={'bjRow '+(active?'active':'')}>
    <div className="bjStack" style={{'--n':cards.length+Number(hidden)} as React.CSSProperties}>
      {cards.map(c=><Face key={c.id} c={c}/>)}{hidden&&<Face/>}
    </div>
    <div className="bjTotal"><small>{title}</small>
      <strong className={total>21?'lost':total===21?'won':''}>{total}{hidden?' + ?':''}</strong>
      <span>{total>21?(h?'Te pasaste':'Se pasó'):hidden?'Visible':sum}</span>
      {h?.outcome&&<b className={netOf(h)>0?'won':netOf(h)<0?'lost':''}>{netOf(h)>0?'Ganada':netOf(h)<0?'Perdida':'Empate'}</b>}
    </div>
  </section>
}

export function BlackjackScreen({onExit,onFinish}:{onExit:()=>void,onFinish:(round:BlackjackRound, net:number,mode:string)=>void}) {
  const [shoe, setShoe] = useState<Card[]>(() => createShoe());
  const [chips, setChips] = useState(STARTING_CHIPS);
  const [bet, setBet] = useState(50);
  const [round, setRound] = useState<BlackjackRound | null>(null);
  const [mode, setMode] = useState<'practice' | 'duel'>('practice');
  const [duel, setDuel] = useState<DuelScore>({ player: 0, guardian: 0, rounds: 0 });
  const [stats, setStats] = useState<BlackjackStats>(() => loadStats());
  const [showRules, setShowRules] = useState(false);
  const recordedRound = useRef<string | null>(null);
  const recordedDuel = useRef(false);
  const duelComplete = mode === 'duel' && (duel.player >= TARGET_WINS || duel.guardian >= TARGET_WINS || duel.rounds >= 3);
  const currentBankroll = round?.bankroll ?? chips;

  useEffect(() => {
    if (!round || round.stage !== 'dealer') return;
    const t = window.setTimeout(()=>setRound(playDealer(round)),450);
    return ()=>clearTimeout(t);
  }, [round]);

  useEffect(() => {
    if (!round || round.stage !== 'paid' || round.hands.every((hand) => hand.outcome)) return;
    setRound(settleRound(round));
  }, [round]);

  useEffect(() => {
    if (!round || round.stage !== 'paid' || !round.hands.every((hand) => hand.outcome) || recordedRound.current === round.id) return;
    recordedRound.current = round.id;
    setShoe(round.shoe);
    const result = round.hands.reduce((acc, hand) => {
      if (hand.outcome === 'win' || hand.outcome === 'blackjack') acc.wins += 1;
      else if (hand.outcome === 'loss') acc.losses += 1;
      else acc.pushes += 1;
      if (hand.outcome === 'blackjack') acc.blackjacks += 1;
      return acc;
    }, { wins: 0, losses: 0, pushes: 0, blackjacks: 0 });
    setChips(round.bankroll);
    onFinish(round, net, mode);
    setStats((previous) => {
      const next = {
        ...previous,
        handsPlayed: previous.handsPlayed + round.hands.length,
        handsWon: previous.handsWon + result.wins,
        handsLost: previous.handsLost + result.losses,
        handsPushed: previous.handsPushed + result.pushes,
        blackjacks: previous.blackjacks + result.blackjacks,
      };
      saveStats(next);
      return next;
    });
    if (mode === 'duel') {
      const playerWins = net > 0;
      const guardianWins = net < 0;
      setDuel((previous) => ({
        player: previous.player + (playerWins ? 1 : 0),
        guardian: previous.guardian + (guardianWins ? 1 : 0),
        rounds: previous.rounds + 1,
      }));
    }
  }, [round, mode]);

  useEffect(() => {
    if (!duelComplete || recordedDuel.current) return;
    recordedDuel.current = true;
    const playerWon = duel.player > duel.guardian;
    setStats((previous) => {
      const next = { ...previous, duelsPlayed: previous.duelsPlayed + 1, duelsWon: previous.duelsWon + (playerWon ? 1 : 0) };
      saveStats(next);
      return next;
    });
  }, [duelComplete, duel.player]);

  const start = () => {
    if (round && !round.hands.every((hand) => hand.outcome)) return;
    const nextShoe = shoe.length < 52 ? createShoe() : shoe;
    try {
      const next = startRound(nextShoe, currentBankroll, bet, `bj-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
      setShoe(next.shoe);
      setRound(next);
    } catch { /* The table displays the available chip balance and never alters kingdom gold. */ }
  };

  const perform = (action: (current: BlackjackRound) => BlackjackRound) => {
    setRound((current) => current ? action(current) : current);
  };

  const newDuel = () => {
    setMode('duel');
    recordedDuel.current = false;
    setDuel({ player: 0, guardian: 0, rounds: 0 });
    setRound(null);
    setBet(50);
  };

  const beginPractice = () => {
    setMode('practice');
    recordedDuel.current = false;
    setDuel({ player: 0, guardian: 0, rounds: 0 });
    setRound(null);
  };

  const paid=!!round?.hands.every(h=>h.outcome);
  const net=round?.hands.reduce((n,h)=>n+netOf(h),0)??0;
  const busy=!!round&&!paid;
  const playing=round?.stage==='player';
  const low=currentBankroll<10;
  const split=round && round.hands.length>1;
  const verdict=net>0?(round?.hands[0].outcome==='blackjack'?'¡Blackjack!':'¡Has ganado!'):net<0?'Has perdido':'Empate';
  return <main className="bjRoom">
    <header><button onClick={onExit} disabled={busy}>‹ Lobby</button>
      <strong>Blackjack Kings</strong><button onClick={()=>setShowRules(true)}>Reglas</button></header>
    <nav><button disabled={busy} aria-pressed={mode==='practice'} onClick={beginPractice}>Clásico</button>
      <button disabled={busy} aria-pressed={mode==='duel'} onClick={newDuel}>Duelo {mode==='duel'&&duel.player+' – '+duel.guardian}</button>
      <b>◉ {currentBankroll} fichas</b></nav>
    {!round?<article className="bjWelcome"><div><small>LA MESA DEL CARTÓGRAFO</small>
      <h1>Morgath</h1><p>{mode==='duel'?'Gana más repartos que Morgath en tres rondas.':'Acércate a 21 sin pasarte.'}</p>
      <p>Blackjack paga 3 a 2</p><p>{stats.handsWon} victorias en {stats.handsPlayed} manos</p></div></article>:
    <article className="bjFelt">
      <Row title="Morgath" cards={playing?round.dealerCards.slice(0,1):round.dealerCards} hidden={playing}/>
      <div role="status" className={'bjSignal '+(paid?net>0?'win':net<0?'loss':'tie':'')}>
        <strong>{paid?verdict:playing?(split?'Turno · Mano '+(round.activeHandIndex+1):'Tu turno'):'Turno de Morgath'}</strong>
        <span>{paid?(net>0?'+':'')+net+' fichas · +'+(net>0?14:6)+' XP':'Apuesta · '+round.hands.reduce((a,h)=>a+h.bet,0)}</span>
      </div>
      <div className={'bjHands count'+round.hands.length}>{round.hands.map((h,i)=><Row key={h.id} cards={h.cards} h={h} title={split?'Mano '+(i+1):'Tú'} active={!!split&&playing&&i===round.activeHandIndex}/>)}</div>
    </article>}
    <footer>{busy&&round?<><button className="primary" disabled={!canHit(round)} onClick={()=>perform(hit)}>Pedir</button>
      <button className="stand" disabled={!canHit(round)} onClick={()=>perform(stand)}>Plantarse</button>
      <button disabled={!canDouble(round)} onClick={()=>perform(doubleDown)}>Doblar</button>
      <button disabled={!canSplit(round)} onClick={()=>perform(splitPair)}>Dividir</button></>:
      duelComplete?<><b>{duel.player===duel.guardian?'Duelo empatado':duel.player>duel.guardian?'Duelo ganado':'Duelo perdido'}</b><button className="primary" onClick={newDuel}>Otro duelo</button></>:
      low?<button className="primary" onClick={()=>{setChips(500);setBet(50);setRound(null)}}>Recargar 500 fichas gratis</button>:
      <>{[10,20,50,100].map(v=><button key={v} disabled={v>currentBankroll} className="chip" aria-pressed={bet===v} onClick={()=>setBet(v)}>{v}</button>)}
      <button className="primary" disabled={bet>currentBankroll} onClick={start}>{bet>currentBankroll?'Baja la apuesta':'Repartir · '+bet}</button></>}</footer>
    {showRules&&<dialog ref={el=>{if(el&&!el.open)el.showModal()}} onClose={()=>setShowRules(false)}><h2>Reglas de la mesa</h2>
      <p>Supera a Morgath sin pasar de 21. El as vale 1 u 11. Las figuras valen 10. Morgath se planta con 17, incluso con un as que vale 11.</p>
      <p>Doblar duplica la apuesta y da una carta. Puedes dividir parejas hasta tener cuatro manos. Los ases divididos solo reciben una carta. Un 21 inicial sin dividir paga 3 a 2.</p>
      <p>Cada reparto cuenta para el perfil y las misiones. El balance de fichas decide el resultado. En duelo gana quien lidere tras tres repartos o llegue antes a dos victorias.</p>
      <p>Las fichas son virtuales y se reinician al salir. No afectan al oro.</p>
      <button onClick={()=>setShowRules(false)}>Volver a la mesa</button></dialog>}
  </main>
}
