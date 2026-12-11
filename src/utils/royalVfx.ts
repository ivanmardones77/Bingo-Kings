import type { ParticleBurstEvent } from '../types/game';

// Presentation only: all positions and effect kinds originate in game events.
export type Kind = ParticleBurstEvent['type'];
const TAU = Math.PI * 2;
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = (v: number) => 1 - Math.pow(1 - clamp(v), 3);
const fade = (t: number, start = .56) => 1 - clamp((t - start) / (1 - start));
const ramp = (t: number, end = .12) => clamp(t / end);
export const EFFECTS: Record<Kind, {ms:number; radius:number; count:number; main:string; light:string}> = {
  daub:      {ms:360, radius:35, count:7, main:'#ceaa67', light:'#fff1c8'},
  perfect:   {ms:650, radius:56, count:15, main:'#e9ae42', light:'#fff6cf'},
  skill:     {ms:620, radius:62, count:14, main:'#58cfa4', light:'#e6ffcb'},
  cursed:    {ms:760, radius:68, count:17, main:'#de3b62', light:'#ffceb4'},
  bingo:     {ms:1260,radius:176,count:46, main:'#e2a947', light:'#fff3c8'},
  wild:      {ms:810, radius:91, count:18, main:'#dcac4f', light:'#fff0af'},
  scan:      {ms:850, radius:104,count:13, main:'#4bbcd5', light:'#e3fbff'},
  magnet:    {ms:940, radius:102,count:24, main:'#a47be0', light:'#f3dcff'},
  double:    {ms:890, radius:105,count:20, main:'#66d9a3', light:'#ffffbb'},
  freeze:    {ms:960, radius:112,count:23, main:'#6ecbea', light:'#e9ffff'},
  ink:       {ms:1000,radius:104,count:22, main:'#4b2c82', light:'#bfa2ff'},
  shield:    {ms:980, radius:111,count:18, main:'#54c8c0', light:'#fff1b1'},
  overdrive: {ms:920, radius:120,count:27, main:'#e36c31', light:'#ffe9a2'},
};
export const MAX_ACTIVE = 12;
export const MAX_PARTICLES = 192;
export interface Seed {a:number; d:number; s:number; l:number; spin:number; phase:number}
export interface Burst {id:number;kind:Kind;x:number;y:number;start:number;seeds:Seed[];}
export function seeded(seed:number) {let x=seed>>>0;return()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};}
export function createBurst(e:ParticleBurstEvent, start:number): Burst | null {
  if (!Number.isSafeInteger(e.id) || !Number.isFinite(e.x) || !Number.isFinite(e.y) || !Number.isFinite(start) || !Object.prototype.hasOwnProperty.call(EFFECTS,e.type)) return null;
  const rnd=seeded(e.id ^ 0x7f4a7c15);const spec=EFFECTS[e.type];
  return {id:e.id,kind:e.type,x:e.x,y:e.y,start,seeds:Array.from({length:spec.count},(_,i)=>({a:TAU*(i+rnd()*.8)/spec.count,d:.48+rnd()*.52,s:1.2+rnd()*3,l:.55+rnd()*.45,spin:(rnd()-.5)*3,phase:rnd()*TAU}))};
}
export class RoyalVfxQueue {
  private lastId=-1;
  private active:Burst[]=[];
  ingest(events:readonly ParticleBurstEvent[], now:number, enabled=true) {
    // App assigns ascending IDs; process a retained history only once.
    for (const e of [...events].sort((a,b)=>a.id-b.id)) {
      if(!Number.isSafeInteger(e.id)||e.id<=this.lastId)continue;
      this.lastId=e.id;
      if(!enabled)continue;
      const b=createBurst(e,now);if(b)this.active.push(b);
    }
    this.trim(now);
  }
  private trim(now:number) {
    this.active=this.active.filter(b=>now-b.start<EFFECTS[b.kind].ms);
    while(this.active.length>MAX_ACTIVE || this.active.reduce((n,b)=>n+b.seeds.length,0)>MAX_PARTICLES) {
      // Keep high-priority BINGO and spell cues preferentially over daubs.
      let i=this.active.findIndex(b=>b.kind==='daub');if(i<0)i=this.active.findIndex(b=>b.kind==='perfect'||b.kind==='skill');if(i<0)i=0;this.active.splice(i,1);
    }
  }
  sample(now:number){this.trim(now);return this.active.map(b=>({b,t:clamp((now-b.start)/EFFECTS[b.kind].ms)}));}
  clear(){this.active=[];}
  get size(){return this.active.length;}
}

function ring(c:CanvasRenderingContext2D,r:number,width:number,color:string,alpha:number,dash:number[]=[],angle=0){if(r<=0||alpha<=0)return;c.save();c.rotate(angle);c.globalAlpha=clamp(alpha);c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.beginPath();c.arc(0,0,r,0,TAU);if(r>35&&width>=1.2){c.globalAlpha=clamp(alpha)*.12;c.lineWidth=width+7;c.stroke();c.globalAlpha=clamp(alpha);c.lineWidth=width;}c.stroke();c.restore();}
function path(c:CanvasRenderingContext2D,points:number[][],color:string,width:number,alpha:number,close=false){c.save();c.globalAlpha=clamp(alpha);c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(close)c.closePath();if(width>=1.8&&alpha>.4){c.globalAlpha=clamp(alpha)*.14;c.lineWidth=width+6;c.stroke();c.globalAlpha=clamp(alpha);c.lineWidth=width;}c.stroke();c.restore();}
function polygon(n:number,r:number,angle=0){return Array.from({length:n},(_,i)=>[Math.cos(angle+i*TAU/n)*r,Math.sin(angle+i*TAU/n)*r]);}
function glow(c:CanvasRenderingContext2D,r:number,color:string,alpha:number){if(r<=0||alpha<=0)return;c.save();c.globalAlpha=clamp(alpha);let g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,color);g.addColorStop(.28,color+'88');g.addColorStop(1,color+'00');c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore();}
function star(c:CanvasRenderingContext2D,r:number,color:string,alpha:number){c.save();c.fillStyle=color;c.globalAlpha=clamp(alpha);c.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,d=i%2?r*.19:r;i?c.lineTo(Math.cos(a)*d,Math.sin(a)*d):c.moveTo(Math.cos(a)*d,Math.sin(a)*d);}c.closePath();c.fill();c.restore();}
function glyph(c:CanvasRenderingContext2D,k:number,r:number,color:string,alpha:number){const options=[[[0,-1],[0,1],[.6,.4]],[[0,-1],[0,1],[-.65,-.4],[0,-1],[.65,-.4]],[[0,-1],[0,1],[.6,-.2],[0,-.55]],[[0,-1],[0,1],[-.7,0],[.7,0]],[[0,-1],[.6,0],[0,1],[-.6,0],[0,-1]],[[0,-1],[0,1],[-.7,.3],[0,-.2],[.7,.3]]];path(c,options[k%options.length].map(([x,y])=>[x*r,y*r]),color,1.15,alpha);}
function seal(c:CanvasRenderingContext2D,r:number,t:number,main:string,light:string,alpha:number,n=12){ring(c,r,2.4,main,alpha*.65);ring(c,r*.94,.8,light,alpha*.8);ring(c,r*.8,1,main,alpha*.52,[3,5],t*.65);for(let i=0;i<n;i++){c.save();const a=TAU*i/n-t*.18;c.rotate(a);c.translate(0,-r*.87);glyph(c,i,3.8,light,alpha*.8);c.restore();}}
function arc(c:CanvasRenderingContext2D,r:number,a:number,length:number,color:string,width:number,alpha:number){c.save();c.globalAlpha=clamp(alpha);c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.beginPath();c.arc(0,0,r,a,a+length);c.stroke();c.restore();}
function particles(c:CanvasRenderingContext2D,b:Burst,t:number,r:number){const {main,light}=EFFECTS[b.kind];for(let i=0;i<b.seeds.length;i++){const p=b.seeds[i];let life=clamp(t/p.l),a=fade(life,.25)*ramp(t,.07);if(a<=0)continue;let angle=p.a;let dist=r*p.d*ease(t);if(b.kind==='magnet'){dist=r*p.d*(1-ease(t));angle+=t*3.1;}else if(b.kind==='ink'){dist=r*p.d*ease(t)*.85;}else if(b.kind==='bingo'){dist=r*p.d*ease(t)*1.25;angle+=p.spin*.12*t;}let x=Math.cos(angle)*dist,y=Math.sin(angle)*dist+(b.kind==='freeze'?t*t*10:b.kind==='bingo'?t*t*30:t*t*7);c.save();c.translate(x,y);c.rotate(p.phase+p.spin*t);c.globalAlpha=a;const color=i%4===0?light:main;if(b.kind==='ink'){c.globalCompositeOperation='source-over';c.fillStyle=i%3===0?'#ab7dda':'#21102e';c.beginPath();c.ellipse(0,0,p.s*1.7*(1-t*.5),p.s*(1-t*.5),0,0,TAU);c.fill();}else if(b.kind==='freeze'){c.fillStyle=color;c.beginPath();c.moveTo(0,-p.s*2.7);c.lineTo(p.s*.65,0);c.lineTo(0,p.s*2);c.lineTo(-p.s*.65,0);c.closePath();c.fill();}else if(b.kind==='bingo'&&i%3===0){c.fillStyle=color;c.fillRect(-p.s,-p.s*.6,p.s*2,p.s*1.2*Math.max(.2,Math.abs(Math.cos(t*9+p.phase))));}else if(i%5===0&&b.kind!=='daub'){glyph(c,i,p.s*1.1,color,a*.8);}else{c.strokeStyle=color;c.lineWidth=Math.max(.65,p.s*.48);c.lineCap='round';c.beginPath();c.moveTo(0,0);c.lineTo(-p.s*(1.4+3*t),0);c.stroke();star(c,p.s*.7,light,a);}c.restore();}}

export type FxTextures = Partial<Record<Kind,CanvasImageSource>>;
export function drawBurst(c:CanvasRenderingContext2D,b:Burst,t:number,scale=1,textures?:FxTextures){
  if(!Number.isFinite(t)||t<0||t>=1)return;
  const {main,light,radius}=EFFECTS[b.kind],r=radius,opacity=ramp(t,.09)*fade(t,.58),p=ease(t);c.save();c.translate(b.x,b.y);c.scale(scale,scale);c.globalCompositeOperation='lighter';
  // Reuse the approved transparent textures as soft material, not opaque overlays.
  const tex=textures?.[b.kind];
  if(tex){c.save();c.globalCompositeOperation=b.kind==='ink'?'source-over':'lighter';c.globalAlpha=opacity*(b.kind==='ink'?.24:b.kind==='daub'?.12:.29);const size=r*(1.12+.72*p);c.rotate(b.kind==='magnet'?t*2:(t-.4)*.24);c.drawImage(tex,-size/2,-size/2,size,size);c.restore();}
  switch(b.kind){
  case 'daub': case 'perfect': case 'skill': case 'cursed': {
    const k=b.kind==='perfect'?1.2:1;glow(c,r*.66,main,opacity*.12);ring(c,r*(.24+.76*p),1.4*k,main,opacity*.64);if(b.kind!=='daub'){seal(c,r*(.38+.58*p),t,main,light,opacity*.65,8);star(c,11*(1-p)+3,light,opacity*.7);}break;}
  case 'wild': {glow(c,r*.76,main,opacity*.16);seal(c,r*(.52+.46*p),t,main,light,opacity,12);path(c,polygon(4,r*.58,Math.PI/4+t*.12),light,1.5,opacity*.8,true);star(c,24*(1-.5*p),light,opacity*.85);break;}
  case 'scan': {seal(c,r*(.65+.35*p),t,main,light,opacity*.65,10);const q=r*(.15+.85*p);ring(c,q,8,main,opacity*.13);ring(c,q,2,light,opacity*.95);arc(c,r*.78,-Math.PI/2+TAU*t,1.4,light,3,opacity);path(c,[[-r*.67,0],[r*.67,0]],main,1,opacity*.3);break;}
  case 'magnet': {seal(c,r*.94,t,main,light,opacity*.63,10);for(let i=0;i<3;i++){arc(c,r*(.85-.24*p),TAU*i/3+t*4,1.15,main,5,opacity*.2);arc(c,r*(.85-.24*p),TAU*i/3+t*4,1.15,light,1.8,opacity);}glow(c,r*.34,main,opacity*.22);star(c,8+p*12,light,opacity*.9);break;}
  case 'double': {const dx=16+25*p;for(const x of [-dx,dx]){c.save();c.translate(x,0);seal(c,r*.55,t,main,light,opacity*.85,8);c.restore();}path(c,[[-18,-20],[18,20]],light,3.5,opacity);path(c,[[-18,20],[18,-20]],light,3.5,opacity);break;}
  case 'freeze': {glow(c,r,main,opacity*.09);ring(c,r*(.3+.7*p),1.5,light,opacity*.7);for(let i=0;i<6;i++){c.save();c.rotate(i*TAU/6);const len=r*(.34+.5*p);path(c,[[0,-8],[0,-len]],light,2,opacity);for(const q of [.5,.77]){const y=-len*q;path(c,[[-len*.15,y+len*.12],[0,y],[len*.15,y+len*.12]],main,1.8,opacity*.9);}c.restore();}break;}
  case 'ink': {c.globalCompositeOperation='source-over';c.save();c.globalAlpha=opacity*.60;const g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,'#1a0b27');g.addColorStop(.55,'#392051aa');g.addColorStop(1,'#39205100');c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore();for(let i=0;i<7;i++){let a=i*TAU/7+.25;c.save();c.rotate(a);path(c,[[0,-9],[r*.08,-r*.38*p],[-r*.12,-r*.65*p],[r*.05,-r*.86*p]],'#362045',5,opacity*.65);c.restore();}c.globalCompositeOperation='lighter';ring(c,r*.85*p,1,main,opacity*.7,[4,11]);break;}
  case 'shield': {const size=r*(.56+.36*p);const pts=[[-.62,-.52],[0,-.72],[.62,-.52],[.55,.18],[.29,.52],[0,.74],[-.29,.52],[-.55,.18]].map(([x,y])=>[x*size,y*size]);seal(c,r*.93,t,main,light,opacity*.65,12);path(c,pts,main,7,opacity*.18,true);path(c,pts,light,2.4,opacity*.95,true);path(c,[[0,-size*.42],[0,size*.38]],light,2,opacity*.7);path(c,[[-size*.25,-size*.1],[size*.25,-size*.1]],light,2,opacity*.7);break;}
  case 'overdrive': {glow(c,r*.75,main,opacity*.13);ring(c,r*p,6,main,opacity*.24);ring(c,r*p,1.8,light,opacity*.8);for(let i=0;i<8;i++){c.save();c.rotate(TAU*i/8);path(c,[[0,-r*.15*p],[r*.055,-r*.52*p],[-r*.025,-r*.64*p],[0,-r*.94*p]],light,2.3,opacity*.8);c.restore();}star(c,16*(1-.5*p),light,opacity);break;}
  case 'bingo': {glow(c,r,main,opacity*.13);seal(c,r*(.43+.55*p),t,main,light,opacity*.82,16);seal(c,r*.64,t,main,light,opacity*.55,8);ring(c,r*p,3,light,opacity*.72);for(let i=0;i<8;i++){const a=i*TAU/8;c.save();c.rotate(a);path(c,[[0,-r*.45*p],[0,-r*.82*p]],light,1.6,opacity*.7);c.translate(0,-r*.88*p);star(c,6,light,opacity*.8);c.restore();}break;}
  }
  particles(c,b,t,r);c.restore();
}
export function canvasScale(w:number,h:number,dpr:number){return Math.max(.5,Math.min(1.5,Number.isFinite(dpr)?Math.max(1,dpr):1,Math.sqrt(3000000/Math.max(1,w*h))));}
