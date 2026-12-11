import { useEffect, useRef } from 'react';
import { canvasScale, createBurst, drawBurst, seeded, EFFECTS } from '../utils/royalVfx';

interface VictoryCelebrationCanvasProps {active:boolean}
// Finite metallic confetti choreography, behind the result panel and away from its text.
export function VictoryCelebrationCanvas({active}:VictoryCelebrationCanvasProps){
 const ref=useRef<HTMLCanvasElement|null>(null);
 useEffect(()=>{
  const canvas=ref.current;if(!active||!canvas)return;const c=canvas.getContext('2d');if(!c)return;
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');if(media.matches||document.hidden)return;
  let raf=0,ended=false,w=0,h=0;const start=performance.now();
  const rnd=seeded(0x671f23);const ribbons=Array.from({length:76},(_,i)=>({side:i%2?1:-1,delay:rnd()*.9,dx:.04+rnd()*.24,y:rnd()*.35,spin:rnd()*12,phase:rnd()*Math.PI*2,len:5+rnd()*8,color:['#e4b451','#fff0ad','#b98643','#932f3d','#ded0aa'][i%5]}));
  const resize=()=>{w=window.innerWidth;h=window.innerHeight;const d=canvasScale(w,h,window.devicePixelRatio);canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);c.setTransform(d,0,0,d,0,0);};
  const bursts=[{side:-1,y:.3,delay:.1},{side:1,y:.22,delay:.44},{side:-1,y:.61,delay:1.25},{side:1,y:.54,delay:1.65}].map((p,i)=>({...p,burst:createBurst({id:900+i,type:'bingo',x:0,y:0},0)!}));
  const stop=()=>{ended=true;cancelAnimationFrame(raf);c.clearRect(0,0,w,h);};
  const tick=(now:number)=>{if(ended||media.matches||document.hidden){stop();return;}const t=(now-start)/1000;c.clearRect(0,0,w,h);if(t>=5.2){stop();return;}
   for(const b of bursts){const elapsed=t-b.delay;if(elapsed<0||elapsed*1000>=EFFECTS.bingo.ms)continue;b.burst.x=b.side<0?w*.15:w*.85;b.burst.y=h*b.y;drawBurst(c,b.burst,elapsed*1000/EFFECTS.bingo.ms,Math.min(.88,w/800));}
   for(const p of ribbons){const age=t-p.delay;if(age<0)continue;const alpha=Math.min(1,age*4)*Math.max(0,Math.min(1,(5.2-t)/.8));const x=w*(p.side<0?p.dx:1-p.dx)+Math.sin(age*2.2+p.phase)*22;const y=h*(p.y-.17)+age*68+age*age*10;if(y>h+20)continue;c.save();c.globalAlpha=alpha*.85;c.translate(x,y);c.rotate(p.spin*age*.24+p.phase);const flip=Math.max(.12,Math.abs(Math.cos(age*4+p.phase)));c.scale(flip,1);c.fillStyle=p.color;c.fillRect(-p.len/2,-p.len*.23,p.len,p.len*.46);c.globalAlpha*=.7;c.fillStyle='#fff4c9';c.fillRect(-p.len/2,-p.len*.23,p.len,.8);c.restore();}
   raf=requestAnimationFrame(tick);
  };
  resize();raf=requestAnimationFrame(tick);window.addEventListener('resize',resize);document.addEventListener('visibilitychange',stop);media.addEventListener('change',stop);
  return()=>{stop();window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',stop);media.removeEventListener('change',stop);};
 },[active]);
 if(!active)return null;return <canvas ref={ref} className="pointer-events-none fixed inset-0 z-[5] w-full h-full" aria-hidden="true"/>;
}
