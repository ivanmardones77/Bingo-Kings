import { useId } from 'react';
import { RoyalEmblem } from './RoyalEmblem';

// Clan identity remains the original id; only its visual representation changes.
export function RoyalClanEmblem({ id }: { id: string }) {
  const uid = useId();
  const aliases: Record<string, string> = { dragon: 'flame', iron: 'gem', griffin: 'bolt', crown: 'crown' };
  if (id !== 'lion' && id !== 'raven') return <RoyalEmblem id={aliases[id] || id} />;
  return <svg className="royal-emblem-icon" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <defs><linearGradient id={`${uid}-metal`} x2="1" y2="1"><stop stopColor="#fff0c1"/><stop offset=".45" stopColor="#d0a259"/><stop offset="1" stopColor="#795125"/></linearGradient></defs>
    <path d="M7 10 32 4 57 10v22Q55 50 32 60 9 50 7 32Z" fill={`url(#${uid}-metal)`} stroke="#261a11" strokeWidth="1.5"/>
    <path d="M12 14 32 9 52 14v18Q49 47 32 54 15 47 12 32Z" fill={id === 'lion' ? '#6d2928' : '#2c2844'}/>
    {id === 'lion' ? <g fill={`url(#${uid}-metal)`} stroke="#352015" strokeWidth="1" strokeLinejoin="round"><path d="m32 13 7 5 8 1-2 9 4 8-7 5-4 9-6-4-6 4-4-9-7-5 4-8-2-9 8-1Z"/><path d="M23 25q9-8 18 0v9l-5 7h-8l-5-7Z" fill="#d5b36c"/><path d="m23 29 6 1-3 3Zm18 0-6 1 3 3Z" fill="#26160d"/><path d="m29 35 6 0-3 4Z" fill="#26160d"/><path d="M28 42q4 3 8 0" fill="none"/></g> : <g fill={`url(#${uid}-metal)`} stroke="#34261e" strokeWidth="1.3" strokeLinejoin="round"><path d="M31 22 17 14 19 24 11 22 18 35 28 39 21 47 31 44 34 51 37 40 46 36 51 22 43 25 46 14 34 21Z"/><path d="m29 20 8-4 7 5-8 3-2 12-6-6Z" fill="#efe0bc"/><circle cx="37" cy="21" r="1.5" fill="#291b12"/></g>}
  </svg>;
}
