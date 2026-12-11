// Royal Worlds 17. Presentation only: no game rules, timers, scores or saves.
export type WorldId = 'boss_iron'|'boss_frost'|'boss_drako'|'boss_aurelia'|'boss_emperor'|'valeria'|'morgath'|'kaelen';
export type WorldWeather = 'mist'|'snow'|'embers'|'rain'|'dust'|'leaves'|'stars'|'spray';
export type WorldArena = 'classic'|'mirror'|'turbo';
export interface WorldMusic {notes:readonly number[];tension:readonly number[];bass:readonly [number,number];tempo:number;voice:'sine'|'triangle'}
export interface World {id:WorldId;area:string;climate:string;weather:WorldWeather;fallback:WorldArena;candidate:boolean;seed:number;music:WorldMusic}
const frequencies=(midi:number[])=>midi.map(n=>440*Math.pow(2,(n-69)/12));
function music(notes:number[],tense:number[],root:number,fifth:number,tempo:number,voice:'sine'|'triangle'):WorldMusic {
  return {notes:frequencies(notes),tension:frequencies(tense),bass:[frequencies([root])[0],frequencies([fifth])[0]],tempo,voice};
}
export const WORLDS:Readonly<Record<WorldId,World>>={
 boss_iron:{id:'boss_iron',area:'Puente de Hierro',climate:'Bruma del río',weather:'mist',fallback:'classic',candidate:true,seed:117,music:music([62,65,69,67,65,62,60,62],[62,69,72,74,72,69,65,67],50,45,1.08,'triangle')},
 boss_frost:{id:'boss_frost',area:'Cumbre de Escarcha',climate:'Nevada ligera',weather:'snow',fallback:'classic',candidate:true,seed:239,music:music([64,67,71,74,71,67,66,64],[64,71,76,74,72,71,67,66],52,47,1.15,'sine')},
 boss_drako:{id:'boss_drako',area:'Bastión Carmesí',climate:'Brasas del bastión',weather:'embers',fallback:'mirror',candidate:true,seed:351,music:music([60,63,67,68,67,63,58,60],[60,67,68,72,70,68,63,67],48,43,.98,'triangle')},
 boss_aurelia:{id:'boss_aurelia',area:'Ciudadela del Trueno',climate:'Lluvia de tormenta',weather:'rain',fallback:'turbo',candidate:true,seed:473,music:music([65,68,72,70,68,65,63,65],[65,72,75,77,75,73,68,72],53,48,.84,'triangle')},
 boss_emperor:{id:'boss_emperor',area:'Capital de la Corona',climate:'Polvo dorado',weather:'dust',fallback:'classic',candidate:false,seed:587,music:music([60,64,67,72,71,67,64,60],[60,67,72,76,74,72,67,64],48,43,1.06,'triangle')},
 valeria:{id:'valeria',area:'Bosque de los Juramentos',climate:'Hojas al viento',weather:'leaves',fallback:'mirror',candidate:false,seed:613,music:music([67,69,71,74,72,71,69,67],[67,74,76,79,76,74,71,69],55,50,1.02,'triangle')},
 morgath:{id:'morgath',area:'Observatorio Arcano',climate:'Motitas astrales',weather:'stars',fallback:'classic',candidate:false,seed:727,music:music([61,64,68,71,68,64,66,61],[61,68,71,73,76,71,68,64],49,44,1.18,'sine')},
 kaelen:{id:'kaelen',area:'Puerto de las Mareas',climate:'Salitre y rocío',weather:'spray',fallback:'turbo',candidate:false,seed:839,music:music([62,66,69,71,69,66,64,62],[62,69,74,76,74,71,66,69],50,45,.91,'triangle')},
};
export function worldForId(id:unknown):World|undefined {return typeof id==='string'&&Object.prototype.hasOwnProperty.call(WORLDS,id)?WORLDS[id as WorldId]:undefined;}
export function worldForEncounter(id:unknown,phase:string,pvp:boolean):World|undefined {return !pvp&&(phase==='MATCHMAKING'||phase==='PLAYING'||phase==='ROUND_OVER')?worldForId(id):undefined;}
export interface WorldOptions {paintings:boolean;motion:boolean}
export const WORLD_OPTIONS_KEY='bingo_kings_worlds17';
export function normalizeWorldOptions(value:unknown):WorldOptions {
  const v=value&&typeof value==='object'&&!Array.isArray(value)?value as Partial<WorldOptions>:{};
  return {paintings:v.paintings===true,motion:v.motion!==false};
}
export function readWorldOptions(storage?:Pick<Storage,'getItem'>):WorldOptions {try{return normalizeWorldOptions(JSON.parse((storage??localStorage).getItem(WORLD_OPTIONS_KEY)||'null'));}catch{return normalizeWorldOptions(null);}}
export function writeWorldOptions(value:WorldOptions,storage?:Pick<Storage,'setItem'>):boolean {try{(storage??localStorage).setItem(WORLD_OPTIONS_KEY,JSON.stringify(normalizeWorldOptions(value)));return true;}catch{return false;}}
export interface AmbientParticle {x:number;y:number;size:number;duration:number;delay:number;drift:number;alpha:number;angle:number}
export const MAX_PARTICLES=28;
// One fixed seeded population per scene. CSS moves it; React never ticks it.
export function ambientParticles(world:World):AmbientParticle[] {
 let seed=world.seed>>>0;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const count=world.weather==='rain'?28:world.weather==='mist'?8:world.weather==='snow'?24:world.weather==='leaves'?16:20;
 const base=world.weather==='rain'?1.5:world.weather==='mist'?22:world.weather==='leaves'?13:world.weather==='snow'?11:9;
 return Array.from({length:Math.min(count,MAX_PARTICLES)},()=>{const x=rand()*100,y=rand()*100,size=2+rand()*5,duration=base*(.75+rand()*.65),delay=-rand()*duration,drift=(rand()-.5)*95,alpha=.16+rand()*.42,angle=rand()*180;return {x,y,size,duration,delay,drift,alpha,angle};});
}
