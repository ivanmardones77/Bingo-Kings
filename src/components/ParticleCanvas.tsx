import { useEffect, useRef } from 'react';
import type { ParticleBurstEvent } from '../types/game';
import { RoyalVfxQueue, canvasScale, drawBurst, type FxTextures, type Kind } from '../utils/royalVfx';
import { GAME_ASSETS } from '../utils/visualAssets';

interface ParticleCanvasProps { events: ParticleBurstEvent[] }
export function ParticleCanvas({events}:ParticleCanvasProps) {
  const canvasRef=useRef<HTMLCanvasElement|null>(null);
  const eventsRef=useRef(events);eventsRef.current=events;
  const wakeRef=useRef<(() => void)|null>(null);
  const queueRef=useRef<RoyalVfxQueue|null>(null);
  if(!queueRef.current)queueRef.current=new RoyalVfxQueue();
  useEffect(()=>{
    const canvas=canvasRef.current,queue=queueRef.current;
    if(!canvas||!queue)return;const ctx=canvas.getContext('2d');if(!ctx)return;
    const media=window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf=0,w=1,h=1,dpr=1,disposed=false;
    const textures:FxTextures={};const images:HTMLImageElement[]=[];
    const sources:[string,Kind[]][]=[
      [GAME_ASSETS.fxBingoExplosion,['bingo','overdrive']],
      [GAME_ASSETS.fxFreezeFrost,['freeze']], [GAME_ASSETS.fxInkSplatter,['ink']],
      [GAME_ASSETS.fxCursedEmber,['cursed']],
      [GAME_ASSETS.fxRunicSparkle,['daub','perfect','skill','wild','scan','magnet','double','shield']],
    ];
    for(const [src,kinds] of sources){const img=new Image();images.push(img);img.onload=()=>{if(!disposed)for(const kind of kinds)textures[kind]=img;};img.src=src;}
    const enabled=()=>!media.matches&&!document.hidden;
    const clear=()=>{queue.clear();if(raf)cancelAnimationFrame(raf);raf=0;ctx.clearRect(0,0,w,h);};
    const resize=()=>{clear();w=Math.max(1,window.innerWidth);h=Math.max(1,window.innerHeight);dpr=canvasScale(w,h,window.devicePixelRatio);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);};
    const tick=(now:number)=>{raf=0;if(disposed||!enabled()){clear();return;}ctx.clearRect(0,0,w,h);for(const {b,t} of queue.sample(now))drawBurst(ctx,b,t,Math.min(1,w/480),textures);if(queue.size)raf=requestAnimationFrame(tick);};
    const wake=()=>{if(disposed)return;queue.ingest(eventsRef.current,performance.now(),enabled());if(!enabled()){clear();return;}if(queue.size&&!raf)raf=requestAnimationFrame(tick);};
    const reset=()=>{clear();queue.ingest(eventsRef.current,performance.now(),false);};
    resize();wakeRef.current=wake;wake();
    window.addEventListener('resize',resize);window.addEventListener('scroll',reset,{passive:true,capture:true});document.addEventListener('visibilitychange',reset);media.addEventListener('change',reset);
    return()=>{disposed=true;for(const img of images)img.onload=null;clear();wakeRef.current=null;window.removeEventListener('resize',resize);window.removeEventListener('scroll',reset,true);document.removeEventListener('visibilitychange',reset);media.removeEventListener('change',reset);};
  },[]);
  useEffect(()=>{wakeRef.current?.();},[events]);
  return <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-40 w-full h-full" aria-hidden="true"/>;
}
