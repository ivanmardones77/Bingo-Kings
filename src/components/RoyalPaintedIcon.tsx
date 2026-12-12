import atlas from '../assets/royal-consistency/arcana.png';
import rects from '../assets/royal-consistency/arcana.json';
export type PaintedIconId=keyof typeof rects;
export function RoyalPaintedIcon({id,className='',label}:{id:PaintedIconId;className?:string;label?:string}){const [x,y,w,h]=rects[id];return <svg className={'royal-painted-icon '+className} viewBox={`${x} ${y} ${w} ${h}`} aria-hidden={label?undefined:true} role={label?'img':undefined} aria-label={label} focusable="false"><image href={atlas} width="1536" height="1024"/></svg>}
