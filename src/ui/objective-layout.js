// Project primary goals first, even when the story added an optional goal earlier.
// The caller owns the scratch array. Never reorder the mission's objectives.
export function activeGoals(out, objectives) {
 out.length=0;
 if(!objectives)return out;
 for(let pass=0;pass<2;pass++)for(const o of objectives){
  if(o.state==='active'&&typeof o.pos?.x==='number'&&!!o.optional===!!pass)out.push(o);
 }
 return out;
}

// Nearest free centre on a strip. Use this for compass stars and vertical label
// stacks. The previous centres are from this frame only, in screen pixels.
export function freeSlot(at,previous,gap,min,max){
 let lo=at,hi=at;
 for(let i=0;i<previous.length;i++){
  const a=previous[i];
  if(Math.abs(a-lo)<gap-.01){lo=a-gap;i=-1}
 }
 for(let i=0;i<previous.length;i++){
  const a=previous[i];
  if(Math.abs(a-hi)<gap-.01){hi=a+gap;i=-1}
 }
 if(lo<min&&hi>max)return at;
 return lo<min||hi<=max&&hi-at<at-lo?hi:lo;
}

// Only move the optional minimap glyph. Travel along the rim when both
// positions are clipped, so the icon never disappears behind the frame.
export function splitMini(q,previous,u,edge){
 const gap=1.18*u;
 for(const [x,y] of previous){
  const dx=q[0]-x,dy=q[1]-y;
  if(dx*dx+dy*dy>=gap*gap)continue;
  const r=Math.hypot(x,y),sign=x*dy-y*dx<0?-1:1;
  const step=gap*1.05*sign;
  q[0]=r?x-y/r*step:step;
  q[1]=r?y+x/r*step:0;
  const d=Math.hypot(...q);
  if(d>edge){q[0]*=edge/d;q[1]*=edge/d}
 }
}

// Share these symbols across the compass, scene and orders. Only the
// collapsed HUD leads with current orders. Tab keeps the mission timeline.
export function goalIcon(id){
 return id==='alarms'?'bell':id==='captives'?'lock':'star';
}
export function nearbyGoal(id){
 return id==='alarms'?'Alarm':id==='captives'?'Captive':'';
}
export function alarmName(id){
 return id==='alarmNorth'?'North alarm':id==='alarmSouth'?'South alarm':'';
}
export function waveNotice(source,seconds){
 return (source?source+' · ':'')+'Reinforcements in '+Math.ceil(seconds)+' s';
}
// A restored wave can have a live countdown while the AI is calm and the
// transient alarm event timers have already reset.
export function urgentHud(alert,eta,alarmOn,reinf,hurt){
 return alarmOn>0||reinf>0||hurt>0||eta>0||(alert??'calm')!=='calm'
}
export function lookReminder(ctx,seconds,busy){
 const i=ctx.input,p=ctx.player;
 if(i.locked||i.usingTouch)return '';
 if(!i.fallback)return 'Click to take control of the view';
 if(busy||seconds>=6||ctx.story?.checkpoint?.memory||ctx.settings?.guide===false||
    p.mode!=='walk'||p.binoculars||ctx.weapons?.aiming||
    i.down('fire')||ctx.ai?.alert&&ctx.ai.alert!=='calm')return '';
 return 'Move the mouse to look. Hold at the edge to keep turning.';
}
