import React from 'react';
import type { PlayerProfile } from '../types/game';
import { TRACKS, achievementSummary, milestone, nextObjectives, trackSummary, visibleAchievements } from '../utils/achievementsModel';
import type { Achievement, AchievementFilter, AchievementMetric } from '../utils/achievementsModel';
import { resolveCosmetics } from '../utils/cosmeticsModel';
import type { CosmeticKind } from '../utils/cosmeticsModel';
const number=(n:number)=>n.toLocaleString('es-ES');
const icon:Record<AchievementMetric,React.ReactNode>={
 arcane:<path d="M32 6L53 32 32 58 11 32Z"/>,
 games:<><path d="M15 14h34v37H15z"/><path d="M21 7h22v8H21zM23 23h18M23 30h18M23 37h12" fill="none"/></>,
 wins:<><path d="M12 19h40l-5 28H17zM12 19l10 9 10-17 10 17 10-9M19 48h26v6H19z"/><path d="m32 32 5 5-5 5-5-5Z" fill="#412821"/></>,
 perfects:<><circle cx="32" cy="32" r="22" fill="none" strokeWidth="3"/><circle cx="32" cy="32" r="12" fill="none"/><path d="m32 17 5 10 10 5-10 5-5 10-5-10-10-5 10-5Z"/></>,
 bingos:<><rect x="11" y="11" width="42" height="42" rx="3" fill="none" strokeWidth="2.5"/><path d="M25 12v40M39 12v40M12 25h40M12 39h40" fill="none"/><path d="M13 13h11v11H13zM26 26h12v12H26zM40 40h11v11H40z"/></>,
 treasures:<><path d="M10 24 20 12h24l10 12-22 30Z"/><path d="m10 24 44 0M20 12l6 12 6 30 6-30 6-12" fill="none" stroke="#493322" strokeWidth="2"/></>,
 campaign:<><path d="M11 53V21h9v-9h9v9h6v-9h9v9h9v32Z"/><path d="M26 53V41q6-10 12 0v12" fill="#493322"/><path d="M17 28h5v8h-5zM42 28h5v8h-5z" fill="#493322"/></>,
};
export function AchievementMedal({achievement,earned}:{achievement:Achievement;earned:boolean}){
 const tier=achievement.tier, colors=['#b98054','#c5c6c0','#e6bd67','#e9d8a1'],color=colors[tier-1]||colors[0];
 return <svg className="ra-medal" viewBox="0 0 96 96" aria-hidden="true" focusable="false" data-earned={earned} data-tier={tier}>
  <path d="M25 62 17 91 37 83 48 94 58 83 79 91 71 62" fill={earned?'#753b34':'#3e4148'} stroke="#b1976a" strokeWidth="1.5"/>
  <path d="M48 4 70 10 86 26 92 48 86 70 70 86 48 92 26 86 10 70 4 48 10 26 26 10Z" fill="#262b34" stroke={color} strokeWidth="3"/>
  <circle cx="48" cy="48" r="37" fill="#473a2c" stroke={color} strokeWidth="2"/>
  <circle cx="48" cy="48" r="32" fill={earned?'#293542':'#292c33'} stroke="#9b8561" strokeDasharray="1.3 3.6" strokeWidth="1.5"/>
  <g transform="translate(18 18) scale(.9375)" fill={color} stroke="#f7e6bd" strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round">{icon[achievement.metric]}</g>
  {Array.from({length:tier},(_,i)=><path key={i} d="M-3 0 0-3 3 0 0 3Z" transform={`translate(${48+(i-(tier-1)/2)*9} 77)`} fill={color}/>)}
 </svg>;
}
interface Props {profile:PlayerProfile;onEquip:(kind:CosmeticKind,id:string)=>void;onDailyQuests:()=>void}
interface State {filter:AchievementFilter;metric:AchievementMetric|'all'}
export class RoyalAchievements extends React.Component<Props,State>{
 state:State={filter:'all',metric:'all'};
 render(){
 const {profile,onEquip,onDailyQuests}=this.props,{filter,metric}=this.state;
 const setFilter=(value:AchievementFilter)=>this.setState({filter:value});
 const setMetric=(value:AchievementMetric|'all')=>this.setState({metric:value});
 const summary=achievementSummary(profile),next=nextObjectives(profile),items=visibleAchievements(profile,filter,metric),selectedTitle=resolveCosmetics(profile).title;
 const renderMilestone=(a:Achievement)=>{const m=milestone(profile,a),t=TRACKS.find(t=>t.id===a.metric)!;return <article key={a.id} className="ra-achievement" data-earned={m.earned} data-achievement={a.id}>
  <AchievementMedal achievement={a} earned={m.earned}/><div className="ra-achievement-copy"><span className="ra-tier">{t.name} · {['I','II','III','IV'][a.tier-1]}</span><strong>{a.name}</strong><span>{number(m.progress)} / {number(a.goal)} {t.unit}</span>
  <div className="ra-progress" role="progressbar" aria-label={a.name} aria-valuemin={0} aria-valuemax={a.goal} aria-valuenow={m.progress}><span style={{width:`${m.pct}%`}}/></div>
  <small className="ra-status">{m.earned?'Conseguido':`${number(m.remaining)} por conseguir`}</small>
  {a.reward&&<div className="ra-reward"><span>Título · {a.reward.name}</span><button type="button" disabled={!m.earned||selectedTitle===a.reward.id} onClick={()=>{if(m.earned&&a.reward)onEquip('title',a.reward.id);}} aria-label={`Equipar ${a.reward.name}`}>{selectedTitle===a.reward.id?'Equipado':m.earned?'Equipar':'Bloqueado'}</button></div>}</div>
 </article>;};
 return <section className="ra-hall" aria-label="Logros del campeón">
  <div className="ra-hero"><div className="ra-hero-copy"><span className="rp-eyebrow">Salón de honor</span><h3>Tu leyenda, escrita en oro</h3><p>Seis sendas de carrera. Cada medalla cuenta una hazaña real.</p><div className="ra-progress" role="progressbar" aria-label="Logros totales" aria-valuemin={0} aria-valuemax={summary.total} aria-valuenow={summary.earned}><span style={{width:`${summary.pct}%`}}/></div></div><div className="ra-total"><strong>{summary.earned}<small>/{summary.total}</small></strong><span>Logros</span></div></div>
  <section className="ra-next" aria-label="Próximos objetivos"><div className="ra-heading"><h3>Próximos objetivos</h3><button type="button" onClick={onDailyQuests}>Misiones de hoy ↗</button></div>{next.length?<div className="ra-next-grid">{next.map(a=>{const m=milestone(profile,a);return <div className="ra-next-item" key={a.id}><AchievementMedal achievement={a} earned={false}/><div><strong>{a.name}</strong><small>{number(m.progress)}/{number(a.goal)} {TRACKS.find(t=>t.id===a.metric)?.unit}</small><div className="ra-progress" aria-hidden="true"><span style={{width:`${m.pct}%`}}/></div></div></div>;})}</div>:<p className="ra-empty">Has completado todas las sendas de honor.</p>}</section>
  <div className="ra-heading"><h3>Medallas de carrera</h3><small>{items.length} visibles</small></div>
  <div className="ra-tracks" role="group" aria-label="Senda de logros"><button type="button" aria-pressed={metric==='all'} onClick={()=>setMetric('all')}>Todas <small>{summary.earned}/{summary.total}</small></button>{TRACKS.map(t=>{const s=trackSummary(profile,t.id);return <button key={t.id} type="button" aria-pressed={metric===t.id} onClick={()=>setMetric(t.id)}>{t.name}<small>{s.earned}/{s.total}</small></button>;})}</div>
  <div className="ra-filters" role="group" aria-label="Estado de logros">{([['all','Todos'],['pending','Pendientes'],['earned','Conseguidos']] as [AchievementFilter,string][]).map(([id,label])=><button type="button" key={id} aria-pressed={filter===id} onClick={()=>setFilter(id)}>{label}</button>)}</div>
  {items.length?<div className="ra-grid">{items.map(renderMilestone)}</div>:<div className="ra-empty">No hay logros con estos filtros.</div>}
  <p className="rp-note">Los logros se calculan a partir de tu carrera guardada, no del historial de las últimas 12 batallas. Las medallas se conceden automáticamente y los títulos son cosméticos. No consumen ni entregan oro. Progreso local en este navegador.</p>
 </section>;
}

}
