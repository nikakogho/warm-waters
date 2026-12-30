// Select native checks by changed game files. No shell and no arbitrary commands.
export const checks={
 rescue:['test-play-session','--cautious'],rush:['test-play-session','--aggressive'],
 bearing:['test-play-session','--explore','--bearing'],
 tip:['test-play-session','--explore','--follow-tip'],
 explore:['test-play-session','--explore'],routes:['test-war-outposts','enter'],
 capture:['test-war-outposts','play'],telephone:['test-war-outposts','call'],
 depots:['test-war-depots'],district:['test-district-war','rustaveli'],
 raids:['test-army-raids'],presence:['test-army-presence'],
 courtyards:['test-picture-show','--keys'],street:['test-street-props','review'],
 alarms:['test-alarm-art'],bunker:['test-bunker-alarms']
};
const triggers=[
 [/spare-key|picture-show|foot-courts|city\/systems/,['courtyards']],
 [/street-dressing|hydrant|survey-landmarks|core\/props/,['street']],
 [/war-outposts|outpost-|war-plan|fort-sites|survey-sites/,['routes','capture','telephone']],
 [/war-depots|depot-|war-plan|weapons\/|player\/combat/,['depots']],
 [/war[.-]|territories|chapters|district-map|campaign|progression|systems/,['district']],
 [/army-|doorsteps|perception|house-|transport/,['raids','presence']],
 [/activit|street-drops|interact|player\/|hud|city\/systems/,['explore','rescue']],
 [/alarm|ballistics|strike\.js|shelter|world\/vera/,['alarms','bunker']],
 [/story|difficulty|ai\/|weapons\/|hud|input|city\/campaign/,['rescue','rush']]
];
export function affected(files){
 const ids=new Set();
 for(const file of files){
  if(!/^(src|assets|desktop)\//.test(file))continue;
  let matched=false;
  for(const [pattern,keys] of triggers)if(pattern.test(file)){
   matched=true;for(const key of keys)ids.add(key)
  }
  if(!matched)ids.add('rescue')
 }
 return [...ids]
}
export function verifySession(id,r){
 const issues=[...r.errors,...r.problems],style=checks[id][1].slice(2);
 if(r.style!==style)issues.push('Wrong approach');
 const events=r.events.map(([,type,target])=>type+'/'+target);
 const need=style==='explore'?['interact/baths','interact/laundry0','interact/laundry1']:['captive:freed/c2','alarm:disabled/alarmNorth'];
 if(id==='tip'||id==='bearing'){
  need.push('captive:freed/c2','alarm:disabled/alarmNorth');
  const at=r.clips.find(c=>c.label===(id==='tip'?'landing':'bearing'))?.pos;
  const end=id==='tip'?r.tipPath?.at(-1):r.tipPath?.slice(1).find(v=>at&&Math.hypot(at[0]-v.x,at[2]-v.z)<1);
  if(!(r.tipPath?.length>1&&at&&Math.hypot(at[0]-end?.x,at[2]-end?.z)<1))issues.push('Missed porter landmark')
 }
 if(id==='rush')need.unshift('shot/player');
 let from=0;
 for(const event of need){
  const index=events.indexOf(event,from);
  if(index<0)issues.push('Missing or out of order '+event);
  else from=index+1
 }
 if(!r.clips.some(c=>c.label==='outcome')||!(r.end.hp>0))issues.push('No live finish');
 if((id==='rescue'||id==='tip'||id==='bearing')&&r.events.some(([,type])=>type==='ai:sighting'||type==='alarm:triggered'))issues.push('Quiet route exposed');
 return issues
}

// A paid errand can still end in combat. Keep exposure visible without
// declaring combat an invalid solution to the optional job.
export function playOutcome(r){
 const seen=r.events.find(e=>e[1]==='ai:sighting');
 return {hp:r.end.hp,alert:r.end.alert,firstSeen:seen?{at:seen[0],by:seen[2]}:null,
  alarm:r.events.some(e=>e[1]==='alarm:triggered')}
}
