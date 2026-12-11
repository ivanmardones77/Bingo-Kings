import React from 'react';
import type { PlayerProfile } from '../types/game';
import { levelForXP, levelReward, progression, xpThreshold } from '../utils/progressionModel';
import { fmt } from '../utils/profileModel';

function LevelMedal({level}:{level:number}){
  return <div className="rx-medal" aria-hidden="true"><svg viewBox="0 0 96 100" focusable="false"><path d="M31 70 23 98 43 88 48 74 53 88 73 98 65 70" fill="#793d39" stroke="#c29457" strokeWidth="1.7"/><path d="M48 4 58 13 71 12 77 24 90 29 89 43 96 52 87 63 86 76 72 80 64 91 48 88 34 91 24 80 10 76 9 63 1 52 7 41 6 29 19 24 25 12 38 13Z" fill="#a17a43" stroke="#f2d89e" strokeWidth="1.4"/><circle cx="48" cy="47" r="37" fill="#262c34" stroke="#573c26" strokeWidth="3"/><circle cx="48" cy="47" r="32" fill="none" stroke="#d7b575" strokeWidth="1.5"/><path d="M19 48q0 17 18 27M77 48q0 17-18 27M17 53l11 1m-8 7 13-1m-6 10 11-5M79 53l-11 1m8 7-13-1m6 10-11-5" fill="none" stroke="#bca06e" strokeWidth="2"/><path d="m35 23 4 8 9-7 9 7 4-8-3 15H38Z" fill="#d5b776"/></svg><strong>{fmt(level)}</strong><small>NIVEL</small></div>;
}
function ProgressBar({p}:{p:ReturnType<typeof progression>}){
  return <span className="rx-bar" role="progressbar" aria-label="Experiencia hacia el siguiente nivel" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p.percent}><span style={{width:`${p.percent}%`}}/></span>;
}
export function RoyalProgressionMini({profile,onOpen,earnedXp}:{profile:PlayerProfile;onOpen:()=>void;earnedXp?:number}){
  const p=progression(profile),prior=earnedXp===undefined?p.level:levelForXP(Math.max(0,p.xp-Math.max(0,earnedXp)));
  return <button type="button" className="rx-mini" onClick={onOpen} aria-haspopup="dialog" aria-label="Abrir progreso de experiencia"><span className="rx-mini-level">{p.level}<small>NIVEL</small></span><span className="rx-mini-info"><span className="rx-mini-line"><strong>{p.level>prior?'¡Has ascendido!':`Nivel ${fmt(p.level)}`}</strong><span>{earnedXp!==undefined?`+${fmt(earnedXp)} XP`:`${fmt(p.xp)} XP`}</span></span><ProgressBar p={p}/><span className="rx-mini-line"><small>{p.maxed?'Límite técnico alcanzado':`${fmt(p.remaining)} XP al nivel ${fmt(p.level+1)}`}</small>{p.pending.levels>0&&<b className="rx-pending">{fmt(p.pending.levels)} premios</b>}</span></span><span className="rx-chevron" aria-hidden="true">›</span></button>;
}
export class RoyalProgression extends React.Component<{profile:PlayerProfile;onClaim:()=>string},{notice:string}> {
  state={notice:''};
  render(){
  const {profile,onClaim}=this.props, {notice}=this.state;
  const p=progression(profile);
  const upcoming=Array.from({length:5},(_,i)=>p.level+i+1).filter(n=>Number.isFinite(xpThreshold(n)));
  return <section className="rx-progression" aria-label="Progreso de experiencia">
    <div className="rx-hero"><LevelMedal level={p.level}/><div className="rx-hero-text"><span className="rx-kicker">La senda del campeón</span><h3>Nivel {fmt(p.level)}</h3><p>{fmt(p.xp)} XP acumulada · Tu experiencia nunca se gasta.</p><ProgressBar p={p}/><div className="rx-progress-caption"><span>{p.maxed?'Límite técnico alcanzado':`${fmt(p.into)} / ${fmt(p.needed)} XP`}</span><span>{p.maxed?'100%':`Faltan ${fmt(p.remaining)} XP`}</span></div></div></div>
    <section className="rx-rewards" aria-labelledby="rx-rewards-title"><div className="rx-heading"><div><span className="rx-kicker">Cámara del tesoro</span><h3 id="rx-rewards-title">Premios de ascenso</h3></div><span className="rx-pill">{fmt(p.pending.levels)} pendientes</span></div>
      <div className="rx-loot"><div><span aria-hidden="true">◈</span><strong>{fmt(p.pending.gold)}</strong><small>Oro real</small></div><div><span aria-hidden="true">✦</span><strong>{fmt(p.pending.tokens)}</strong><small>Sellos de maná</small></div></div>
      <p>{!p.valid?'El registro de experiencia no es válido. No se concederán premios.':p.pending.levels>0?`Reclama los ascensos desde el nivel ${fmt(p.claimed+1)} hasta el ${fmt(p.level)}.`:p.claimed>p.level?'Tus premios anteriores se conservan; sigue acumulando XP.':'Todos los premios alcanzados están reclamados.'}</p>
      <button className="rp-primary rx-claim" type="button" disabled={!p.valid||p.pending.levels===0} onClick={()=>this.setState({notice:onClaim()})}>Reclamar premios</button><div className="rx-notice" role="status">{notice}</div>
    </section>
    <section aria-labelledby="rx-road-title"><div className="rx-heading"><h3 id="rx-road-title">Próximos ascensos</h3><small>Premios por nivel</small></div><div className="rx-road">{upcoming.map(level=>{const reward=levelReward(level);return <article key={level} data-special={level%5===0}><div className="rx-road-level"><LevelMedal level={level}/></div><div><strong>Nivel {fmt(level)}</strong><small>{fmt(xpThreshold(level))} XP acumulada</small><span>+{fmt(reward.gold)} oro{reward.tokens?` · +${reward.tokens} sello de maná`:''}</span></div></article>})}</div></section>
    <div className="rx-rules"><h3>Cómo ganar experiencia</h3><div><span>Partida sin victoria <strong>60 XP</strong></span><span>Victoria <strong>140 XP</strong></span><span>Jefe derrotado <strong>+80 XP</strong></span></div><p>El nivel es independiente de tu liga y nobleza. Los premios se guardan en este navegador; no hay sincronización entre dispositivos.</p></div>
  </section>;
}
}
