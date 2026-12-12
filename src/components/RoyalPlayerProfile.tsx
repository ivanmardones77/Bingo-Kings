import React from 'react';
import type { DaubStampId, PlayerProfile } from '../types/game';
import { AVATARS, CAMPAIGN_BOSSES, DAUB_STAMPS, MYTHIC_RELICS, POWERUP_CATALOG } from '../utils/bingoEngine';
import { career, canEquipStamp, fmt, historyOutcome, normalizedIdentity, visibleHistory } from '../utils/profileModel';
import type { HistoryFilter, ProfileTab } from '../utils/profileModel';
import { RoyalEmblem } from './RoyalEmblem';
import { RoyalChampionArt } from './RoyalChampionArt';
import { RoyalSpellArt } from './RoyalCombatArt';
import { PlayerIdentityArt, PlayerTitle, RoyalCollection } from './RoyalPlayerCosmetics';
import { resolveCosmetics } from '../utils/cosmeticsModel';
import type { CosmeticKind } from '../utils/cosmeticsModel';
import { RoyalAchievements } from './RoyalAchievements';
import { achievementSummary } from '../utils/achievementsModel';
import { RoyalProgression, RoyalProgressionMini } from './RoyalProgression';
import { levelForXP } from '../utils/progressionModel';

export type { ProfileTab } from '../utils/profileModel';
const tabs: [ProfileTab,string][] = [['overview','Trayectoria'],['progression','Progreso'],['identity','Personalización'],['collection','Colección'],['achievements','Logros'],['history','Crónica']];
const filters: [HistoryFilter,string][] = [['all','Todas'],['won','Victorias'],['draw','Empates'],['lost','Derrotas']];
const outcomes = {won:'Victoria',draw:'Empate',lost:'Derrota'};
const displayName = (profile: PlayerProfile) => typeof profile.name === 'string' && profile.name.trim() ? profile.name.trim() : 'Jugador Pro';
const avatarFor = (id: string) => AVATARS.find(a => a.id === id) || AVATARS[0];
const rate = (n:number|null) => n === null ? '—' : `${n}%`;

function Crest({id,profile}:{id:string;profile?:PlayerProfile}) {
  return <div className="rp-crest" aria-hidden="true">{profile?<PlayerIdentityArt profile={profile} avatarId={id}/>:<RoyalEmblem id={id}/>}</div>;
}
function StampArt({id}:{id:DaubStampId}) {
  if(id === 'classic') return <svg className="rp-stamp-art" viewBox="0 0 64 64" aria-hidden="true"><path fill="#d5b675" stroke="#fff0c1" d="m32 5 9 18 18 9-18 9-9 18-9-18-18-9 18-9Z"/><path fill="#88623d" d="m32 16 16 16-16 16-16-16Z"/><path fill="#ebd5a4" d="m32 21 11 11-11 11-11-11Z"/></svg>;
  if(id === 'chalice') return <svg className="rp-stamp-art" viewBox="0 0 64 64" aria-hidden="true" fill="#d5b675" stroke="#f5dda4" strokeWidth="1.5"><path d="M16 8h32v9c0 12-6 20-13 22v11l10 4v4H19v-4l10-4V39c-7-2-13-10-13-22Z"/><path fill="none" strokeWidth="3" d="M16 13H6q0 17 14 17M48 13h10q0 17-14 17"/><path fill="#8f3e35" d="m32 13 5 7-5 7-5-7Z"/></svg>;
  return <RoyalEmblem id={id === 'swords' ? 'bolt' : id === 'dragon' ? 'flame' : 'crown'}/>;
}
function Stat({label,value,detail}:{label:string;value:React.ReactNode;detail?:string}) {
  return <div className="rp-stat"><span>{label}</span><strong>{value}</strong>{detail && <small>{detail}</small>}</div>;
}
interface CardProps {profile:PlayerProfile;onOpen:()=>void;onChronicle:()=>void;onAchievements:()=>void;onProgression:()=>void;hapticsEnabled:boolean;onToggleHaptics:()=>void}
export function RoyalProfileCard({profile,onOpen,onChronicle,onAchievements,onProgression,hapticsEnabled,onToggleHaptics}:CardProps) {
  const c=career(profile), avatar=avatarFor(profile.avatarId), achievements=achievementSummary(profile);
  return <div className="royal-panel royal-profile-card" data-rc-banner={resolveCosmetics(profile).banner}><div>
    <div className="rp-card-hero">
      <Crest id={avatar.id} profile={profile}/><div className="rp-card-name"><span className="rp-eyebrow">Tu campeón</span><strong>{displayName(profile)}</strong><small>{c.rank.title} · Liga {c.league.name}</small><PlayerTitle profile={profile}/></div>
      <button className="rp-primary rp-open" type="button" onClick={onOpen} aria-haspopup="dialog">Mi perfil <span aria-hidden="true">›</span></button>
    </div>
    <div className="rp-card-stats"><Stat label="Coronas" value={fmt(profile.trophies)}/><Stat label="Oro real" value={fmt(profile.coins)}/><Stat label="Victorias" value={`${fmt(c.wins)}/${fmt(c.games)}`}/></div>
    <RoyalProgressionMini profile={profile} onOpen={onProgression}/>
    <div className="rp-card-actions"><button type="button" onClick={onAchievements} aria-haspopup="dialog">Logros {achievements.earned}/{achievements.total}</button><button type="button" onClick={onChronicle} aria-haspopup="dialog">Crónica real</button><button type="button" onClick={onToggleHaptics} aria-pressed={hapticsEnabled}>Vibración · {hapticsEnabled?'Activa':'Off'}</button></div>
  </div></div>;
}
interface Props {profile:PlayerProfile;initialTab:ProfileTab;onClose:()=>void;onIdentity:(name:string,avatarId:string)=>void;onSelectStamp:(id:DaubStampId)=>void;onEquipCosmetic:(kind:CosmeticKind,id:string)=>void;onDailyQuests:()=>void;onClaimProgression:()=>string;clanName?:string}
interface State {tab:ProfileTab;filter:HistoryFilter;name:string;avatar:string;notice:string}

// Native modal provides an inert background and focus containment. The actual
// profile remains the single source of truth; only identity drafts are local.
export class RoyalPlayerProfile extends React.Component<Props,State> {
  private dialog:HTMLDialogElement|null=null;
  private content:HTMLDivElement|null=null;
  private priorFocus:HTMLElement|null=null;
  private oldOverflow='';
  constructor(props:Props){super(props);this.state={tab:props.initialTab,filter:'all',name:displayName(props.profile),avatar:avatarFor(props.profile.avatarId).id,notice:''};}
  private cancel = (event:Event) => {event.preventDefault();this.props.onClose();};
  componentDidMount(){
    this.priorFocus=document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.oldOverflow=document.body.style.overflow;
    document.body.style.overflow='hidden';
    if(this.dialog){this.dialog.addEventListener('cancel',this.cancel);this.dialog.showModal();this.dialog.querySelector<HTMLElement>('.rp-close')?.focus();}
  }
  componentWillUnmount(){
    if(this.dialog){this.dialog.removeEventListener('cancel',this.cancel);if(this.dialog.open)this.dialog.close();}
    document.body.style.overflow=this.oldOverflow;
    if(this.priorFocus?.isConnected)this.priorFocus.focus({preventScroll:true});
  }
  private selectTab=(tab:ProfileTab)=>{this.setState({tab},()=>{if(this.content)this.content.scrollTop=0;});};
  private saveIdentity=(event:React.FormEvent<HTMLFormElement>)=>{
    event.preventDefault();const valid=normalizedIdentity(this.state.name,this.state.avatar);
    if(!valid){this.setState({notice:'Escribe un nombre válido.'});return;}
    this.props.onIdentity(valid.name,valid.avatarId);this.setState({name:valid.name,notice:'Identidad guardada.'});
  };
  private overview(){
    const {profile,clanName}=this.props,c=career(profile),s=c.stats;
    return <>
      <section className="rp-rank-panel" aria-labelledby="rp-rank-title"><div className="rp-section-head"><div><span className="rp-eyebrow">Nobleza</span><h3 id="rp-rank-title">{c.rank.title}</h3></div><strong>{fmt(c.wins)} victorias</strong></div>
        <div className="rp-progress" role="progressbar" aria-label="Progreso de nobleza" aria-valuemin={0} aria-valuemax={100} aria-valuenow={c.nextRankProgress}><span style={{width:`${c.nextRankProgress}%`}}/></div>
        <div className="rp-progress-caption">{c.rank.nextTitle ? `${c.remainingWins} victorias para ${c.rank.nextTitle}` : 'Rango supremo alcanzado'}<span>{c.nextRankProgress}%</span></div>
      </section>
      <section aria-labelledby="rp-career-title"><h3 id="rp-career-title">Estadísticas de combate</h3><div className="rp-stat-grid">
        <Stat label="Batallas" value={fmt(c.games)} detail={`${fmt(c.wins)} victorias`}/><Stat label="Ratio de victorias" value={rate(c.winRate)} detail={c.games===0?'Sin batallas':'Sobre batallas jugadas'}/><Stat label="Mejor puntuación" value={fmt(profile.bestScore)}/><Stat label="Bingos cantados" value={fmt(s.totalBingos)}/><Stat label="Precisión ¡PERFECTO!" value={rate(c.precision)} detail={`${fmt(s.totalPerfects)} perfectos de ${fmt(s.totalDaubs)} marcas`}/><Stat label="Mejor racha" value={fmt(c.streak)} detail={`Actual: ${fmt(profile.winStreak)}`}/><Stat label="Tesoros hallados" value={fmt(s.totalTreasures)}/><Stat label="Combo máximo" value={fmt(s.highestCombo)}/><Stat label="Oro ganado en combate" value={fmt(s.totalCoinsEarned)}/><Stat label="Victorias de Asedio Real" value={fmt(profile.siegeStats?.defense?.wins||0)}/><Stat label="Victorias de Catapulta" value={fmt(profile.siegeStats?.catapult?.wins||0)}/><Stat label="Oro apostado" value={fmt(s.goldWagered||0)}/><Stat label="Ganancias en mesas" value={fmt(s.goldWon||0)}/><Stat label="Pérdidas en mesas" value={fmt(s.goldLost||0)}/>
      </div></section>
      <section><h3>Blackjack Kings</h3><div className="rp-stat-grid">
        <Stat label="Partidas" value={fmt(profile.blackjack?.games??0)}/>
        <Stat label="Victorias" value={fmt(profile.blackjack?.wins??0)}/>
        <Stat label="Empates" value={fmt(profile.blackjack?.draws??0)}/>
        <Stat label="Conquista de Blackjack" value={String(profile.blackjack?.cleared??0)+'/5'}/>
        <Stat label="Duelos ganados" value={fmt(profile.blackjack?.duelsWon??0)}/>
        <Stat label="Hechizos lanzados" value={fmt(profile.blackjack?.casts??0)}/>
        <Stat label="Blackjacks" value={fmt(profile.blackjack?.naturals??0)}/>
      </div></section>
      <section aria-labelledby="rp-campaign-title"><div className="rp-section-head"><h3 id="rp-campaign-title">Los Cinco Señores</h3><span>{c.campaign}/5 vencidos</span></div><div className="rp-campaign">{CAMPAIGN_BOSSES.map((boss,i)=><div className="rp-boss" data-status={i<c.campaign?'cleared':i===c.campaign?'next':'locked'} key={boss.id}><div className="rp-boss-art"><RoyalChampionArt name={boss.name} avatarId={boss.avatarId} bossId={boss.id}/></div><strong>{boss.name}</strong><small>{i<c.campaign?'Vencido':i===c.campaign?'Disponible':'Bloqueado'}</small></div>)}</div></section>
      <section className="rp-kit" aria-labelledby="rp-kit-title"><h3 id="rp-kit-title">Tu arsenal</h3><div className="rp-kit-spells">{POWERUP_CATALOG.filter(p=>profile.loadout.includes(p.id)).map(p=><span key={p.id}><RoyalSpellArt id={p.id}/>{p.name}</span>)}</div><p>Reliquias: {MYTHIC_RELICS.filter(r=>(profile.equippedRelics||[]).includes(r.id)).map(r=>r.name).join(' · ')||'Ninguna equipada'}</p><p>Hermandad: {clanName || (profile.clanId ? 'Clan vinculado · nombre no disponible' : 'Sin clan')}</p></section>
    </>;
  }
  private identity(){
    const {profile,onSelectStamp}=this.props,{name,avatar,notice}=this.state;
    const activeStamp=profile.daubStamp||'classic';
    return <>
      <form className="rp-identity" onSubmit={this.saveIdentity}><h3>Tu identidad</h3><div className="rp-identity-line"><Crest id={avatar}/><div><label htmlFor="rp-name">Nombre de campeón</label><input id="rp-name" type="text" maxLength={18} required value={name} onChange={e=>this.setState({name:e.target.value,notice:''})}/><small>{name.length}/18 caracteres · Tu nombre y blasón se guardan al confirmar.</small></div></div>
        <h3>Escoge tu blasón</h3><div className="rp-emblems" role="group" aria-label="Blasón del jugador">{AVATARS.map(a=><button type="button" key={a.id} aria-pressed={avatar===a.id} onClick={()=>this.setState({avatar:a.id,notice:''})}><Crest id={a.id}/><span>{a.label}</span></button>)}</div>
        <div className="rp-save"><button className="rp-primary" type="submit" disabled={!normalizedIdentity(name,avatar)}>Guardar identidad</button><span role="status">{notice}</span></div>
      </form>
      <section aria-labelledby="rp-stamp-title"><div className="rp-section-head"><h3 id="rp-stamp-title">Sellos de marcado</h3><small>Equipamiento inmediato</small></div><div className="rp-stamps">{DAUB_STAMPS.map(stamp=>{const unlocked=canEquipStamp(profile,stamp.id),selected=activeStamp===stamp.id;return <button key={stamp.id} type="button" aria-pressed={selected} disabled={!unlocked} onClick={()=>{if(unlocked)onSelectStamp(stamp.id);}}><div className="rp-stamp-icon"><StampArt id={stamp.id}/></div><strong>{stamp.name}</strong><small>{selected?'Equipado':unlocked?'Equipar':`${stamp.minWins} victorias`}</small></button>;})}</div><p className="rp-note">Gana batallas para desbloquear nuevos sellos. No se consume oro al equiparlos.</p></section>
    </>;
  }
  private history(){
    const {profile}=this.props,{filter}=this.state,all=visibleHistory(profile,'all'),entries=visibleHistory(profile,filter);
    return <section aria-labelledby="rp-history-title"><div className="rp-section-head"><h3 id="rp-history-title">Crónica de batallas</h3><small>{all.length}/12 registradas</small></div><p className="rp-note">Últimas 12 partidas guardadas en este navegador. Los totales de Trayectoria abarcan toda tu carrera registrada.</p><div className="rp-filters" role="group" aria-label="Filtrar batallas">{filters.map(([id,label])=><button key={id} type="button" aria-pressed={filter===id} onClick={()=>this.setState({filter:id})}>{label}</button>)}</div>
      {entries.length===0 ? <div className="rp-empty">{all.length===0?'Tu crónica comienza con la primera batalla.':'No hay batallas de este tipo en tu crónica reciente.'}</div> : <div className="rp-history">{entries.map((entry,i)=>{const outcome=historyOutcome(entry),date=new Date(entry.playedAt);return <article key={`${entry.id}-${i}`} data-outcome={outcome}><div><span className="rp-outcome">{outcomes[outcome]}</span><strong>vs {entry.opponentName}</strong><small>{entry.arenaName} · {entry.wasPvp?'PvP':entry.bossStage?`Señor ${entry.bossStage}/5`:entry.adventureId?'Ruta opcional':'IA'}</small><small>{entry.siegeLevel?`Nivel ${entry.siegeLevel} · ${entry.playerScore} puntos`:entry.goldNet!==undefined?`Oro ${entry.goldNet>=0?'+':''}${entry.goldNet} · Apostado ${entry.goldStaked??0}`:entry.blackjackHands ? 'Total de cartas' : <>{fmt(entry.bingosCount)} bingos · {fmt(entry.perfects)} perfectos</>}</small></div><div className="rp-result"><strong>{entry.blackjackHands || fmt(entry.playerScore)} — {fmt(entry.rivalScore)}</strong><small>{Number.isFinite(date.getTime())?date.toLocaleDateString('es-ES'):''}</small></div></article>;})}</div>}
    </section>;
  }
  render(){const {profile,onClose}=this.props,c=career(profile),avatar=avatarFor(profile.avatarId);return <dialog className="royal-player-profile" aria-modal="true" aria-labelledby="rp-title" ref={el=>{this.dialog=el;}}><div className="rp-shell"><header className="rp-header" data-rc-banner={resolveCosmetics(profile).banner}><div className="rp-hero"><Crest id={avatar.id} profile={profile}/><div className="rp-hero-copy"><span className="rp-eyebrow">Salón de los campeones</span><h2 id="rp-title">{displayName(profile)}</h2><p>{c.rank.title} · Liga {c.league.name}</p><PlayerTitle profile={profile}/></div><button className="rp-close" type="button" aria-label="Cerrar perfil" onClick={onClose}>×</button></div><div className="rp-resources"><Stat label="Coronas" value={fmt(profile.trophies)}/><Stat label="Oro real" value={fmt(profile.coins)}/><Stat label={`Nivel ${fmt(levelForXP(profile.xp))}`} value={`${fmt(profile.xp)} XP`}/><Stat label="Sellos de maná" value={fmt(profile.freePowerTokens)}/></div></header><nav className="rp-tabs" aria-label="Secciones del perfil">{tabs.map(([id,label])=><button type="button" key={id} aria-pressed={this.state.tab===id} onClick={()=>this.selectTab(id)}>{label}</button>)}</nav><div className="rp-content" ref={el=>{this.content=el;}}>{this.state.tab==='overview'?this.overview():this.state.tab==='progression'?<RoyalProgression profile={profile} onClaim={this.props.onClaimProgression}/>:this.state.tab==='identity'?this.identity():this.state.tab==='collection'?<RoyalCollection profile={profile} onEquip={this.props.onEquipCosmetic}/>:this.state.tab==='achievements'?<RoyalAchievements profile={profile} onEquip={this.props.onEquipCosmetic} onDailyQuests={this.props.onDailyQuests}/>:this.history()}</div><footer className="rp-footer"><span>Tu progreso local · BINGO KINGS</span><button type="button" onClick={onClose}>Volver</button></footer></div></dialog>;}
}
