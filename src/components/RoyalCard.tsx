import './royal-card.css';
export function RoyalCard({rank,suit=0,hidden=false,placeholder=false,selected=false,className=''}:{rank?:number;suit?:number;hidden?:boolean;placeholder?:boolean;selected?:boolean;className?:string}){
 const labels=['corazones','picas','diamantes','tréboles'],suits=['♥','♠','♦','♣'],symbol=suits[suit],r=rank===14?'A':rank&&rank>10?['J','Q','K'][rank-11]:String(rank||'');
 const face=rank===14?0:rank===13?1:rank===12?2:rank===11?3:-1;
 const column=[1,0,3,2][suit];
 return <span role="img" aria-label={hidden?'Carta oculta':placeholder?'Carta comunitaria pendiente':`${r} de ${labels[suit]}`} className={`royalPlayingCard ${hidden?'rpcBack':placeholder?'rpcEmpty':face>=0?'rpcFace':'rpcPaper'} ${suit%2===0?'rpcRed':''} ${selected?'rpcSelected':''} ${className}`}>
 {!hidden&&!placeholder&&<><span className="rpcCorner">{r}<i>{symbol}</i></span>{face>=0?<span className="rpcIllustration" style={{backgroundPosition:(column*256+6)/7.8+'% '+(face*384+8)/11.68+'%'}}/>:<span className={'rpcPips '+(rank===10?'rpcTen':'')}>{Array.from({length:rank||0},(_,i)=><i key={i}>{symbol}</i>)}</span>}<span className="rpcCorner rpcBottom">{r}<i>{symbol}</i></span></>}
 {hidden&&<span className="rpcSeal">♛</span>}{placeholder&&<span className="rpcSlot">♧</span>}
 </span>
}
