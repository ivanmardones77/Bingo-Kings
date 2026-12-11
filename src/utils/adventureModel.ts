import type { CampaignBoss, PlayerProfile } from '../types/game';
import { CAMPAIGN_BOSSES } from './bingoEngine';

// The original five stages remain the only input to noble rank, campaign
// achievements and existing campaign cosmetics. Optional routes are separate.
export type AdventureStatus = 'cleared' | 'available' | 'locked';
export interface AdventureNode {
  id: string; kind: 'main' | 'side'; boss: CampaignBoss; area: string;
  lore: string; x: number; y: number; requiredStage: number; marker: string;
  minPerfects?: number; minBingos?: number;
}
const mainAreas = [
  {area:'Puente de Hierro',lore:'El camino del reino comienza en este antiguo puente. Cedric custodia la primera puerta.',x:15,y:71},
  {area:'Cumbre de Escarcha',lore:'En las montañas del norte, Lyra guarda el paso entre la nieve y las torres de piedra.',x:25,y:21},
  {area:'Bastión Carmesí',lore:'Las fortalezas rojas de Drako protegen el corazón del reino y su Espejo Arcano.',x:50,y:45},
  {area:'Ciudadela del Trueno',lore:'Los rayos iluminan el asedio de Aurelia. Cada orbe cuenta.',x:81,y:20},
  {area:'Capital de la Corona',lore:'Tras las puertas doradas aguarda el trono de Valerio, último de los Cinco Señores.',x:84,y:57},
] as const;
const MAIN: AdventureNode[] = CAMPAIGN_BOSSES.map((boss,i)=>({id:boss.id,kind:'main',boss,...mainAreas[i],requiredStage:i,marker:String(i+1)}));
const SIDE: AdventureNode[] = [
 {id:'valeria',kind:'side',area:'Bosque de los Juramentos',lore:'Lady Valeria propone un duelo de precisión bajo las antiguas copas.',x:13,y:43,requiredStage:1,marker:'A',minPerfects:3,
 boss:{stage:1,id:'valeria',name:'Lady Valeria',title:'Ruta A · Duelo de precisión',avatarId:'bolt',trophies:1420,league:'Oro',skillFactor:.72,arenaMode:'mirror',ruleLabel:'Vence y consigue al menos 3 marcas perfectas.',startManaBonus:5,attackFreqMult:1,goldMult:1,rewardCoins:180,rewardTrophies:15,rewardTokens:1}},
 {id:'morgath',kind:'side',area:'Observatorio Arcano',lore:'Morgath somete a prueba tu dominio de las runas en una torre de astrónomos.',x:55,y:17,requiredStage:2,marker:'B',minBingos:2,
 boss:{stage:2,id:'morgath',name:'Morgath Arcano',title:'Ruta B · Prueba de runas',avatarId:'star',trophies:1650,league:'Mithril',skillFactor:.8,arenaMode:'classic',ruleLabel:'Vence y canta al menos 2 bingos. Contraataques frecuentes.',startManaBonus:5,attackFreqMult:1.35,goldMult:1,rewardCoins:260,rewardTrophies:20,rewardTokens:1}},
 {id:'kaelen',kind:'side',area:'Puerto de las Mareas',lore:'Kaelen Filo te reta a una carrera de reflejos en los muelles del sur.',x:59,y:79,requiredStage:4,marker:'C',minPerfects:4,
 boss:{stage:4,id:'kaelen',name:'Kaelen Filo',title:'Ruta C · Carrera de reflejos',avatarId:'rocket',trophies:1190,league:'Acero',skillFactor:.78,arenaMode:'turbo',ruleLabel:'Vence y consigue al menos 4 marcas perfectas.',startManaBonus:10,attackFreqMult:1.15,goldMult:1,rewardCoins:340,rewardTrophies:25,rewardTokens:1}},
];
export const ADVENTURE_NODES: readonly AdventureNode[] = [...MAIN,...SIDE];
export const ADVENTURE_ROUTES: readonly [string,string][] = [
 ['boss_iron','boss_frost'],['boss_frost','boss_drako'],['boss_drako','boss_aurelia'],['boss_aurelia','boss_emperor'],
 ['boss_iron','valeria'],['boss_frost','morgath'],['boss_aurelia','kaelen'],
];
const count=(n:unknown)=>typeof n==='number'&&Number.isFinite(n)?Math.max(0,Math.floor(n)):0;
export const campaignProgress=(profile:PlayerProfile)=>Math.min(MAIN.length,count(profile.campaignStage));
export function adventureNode(id:unknown){return ADVENTURE_NODES.find(n=>n.id===id);}
function validSideLedger(profile:PlayerProfile){return profile.adventureCleared===undefined || (Array.isArray(profile.adventureCleared)&&profile.adventureCleared.every(v=>typeof v==='string'));}
export function adventureStatus(profile:PlayerProfile,node:AdventureNode):AdventureStatus {
  const stage=campaignProgress(profile);
  if(node.kind==='main'&&stage>=node.boss.stage)return 'cleared';
  if(stage<node.requiredStage)return 'locked';
  if(node.kind==='side'&&!validSideLedger(profile))return 'locked';
  if(node.kind==='side'&&profile.adventureCleared?.includes(node.id))return 'cleared';
  return 'available';
}
export function canChallenge(profile:PlayerProfile,id:unknown){const node=adventureNode(id);return !!node&&adventureStatus(profile,node)!=='locked';}
export function adventureSummary(profile:PlayerProfile){const main=campaignProgress(profile),side=SIDE.filter(n=>adventureStatus(profile,n)==='cleared').length;return {main,side,total:main+side,max:ADVENTURE_NODES.length};}
export function nextAdventureNode(profile:PlayerProfile){return MAIN.find(n=>adventureStatus(profile,n)==='available')||SIDE.find(n=>adventureStatus(profile,n)==='available')||MAIN[MAIN.length-1];}
export function objectiveText(node:AdventureNode){return node.minPerfects?`Gana y consigue ${node.minPerfects} marcas perfectas en la misma partida.`:node.minBingos?`Gana y canta ${node.minBingos} bingos en la misma partida.`:'Gana el duelo para conquistar este territorio.';}
export interface AdventureOutcome {won:boolean;wasPvp:boolean;perfects:number;bingos:number}
export interface Conquest {firstClear:boolean;gold:number;trophies:number;tokens:number;xp:number;progress:Partial<Pick<PlayerProfile,'campaignStage'|'adventureCleared'>>;message?:string}
// Pure and deterministic: both grant and completion are calculated from the
// same current profile. No gold or tokens are issued independently of progress.
export function resolveConquest(profile:PlayerProfile,id:unknown,outcome:AdventureOutcome):Conquest {
  const none:Conquest={firstClear:false,gold:0,trophies:0,tokens:0,xp:0,progress:{}};
  const node=adventureNode(id);
  if(!node||outcome.wasPvp)return none;
  const status=adventureStatus(profile,node);
  if(status==='locked')return {...none,message:'Territorio bloqueado. Sin premio de conquista.'};
  if(status==='cleared')return {...none,message:'Revancha: territorio ya conquistado. Solo botín de partida.'};
  if(!outcome.won)return {...none,message:'Conquista pendiente: necesitas ganar el duelo.'};
  if(node.minPerfects&&count(outcome.perfects)<node.minPerfects)return {...none,message:`Victoria, pero faltó precisión: ${count(outcome.perfects)}/${node.minPerfects} marcas perfectas.`};
  if(node.minBingos&&count(outcome.bingos)<node.minBingos)return {...none,message:`Victoria, pero faltaron bingos: ${count(outcome.bingos)}/${node.minBingos}.`};
  const progress=node.kind==='main'?{campaignStage:node.boss.stage}:{adventureCleared:[...new Set([...(profile.adventureCleared||[]),node.id])]};
  return {firstClear:true,gold:node.boss.rewardCoins,trophies:node.boss.rewardTrophies,tokens:node.boss.rewardTokens,xp:80,progress,message:`${node.area} conquistado · Premio único incluido en el botín.`};
}
