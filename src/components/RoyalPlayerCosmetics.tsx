import React from 'react';
import type { PlayerProfile } from '../types/game';
import { RoyalEmblem } from './RoyalEmblem';
import { COLLECTION, KINDS, KIND_LABELS, metricLabel, progress, resolveCosmetics, collectionCount, cosmeticTitle } from '../utils/cosmeticsModel';
import type { CosmeticKind, CosmeticSelection } from '../utils/cosmeticsModel';
import archer from '../assets/royal-collection/archer.webp';
import smith from '../assets/royal-collection/smith.webp';
import scout from '../assets/royal-collection/scout.webp';
import scribe from '../assets/royal-collection/scribe.webp';
import captain from '../assets/royal-collection/captain.webp';
import sovereign from '../assets/royal-collection/sovereign.webp';
import archerThumb from '../assets/royal-collection/archer-thumb.webp';
import smithThumb from '../assets/royal-collection/smith-thumb.webp';
import scoutThumb from '../assets/royal-collection/scout-thumb.webp';
import scribeThumb from '../assets/royal-collection/scribe-thumb.webp';
import captainThumb from '../assets/royal-collection/captain-thumb.webp';
import sovereignThumb from '../assets/royal-collection/sovereign-thumb.webp';
const art:Record<string,string>={archer,smith,scout,scribe,captain,sovereign};
const thumb:Record<string,string>={archer:archerThumb,smith:smithThumb,scout:scoutThumb,scribe:scribeThumb,captain:captainThumb,sovereign:sovereignThumb};

// A real image element with a local fallback. The full artwork is only used in
// the collection; small UI uses independent face crops, not stretched cards.
class Portrait extends React.Component<{id:string;avatarId:string;full?:boolean},{failed:string|null}> {
 state={failed:null as string|null};
 render(){const {id,avatarId,full}=this.props,src=(full?art:thumb)[id];return !src||this.state.failed===src?<RoyalEmblem id={avatarId}/>:<img src={src} alt="" decoding="async" loading={full?'lazy':'eager'} onError={()=>this.setState({failed:src})} draggable={false}/>;}
}
export function PlayerIdentityArt({profile,avatarId,selection,full=false}:{profile:PlayerProfile;avatarId?:string;selection?:Partial<CosmeticSelection>;full?:boolean}){
 const s={...resolveCosmetics(profile),...selection};return <span className="rc-identity-art" data-rc-frame={s.frame} data-rc-portrait={s.portrait} aria-hidden="true"><Portrait id={s.portrait} avatarId={avatarId||profile.avatarId} full={full}/></span>;
}
export function PlayerTitle({profile}:{profile:PlayerProfile}){const t=cosmeticTitle(profile);return t?<span className="rc-equipped-title">{t}</span>:null;}
interface WardrobeProps {profile:PlayerProfile;onEquip:(kind:CosmeticKind,id:string)=>void}
interface WardrobeState {kind:CosmeticKind}
export class RoyalCollection extends React.Component<WardrobeProps,WardrobeState>{
 state:WardrobeState={kind:'portrait'};
 render(){const {profile,onEquip}=this.props,{kind}=this.state,s=resolveCosmetics(profile),count=collectionCount(profile);return <section className="rc-wardrobe" aria-label="Colección de campeón">
 <div className="rc-heading"><div><span className="rp-eyebrow">Galería de honor</span><h3>Tu legado</h3></div><strong>{count.unlocked}/{count.total} desbloqueados</strong></div>
 <div className="rc-preview" data-rc-banner={s.banner}><PlayerIdentityArt profile={profile}/><div><span className="rp-eyebrow">Identidad equipada</span><strong>{profile.name||'Jugador Pro'}</strong><PlayerTitle profile={profile}/><small>{COLLECTION.portrait.find(x=>x.id===s.portrait)?.name}</small></div></div>
 <div className="rc-kinds" role="group" aria-label="Categorías de colección">{KINDS.map(k=><button type="button" key={k} aria-pressed={kind===k} onClick={()=>this.setState({kind:k})}>{KIND_LABELS[k]}</button>)}</div>
 <div className="rc-items" data-rc-kind={kind}>{COLLECTION[kind].map(v=>{const p=progress(profile,v),selected=s[kind]===v.id;return <button type="button" key={v.id} className="rc-item" data-unlocked={p.unlocked} aria-pressed={selected} disabled={!p.unlocked} onClick={()=>{if(p.unlocked&&!selected)onEquip(kind,v.id);}} aria-label={`${v.name}${selected?' · Equipado':p.unlocked?' · Equipar':v.price!==undefined?` · Disponible en el mercado por ${v.price.toLocaleString('es-ES')} oro`:` · Bloqueado, ${p.value} de ${p.goal} ${metricLabel[v.metric]}`}`}>
  {kind==='portrait'?<div className="rc-portrait-card"><Portrait id={v.id} avatarId={profile.avatarId} full/></div>:kind==='frame'?<div className="rc-frame-card"><PlayerIdentityArt profile={profile} selection={{frame:v.id}}/></div>:kind==='banner'?<div className="rc-banner-card" data-rc-banner={v.id}><RoyalEmblem id={profile.avatarId}/></div>:<div className="rc-title-card"><span aria-hidden="true">✦</span><strong>{v.name}</strong></div>}
  <div className="rc-item-copy"><strong>{v.name}</strong><small>{v.description}</small><span className="rc-unlock-status">{selected?'Equipado':p.unlocked?'Disponible':v.price!==undefined?`Mercado · ${v.price.toLocaleString('es-ES')} oro`:`${p.value}/${p.goal} ${metricLabel[v.metric]}`}</span>{!p.unlocked&&v.price===undefined&&<span className="rc-meter" aria-hidden="true"><span style={{width:`${p.pct}%`}}/></span>}</div>
 </button>;})}</div><p className="rp-note">Los cosméticos de honor se desbloquean con el progreso. Los del mercado se compran con oro en Forja y tienda; equiparlos no cuesta nada. Ningún cosmético altera las reglas. La apariencia se guarda en este navegador; el PvP conserva el blasón público.</p></section>;}
}
