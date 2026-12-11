import type { PlayerProfile } from '../types/game';
import { MERCHANT_ITEMS, ownsMerchantItem } from './forgeCatalog';
import { ACHIEVEMENT_TITLES, achievementMetric } from './achievementsModel';
import type { AchievementMetric } from './achievementsModel';

// Pure, cosmetic-only progression. Existing cumulative stats are the authority.
export type CosmeticKind = 'portrait' | 'title' | 'frame' | 'banner';
type Metric = AchievementMetric | 'streak';
export type CosmeticSelection = Record<CosmeticKind,string>;
export interface CosmeticItem {id:string;name:string;description:string;metric:Metric;goal:number;price?:number}
export const KINDS: CosmeticKind[] = ['portrait','title','frame','banner'];
export const KIND_LABELS: Record<CosmeticKind,string> = {portrait:'Campeones',title:'Títulos',frame:'Marcos',banner:'Estandartes'};
const item=(id:string,name:string,description:string,metric:Metric='wins',goal=0):CosmeticItem=>({id,name,description,metric,goal});
const merchantItems=(kind:'frame'|'banner'):CosmeticItem[]=>MERCHANT_ITEMS.filter(m=>m.kind===kind).map(m=>({id:m.id,name:m.name,description:m.description,metric:'wins',goal:1,price:m.price}));
export const COLLECTION: Record<CosmeticKind,readonly CosmeticItem[]> = {
 portrait:[item('crest','Blasón personal','Tu escudo elegido'),item('archer','Arquera del bosque','Viajera de los antiguos caminos'),item('smith','Maestro de la forja','El acero nace de la paciencia','wins',1),item('scout','Vigía del reino','Custodia las murallas','wins',3),item('scribe','Cronista arcano','Guardián de los números','perfects',20),item('captain','Capitana de la marea','Señora de los mares','campaign',2),item('sovereign','Soberano de la corona','Vencedor de los Cinco Señores','campaign',5)],
 title:[item('rank','Título de nobleza','Tu rango de victorias'),item('first','Primera victoria','El comienzo de una leyenda','wins',1),item('rune','Tejedor de runas','El arte del bingo','bingos',10),item('oracle','Mano del oráculo','Maestría de la precisión','perfects',50),item('iron','Voluntad de hierro','Una racha memorable','streak',5),item('conqueror','Conquistador de los cinco','El trono es tuyo','campaign',5),...ACHIEVEMENT_TITLES.map(t=>item(t.id,t.name,'Título de la senda de honor',t.metric,t.goal))],
 frame:[item('bronze','Bronce forjado','La orfebrería del reino'),item('silver','Plata de la guardia','Filigrana de acero','wins',3),item('verdant','Esmeralda arcana','Piedra de los antiguos','bingos',25),item('royal','Oro imperial','El sello de los grandes','wins',20),...merchantItems('frame')],
 banner:[item('linen','Lino del reino','Azul y oro antiguo'),item('forest','Bosque ancestral','Verde de los caminos','wins',1),item('crimson','Guardia carmesí','El rojo de la victoria','wins',7),item('astral','Noche astral','El firmamento de los señores','campaign',5),...merchantItems('banner')],
};
export const DEFAULT_COSMETICS: Readonly<CosmeticSelection> = {portrait:'crest',title:'rank',frame:'bronze',banner:'linen'};
const n=(x:unknown)=>typeof x==='number'&&Number.isFinite(x)?Math.max(0,Math.floor(x)):0;
export const metricLabel:Record<Metric,string>={arcane:"duelos arcanos",wins:'victorias',bingos:'bingos',perfects:'marcas perfectas',campaign:'señores vencidos',streak:'mejor racha',games:'batallas',treasures:'tesoros hallados'};
export function metricValue(p:PlayerProfile,m:Metric):number {
 return m==='streak'?Math.max(n(p.stats?.bestWinStreak),n(p.winStreak)):achievementMetric(p,m);
}
export function findCosmetic(kind:CosmeticKind,id:unknown){return COLLECTION[kind]?.find(x=>x.id===id);}
export function isUnlocked(p:PlayerProfile,kind:CosmeticKind,id:unknown){const v=findCosmetic(kind,id);return !!v&&(v.price===undefined?metricValue(p,v.metric)>=v.goal:ownsMerchantItem(p,v.id));}
export function progress(p:PlayerProfile,v:CosmeticItem){if(v.price!==undefined){const unlocked=ownsMerchantItem(p,v.id);return {value:unlocked?1:0,goal:1,pct:unlocked?100:0,unlocked};}const value=metricValue(p,v.metric);return {value:Math.min(value,v.goal),goal:v.goal,pct:v.goal===0?100:Math.min(100,Math.floor(100*value/v.goal)),unlocked:value>=v.goal};}
export function resolveCosmetics(p:PlayerProfile):CosmeticSelection {
 const source=p.cosmetics;const out={...DEFAULT_COSMETICS};
 if(!source||typeof source!=='object'||Array.isArray(source))return out;
 for(const kind of KINDS){const id=source[kind];if(typeof id==='string'&&isUnlocked(p,kind,id))out[kind]=id;}
 return out;
}
export function equipCosmetic(p:PlayerProfile,kind:CosmeticKind,id:string):PlayerProfile {
 if(!KINDS.includes(kind)||!isUnlocked(p,kind,id)||resolveCosmetics(p)[kind]===id)return p;
 const old=p.cosmetics&&typeof p.cosmetics==='object'&&!Array.isArray(p.cosmetics)?p.cosmetics:{};
 return {...p,cosmetics:{...old,[kind]:id}};
}
export function cosmeticTitle(p:PlayerProfile){const id=resolveCosmetics(p).title;return id==='rank'?null:findCosmetic('title',id)?.name||null;}
export function collectionCount(p:PlayerProfile){return KINDS.reduce((a,k)=>({unlocked:a.unlocked+COLLECTION[k].filter(v=>isUnlocked(p,k,v.id)).length,total:a.total+COLLECTION[k].length}),{unlocked:0,total:0});}
