import {RoyalPaintedIcon,PaintedIconId} from './RoyalPaintedIcon';
import { RoyalEmblem } from './RoyalEmblem';
import { PlayerIdentityArt } from './RoyalPlayerCosmetics';
import { cosmeticTitle, resolveCosmetics } from '../utils/cosmeticsModel';
import type { PlayerProfile } from '../types/game';

// Decorative live vector art: no embedded text, no external requests.
export function RoyalBattleStandard({ avatarId, name, arena, score, profile }: {avatarId:string; name:string; arena:string; score:number;profile?:PlayerProfile}) {
  return <section className="royal-standard" aria-label="Tu campeon" data-rc-banner={profile?resolveCosmetics(profile).banner:undefined}>
    <div className="royal-standard-heading"><span>Tu estandarte</span><span className="royal-standard-rule" aria-hidden="true" /></div>
    <div className="royal-standard-hero">
      <div className="royal-standard-medallion">{profile?<PlayerIdentityArt profile={profile} avatarId={avatarId}/>:<RoyalEmblem id={avatarId}/>}</div>
      <div className="royal-standard-caption"><strong>{name}</strong><small title={profile?cosmeticTitle(profile)||arena:arena}>{profile?cosmeticTitle(profile)||arena:arena}</small><span className="royal-standard-score">{score.toLocaleString('es-ES')} <small>Gloria</small></span></div>
    </div>
  </section>;
}

export function RoyalSpellArt({id}:{id:string}){
 const known=['wild','scan','magnet','double','freeze','ink','shield','overdrive'];
 return <RoyalPaintedIcon id={(known.includes(id)?id:'wild') as PaintedIconId} className="royal-spell-art"/>;
}

const pattern = (kind:string, r:number, c:number) => kind==='line' ? r===2 : kind==='corners' ? (r===0||r===4)&&(c===0||c===4) : r===c||r+c===4;
export function RoyalBingoPatterns() {
  return <section className="royal-pattern-panel" aria-label="Combinaciones de Bingo">
    <h3>Forja tu victoria</h3>
    <div className="royal-patterns">{[['line','Línea'],['corners','4 esquinas'],['x','X']].map(([kind,label])=><div key={kind} className="royal-pattern"><svg viewBox="0 0 58 58" aria-hidden="true" focusable="false">{Array.from({length:25},(_,i)=><rect key={i} x={2+(i%5)*11} y={2+Math.floor(i/5)*11} width="9" height="9" rx="1.2" fill={pattern(kind,Math.floor(i/5),i%5)?'#e5ba67':'#29231c'} stroke={pattern(kind,Math.floor(i/5),i%5)?'#ffe3a2':'#5d4c37'} strokeWidth=".8"/>)}</svg><span>{label}</span></div>)}</div>
  </section>;
}
