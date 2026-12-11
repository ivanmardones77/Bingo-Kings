import React from 'react';
import { advanceActing, actingView, viewKey, reactionLine, CUES, AMBIENT_LABELS } from '../utils/actingModel';
import type { ActorMemory, ActorSample, ActorView } from '../utils/actingModel';

// A decorative layer over the unmodified illustration, not a facial rig.
// No timer, input handler, score update or save write. The existing match clock
// drives expiry. A hidden tab consumes snapshots without replaying reactions.
export class RoyalRivalActing extends React.Component<{sample:ActorSample},{view:ActorView}> {
  private memory:ActorMemory|undefined;
  private shown='idle/none/0';
  state:{view:ActorView}={view:{ambient:'idle',cue:null}};
  private sync=()=>{
    const hidden=typeof document!=='undefined'&&document.hidden;
    this.memory=advanceActing(this.memory,{...this.props.sample,enabled:this.props.sample.enabled&&!hidden});
    const view=actingView(this.memory),key=viewKey(view);
    if(key!==this.shown){this.shown=key;this.setState({view});}
  };
  componentDidMount(){document.addEventListener('visibilitychange',this.sync);this.sync();}
  componentDidUpdate(previous:{sample:ActorSample}){if(previous!==this.props)this.sync();}
  componentWillUnmount(){document.removeEventListener('visibilitychange',this.sync);}
  render(){const {view}=this.state,cue=view.cue;
    const title=cue?CUES[cue.kind].label:AMBIENT_LABELS[view.ambient];
    const line=cue?reactionLine(this.props.sample.id,cue.kind):'';
    return <span aria-hidden="true" className="ri-acting" data-ri-actor={this.props.sample.id} data-ri-ambient={view.ambient} data-ri-cue={cue?.kind??'none'} data-ri-active={Boolean(title)}>
      {cue&&<span key={cue.serial} className="ri-pulse" data-ri-pulse={cue.kind}><svg viewBox="0 0 160 160" preserveAspectRatio="xMidYMid meet" fill="none" focusable="false"><circle cx="80" cy="80" r="68" stroke="currentColor" strokeWidth="1" strokeDasharray="2 7"/><path d="M80 5 84 14 80 23 76 14ZM80 137 84 146 80 155 76 146ZM5 80 14 76 23 80 14 84ZM137 80 146 76 155 80 146 84Z" stroke="currentColor" fill="currentColor"/></svg></span>}
      {title&&<span className="ri-caption" key={cue?`cue-${cue.serial}`:`ambient-${view.ambient}`}><strong>{title}</strong>{line&&<small>«{line}»</small>}</span>}
    </span>;
  }
}
