import { useId } from 'react';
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

const shapes = {
  wild: <><path d="M20 6h24l-4 23 10 8v10H14V37l10-8Z"/><path d="M11 49h42v8H11Z"/><path d="m32 11 4 9-4 9-4-9Z" fill="#fff1bb"/></>,
  scan: <><path d="M5 32Q32 2 59 32 32 62 5 32Z"/><circle cx="32" cy="32" r="13" fill="#174d61"/><circle cx="32" cy="32" r="7" fill="#aaf1ff"/><path d="M32 6v7m0 38v7M6 17l7 5m38 20 7 5" fill="none"/></>,
  magnet: <><path d="M11 14h12v24a9 9 0 0 0 18 0V14h12v24a21 21 0 0 1-42 0Z"/><path d="M11 14h12v12H11Zm30 0h12v12H41Z" fill="#a3e4ef"/><path d="m32 5-6 10h7l-4 10 10-13h-7Z" fill="#fff1bb"/></>,
  double: <><path d="m22 5 9 24-8-4 9 27-22-21 12 1-7-21Z"/><path d="m43 5 9 24-8-4 9 27-22-21 12 1-7-21Z"/></>,
  freeze: <><path d="M32 5v54M9 18l46 28M9 46 55 18M22 10l10 10 10-10M22 54l10-10 10 10M8 28l14-4-3-13M45 53l-3-13 14-4M8 36l14 4-3 13M45 11l-3 13 14 4" fill="none" strokeWidth="3"/><path d="m32 22 9 10-9 10-9-10Z" fill="#d5faff"/></>,
  ink: <><path d="M32 6c-3 14-19 20-19 33 0 11 8 18 19 18s19-7 19-18C51 26 35 20 32 6Z"/><path d="M23 33q-6 13 7 17" fill="none" stroke="#d5b5fd"/><circle cx="9" cy="16" r="4"/><circle cx="55" cy="12" r="3"/><circle cx="56" cy="51" r="4"/></>,
  shield: <><path d="m9 12 23-7 23 7v20q-2 17-23 27Q11 49 9 32Z"/><path d="m16 18 16-5 16 5v14q-1 12-16 20-15-8-16-20Z" fill="#213f50"/><path d="M29 20h6v10h10v6H35v10h-6V36H19v-6h10Z" fill="#e6d4a0"/></>,
  overdrive: <><path d="m12 13 11-7 26 17-10 15-12-8-16 23-7-5 17-24Z"/><path d="m46 4 5 11 9-6-4 12 6 6-12-1" fill="none"/><path d="m38 41 6-5 4 6 8-2-3 10 7 6-13-1-8 6-2-12Z" fill="#fbe3a5"/></>,
};
const colors: Record<string,[string,string]> = {wild:['#ffdf95','#946020'],scan:['#bcf7ff','#36768a'],magnet:['#e4faff','#527694'],double:['#ffe9a3','#be5620'],freeze:['#e3fbff','#479fd6'],ink:['#e7c9ff','#65358e'],shield:['#e9ecf1','#658591'],overdrive:['#ffe4a0','#9e5225']};
export function RoyalSpellArt({ id }: {id:string}) {
  const uid=useId(); const c=colors[id] || colors.wild;
  return <svg className="royal-spell-art" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <defs><linearGradient id={uid+'-metal'} x1="0" y1="0" x2="1" y2="1"><stop stopColor={c[0]}/><stop offset=".52" stopColor={c[1]}/><stop offset="1" stopColor={c[0]}/></linearGradient></defs>
    <g fill={'url(#'+uid+'-metal)'} stroke={c[0]} strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round">{shapes[id as keyof typeof shapes] || shapes.wild}</g>
  </svg>;
}

const pattern = (kind:string, r:number, c:number) => kind==='line' ? r===2 : kind==='corners' ? (r===0||r===4)&&(c===0||c===4) : r===c||r+c===4;
export function RoyalBingoPatterns() {
  return <section className="royal-pattern-panel" aria-label="Combinaciones de Bingo">
    <h3>Forja tu victoria</h3>
    <div className="royal-patterns">{[['line','Línea'],['corners','4 esquinas'],['x','X']].map(([kind,label])=><div key={kind} className="royal-pattern"><svg viewBox="0 0 58 58" aria-hidden="true" focusable="false">{Array.from({length:25},(_,i)=><rect key={i} x={2+(i%5)*11} y={2+Math.floor(i/5)*11} width="9" height="9" rx="1.2" fill={pattern(kind,Math.floor(i/5),i%5)?'#e5ba67':'#29231c'} stroke={pattern(kind,Math.floor(i/5),i%5)?'#ffe3a2':'#5d4c37'} strokeWidth=".8"/>)}</svg><span>{label}</span></div>)}</div>
  </section>;
}
