import type { PlayerProfile, RelicId } from '../types/game';
import { MYTHIC_RELICS, MAX_RELIC_LEVEL, getRelicLevel, getRelicUpgradeCost } from './bingoEngine';
import { merchantItem, ownedMerchantIds, ownsMerchantItem } from './forgeCatalog';
import { equipCosmetic, resolveCosmetics } from './cosmeticsModel';

export type ForgeAction =
  | {type:'buy';id:string;price:number}
  | {type:'upgrade';id:RelicId;level:number;price:number}
  | {type:'relic';id:RelicId;equipped:boolean;expected:RelicId[]}
  | {type:'cosmetic';id:string};
export type ForgeFailure = 'invalid'|'stale'|'funds'|'owned'|'max'|'minimum'|'storage';
export type ForgeResult = {ok:true;profile:PlayerProfile;message:string} | {ok:false;reason:ForgeFailure};
export type ForgeFeedback = {ok:boolean;message:string};
const failure = (reason:ForgeFailure):ForgeResult => ({ok:false,reason});
const ids = MYTHIC_RELICS.map(r=>r.id);
const int=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
const validId=(id:unknown):id is RelicId=>ids.some(x=>x===id);
export function relicLoadout(p:Pick<PlayerProfile,'equippedRelics'>):RelicId[] {
  return Array.isArray(p.equippedRelics)&&p.equippedRelics.length ? [...p.equippedRelics] : ['chalice','crown'];
}
function valid(p:PlayerProfile) {
  if(!p||typeof p.clientId!=='string'||!p.clientId||!int(p.coins))return false;
  if(p.forgeOwned!==undefined&&(!Array.isArray(p.forgeOwned)||!p.forgeOwned.every(x=>typeof x==='string')))return false;
  if(p.equippedRelics!==undefined&&(!Array.isArray(p.equippedRelics)||p.equippedRelics.some(x=>!validId(x))||p.equippedRelics.length>2||new Set(p.equippedRelics).size!==p.equippedRelics.length))return false;
  if(p.relicLevels!==undefined&&!record(p.relicLevels))return false;
  if(ids.some(id=>{const x=p.relicLevels?.[id];return x!==undefined&&(!int(x)||x<1||x>MAX_RELIC_LEVEL);}))return false;
  return p.cosmetics===undefined||record(p.cosmetics);
}
function inputs(p:PlayerProfile) {
  // Missing legacy fields and explicit default fields have identical semantics.
  return {clientId:p.clientId,coins:p.coins,owned:ownedMerchantIds(p).sort(),equipped:relicLoadout(p),levels:ids.map(id=>getRelicLevel(id,p.relicLevels)),cosmetics:['portrait','title','frame','banner'].map(k=>p.cosmetics?.[k as keyof NonNullable<PlayerProfile['cosmetics']>])};
}
export function applyForgeAction(p:PlayerProfile,action:ForgeAction):ForgeResult {
  if(!valid(p)||!action||typeof action!=='object')return failure('invalid');
  if(action.type==='buy'){
    const item=merchantItem(action.id);if(!item||action.price!==item.price)return failure('invalid');
    if(ownsMerchantItem(p,item.id))return failure('owned');
    if(p.coins<item.price)return failure('funds');
    return {ok:true,profile:{...p,coins:p.coins-item.price,forgeOwned:[...ownedMerchantIds(p),item.id]},message:`${item.name} adquirido. Ya está en tu inventario.`};
  }
  if(action.type==='upgrade'){
    const relic=MYTHIC_RELICS.find(r=>r.id===action.id);if(!relic)return failure('invalid');
    const level=getRelicLevel(relic.id,p.relicLevels),price=getRelicUpgradeCost(level);
    if(level!==action.level)return failure('stale');
    if(price===null)return failure('max');
    if(price!==action.price)return failure('stale');
    if(p.coins<price)return failure('funds');
    return {ok:true,profile:{...p,coins:p.coins-price,relicLevels:{...p.relicLevels,[relic.id]:level+1}},message:`${relic.name} forjada al nivel ${level+1}.`};
  }
  if(action.type==='relic'){
    if(!validId(action.id)||typeof action.equipped!=='boolean'||!Array.isArray(action.expected))return failure('invalid');
    const current=relicLoadout(p);if(!same(current,action.expected))return failure('stale');
    const selected=current.includes(action.id);if(selected===action.equipped)return failure('stale');
    if(!action.equipped&&current.length===1)return failure('minimum');
    const next=action.equipped?[...current,action.id].slice(-2):current.filter(id=>id!==action.id);
    return {ok:true,profile:{...p,equippedRelics:next},message:action.equipped?'Reliquia equipada.':'Reliquia retirada.'};
  }
  if(action.type==='cosmetic'){
    const item=merchantItem(action.id);if(!item||!ownsMerchantItem(p,item.id))return failure('invalid');
    if(resolveCosmetics(p)[item.kind]===item.id)return failure('stale');
    const next=equipCosmetic(p,item.kind,item.id);if(next===p)return failure('invalid');
    return {ok:true,profile:next,message:`${item.name} equipado.`};
  }
  return failure('invalid');
}
export function forgeFeedback(r:ForgeResult):ForgeFeedback {
  if(r.ok===true)return {ok:true,message:r.message};
  const messages:Record<ForgeFailure,string>={invalid:'Datos o precio no válidos. No se ha realizado el cambio.',stale:'Tu inventario o saldo ha cambiado. Revisa la operación; si sigue ocurriendo, recarga el juego.',funds:'Oro insuficiente.',owned:'Ya tienes este objeto. No se ha descontado oro.',max:'La reliquia ya está al máximo nivel.',minimum:'Debes mantener al menos una reliquia equipada.',storage:'No se pudo guardar. No se ha realizado el cambio.'};
  return {ok:false,message:messages[r.reason]};
}
export function performSavedForge(p:PlayerProfile,action:ForgeAction,storage:Pick<Storage,'getItem'|'setItem'>):ForgeResult {
  // No writes in React updaters. Only the affected fields change, and the gold
  // deduction and item/level grant are committed together in the same record.
  // This is a local single-session safeguard, not a server or multi-tab lock.
  const result=applyForgeAction(p,action);if(result.ok===false)return result;
  try {
    const raw=storage.getItem('bingo75_profile');if(raw===null)return failure('stale');
    const saved=JSON.parse(raw) as PlayerProfile;
    if(!record(saved)||!valid(saved))return failure('invalid');
    if(!same(inputs(p),inputs(saved))||storage.getItem('bingo75_profile')!==raw)return failure('stale');
    // Unknown save fields (including rewards, achievements and future cosmetics)
    // are kept. Merge only the transaction's exact fields.
    const next=result.profile;
    const patch:Partial<PlayerProfile>=action.type==='buy'?{coins:next.coins,forgeOwned:next.forgeOwned}:
      action.type==='upgrade'?{coins:next.coins,relicLevels:{...saved.relicLevels,[action.id]:next.relicLevels?.[action.id]}}:
      action.type==='relic'?{equippedRelics:next.equippedRelics}:{cosmetics:{...saved.cosmetics,...next.cosmetics}};
    storage.setItem('bingo75_profile',JSON.stringify({...saved,...patch}));
    return {...result,profile:{...p,...patch}};
  }catch{return failure('storage');}
}
