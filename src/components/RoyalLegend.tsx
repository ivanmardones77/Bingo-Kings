import React from 'react';
import { describePower, legendPlan } from '../utils/legendsModel';
import type { LegendPlan, LegendPower, LegendView } from '../utils/legendsModel';
import { RoyalSpellArt } from './RoyalCombatArt';
const icons:Record<LegendPower,string>={shield:'shield',freeze:'freeze',ink:'ink',mana:'magnet',combo:'overdrive',haste:'double'};
function PowerSigil({power}:{power?:LegendPower}){return <span className="rl-sigil" aria-hidden="true"><RoyalSpellArt id={power?icons[power]:'scan'}/></span>;}
export function RoyalLegendHUD({plan,view}:{plan:LegendPlan;view:LegendView}){
 const warning=view.status==='warning';
 return <div className="rl-warning" data-rl-color={plan.color} data-rl-status={view.status} aria-label={`Poder de ${plan.name}`} title={`${view.title} · ${view.detail}`}>
  <PowerSigil power={view.power}/><div className="rl-warning-copy"><small>{warning?'¡Conjuro inminente!':view.status==='idle'?'Poder del guardián':view.status==='complete'?'Último poder':'Resultado del conjuro'}</small><strong>{warning?`¡${view.title}!`:view.title}</strong><span>{view.detail}</span></div>
  <div className="rl-clock"><b aria-hidden="true">{view.seconds>0?`${view.seconds}s`:'✦'}</b><small>{view.index}/{view.total}</small></div>
  <span className="rl-sr" role="status">{warning?`${view.title}. ${view.detail}. Prepárate.`:view.status==='idle'?'':`${view.title}. ${view.detail}`}</span>
 </div>;
}
export function RoyalLegendIntro({bossId,onEnter}:{bossId:string;onEnter:()=>void}){const p=legendPlan(bossId);if(!p)return null;return <section className="rl-intro" data-rl-color={p.color} aria-label="Poderes del guardián"><span className="rl-kicker">Encuentro legendario · {p.area}</span><p className="rl-motto">«{p.motto}»</p><div className="rl-intro-powers">{p.casts.filter((c,i,a)=>a.findIndex(v=>v.power===c.power)===i).map(c=><div key={c.power}><PowerSigil power={c.power}/><span><strong>{c.title}</strong><small>{describePower(c)}</small></span></div>)}</div><p className="rl-counter">Aviso de 4s · Congela al guardián para interrumpir su conjuro. La Égida bloquea poderes dirigidos contra ti.</p><button className="rl-enter" type="button" onClick={onEnter}>Entrar al duelo <span aria-hidden="true">›</span></button></section>;}
export function RoyalLegendBrief({bossId}:{bossId:string}){const p=legendPlan(bossId);if(!p)return null;return <div className="rl-brief" data-rl-color={p.color}><span className="ra-kicker">Poderes del guardián</span>{p.casts.filter((c,i,a)=>a.findIndex(v=>v.power===c.power)===i).map(c=><div key={c.power}><PowerSigil power={c.power}/><span><strong>{c.title}</strong><small>{describePower(c)}</small></span></div>)}<p>4s de aviso. {p.casts.every(c=>c.power==='shield'||c.power==='haste')?'Congela al rival para interrumpir.':'Égida para bloquear ataques; congela al rival para interrumpir.'}</p></div>;}
