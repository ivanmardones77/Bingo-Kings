import {RoyalPaintedIcon} from './RoyalPaintedIcon';
import React from 'react';
import type { ActiveRelicBonuses, MythicRelicMeta, PlayerProfile, RelicId } from '../types/game';
import { MAX_RELIC_LEVEL, MYTHIC_RELICS, getRelicLevel, getRelicStatsAtLevel, getRelicUpgradeCost } from '../utils/bingoEngine';
import { MERCHANT_ITEMS, merchantItem, ownsMerchantItem } from '../utils/forgeCatalog';
import type { MerchantItem } from '../utils/forgeCatalog';
import type { ForgeAction, ForgeFeedback } from '../utils/forgeModel';
import { resolveCosmetics } from '../utils/cosmeticsModel';
import { PlayerIdentityArt } from './RoyalPlayerCosmetics';
import { RoyalEmblem } from './RoyalEmblem';

// The four relic families use the same painted atlas as gameplay.
function RelicArt({id}:{id:RelicId}) {return <RoyalPaintedIcon id={id} className="rf-relic-art"/>;}

const fmt=(n:number)=>Number.isFinite(n)?n.toLocaleString('es-ES'):'—';
function Bonus({value}:{value:ActiveRelicBonuses}){
 const percent=(n:number)=>Math.round((n-1)*100);
 const bonuses=[['Maná/s',`+${fmt(value.passiveManaPerSec)}`],['Vel. maná',`+${percent(value.manaSpeedMult)}%`],['Puntos',`+${percent(value.scoreBonusMult)}%`],['Bingo',`+${percent(value.bingoBonusMult)}%`],['Ventana perfecta',`+${value.perfectWindowBonusMs} ms`],['Maná inicial',`+${value.startManaBonus}`],['Orbes malditos',`+${percent(value.cursedBonusMult)}%`]];
 return <dl className="rf-bonuses">{bonuses.map(([label,amount])=><div key={label}><dt>{label}</dt><dd>{amount}</dd></div>)}</dl>;
}
function ItemArt({item,profile}:{item:MerchantItem;profile:PlayerProfile}){
 return <div className="rf-merch-art" data-kind={item.kind}>{item.kind==='frame'?<div className="rf-frame-preview"><PlayerIdentityArt profile={profile} selection={{frame:item.id}}/></div>:<div className="rf-banner-preview" data-rc-banner={item.id}><span className="rf-banner-tail"/><RoyalEmblem id={profile.avatarId}/></div>}<span className="rf-art-caption">{item.kind==='frame'?'MARCO':'ESTANDARTE'}</span></div>;
}
interface Props {profile:PlayerProfile;equippedRelicIds:RelicId[];relicBonuses:ActiveRelicBonuses;onAction:(a:ForgeAction)=>ForgeFeedback}
type Tab='forge'|'market'|'inventory';
interface State {tab:Tab;focus:RelicId|null;pending:ForgeAction|null;notice:ForgeFeedback|null}
export class RoyalForge extends React.Component<Props,State>{
 state:State={tab:'forge',focus:null,pending:null,notice:null};
 private confirmEl:HTMLDivElement|null=null;
 private opener:HTMLElement|null=null;
 private switchTab=(tab:Tab)=>this.setState({tab,focus:null,pending:null,notice:null});
 private statusEl:HTMLParagraphElement|null=null;
 private restoreFocus=()=>{if(this.opener?.isConnected && !(this.opener instanceof HTMLButtonElement && this.opener.disabled))this.opener.focus();else this.statusEl?.focus();this.opener=null;};
 private run=(action:ForgeAction)=>{const notice=this.props.onAction(action);this.setState({pending:null,notice},this.restoreFocus);};
 private confirm=(action:ForgeAction)=>{this.opener=document.activeElement instanceof HTMLElement?document.activeElement:null;this.setState({pending:action,notice:null},()=>{this.confirmEl?.scrollIntoView({block:'nearest'});this.confirmEl?.querySelector<HTMLButtonElement>('.rf-cancel')?.focus();});};
 private cancel=()=>this.setState({pending:null},this.restoreFocus);
 private renderRelic(relic:MythicRelicMeta){
  const {profile,equippedRelicIds}=this.props,level=getRelicLevel(relic.id,profile.relicLevels),price=getRelicUpgradeCost(level),equipped=equippedRelicIds.includes(relic.id),next=MYTHIC_RELICS.find(r=>r.id===equippedRelicIds[0]);
  const current=getRelicStatsAtLevel(relic,level),upgraded=price===null?null:getRelicStatsAtLevel(relic,level+1);
  return <article className="rf-relic" key={relic.id} data-equipped={equipped}>
   <div className="rf-relic-head"><RelicArt id={relic.id}/><div><span className="rf-kicker">{equipped?'Equipada':'En la cámara'}</span><h3>{relic.name}</h3><span className="rf-level">Nivel {level}/{MAX_RELIC_LEVEL}</span><div className="rf-pips" aria-hidden="true">{Array.from({length:MAX_RELIC_LEVEL},(_,i)=><i key={i} data-on={i<level}/>)}</div></div></div>
   <p className="rf-effect"><small>Base · </small>{relic.effectDesc}</p>
   <button className="rf-detail" type="button" aria-expanded={this.state.focus===relic.id} onClick={()=>this.setState({focus:this.state.focus===relic.id?null:relic.id})}> {this.state.focus===relic.id?'Ocultar estadísticas':'Ver estadísticas y mejora'} <span aria-hidden="true">{this.state.focus===relic.id?'−':'+'}</span></button>
   {this.state.focus===relic.id&&<div className="rf-details"><span className="rf-kicker">Nivel actual</span><Bonus value={current}/>{upgraded&&<><span className="rf-kicker">Siguiente nivel</span><Bonus value={upgraded}/></>}</div>}
   <div className="rf-relic-actions"><button type="button" aria-pressed={equipped} disabled={equipped&&equippedRelicIds.length<=1} onClick={()=>this.confirm({type:'relic',id:relic.id,equipped:!equipped,expected:[...equippedRelicIds]})}>{equipped?'Retirar':equippedRelicIds.length>=2?'Sustituir':'Equipar'}</button>
   <button className="rf-primary" type="button" disabled={price===null||profile.coins<price} onClick={()=>{if(price!==null)this.confirm({type:'upgrade',id:relic.id,level,price});}}>{price===null?'Nivel maestro':`Forjar · ${fmt(price)} oro`}</button></div>
   {!equipped&&equippedRelicIds.length>=2&&<small className="rf-note">Al equipar sustituye: {next?.name||'primera reliquia'}.</small>}
   {price!==null&&profile.coins<price&&<small className="rf-note">Faltan {fmt(price-profile.coins)} oro.</small>}
  </article>;
 }
 private renderItem(item:MerchantItem){
  const {profile}=this.props,owned=ownsMerchantItem(profile,item.id),equipped=resolveCosmetics(profile)[item.kind]===item.id;
  return <article className="rf-item" data-owned={owned} key={item.id}><ItemArt item={item} profile={profile}/><div className="rf-item-info"><h3>{item.name}</h3><p>{item.description}</p><small>{equipped?'Equipado':owned?'En tu inventario':'Cosmético · sin ventajas'}</small><button type="button" className={owned?'':'rf-primary'} disabled={equipped||(!owned&&profile.coins<item.price)} onClick={()=>owned?this.run({type:'cosmetic',id:item.id}):this.confirm({type:'buy',id:item.id,price:item.price})}>{equipped?'Equipado':owned?'Equipar':`${fmt(item.price)} oro · Comprar`}</button></div></article>;
 }
 private confirmation(){
  const a=this.state.pending;if(!a)return null;const item=a.type==='buy'?merchantItem(a.id):undefined,relic=a.type==='upgrade'||a.type==='relic'?MYTHIC_RELICS.find(r=>r.id===a.id):undefined;
  const cost=a.type==='buy'||a.type==='upgrade'?a.price:0;
  const title=a.type==='buy'?item?.name:a.type==='upgrade'?`${relic?.name} · Nivel ${a.level+1}`:a.type==='relic'?`${a.equipped?'Equipar':'Retirar'} ${relic?.name}`:'Equipar cosmético';
  const replaced=a.type==='relic'&&a.equipped&&a.expected.length>=2?MYTHIC_RELICS.find(r=>r.id===a.expected[0]):undefined;
  return <div ref={el=>{this.confirmEl=el;}} className="rf-confirm" role="group" aria-label="Confirmar operación" onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();this.cancel();}}}><div><span className="rf-kicker">Confirmar operación</span><strong>{title}</strong><p>{cost>0?`${fmt(cost)} oro · Saldo restante: ${fmt(this.props.profile.coins-cost)}`:replaced?`Sustituye a ${replaced.name}. Sin coste.`:'Sin coste.'}</p></div><div className="rf-confirm-actions"><button type="button" className="rf-cancel" onClick={this.cancel}>Cancelar</button><button type="button" className="rf-primary" disabled={cost>this.props.profile.coins} onClick={()=>this.run(a)}>Confirmar</button></div></div>;
 }
 render(){
  const {profile,relicBonuses,equippedRelicIds}=this.props,{tab,pending,notice}=this.state,owned=MERCHANT_ITEMS.filter(item=>ownsMerchantItem(profile,item.id));
  return <div id="royal-lobby-relics" data-lobby-panel="relics" className="royal-panel royal-forge"><div className="rf-shell">
   <header className="rf-hero"><div className="rf-hero-copy"><span className="rf-kicker">Distrito de artesanos</span><h2>Forja y mercado</h2><p>El acero se forja. El honor se gana.</p></div><div className="rf-wallet"><span>Tu oro real</span><strong>{fmt(profile.coins)}</strong><small>Moneda del juego</small></div></header>
   <div className="rf-tabs" role="group" aria-label="Secciones de la forja">{([['forge','Reliquias'],['market','Mercado'],['inventory','Inventario']] as [Tab,string][]).map(([id,label])=><button type="button" key={id} aria-pressed={tab===id} onClick={()=>this.switchTab(id)}>{label}{id==='inventory'?` · ${MYTHIC_RELICS.length+owned.length}`:''}</button>)}</div>
   {notice&&<p ref={el=>{this.statusEl=el;}} tabIndex={-1} className="rf-notice" role="status" data-ok={notice.ok}>{notice.message}</p>}
   {this.confirmation()}
   <div className="rf-content" aria-label="Artículos de la forja">
    {tab==='forge'?<><div className="rf-section-title"><h3>Aura de tus reliquias</h3><span>{equippedRelicIds.length}/2 equipadas</span></div><Bonus value={relicBonuses}/><div className="rf-relic-grid">{MYTHIC_RELICS.map(r=>this.renderRelic(r))}</div></>:tab==='market'?<><div className="rf-section-title"><h3>El mercado del reino</h3><span>{owned.length}/{MERCHANT_ITEMS.length} adquiridos</span></div><p className="rf-note">Compra con oro ganado jugando. Todos los artículos del mercado son cosméticos permanentes, sin azar ni ventajas de combate.</p><div className="rf-market-grid">{MERCHANT_ITEMS.map(item=>this.renderItem(item))}</div></>:<><div className="rf-section-title"><h3>Tu cámara del tesoro</h3><span>{MYTHIC_RELICS.length+owned.length} objetos</span></div><div className="rf-owned-relics">{MYTHIC_RELICS.map(r=><div key={r.id}><RelicArt id={r.id}/><div><strong>{r.name}</strong><small>Nivel {getRelicLevel(r.id,profile.relicLevels)} · {equippedRelicIds.includes(r.id)?'Equipada':'Guardada'}</small></div></div>)}</div><div className="rf-section-title"><h3>Cosméticos adquiridos</h3><span>{owned.length}</span></div>{owned.length?<div className="rf-market-grid">{owned.map(item=>this.renderItem(item))}</div>:<div className="rf-empty"><p>Todavía no has comprado ningún cosmético.</p><button type="button" onClick={()=>this.switchTab('market')}>Explorar mercado</button></div>}<p className="rf-note">Los cosméticos conseguidos mediante logros y victorias siguen disponibles en Mi perfil → Colección.</p></>}
   </div><p className="rf-note">Inventario local de este navegador. No se usa dinero real.</p>
  </div></div>;
 }
}
