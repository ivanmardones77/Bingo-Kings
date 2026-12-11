import React from 'react';
import type { CSSProperties } from 'react';
import { ambientParticles, worldForId } from '../utils/worldsModel';
import type { World, WorldId, WorldOptions } from '../utils/worldsModel';
import iron from '../assets/royal-worlds/boss_iron.webp';
import frost from '../assets/royal-worlds/boss_frost.webp';
import drako from '../assets/royal-worlds/boss_drako.webp';
import storm from '../assets/royal-worlds/boss_aurelia.webp';
import classic from '../assets/royal-painted/classic.webp';
import mirror from '../assets/royal-painted/mirror.webp';
import turbo from '../assets/royal-painted/turbo.webp';
const candidates:Partial<Record<WorldId,string>>={boss_iron:iron,boss_frost:frost,boss_drako:drako,boss_aurelia:storm};
const fallback={classic,mirror,turbo};
export function worldPreviewSource(world:World){return candidates[world.id]??fallback[world.fallback];}
// Do not remove the approved image until the optional candidate really loads.
interface LayerProps {world:World;options:WorldOptions}
interface LayerState {loaded:string|null;failed:string|null;hidden:boolean}
export class RoyalWorldLayer extends React.PureComponent<LayerProps,LayerState> {
 state:LayerState={loaded:null,failed:null,hidden:typeof document!=='undefined'&&document.hidden};
 private onVisibility=()=>this.setState({hidden:document.hidden});
 componentDidMount(){document.addEventListener('visibilitychange',this.onVisibility);this.onVisibility();}
 componentWillUnmount(){document.removeEventListener('visibilitychange',this.onVisibility);}
 render(){const {world,options}=this.props,{loaded,failed,hidden}=this.state;
 const src=options.paintings?candidates[world.id]:undefined,particles=ambientParticles(world);
 return <div className="rw-layer" data-rw-world={world.id} data-rw-weather={world.weather} data-rw-paused={hidden?'true':'false'} data-rw-art={src&&loaded===src&&failed!==src?'candidate':'legacy'} aria-hidden="true">
   {src&&failed!==src&&<img key={src} className="rw-painting" data-ready={loaded===src?'true':'false'} src={src} alt="" decoding="async" draggable={false} onLoad={()=>this.setState({loaded:src})} onError={()=>this.setState({failed:src})}/>}
   <div className="rw-tint"/>
   {options.motion&&<div className="rw-atmosphere" aria-hidden="true"><div className="rw-haze"/>{particles.map((p,i)=><i key={i} className="rw-particle" style={{'--rw-x':`${p.x}%`,'--rw-y':`${p.y}%`,'--rw-size':`${p.size}px`,'--rw-duration':`${p.duration}s`,'--rw-delay':`${p.delay}s`,'--rw-drift':`${p.drift}px`,'--rw-alpha':p.alpha,'--rw-angle':`${p.angle}deg`} as CSSProperties}/>)}</div>}
 </div>;
 }
}
export class RoyalWorldPreview extends React.PureComponent<{worldId:string;options:WorldOptions},{failed:string|null}> {
 state={failed:null as string|null};
 render(){const {worldId,options}=this.props,world=worldForId(worldId);
 if(!world)return null;
 const src=worldPreviewSource(world),actual=this.state.failed===src?fallback[world.fallback]:src;
 return <div className="rw-preview" data-rw-world={world.id}>
  <div className="rw-preview-image" aria-hidden="true"><img src={actual} alt="" decoding="async" onError={()=>this.setState({failed:src})} draggable={false}/></div>
  <div className="rw-preview-copy"><span className="rw-eyebrow">Ambiente del territorio</span><strong>{world.climate}</strong><small>{world.candidate?(options.paintings?'Pintura nueva · prueba activa':'Pintura candidata · activa la prueba'):'Arena existente · ambientación propia'}</small></div>
 </div>;
 }
}
export function RoyalWorldSettings({options,onChange}:{options:WorldOptions;onChange:(options:WorldOptions)=>void}) {
 return <div className="rw-settings" role="group" aria-label="Ambientación de la campaña"><label><input type="checkbox" checked={options.paintings} onChange={e=>onChange({...options,paintings:e.currentTarget.checked})}/><span>Probar 4 fondos nuevos</span></label><label><input type="checkbox" checked={options.motion} onChange={e=>onChange({...options,motion:e.currentTarget.checked})}/><span>Clima animado</span></label><small>La música del territorio respeta los controles de sonido. El arte clásico sigue disponible.</small></div>;
}
