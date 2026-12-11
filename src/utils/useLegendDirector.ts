import { useEffect, useRef, useState } from 'react';
import { initialLegendRuntime, legendElapsed, legendPlan, legendView, recordLegendResult, stepLegend } from './legendsModel';
import type { LegendCast, LegendResolution, LegendRuntime } from './legendsModel';

// A single cursor per match. The existing game's one-second clock owns time.
// No timer, external service, or side effect runs in a React state updater.
export function useLegendDirector(bossId:string|undefined,enabled:boolean,timeLeft:number,onCast:(cast:LegendCast)=>LegendResolution){
 const plan=enabled?legendPlan(bossId):undefined;
 const cursor=useRef<{id:string;runtime:LegendRuntime}|null>(null);
 const [runtime,setRuntime]=useState<LegendRuntime>(initialLegendRuntime);
 const elapsed=plan?legendElapsed(plan,timeLeft):0;
 useEffect(()=>{
  if(!plan){cursor.current=null;return;}
  if(cursor.current?.id!==plan.id){cursor.current={id:plan.id,runtime:initialLegendRuntime()};setRuntime(cursor.current.runtime);}
  const current=cursor.current.runtime,step=stepLegend(plan,current,elapsed);
  // Commit before invoking the callback (Strict Mode and re-renders cannot replay a cast).
  cursor.current={id:plan.id,runtime:step.state};
  if(step.cast){const result=onCast(step.cast);const next=recordLegendResult(step.state,elapsed,result);cursor.current={id:plan.id,runtime:next};setRuntime(next);}
  else if(step.state!==current)setRuntime(step.state);
 },[plan,elapsed,onCast]);
 return plan?{plan,view:legendView(plan,cursor.current?.id===plan.id?runtime:initialLegendRuntime(),elapsed)}:null;
}
