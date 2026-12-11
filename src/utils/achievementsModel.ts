import type { PlayerProfile } from '../types/game';

// Permanent career milestones: no mutable claims, timers or currency grants.
export type AchievementMetric = 'games' | 'wins' | 'perfects' | 'bingos' | 'treasures' | 'campaign' | 'arcane';
export type AchievementFilter = 'all' | 'pending' | 'earned';
export interface Achievement { id:string; metric:AchievementMetric; tier:number; goal:number; name:string; reward?:{id:string;name:string} }
export const TRACKS: ReadonlyArray<{id:AchievementMetric;name:string;unit:string;description:string}> = [
 {id:'arcane',name:'Mesa arcana',unit:'duelos ganados',description:'Vence a Morgath en Blackjack.'},
 {id:'games',name:'Veteranía',unit:'batallas',description:'Cada batalla forja tu historia.'},
 {id:'wins',name:'Gloria',unit:'victorias',description:'Conquista la arena.'},
 {id:'perfects',name:'Precisión',unit:'marcas perfectas',description:'Domina el instante exacto.'},
 {id:'bingos',name:'Runas',unit:'bingos',description:'Completa combinaciones y canta bingo.'},
 {id:'treasures',name:'Tesoros',unit:'tesoros hallados',description:'Recupera los tesoros del cartón.'},
 {id:'campaign',name:'Conquista',unit:'señores vencidos',description:'Avanza en la campaña de los Cinco Señores.'},
];
const track=(metric:AchievementMetric, rows: Array<[number,string,{id:string;name:string}?]>):Achievement[] => rows.map(([goal,name,reward],i)=>({id:`${metric}-${goal}`,metric,tier:i+1,goal,name,reward}));
export const ACHIEVEMENTS: readonly Achievement[] = [
 ...track('arcane',[[1,'Aprendiz de Morgath'],[3,'Lector de runas'],[10,'Maestro del veintiuno'],[25,'Soberano arcano']]),
 ...track('games',[[1,'La primera página'],[10,'Diez batallas'],[50,'Veterano de las arenas',{id:'career-veteran',name:'Veterano de las arenas'}],[100,'Cien jornadas']]),
 ...track('wins',[[1,'Primera gloria'],[5,'Acero victorioso'],[20,'Corona conquistada'],[50,'Leyenda del reino',{id:'career-legend',name:'Leyenda del reino'}]]),
 ...track('perfects',[[20,'El pulso despierta'],[100,'Centinela del instante'],[250,'Ojo infalible'],[500,'Pulso de cristal',{id:'career-crystal',name:'Pulso de cristal'}]]),
 ...track('bingos',[[5,'Tejedor aprendiz'],[25,'Círculo de runas'],[100,'Cien invocaciones'],[250,'Maestro del tablero',{id:'career-tablemaster',name:'Maestro del tablero'}]]),
 ...track('treasures',[[1,'Primer hallazgo'],[10,'Cofre del aventurero'],[25,'Tesoro de la corona'],[50,'Buscador de reliquias',{id:'career-relic-hunter',name:'Buscador de reliquias'}]]),
 ...track('campaign',[[1,'Cae el primer señor'],[2,'Dos estandartes'],[3,'El reino se inclina'],[5,'Los Cinco Señores']]),
];
export const ACHIEVEMENT_TITLES=ACHIEVEMENTS.flatMap(a=>a.reward?[{...a.reward,metric:a.metric,goal:a.goal}]:[]);
export const safeCount=(n:unknown):number=>typeof n==='number'&&Number.isFinite(n)?Math.max(0,Math.floor(n)):0;
export function achievementMetric(p:PlayerProfile, metric:AchievementMetric):number {
 switch(metric){
  case 'arcane':return safeCount(p.blackjack?.duelsWon);
  case 'games':return safeCount(p.gamesPlayed);
  case 'wins':return safeCount(p.wins);
  case 'perfects':return safeCount(p.stats?.totalPerfects);
  case 'bingos':return safeCount(p.stats?.totalBingos);
  case 'treasures':return safeCount(p.stats?.totalTreasures);
  case 'campaign':return Math.min(5,safeCount(p.campaignStage));
 }
}
export function milestone(p:PlayerProfile,a:Achievement){
 const value=achievementMetric(p,a.metric),earned=value>=a.goal;
 return {value,progress:Math.min(value,a.goal),remaining:Math.max(0,a.goal-value),earned,pct:Math.min(100,Math.floor(100*value/a.goal))};
}
export function achievementSummary(p:PlayerProfile){
 const earned=ACHIEVEMENTS.filter(a=>milestone(p,a).earned).length;
 return {earned,total:ACHIEVEMENTS.length,pct:Math.floor(earned*100/ACHIEVEMENTS.length)};
}
export function trackSummary(p:PlayerProfile,metric:AchievementMetric){
 const all=ACHIEVEMENTS.filter(a=>a.metric===metric),earned=all.filter(a=>milestone(p,a).earned).length;
 return {earned,total:all.length,next:all.find(a=>!milestone(p,a).earned)||null};
}
export function nextObjectives(p:PlayerProfile,limit=3){
 // Only the next milestone on each path is suggested. Never suggest all tiers at once.
 const next=TRACKS.flatMap(t=>{const a=trackSummary(p,t.id).next;return a?[a]:[];});
 return next.sort((a,b)=>milestone(p,b).pct-milestone(p,a).pct).slice(0,Math.max(0,limit));
}
export function visibleAchievements(p:PlayerProfile,filter:AchievementFilter,metric:'all'|AchievementMetric='all'){
 return ACHIEVEMENTS.filter(a=>(metric==='all'||metric===a.metric)&&(filter==='all'||(filter==='earned')===milestone(p,a).earned));
}
