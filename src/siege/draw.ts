import {paintSprite,SpriteName} from './sprites';
import {Defense,defenses,laneY} from './defense';import {Catapult} from './catapult';
const gold='#ecc98a';
function text(c:CanvasRenderingContext2D,s:string,x:number,y:number,size=18,color=gold){c.fillStyle=color;c.font=`bold ${size}px Georgia`;c.textAlign='center';c.fillText(s,x,y)}
function round(c:CanvasRenderingContext2D,x:number,y:number,r:number,fill:string,stroke=gold){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.lineWidth=2;c.stroke()}
export function scenery(c:CanvasRenderingContext2D,img:HTMLImageElement|undefined){c.clearRect(0,0,960,540);if(img?.complete&&img.naturalWidth)c.drawImage(img,0,0,960,540);else{c.fillStyle='#283e32';c.fillRect(0,0,960,540)}c.fillStyle='#170f0b52';c.fillRect(0,0,960,540);const g=c.createLinearGradient(0,360,0,540);g.addColorStop(0,'#1c362000');g.addColorStop(1,'#130d0bb0');c.fillStyle=g;c.fillRect(0,0,960,540)}
export function drawDefense(c:CanvasRenderingContext2D,d:Defense,slot:number,img?:HTMLImageElement,atlas?:HTMLImageElement){scenery(c,img);for(let lane=0;lane<3;lane++){const y=laneY(lane);c.beginPath();c.moveTo(20,y);c.lineTo(870,y);c.strokeStyle='#9e835249';c.lineWidth=38;c.stroke();c.setLineDash([5,12]);c.strokeStyle='#e7c88877';c.lineWidth=2;c.stroke();c.setLineDash([]);text(c,['NORTE','CENTRO','SUR'][lane],78,y-34,13);if(d.commander===lane){c.globalAlpha=.6;round(c,817,y+19,24,'#1d4b68');c.globalAlpha=1;if(!paintSprite(c,atlas,'commander',817,y+29,82,98))text(c,'♛',817,y+9,28)}}
 for(let i=0;i<6;i++){
  const x=i%2?610:350,y=laneY(Math.floor(i/2))-43,t=d.towers[i];
  if(i===slot){c.globalAlpha=.12;round(c,x,y,t?defenses[t.kind].range+(t.upgrade==='range'?85:0):70,'#f9d484');c.globalAlpha=1}
  c.save();c.translate(x,y+24);c.scale(1,.32);round(c,0,0,t?32:38,t?'#09160ccc':'#192e26bb',i===slot?'#fff1c8':'#b09a6b');c.restore();
  if(!t)text(c,'+',x,y+8,28);else{
   const target=d.enemies.filter(e=>e.hp>0&&Math.hypot(e.x-x,laneY(e.lane)-y)<=defenses[t.kind].range+(t.upgrade==='range'?85:0)).sort((a,b)=>b.x-a.x)[0];
   const right=!!target&&target.x>x,name:SpriteName=t.kind==='archer'?'archerTower':t.kind==='mage'?'mageTower':'cannon';
   if(!paintSprite(c,atlas,name,x,y+30,t.kind==='cannon'?102:76,t.kind==='cannon'?74:112,t.kind==='cannon'&&right))text(c,defenses[t.kind].name,x,y,14);
   if(t.kind==='archer')paintSprite(c,atlas,'archer',x+6,y-33,37,43,right);
   if(d.bolts.some(b=>Math.abs(b.x-x)<1&&Math.abs(b.y-y)<1)){c.globalAlpha=.7;round(c,x+(right?25:-25),y-6,9,t.kind==='mage'?'#9ae6ff':'#ffce87');c.globalAlpha=1}
  }
  text(c,String(i+1)+(t?.upgrade?' ★':''),x,y+51,15);
 }
 for(const e of [...d.enemies].sort((a,b)=>a.lane-b.lane||a.x-b.x)){
  const y=laneY(e.lane),name:SpriteName=e.armor?(e.id%2===0?'ram':'armored'):e.speed>50?'scout':e.max>85?'captain':'soldier';
  c.save();c.fillStyle=e.slow>0?'#64bde066':'#0006';c.beginPath();c.ellipse(e.x,y+22,name==='ram'?30:16,6,0,0,7);c.fill();
  const bob=e.slow>0?0:Math.sin(d.time*7+e.id)*1.3;
  if(!paintSprite(c,atlas,name,e.x,y+23+bob,name==='ram'?92:74,name==='ram'?66:83)){round(c,e.x,y,15,e.armor?'#89939c':'#913e37')}
  c.fillStyle='#240f12';c.fillRect(e.x-20,y-68,40,5);c.fillStyle=e.slow>0?'#99e4ff':'#c4da8e';c.fillRect(e.x-20,y-68,40*Math.max(0,e.hp/e.max),5);c.restore();
 }
 for(const b of d.bolts){c.strokeStyle=b.color;c.lineWidth=4;c.beginPath();c.moveTo(b.x,b.y);c.lineTo(b.tx,b.ty);c.stroke();round(c,b.tx,b.ty,8,b.color)}
 if(atlas?.complete&&atlas.naturalWidth){
 for(let row=0;row<9;row++)for(let col=0;col<2;col++)paintSprite(c,atlas,d.hp<=4?'wallDamaged':'wall',891+col*40,120+row*40,47,47);
 paintSprite(c,atlas,'banner',915,100,49,80);
 }else{c.fillStyle='#7d7962';c.fillRect(874,90,86,345);c.strokeStyle='#c1b58d';c.strokeRect(874,90,86,345)}
 text(c,'FORTALEZA',913,460,12);text(c,String(d.hp)+'/12',913,480,18);}
export function drawCatapult(c:CanvasRenderingContext2D,s:Catapult,angle:number,power:number,img?:HTMLImageElement,atlas?:HTMLImageElement){scenery(c,img);c.fillStyle='#443d26';c.fillRect(0,500,960,40);c.fillStyle='#aa9366';c.fillRect(0,498,960,3);for(const b of s.blocks){
 if(b.crown){if(!paintSprite(c,atlas,'banner',b.x+b.w/2,b.y+b.h,b.w+14,b.h+12)){c.fillStyle='#234b78';c.fillRect(b.x,b.y,b.w,b.h);text(c,'♛',b.x+b.w/2,b.y+30,29)}}
 else if(b.wood){
  c.fillStyle='#684221';c.fillRect(b.x+2,b.y+3,b.w-4,b.h-3);
  if(b.w>b.h*2){const count=Math.ceil(b.w/(b.h*1.6));for(let i=0;i<count;i++)paintSprite(c,atlas,'beam',b.x+(i+.5)*b.w/count,b.y+b.h,b.w/count+2,b.h+2)}
  else paintSprite(c,atlas,'beam',b.x+b.w/2,b.y+b.h/2+Math.min(b.w,b.h*169/271)/2,b.h,b.w,false,-Math.PI/2);
 }else if(!paintSprite(c,atlas,b.hp<b.max*.6?'wallDamaged':'wall',b.x+b.w/2,b.y+b.h,b.w+2,b.h+2)){c.fillStyle='#aaa081';c.fillRect(b.x,b.y,b.w,b.h)}
 }
 const dust=rubbleFor(s);for(const r of dust)paintSprite(c,atlas,'rubble',r.x,501,r.size,r.size*.6);
 const shotAge=s.ball?.age??10;
 if(!paintSprite(c,atlas,shotAge<.32?'catapultReleased':'catapultLoaded',145,500,164,138)){
 c.strokeStyle='#ba8a4c';c.lineWidth=10;c.beginPath();c.moveTo(105,480);c.lineTo(150,428);c.lineTo(195,480);c.stroke();round(c,119,485,14,'#483426');round(c,181,485,14,'#483426')}
 if(!s.ball&&s.status==='play'){const a=angle*Math.PI/180,v=400+power*4.5;c.fillStyle='#ffe0a390';for(let t=.12;t<1.6;t+=.1){const x=150+Math.cos(a)*v*t,y=442-Math.sin(a)*v*t+215*t*t;if(y<0||y>500)break;c.beginPath();c.arc(x,y,3,0,7);c.fill()}}
 if(s.ball){const b=s.ball;if(!paintSprite(c,atlas,b.kind,b.x,b.y+12,b.kind==='fire'?39:26,b.kind==='fire'?39:26,false,b.kind==='stone'?b.age*5:0))round(c,b.x,b.y,11,{stone:'#bdb699',fire:'#ff9d48',bomb:'#403849'}[b.kind])}
 if(s.burst&&s.burst.life>0){c.globalAlpha=s.burst.life*2;c.strokeStyle='#ffd38b';c.lineWidth=5;c.beginPath();c.arc(s.burst.x,s.burst.y,(.5-s.burst.life)*180+12,0,7);c.stroke();c.globalAlpha=1}
 text(c,'DESTRUYE EL ESTANDARTE',750,42,18);text(c,'♛',750,76,27);}

const debris=new WeakMap<Catapult,{seen:Map<number,{x:number;size:number}>;rubble:{x:number;size:number}[]}>();
function rubbleFor(s:Catapult){let record=debris.get(s);if(!record){record={seen:new Map(),rubble:[]};debris.set(s,record)}const live=new Set(s.blocks.map(b=>b.id));for(const [id,old] of record.seen)if(!live.has(id)){record.rubble.push(old);record.seen.delete(id)}for(const b of s.blocks)record.seen.set(b.id,{x:b.x+b.w/2,size:Math.min(65,Math.max(b.w,35))});record.rubble=record.rubble.slice(-14);return record.rubble}
