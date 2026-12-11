import { useState } from 'react';
import { RoyalEmblem } from './RoyalEmblem';
import cedric from '../assets/royal-champions/boss_iron.webp';
import lyra from '../assets/royal-champions/boss_frost.webp';
import drako from '../assets/royal-champions/boss_drako.webp';
import aurelia from '../assets/royal-champions/boss_aurelia.webp';
import valerio from '../assets/royal-champions/boss_emperor.webp';
import freya from '../assets/royal-champions/freya.webp';

import valeria from '../assets/royal-champions/valeria.webp';
import mateo from '../assets/royal-champions/mateo.webp';
import morgath from '../assets/royal-champions/morgath.webp';
import kaelen from '../assets/royal-champions/kaelen.webp';
import camila from '../assets/royal-champions/camila.webp';

// Presentation data only. Keep the actual game rules and profiles unchanged.
const portraits = [
  { id: 'boss_iron', name: 'Sir Cedric de Hierro', avatar: 'bolt', src: cedric },
  { id: 'boss_frost', name: 'Lady Lyra de Escarcha', avatar: 'star', src: lyra },
  { id: 'boss_drako', name: 'Barón Drako Carmesí', avatar: 'flame', src: drako },
  { id: 'boss_aurelia', name: 'Duquesa Aurelia', avatar: 'gem', src: aurelia },
  { id: 'boss_emperor', name: 'Rey Emperador Valerio', avatar: 'crown', src: valerio },
  { id: 'freya', name: 'Freya Escudo', avatar: 'gem', src: freya },
  { id: 'valeria', name: 'Lady Valeria', avatar: 'bolt', src: valeria },
  { id: 'mateo', name: 'Sir Mateo', avatar: 'flame', src: mateo },
  { id: 'morgath', name: 'Morgath Arcano', avatar: 'star', src: morgath },
  { id: 'kaelen', name: 'Kaelen Filo', avatar: 'rocket', src: kaelen },
  { id: 'camila', name: 'Reina Camila', avatar: 'crown', src: camila },
] as const;

export function resolveChampionArt(name: string, avatarId: string, isHuman: boolean, bossId?: string) {
  if (isHuman) return undefined;
  return portraits.find(p => p.name === name && p.avatar === avatarId && (!bossId || p.id === bossId));
}

export function RoyalChampionArt({ name, avatarId, isHuman = false, bossId, eager = false }: {
  name: string; avatarId: string; isHuman?: boolean; bossId?: string; eager?: boolean;
}) {
  const portrait = resolveChampionArt(name, avatarId, isHuman, bossId);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const visible = portrait && portrait.src !== failedUrl;
  return <span className="royal-champion-art" data-art={visible ? portrait.id : 'emblem'} aria-hidden="true">
    {visible ? <img src={portrait.src} alt="" decoding="async" loading={eager ? 'eager' : 'lazy'} draggable={false}
      onError={() => setFailedUrl(portrait.src)} /> : <RoyalEmblem id={avatarId} />}
  </span>;
}
