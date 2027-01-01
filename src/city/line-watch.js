import {siteGuards} from './site-guards.js';
import {yawTo} from '../ai/types.js';

// Two circuits give a crouched visitor a gap at both doors. The south
// platform sentry can see into the rooms, but never patrols the tracks.
export function lineDetail(line){
 function post(name,type,...pts){
  const patrol=pts.map(([x,z])=>line.at(x,z));
  return {id:'line-watch-'+name,type,pos:patrol[0],patrol,yaw:yawTo(...patrol)}
 }
 return [
  post('scale','officer',[-31,13],[-19,13],[-19,21],[-31,21]),
  post('berth','rifleman',[27,17],[19,17],[19,22],[27,22]),
  post('platform','rifleman',[-18,5.6],[18,5.6])
 ]
}

export function lineWatch(g,line){
 const center=line.at(0,0);
 const site={id:'line-watch',x:center.x,y:center.y,z:center.z,
  inside:line.rooms.inside};
 const guards=siteGuards(g,[site],()=>false,()=>{
  g.bus.emit('city:fortAlarm',{id:site.id,district:'liberty',pos:line.at(0,5.6)})
 },()=>false,{
  detail:()=>lineDetail(line),
  assign(m,e){e.lineGuard=site.id;if(e.type==='officer')e.radioed=true},
  message:()=>'Rail patrol calling for backup'
 });
 // siteGuards.alerted remembers that a report already went out until the
 // player leaves. A shift task is retryable once contact is actually lost.
 function alerted(){
  for(const e of guards.placed.values()){
   if(e.alive&&!e.yielded&&!e.asleep&&!e.held&&!e.disarmed&&
    (e.state==='combat'||e.state==='alarm'||e.state==='search'||e.state==='investigate'||e.state==='suspicious'))return true
  }
  return false
 }
 return {guards,alerted,clear:()=>guards.cleared(site),
  restricted:(id,q)=>!g.metro?.active&&Math.abs(q.y-site.y)<2.35&&guards.restricted(id,q),
  challenge:(pos,n=1)=>guards.challenge(site,pos,n),
  update:dt=>guards.update(dt,!!g.city.underLine?.active),
  snapshot:guards.snapshot,restore:guards.restore
 }
}
