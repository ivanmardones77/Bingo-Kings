import { useId } from 'react';

// Standalone heraldic vector art: no emoji, no remote textures, no extra dependency.
export function RoyalEmblem({ id }: { id: string }) {
  const uid = useId();
  const gold = `url(#${uid}-gold)`;
  const silver = `url(#${uid}-silver)`;
  return <svg viewBox="0 0 64 64" className="royal-emblem-icon" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff0b7"/><stop offset=".38" stopColor="#d9ad54"/><stop offset="1" stopColor="#845126"/></linearGradient>
      <linearGradient id={`${uid}-silver`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#f3e8cd"/><stop offset=".45" stopColor="#a7a5a0"/><stop offset="1" stopColor="#555450"/></linearGradient>
      <radialGradient id={`${uid}-orb`} cx=".35" cy=".24"><stop stopColor="#f4d0ff"/><stop offset=".35" stopColor="#ac70d8"/><stop offset="1" stopColor="#38224f"/></radialGradient>
    </defs>
    <g stroke="#27190f" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round">
      {id === 'bolt' ? <>{[0,1].map(n=><g key={n} transform={n ? 'translate(64 0) scale(-1 1)' : undefined}><path d="M10 7 15 9 44 39 39 44 10 14Z" fill={silver}/><path d="m32 40 9-9 4 4-9 9Z" fill={gold}/><path d="m42 40 9 9-4 4-9-9Z" fill={gold}/><circle cx="51" cy="53" r="3" fill={gold}/></g>)}</> :
      id === 'crown' ? <><path d="M8 19 19 33 31 12 44 33 56 19 50 48H14Z" fill={gold}/><path d="M14 43h36v8H14z" fill={gold}/>{[8,31,56].map((x,i)=><circle key={x} cx={x} cy={i===1?10:17} r="4" fill={gold}/>)}<path d="m32 33 5 5-5 5-5-5Z" fill="#9d2731"/><path d="m19 37 3 3-3 3-3-3Zm26 0 3 3-3 3-3-3Z" fill="#457f75"/></> :
      id === 'flame' ? <><path d="M15 52c21 6 36-4 36-18 0-7-6-10-12-10l9-10-11 2L33 6l-7 12-10 2 4 8-10 9 15-2c-4 8-1 13 10 14-9 5-13 3-20 3Z" fill="#8ea278"/><path d="m22 27 9-2 2 5-7 2Z" fill={gold}/><path d="M39 37c5 7-5 11-11 7" fill="none" stroke="#d7d8a4" strokeWidth="2.5"/></> :
      id === 'star' ? <><path d="m20 44-7 10h38l-7-10Z" fill={gold}/><circle cx="32" cy="27" r="20" fill={`url(#${uid}-orb)`}/><path d="m32 13 2 10 10 4-10 2-2 10-3-10-10-2 10-4Z" fill="#f0d7ff" stroke="none"/><path d="M16 23q5-13 17-11" fill="none" stroke="#fff2ed" strokeWidth="2"/></> :
      id === 'gem' ? <><path d="M11 10 32 5 53 10v20q-2 17-21 27Q13 47 11 30Z" fill={silver}/><path d="m16 15 16-4 16 4v15q-2 13-16 21Q18 43 16 30Z" fill="#74302e"/><path d="M29 17h6v11h10v6H35v13h-6V34H19v-6h10Z" fill={gold}/></> :
      id === 'rocket' ? <><path d="M32 6c1 16 14 14 15 26 6-5 6-10 6-10 10 20-5 34-21 34C14 56 6 43 12 27c4 7 6 9 10 10-5-14 3-23 10-31Z" fill="#a93b24"/><path d="M33 22c-2 13 13 15 10 24-2 7-17 11-23 1-3-7 7-15 13-25Z" fill={gold}/><path d="M31 38q12 11 1 15-9-5-1-15Z" fill="#fff1bb"/></> : <path d="M12 12 32 7 52 12v18q-2 16-20 26Q14 46 12 30Z" fill={gold}/>}
    </g>
  </svg>;
}
