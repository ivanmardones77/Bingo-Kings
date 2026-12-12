import {GoldCommit} from '../cards/gold';
import {RoyalCard} from './RoyalCard';
import {equippedDeck} from '../cards/collection';
import {court,trick,warning} from '../blackjack/conquest';
import smith from '../assets/royal-collection/smith.webp';
import archer from '../assets/royal-collection/archer.webp';
import captain from '../assets/royal-collection/captain.webp';
import scribe from '../assets/royal-collection/scribe.webp';
import sovereign from '../assets/royal-collection/sovereign.webp';
const portraits={smith,archer,captain,scribe,sovereign};
import {cast,spells,relics,type Finish,type rewards} from '../blackjack/arcana';
import type {PowerUpId,RelicId,PlayerProfile} from '../types/game';
import {getTodayDateString,POWERUP_CATALOG} from '../utils/bingoEngine';
import {soundEngine} from '../utils/sound';
import {RoyalSpellArt} from './RoyalCombatArt';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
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

const TARGET_WINS = 3;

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
 const rank=c?(c.rank==='A'?14:c.rank==='K'?13:c.rank==='Q'?12:c.rank==='J'?11:Number(c.rank)):undefined;
 return <RoyalCard className="bjCard" rank={rank} suit={c?['hearts','spades','diamonds','clubs'].indexOf(c.suit):0} hidden={!c}/>;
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

type Gain=ReturnType<typeof rewards>&{prize?:string};
export function BlackjackScreen({onGold,profile,equipped,onEquip,onExit,onFinish}:{
  onGold:GoldCommit;
  profile:PlayerProfile; equipped:RelicId[]; onEquip:(ids:PowerUpId[])=>void; onExit:()=>void;
  onFinish:(round:BlackjackRound,net:number,mode:string,end:Finish,bonus:ReturnType<typeof relics>,stage:number)=>Gain|undefined
}) {
  const resume=profile.goldTable?.game==='blackjack'&&(!profile.goldTable.done||!profile.matchHistory?.some(m=>m.id===profile.goldTable?.id))?profile.goldTable.state as {round:BlackjackRound;mode:'practice'|'duel';duel:DuelScore;stage:number;mana:number}:undefined;
  const opening=useRef(resume?profile.goldTable!.opening:profile.coins);
  const [stage,setStage]=useState(resume?.stage??-1);
  const [mapOpen,setMapOpen]=useState(false);
  const boss=court[stage];
  const cleared=profile.blackjack?.cleared??0;
  const bonus=relics(profile,equipped);
  const [mana,setMana]=useState(resume?.mana??30);
  const [gain,setGain]=useState<Gain>();
  const [selected,setSelected]=useState<PowerUpId>();
  const [slot,setSlot]=useState(0);
  const [choosing,choose]=useState(false);
  const [book,setBook]=useState(false);
  const daily=profile.blackjack?.daily?.date===getTodayDateString()?profile.blackjack.daily:undefined;
  const [shoe, setShoe] = useState<Card[]>(() => createShoe());
  const [bet, setBet] = useState(50);
  const [round, setRound] = useState<BlackjackRound | null>(resume?.round??null);
  const [mode, setMode] = useState<'practice' | 'duel'>(resume?.mode??'practice');
  const [duel, setDuel] = useState<DuelScore>(resume?.duel??{ player: 0, guardian: 0, rounds: 0 });
  const [stats, setStats] = useState<BlackjackStats>(() => loadStats());
  const [showRules, setShowRules] = useState(false);
  const recordedRound = useRef<string | null>(null);
  const recordedDuel = useRef(false);
  const duelComplete = mode === 'duel' && (duel.player >= TARGET_WINS || duel.guardian >= TARGET_WINS || duel.rounds >= 5);
  const currentBankroll = round&&!round.hands.every(h=>h.outcome)?round.bankroll:profile.coins;
  useLayoutEffect(()=>{if(round)onGold('blackjack',round.id,round.bankroll,opening.current,{round,mode,duel,stage,mana},round.hands.every(h=>!!h.outcome))},[round,mode,duel,stage,mana]);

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
    const arcane=mode==='duel';
    const us=duel.player+Number(net>0), them=duel.guardian+Number(net<0);
    const end=arcane&&(us>=3||them>=3||duel.rounds>=4);
    setGain(onFinish(round,net,mode,end?(us===them?'draw':us>them?'won':'lost'):undefined,bonus,stage));
    if(arcane)setMana(m=>Math.min(100,m+10+bonus.hourglass+(net>0?15:net<0?bonus.phoenix:0)+(round.hands.some(h=>handValue(h.cards).total===21)?20:0)));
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
      const next = startRound(nextShoe, profile.coins, bet, `bj-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
      opening.current=profile.coins;
      setGain(undefined);
      setShoe(next.shoe);
      setRound({...next,trick:ability,sealed:ability==='seal'?profile.loadout[seal]:undefined});
    } catch { /* Invalid bets leave the wallet unchanged. */ }
  };

  const perform = (action: (current: BlackjackRound) => BlackjackRound) => {
    setRound((current) => current ? action(current) : current);
  };

  const newDuel = (target=-1) => {
    if(target>cleared)return;
    setStage(target);
    setMapOpen(false);
    setGain(undefined);
    setMana(30+bonus.chalice);
    setMode('duel');
    recordedDuel.current = false;
    setDuel({ player: 0, guardian: 0, rounds: 0 });
    setRound(null);
    setBet(50);
  };

  const beginPractice = () => {
    setStage(-1);setGain(undefined);setMode('practice');
    recordedDuel.current = false;
    setDuel({ player: 0, guardian: 0, rounds: 0 });
    setRound(null);
  };

  const paid=!!round?.hands.every(h=>h.outcome);
  const net=round?.hands.reduce((n,h)=>n+netOf(h),0)??0;
  const busy=!!round&&!paid;
  const number=Math.min(5,duel.rounds+1);
  const ability=trick(stage,number);
  const seal=(number-1)%3;
  const dealer=boss?.name??'Morgath';
  const playing=round?.stage==='player';
  const low=currentBankroll<10;
  const split=round && round.hands.length>1;
  const verdict=net>0?(round?.hands[0].outcome==='blackjack'?'¡Blackjack!':'¡Has ganado!'):net<0?'Has perdido':'Empate';
  const arcane=mode==='duel';
  const launch=(id:PowerUpId,index=0)=>{
    if(!round||!arcane)return;
    const updated=cast(round,id,mana,profile.loadout,index);
    if(updated===round)return;
    setMana(m=>m-spells[id][0]);
    choose(false);
    setSelected(undefined);
    setRound(updated);
    soundEngine.playSpellCast(id);
  };
  const msg=round?.spell==='scan'&&round.shoe[0]&&round.shoe.length===shoe.length
    ? 'Siguiente: '+round.shoe[0].rank+suitMark(round.shoe[0].suit)
    :round?.spell==='shield'&&round.shieldUsed?'Égida usada':round?.spell?spells[round.spell][1]:'';
  return <main data-card-theme={equippedDeck(profile)} className={'bjRoom'+(arcane?' arcane':'')+(boss?' conquest':'')}>
    <header><button onClick={onExit} disabled={busy}>‹ Lobby</button>
      <strong>Blackjack Kings</strong><button onClick={()=>setShowRules(true)}>Guía ✦</button></header>
    {mapOpen&&<dialog className="courtMap" aria-label="Conquista" ref={el=>{if(el&&!el.open)el.showModal()}} onClose={()=>setMapOpen(false)}>
      <h2>La ruta de la corona · {cleared}/5</h2>
      <p>Gana tres rondas o termina en cabeza tras cinco. Cada primera conquista otorga 500 de oro fuera del límite diario y mejora una reliquia. A nivel 5 recibes dos sellos.</p>
      {court.map((b,i)=><button key={b.art} disabled={i>cleared} onClick={()=>newDuel(i)}>
        <img src={portraits[b.art]} alt=""/><span><b>{i+1} · {b.name} — {b.land}</b><small>{b.hint}</small>
        <em>{i<cleared?'✓ Conquistado · Repetir':i>cleared?'Bloqueado · '+b.prize:'Desafiar · '+b.prize}</em></span>
      </button>)}
      <button onClick={()=>setMapOpen(false)}>Volver</button>
    </dialog>}
    <nav className="courtNav"><button disabled={busy} aria-pressed={mode==='practice'} onClick={beginPractice}>Clásico</button>
      <button disabled={busy||(arcane&&!boss)} aria-pressed={arcane&&!boss} onClick={()=>newDuel()}>{arcane&&!boss?'Duelo '+duel.player+' – '+duel.guardian:'Duelo'}</button>
      <button disabled={busy} aria-pressed={!!boss} onClick={()=>setMapOpen(true)}>{boss?'⚜ '+duel.player+' – '+duel.guardian:'Conquista '+cleared+'/5'}</button>
      <b aria-label="Oro del perfil">◉ {currentBankroll}</b></nav>
    {boss&&<div className="courtBanner" role="status"><img alt="" src={portraits[boss.art]}/><div>
      <strong>{dealer} · {duelComplete?(duel.player>duel.guardian?'Victoria':duel.player===duel.guardian?'Empate':'Derrota'):(paid?'Próxima ronda ':'Ronda ')+number+'/5'}</strong>
      <small>{duelComplete?(gain?.prize?'Primera conquista · '+gain.prize:boss.land):warning[ability]+(ability==='seal'?' '+(seal+1):'')}</small>
    </div></div>}
    {!round?<article className="bjWelcome" style={boss?{backgroundImage:'linear-gradient(90deg,#100b09eb,#100b0920), linear-gradient(0deg,#100b09aa,transparent),url('+portraits[boss.art]+')',backgroundPosition:'center 30%'}:undefined}><div><small>{boss?boss.land:'LA MESA DEL CARTÓGRAFO'}</small>
      <h1>{dealer}</h1><p>{boss?boss.hint:mode==='duel'?'Hasta cinco rondas. Llega a tres victorias o termina en cabeza.':'Acércate a 21 sin pasarte.'}</p>
      <p>Blackjack paga 3 a 2</p><button onClick={()=>setShowRules(true)}>Misiones · {daily?.gold??0}/450 oro</button><p>{stats.handsWon} victorias en {stats.handsPlayed} manos</p></div></article>:
    <article className="bjFelt">
      {round.spell&&<div key={round.id+round.spell} aria-hidden="true" className={'bjBurst '+round.spell}><RoyalSpellArt id={round.spell}/></div>}
      {arcane&&!boss&&<div key={round.id+String(paid)} className={'morgReaction '+(paid?net>0?'defeat':'proud':'')} aria-hidden="true"/>}
      <Row title={dealer} cards={playing?round.dealerCards.slice(0,1):round.dealerCards} hidden={playing}/>
      <div role="status" className={'bjSignal '+(paid?net>0?'win':net<0?'loss':'tie':'')}>
        <strong>{paid?verdict:playing?(split?'Turno · Mano '+(round.activeHandIndex+1):'Tu turno'):'Turno de '+dealer}</strong>
        <span>{paid?(net>0?'+':'')+net+' oro · +'+(gain?.xp??0)+' XP'+(gain?.gold?' · +'+gain.gold+' oro':'')+(round.trickUsed?' · '+warning[round.trick??'none'].split(' · ')[0]:gain?.goals?' · Misión ✓':''):'Apuesta · '+round.hands.reduce((a,h)=>a+h.bet,0)}</span>
      </div>
      <div className={'bjHands count'+round.hands.length}>{round.hands.map((h,i)=><Row key={h.id} cards={h.cards} h={h} title={split?'Mano '+(i+1):'Tú'} active={!!split&&playing&&i===round.activeHandIndex}/>)}</div>
    </article>}
    {arcane&&<div className="arcBar">
      <button onClick={()=>setBook(true)}>Grimorio<small>◆ {mana}/100</small><meter max={100} value={mana}/></button>
      {profile.loadout.map((id,i)=><button key={id} onClick={()=>{setSlot(i);if(playing)setSelected(id);else setBook(true)}}
        disabled={busy&&(!playing||!!round?.spell||round?.sealed===id)} aria-label={spells[id][1]+' '+spells[id][0]}>
        <RoyalSpellArt id={id}/><span>{busy&&round?.sealed===id?'Sellado':spells[id][1]}<small>◆ {spells[id][0]}</small></span></button>)}
      {round?.spell&&busy&&<output key={round.id} className={'magic '+round.spell}>{msg}</output>}
    </div>}
    {(book||selected)&&<dialog className="arcBook" onCancel={e=>{if(choosing)e.preventDefault()}} ref={el=>{if(el&&!el.open)el.showModal()}} onClose={()=>{setBook(false);setSelected(undefined)}}>
      {selected&&round?<><h2>{spells[selected][1]} · {spells[selected][0]} ◆</h2>
      <p>{spells[selected][2]}</p>
      {mana<spells[selected][0]?<p>Faltan {spells[selected][0]-mana} de maná.</p>:
       selected==='magnet'&&!choosing?<button className="primary" onClick={()=>choose(true)}>Lanzar y elegir carta</button>:selected==='magnet'||selected==='wild'?<>
       {selected==='wild'&&!round.hands[round.activeHandIndex].cards.some(c=>Number(c.rank))&&<p>No hay cartas numéricas.</p>}
       {(selected==='magnet'?round.shoe.slice(0,2):round.hands[round.activeHandIndex].cards).map((c,i)=>
       <button key={c.id} disabled={selected==='wild'&&!Number(c.rank)} onClick={()=>launch(selected,i)}>Elegir {c.rank}{suitMark(c.suit)}</button>)}</>:
       <button className="primary" onClick={()=>launch(selected)}>Lanzar</button>}</>:<>
       <h2>Grimorio arcano</h2><p>Un hechizo por reparto. +10 ◆ al terminar, +15 al ganar y +20 por alcanzar 21.</p>
       <p>{busy?'Podrás cambiar los hechizos entre rondas.':'Elige qué hueco sustituir. El equipo se comparte con Bingo.'}</p>
       {profile.loadout.map((id,i)=><button key={id} aria-pressed={i===slot} onClick={()=>setSlot(i)}>{i+1} · {spells[id][1]}</button>)}
       {POWERUP_CATALOG.map(({id,name})=><button className="arcOption" key={id} disabled={busy||profile.loadout.includes(id)} onClick={()=>{
         onEquip(profile.loadout.map((v,i)=>i===slot?id:v));soundEngine.playGrimoireEquip()
       }}><RoyalSpellArt id={id}/><span>{name} · {spells[id][0]} ◆<small>{spells[id][2]}</small></span></button>)}
       <h2>Reliquias de la Forja</h2><p>Cáliz +{bonus.chalice} ◆ inicial · Reloj +{bonus.hourglass} ◆ por ronda · Fénix +{bonus.phoenix} ◆ al perder · Corona +{bonus.crown} oro por duelo ganado con premio.</p>
       </>}
       {!choosing&&<button onClick={()=>{setSelected(undefined);setBook(false)}}>Cerrar</button>}</dialog>}
    <footer>{busy&&round?<><button className="primary" disabled={!canHit(round)} onClick={()=>perform(hit)}>Pedir</button>
      <button className="stand" disabled={!canHit(round)} onClick={()=>perform(stand)}>Plantarse</button>
      <button disabled={!canDouble(round)} onClick={()=>perform(doubleDown)}>Doblar</button>
      <button disabled={!canSplit(round)} onClick={()=>perform(splitPair)}>Dividir</button></>:
      duelComplete?<><b>{duel.player===duel.guardian?'Duelo empatado':duel.player>duel.guardian?'Duelo ganado':'Duelo perdido'}</b><button className="primary" onClick={()=>boss?setMapOpen(true):newDuel()}>{boss?'Ver ruta':'Otro duelo'}</button></>:
      low?<button className="primary" onClick={onExit}>Volver · Consigue oro con misiones</button>:
      <>{[10,20,50,100].map(v=><button key={v} disabled={v>currentBankroll} className="chip" aria-pressed={bet===v} onClick={()=>setBet(v)}>{v}</button>)}
      <button className="primary" disabled={bet>currentBankroll} onClick={start}>{bet>currentBankroll?'Baja la apuesta':'Repartir · '+bet}</button></>}</footer>
    {showRules&&<dialog ref={el=>{if(el&&!el.open)el.showModal()}} onClose={()=>setShowRules(false)}><h2>Misiones de hoy</h2>
      <p>Gana repartos {Math.min(3,daily?.wins??0)}/3 · Lanza hechizos {Math.min(3,daily?.casts??0)}/3 · Completa un duelo {Math.min(1,daily?.duels??0)}/1</p>
      <p>+25 oro automático por objetivo. Blackjack natural +15. Oro de hoy {daily?.gold??0}/450.</p>
      <p>Premios de duelo {Math.min(3,daily?.series??0)}/3 · Victoria +100 oro y 140 XP. Derrota o empate +60 XP.</p>
      <h2>Reglas de la mesa</h2><p>El oro es el saldo de tu perfil. Apostar, doblar y dividir descuentan oro inmediatamente. Los premios devuelven apuesta y ganancia al mismo saldo de la tienda y la forja. Las manos en curso se guardan al jugar y continúan tras recargar.</p>
      <p>Supera al crupier sin pasar de 21. El as vale 1 u 11. Las figuras valen 10. El crupier se planta con 17, incluso con un as que vale 11.</p>
      <p>Doblar duplica la apuesta y da una carta. Puedes dividir parejas hasta tener cuatro manos. Los ases divididos solo reciben una carta. Un 21 inicial sin dividir paga 3 a 2.</p>
      <p>Cada reparto cuenta para el perfil y las misiones. El balance de oro decide el resultado. En duelo gana quien lidere tras cinco repartos o llegue antes a tres victorias.</p>
      <p>El oro ganado queda disponible para el bazar, la tienda y la forja. Las apuestas perdidas se descuentan del mismo saldo.</p>
      <button onClick={()=>setShowRules(false)}>Volver a la mesa</button></dialog>}
  </main>
}
