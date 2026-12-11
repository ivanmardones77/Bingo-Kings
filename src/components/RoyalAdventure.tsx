import React from 'react';
import type { CampaignBoss, PlayerProfile } from '../types/game';
import { ARENA_MODES } from '../utils/bingoEngine';
import { ADVENTURE_NODES, ADVENTURE_ROUTES, adventureNode, adventureStatus, adventureSummary, nextAdventureNode, objectiveText } from '../utils/adventureModel';
import type { AdventureNode, AdventureStatus } from '../utils/adventureModel';
import { RoyalChampionArt } from './RoyalChampionArt';
import { RoyalLegendBrief } from './RoyalLegend';
import { RoyalWorldPreview, RoyalWorldSettings } from './RoyalWorld';
import { RoyalCampaignStage } from './RoyalCampaignStage';
import '../royal-cinematic18.css';
import type { WorldOptions } from '../utils/worldsModel';
import kingdomMap from '../assets/royal-adventure/kingdom-map.webp';

interface Props {profile:PlayerProfile;onChallengeBoss:(boss:CampaignBoss)=>void;onClose:()=>void;worldOptions:WorldOptions;onWorldOptions:(options:WorldOptions)=>void}
const statusLabel:Record<AdventureStatus,string>={cleared:'Conquistado',available:'Disponible',locked:'Bloqueado'};
const numeral=(n:number)=>n.toLocaleString('es-ES');
export class CampaignModal extends React.Component<Props,{selected:string;view:'cinematic'|'map'}> {
  state:{selected:string;view:'cinematic'|'map'}={selected:nextAdventureNode(this.props.profile).id,view:'cinematic'};
  private changeView(view:'cinematic'|'map'){this.setState({view},()=>{this.dialog?.querySelector<HTMLElement>(view==='map'?'.rcs-map-return':'.rcs-map-toggle')?.focus({preventScroll:true});});}
  private dialog:HTMLDialogElement|null=null;
  private opener:HTMLElement|null=null;
  private oldOverflow='';
  private cancel=(e:Event)=>{e.preventDefault();this.props.onClose();};
  componentDidMount(){this.opener=document.activeElement instanceof HTMLElement?document.activeElement:null;this.oldOverflow=document.body.style.overflow;document.body.style.overflow='hidden';if(this.dialog){this.dialog.addEventListener('cancel',this.cancel);this.dialog.showModal();this.dialog.querySelector<HTMLElement>('.ra-close')?.focus();}}
  componentWillUnmount(){if(this.dialog){this.dialog.removeEventListener('cancel',this.cancel);if(this.dialog.open)this.dialog.close();}document.body.style.overflow=this.oldOverflow;if(this.opener?.isConnected)this.opener.focus({preventScroll:true});}
  private selectNode(id:string,reveal=false){this.setState({selected:id},()=>{if(reveal&&window.matchMedia('(max-width:850px)').matches)this.dialog?.querySelector('.ra-detail')?.scrollIntoView({block:'start',behavior:'auto'});});}
  private marker(node:AdventureNode){const status=adventureStatus(this.props.profile,node);return <button key={node.id} type="button" className="ra-marker" data-status={status} data-kind={node.kind} aria-pressed={this.state.selected===node.id} aria-label={`${node.marker}. ${node.area} · ${statusLabel[status]}`} style={{left:`${node.x}%`,top:`${node.y}%`}} onClick={()=>this.selectNode(node.id)}><span className="ra-pin">{node.marker}{status==='cleared'&&<small aria-hidden="true">✓</small>}</span><span className="ra-pin-name">{node.area}</span></button>;}
  private detail(node:AdventureNode){const {profile,onChallengeBoss}=this.props,status=adventureStatus(profile,node),boss=node.boss,arena=ARENA_MODES[boss.arenaMode];return <aside className="ra-detail" aria-label="Territorio seleccionado" data-status={status}>
    <div className="ra-detail-kicker"><span>{node.kind==='main'?`Bastión ${node.marker} de 5`:`Ruta opcional ${node.marker}`}</span><b data-status={status}>{statusLabel[status]}</b></div>
    <h3>{node.area}</h3><div className="ra-opponent"><div className="ra-portrait"><RoyalChampionArt name={boss.name} avatarId={boss.avatarId} bossId={boss.id}/></div><div><span className="ra-kicker">Adversario</span><strong>{boss.name}</strong><small>{boss.title}</small><small>{arena.name} · {arena.durationSec}s</small></div></div>
    <p className="ra-lore">{node.lore}</p><div className="ra-objective"><span className="ra-kicker">Objetivo</span><strong>{objectiveText(node)}</strong><small>Maná inicial adicional +{boss.startManaBonus} · Multiplicador de oro ×{boss.goldMult.toFixed(2)}</small></div>
    <RoyalLegendBrief bossId={boss.id}/>
    {status==='locked'&&<p className="ra-locked">{node.kind==='side'&&node.requiredStage<=adventureSummary(profile).main?'Registro de rutas no disponible. Revisa el guardado.':`Conquista primero ${node.requiredStage} ${node.requiredStage===1?'bastión':'bastiones'} de la campaña.`}</p>}
    <div className="ra-reward" data-earned={status==='cleared'}><span className="ra-kicker">{status==='cleared'?'Premio único ya conseguido':'Premio de primera conquista'}</span><div><span><b>{numeral(boss.rewardCoins)}</b> oro</span><span><b>{boss.rewardTrophies}</b> coronas</span><span><b>{boss.rewardTokens}</b> {boss.rewardTokens===1?'sello':'sellos'}</span></div><small>+80 XP · además del botín normal de partida</small></div>
    <button className="ra-launch" type="button" disabled={status==='locked'} onClick={()=>{if(adventureStatus(this.props.profile,node)!=='locked')onChallengeBoss(boss);}}>{status==='cleared'?'Revancha · sin premio único':status==='locked'?'Territorio bloqueado':'Desafiar al guardián'}</button>
  </aside>;}
  render(){const {profile,onClose}=this.props,summary=adventureSummary(profile),node=adventureNode(this.state.selected)||nextAdventureNode(profile);
    if(this.state.view==='cinematic')return <dialog className="ra-dialog rcs-dialog" aria-labelledby="ra-title" aria-modal="true" ref={el=>{this.dialog=el;}}><RoyalCampaignStage profile={profile} node={node} worldOptions={this.props.worldOptions} onWorldOptions={this.props.onWorldOptions} onSelect={id=>this.selectNode(id)} onMap={()=>this.changeView('map')} onChallengeBoss={this.props.onChallengeBoss} onClose={onClose}/></dialog>;
    return <dialog className="ra-dialog" aria-labelledby="ra-title" aria-modal="true" ref={el=>{this.dialog=el;}}><div className="ra-shell">
    <header className="ra-header"><div><span className="ra-kicker">Bingo Kings · Aventura</span><h2 id="ra-title">Crónica del reino</h2><p>Conquista los Cinco Señores y explora las rutas de honor.</p><button className="rcs-map-return" type="button" onClick={()=>this.changeView('cinematic')}>Vista de territorio</button></div><div className="ra-counts"><span><b>{summary.main}/5</b> Bastiones</span><span><b>{summary.side}/3</b> Rutas</span><span><b>{summary.total}/{summary.max}</b> Reino</span></div><button className="ra-close" aria-label="Cerrar campaña" type="button" onClick={onClose}>×</button></header>
    <div className="ra-body"><div className="ra-layout"><section className="ra-map-column" aria-label="Mapa del reino"><div className="ra-map"><img src={kingdomMap} alt="" aria-hidden="true" draggable={false}/><svg className="ra-roads" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{ADVENTURE_ROUTES.map(([a,b])=>{const from=adventureNode(a)!,to=adventureNode(b)!,cleared=adventureStatus(profile,to)==='cleared',open=adventureStatus(profile,from)==='cleared'&&adventureStatus(profile,to)!=='locked';return <line key={`${a}-${b}`} x1={from.x} y1={from.y} x2={to.x} y2={to.y} data-kind={to.kind} data-route={cleared?'cleared':open?'open':'locked'} vectorEffect="non-scaling-stroke"/>;})}</svg>{ADVENTURE_NODES.map(n=>this.marker(n))}</div><div className="ra-legend"><span><i data-status="cleared"/> Conquistado</span><span><i data-status="available"/> Disponible</span><span><i data-status="locked"/> Bloqueado</span><span><i data-kind="side"/> Ruta opcional</span></div><div className="rw-map-tools"><RoyalWorldPreview worldId={node.id} options={this.props.worldOptions}/><RoyalWorldSettings options={this.props.worldOptions} onChange={this.props.onWorldOptions}/></div></section>{this.detail(node)}</div>
    <nav className="ra-territories" aria-label="Todos los territorios">{ADVENTURE_NODES.map(n=>{const status=adventureStatus(profile,n);return <button type="button" key={n.id} data-status={status} data-kind={n.kind} aria-pressed={node.id===n.id} onClick={()=>this.selectNode(n.id,true)}><span className="ra-list-marker">{n.marker}</span><span><strong>{n.area}</strong><small>{statusLabel[status]}</small></span></button>;})}</nav>
    <p className="ra-note">Las rutas opcionales no bloquean la campaña. Las revanchas mantienen las reglas de la arena, pero no vuelven a conceder el premio único de conquista.</p></div><footer className="ra-footer"><span>{summary.total===summary.max?'¡Todo el reino conquistado!':'Tu crónica se guarda en este navegador.'}</span><button type="button" onClick={onClose}>Volver al bastión</button></footer>
  </div></dialog>;}
}
