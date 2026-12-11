// Royal Immersion 20: a presentation-only event director.
// The game is the sole authority for bingos, spells, statuses and time.
export type Ambient = 'idle' | 'warning' | 'frozen' | 'inked' | 'guard';
export type CueKind = 'playerBingo' | 'rivalBingo' | 'clash' | 'barrier' | 'interrupted' | 'blocked' | 'released';
export interface ActorSample {
  id: string; enabled: boolean; now: number;
  playerBingos: number; rivalBingos: number;
  frozenUntil: number; inkedUntil: number; shieldedUntil: number; shieldImpactAt?: number;
  legendStatus?: string; legendIndex?: number;
}
export interface ActorCue {kind: CueKind; serial: number; until: number}
export interface ActorMemory {sample: ActorSample; serial: number; cue: ActorCue | null; ambient: Ambient}
export interface ActorView {ambient: Ambient; cue: ActorCue | null}
export const CUES: Readonly<Record<CueKind,{priority:number;duration:number;label:string}>> = {
  playerBingo: {priority:3,duration:2300,label:'Tu Bingo'},
  rivalBingo: {priority:3,duration:2200,label:'Bingo rival'},
  clash: {priority:4,duration:2300,label:'Bingos enfrentados'},
  barrier: {priority:6,duration:1900,label:'Barrera rival intacta'},
  interrupted: {priority:7,duration:2400,label:'Conjuro interrumpido'},
  blocked: {priority:7,duration:2400,label:'Tu égida bloqueó el conjuro'},
  released: {priority:5,duration:2000,label:'Poder ejecutado'},
};
const nonnegative=(v:number|undefined)=>typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.floor(v)):0;
function ambient(s:ActorSample):Ambient {
  if(!s.enabled||!Number.isFinite(s.now))return 'idle';
  if(s.now<nonnegative(s.frozenUntil))return 'frozen';
  if(s.legendStatus==='warning')return 'warning';
  if(s.now<nonnegative(s.inkedUntil))return 'inked';
  if(s.now<nonnegative(s.shieldedUntil))return 'guard';
  return 'idle';
}
export function advanceActing(previous:ActorMemory|undefined,input:ActorSample):ActorMemory {
  const sample:ActorSample={...input,playerBingos:nonnegative(input.playerBingos),rivalBingos:nonnegative(input.rivalBingos),legendIndex:nonnegative(input.legendIndex)};
  const before=previous?.sample;const mood=ambient(sample);let serial=previous?.serial??0;
  const baseline:ActorMemory={sample,serial,cue:null,ambient:mood};
  // New battle, hidden tab, clock rollback, or delayed snapshot: never replay old events.
  if(!sample.enabled||!Number.isFinite(sample.now)||!before?.enabled||before.id!==sample.id||!Number.isFinite(before.now)||sample.now<before.now||sample.now-before.now>1800||sample.playerBingos<before.playerBingos||sample.rivalBingos<before.rivalBingos)return baseline;
  let cue=previous?.cue&&sample.now<previous.cue.until?previous.cue:null;
  const possible:CueKind[]=[];
  if(sample.legendStatus!==before.legendStatus||sample.legendIndex!==before.legendIndex){
    if(sample.legendStatus==='interrupted')possible.push('interrupted');
    else if(sample.legendStatus==='blocked')possible.push('blocked');
    else if(sample.legendStatus==='cast')possible.push('released');
  }
  const impact=nonnegative(sample.shieldImpactAt);
  if(impact>nonnegative(before.shieldImpactAt)&&impact>0&&sample.now-impact<=1400&&impact-sample.now<=500)possible.push('barrier');
  const player=sample.playerBingos>before.playerBingos,rival=sample.rivalBingos>before.rivalBingos;
  if(player&&rival)possible.push('clash');else if(player)possible.push('playerBingo');else if(rival)possible.push('rivalBingo');
  const next=possible.sort((a,b)=>CUES[b].priority-CUES[a].priority)[0];
  if(next&&(!cue||CUES[next].priority>=CUES[cue.kind].priority))cue={kind:next,serial:++serial,until:sample.now+CUES[next].duration};
  return {sample,serial,cue,ambient:mood};
}
export function actingView(memory:ActorMemory):ActorView{return {ambient:memory.ambient,cue:memory.cue};}
export const viewKey=(v:ActorView)=>`${v.ambient}/${v.cue?.kind??'none'}/${v.cue?.serial??0}`;
// Fictional reaction lines, never used for human opponents or as rule descriptions.
const BINGO_LINES:Readonly<Record<string,[string,string]>>={
 boss_iron:['El acero también cede.','Una brecha en tu defensa.'],
 boss_frost:['Hasta el hielo se quiebra.','El invierno avanza.'],
 boss_drako:['Una chispa de resistencia.','Arde tu fortuna.'],
 boss_aurelia:['Buen pulso.','El trueno no espera.'],
 boss_emperor:['Digno de la corona.','El reino recuerda su ley.'],
 valeria:['Un golpe preciso.','Mi filo no falla.'],
 morgath:['Interesante runa.','El saber abre el camino.'],
 kaelen:['Has leído la marea.','A toda vela.'],
 freya:['Bien luchado.','El escudo aguanta.'],
 mateo:['Una jugada digna.','Por mi juramento.'],
 camila:['El reino te observa.','Que hablen las runas.'],
};
export function reactionLine(id:string,cue:CueKind):string {
 const lines=Object.prototype.hasOwnProperty.call(BINGO_LINES,id)?BINGO_LINES[id]:undefined;
 return cue==='playerBingo'?lines?.[0]??'':cue==='rivalBingo'?lines?.[1]??'':'';
}
export const AMBIENT_LABELS:Record<Ambient,string>={idle:'',warning:'Preparando conjuro',frozen:'Rival congelado',inked:'Limpiando tinta',guard:'Égida rival activa'};
