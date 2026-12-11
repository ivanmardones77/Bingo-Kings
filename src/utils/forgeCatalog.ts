import type { PlayerProfile } from '../types/game';

// Fixed-price, cosmetic-only goods. IDs never overlap achievement cosmetics.
export type MerchantKind = 'frame' | 'banner';
export interface MerchantItem { id: string; kind: MerchantKind; name: string; description: string; price: number }
export const MERCHANT_ITEMS: readonly MerchantItem[] = [
  {id:'merchant_copper',kind:'frame',name:'Cobre de la fragua',description:'Cobre repujado, pátina y remaches de taller.',price:300},
  {id:'merchant_moon',kind:'frame',name:'Plata lunar',description:'Filigrana clara y esmalte azul de medianoche.',price:650},
  {id:'merchant_obsidian',kind:'frame',name:'Obsidiana real',description:'Piedra volcánica y pequeñas incrustaciones de oro.',price:950},
  {id:'merchant_harbor',kind:'banner',name:'Puerto de los mares',description:'Lino azul marino con bordados de bronce.',price:400},
  {id:'merchant_sun',kind:'banner',name:'Sol de las tierras altas',description:'Tejido ocre y oro envejecido.',price:750},
  {id:'merchant_thistle',kind:'banner',name:'Cardo de invierno',description:'Púrpura profundo con hilo de plata.',price:1100},
];
export function merchantItem(id: unknown) { return MERCHANT_ITEMS.find(x=>x.id===id); }
export function ownedMerchantIds(profile: Pick<PlayerProfile,'forgeOwned'>): string[] {
  return Array.isArray(profile.forgeOwned) ? [...new Set(profile.forgeOwned.filter((x):x is string=>typeof x==='string'))] : [];
}
export function ownsMerchantItem(profile: Pick<PlayerProfile,'forgeOwned'>, id: unknown) {
  return typeof id==='string' && !!merchantItem(id) && ownedMerchantIds(profile).includes(id);
}
