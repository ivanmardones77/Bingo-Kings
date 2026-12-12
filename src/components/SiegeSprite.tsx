import {atlasUrl,spriteRects,SpriteName} from '../siege/sprites';
export function SiegeSprite({name}:{name:SpriteName}){const [x,y,w,h]=spriteRects[name];return <svg className="sgSprite" viewBox={`${x} ${y} ${w} ${h}`} aria-hidden="true" focusable="false"><image href={atlasUrl} width="1536" height="1024"/></svg>}
