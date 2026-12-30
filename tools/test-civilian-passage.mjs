// Based on Claude’s 8bfd271 walk and drive probe. See docs/changes/civilian-passage.md.
// An ordinary civilian leaving the Sololaki start: weapon stowed, no crouching. Who notices, where, and through what?
// node --no-warnings tools/gpu.mjs tools/test-civilian-passage.mjs [--replay] [--compact] [--roaming] [--drawn] [--to=road|street|kerb] [--drive] [--hour=11] [--sim] [--matrix]
// Default   the page's own fresh start of The Stairs, clock as it comes. The state at the start is recorded before the gun is stowed.
// --replay  the same through the mission replay's own address. --compact  the small city (survey=0).
// --roaming the streets after The Stairs, begun without its garrison so that no bodies lie about. Not together with --replay.
// --drive   an ordinary saloon on the public road instead of the walk, with the normal keys and in the normal traffic.
// Single cases check movement and page errors. --matrix also checks calm travel, actual patrol exposure and armed detection.
import {open} from './lib/open.mjs';
import {replayRoute} from '../src/core/replay-route.js';
import {mkdirSync,writeFileSync} from 'node:fs';
const has=n=>process.argv.includes('--'+n),arg=n=>process.argv.find(a=>a.startsWith('--'+n+'='))?.split('=')[1];
const known=/^--(sim|matrix|replay|compact|roaming|drawn|drive|to=(road|street|kerb)|hour=\d+(\.\d+)?)$/,odd=process.argv.slice(2).filter(a=>!known.test(a));
if(odd.length)throw Error('Unknown option '+odd.join(' '));
if(has('replay')&&has('roaming'))throw Error('--roaming starts the mission again and would not be the replay');
if(has('matrix')&&['roaming','drive','drawn','to'].some(n=>has(n)||arg(n)))throw Error('Matrix runs its own calm walk, drive and drawn walk');
const survey=!has('compact'),to=arg('to')||'road';
// walkable ends, checked against both baked maps
// The old (-407,-194) destination was inside the parked survey scout.
const goals={road:survey?[-412.5,9,-189.5]:[-405.5,10.3,-192.5],street:[-273.5,21,-126.5],kerb:[-416.5,21.7,-122.5]};
let page='?city=1&survey='+(survey?1:0)+'&mission=stairs&auto=1&diff=rebel';
if(has('replay'))page=replayRoute('http://game/','stairs','rebel',{survey,skipIntro:true}).search;
page+='&hold=1'+(has('sim')?'&sim=1':'');
const runs=has('matrix')?[{}, {street:true}, {drive:true}, {kerb:true},{kerb:true,drawn:true}]:[{drive:has('drive'),drawn:has('drawn')}];
const {p,close}=await open({page,tag:'civilian-passage',args:['--ww-hidden','--mute-audio']});
const guard=setTimeout(async()=>{console.error('Time limit');await close();process.exit(1)},420000);
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 for(const [i,{drive=false,drawn=false,street=false,kerb=false}] of runs.entries()){
 const destination=kerb?'kerb':street?'street':to,goal=goals[destination];
 const name=[drive?'drive':destination,...['replay','compact','roaming'].filter(has),...(drawn?['drawn']:[])].join('-');
 const r=await p.evaluate(({goal,destination,drawn,roaming,drive,survey,hour,restart})=>{
  if(restart){__game.input.clear();__game.startMission('rebel',{skipIntro:true})}
  const g=__game,P=g.player,I=g.input,V=g.THREE.Vector3,O=g.city.occupation,events=[],peak={},dt=1/30;
  if(g.errors.length)return {error:String(g.errors[0])};
  const at=()=>P.pos.toArray().map(v=>+v.toFixed(1));
  const start={sim:!!g.simOnly,restart,wanted:!!O?.wanted,replay:g.replayId||null,mission:g.mission.id,roaming:!!g.story.roaming,holstered:g.weapons.holstered,at:at(),
   hour:+g.city.weather.hour.toFixed(2),daylight:+g.city.weather.daylight.toFixed(2),garrison:g.ai.enemies.filter(e=>e.alive&&!e.streetPost).length};
  if(roaming){
   const m=g.world.markers,spawns=m.enemySpawns;m.enemySpawns=[];
   try{g.startMission('rebel',{skipIntro:true})}finally{m.enemySpawns=spawns}
   for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);
   if(!g.story.roaming)return {error:'not roaming',start}
  }
  if(g.state!=='playing')g.setState('playing');
  if(!g.simOnly)g.render=()=>g.scene.updateMatrixWorld();
  P.godMode=true;g.weapons.holstered=!drawn;
  if(hour!==null)g.city.weather.advance((hour-g.city.weather.hour+24)%24);
  let t=0,min=Infinity,clear=0,facing=0;
  for(const n of ['ai:sighting','city:heat','city:brandish','alarm:triggered','city:inspection','vehicle:stolen','city:convoyHit'])
   g.bus.on(n,e=>{if(events.length<60)events.push({n,t:+t.toFixed(1),at:at(),who:e?.enemyId||e?.observer||e?.id,level:e?.level,stage:e?.stage,distance:e?.distance&&+e.distance.toFixed(1)})});
  const step=()=>{
   g.step(dt,dt);t+=dt;
   const s=g.ai.enemies.find(e=>e.id==='street1');
   if(s&&s.alive){
    const d=s.pos.distanceTo(P.pos);min=Math.min(min,d);
    if(d<32&&g.physics.lineOfSight(s.eye,P.eye())){
     clear+=dt;
     if((s.pos.x-P.pos.x)*Math.sin(s.yaw)+(s.pos.z-P.pos.z)*Math.cos(s.yaw)>.32*d)facing+=dt
    }
   }
   for(const e of g.ai.enemies)if(e.alive&&e.awareness>(peak[e.id]?.a||.05))
    peak[e.id]={a:+e.awareness.toFixed(2),t:+t.toFixed(1),street:!!e.streetPost,d:+e.pos.distanceTo(P.pos).toFixed(1),at:at()}
  };
  const keys=(...on)=>{for(const k of ['forward','back','left','right'])I.set(k,on.includes(k))};
  const result=q=>({start,near:+min.toFixed(2),clear:+clear.toFixed(1),facing:+facing.toFixed(1),...q,holstered:g.weapons.holstered,hour:+g.city.weather.hour.toFixed(2),seconds:+t.toFixed(1),end:at(),
   alert:g.ai.alert,wanted:!!O?.wanted,plate:O?.trackedPlate||null,rep:g.city.progression?.rep,peak,events,errors:g.errors.map(String)});
  if(drive){
   // Full: from below the Betlemi steps past the picket, the mast and the prison, ending before the Square post.
   // Compact: the west road inland, ending before the hill post.
   const u=g.world.uptown,line=survey?u.roads[0]:[[-405,-186],[-405,-296]],lane=survey?5.4:2.6,from=survey?12:4,end=survey?480:94;
   const track=(s,o)=>{let left=s;for(let i=1;i<line.length;i++){const [x,z]=line[i-1],[a,b]=line[i],l=Math.hypot(a-x,b-z);
     if(left>l&&i<line.length-1){left-=l;continue}const X=(a-x)/l,Z=(b-z)/l;return [x+X*left-Z*o,z+Z*left+X*o]}};
   // Blend lane offsets through intersections, otherwise a right-angle
   // corner can move the target seven metres sideways in a single tick.
   const road=(s,o)=>{
    const a=track(s-7,o),b=track(s+7,o),m=track(s,o);
    return [(a[0]+b[0]+m[0]*2)/4,(a[1]+b[1]+m[1]*2)/4]
   };
   const [x,z]=road(from,lane),[a,b]=road(from+6,lane),[px,pz]=road(from,lane+2.4);
   P.teleport(new V(px,g.world.groundAt(px,pz)+.08,pz),0);for(let i=0;i<30;i++)step();
   const S=g.vehicles,car=S.adopt({id:'passage-saloon',paint:'sedan',label:'Saloon',taken:true,pos:new V(x,g.world.groundAt(x,z)+.1,z),yaw:Math.atan2(-(a-x),-(b-z))});
   if(!car||!S.driver.enter(car))return result({error:'could not get in'});
   for(let i=0;i<30;i++)step();
   let exposed=false;const health=car.health,B=car.body;let s=from,top=0,still=0,waited=0;const arms=[];
   while(s<end&&t<200){
    let best=1e9;const last=s;for(let k=last-2;k<last+12;k+=.25){const [X,Z]=road(Math.max(0,k),lane),d=Math.hypot(X-B.pos.x,Z-B.pos.z);if(d<best){best=d;s=Math.max(0,k)}}
    const v=Math.hypot(B.vel.x,B.vel.z),f=B.world(new V(0,0,-1),new V()).sub(B.pos),[X,Z]=road(s+7+v*.4,lane);
    const e=Math.atan2(f.x*(Z-B.pos.z)-f.z*(X-B.pos.x),f.x*(X-B.pos.x)+f.z*(Z-B.pos.z));
    // behind other traffic, a person on the road or a closed arm he waits, as a driver does
    const ahead=(q,w,far)=>{const dx=q.x-B.pos.x,dz=q.z-B.pos.z,m=dx*f.x+dz*f.z;return m>0&&m<far&&Math.abs(dx*f.z-dz*f.x)<w};
    let goal=survey&&s>156&&s<201?4.3:8.5;const far=6+v*1.3;
    if(g.city.life.traffic.some(q=>!q.away&&q.mesh.visible&&ahead(q.mesh.position,2.2,far+4))||g.ai.enemies.some(q=>q.alive&&ahead(q.pos,1.6,far)))goal=0;
    for(const q of u.army?.gates||[]){const live=g.city.army?.gates?.find(k=>k.id===q.id);
     for(const m of live?.arms||[])if(ahead(m,4,far+2)){if(m.open<.55)goal=0;if(!arms.some(k=>k.id===q.id))arms.push({id:q.id,t:+t.toFixed(1),open:+m.open.toFixed(2)})}}
    const on=[];if(e<-.03)on.push('left');if(e>.03)on.push('right');if(v<goal)on.push('forward');else if(v>goal+1&&B.fwd>.5)on.push('back');
    keys(...on);step();if(!g.weapons.hidden||S.driver.gunOut)exposed=true;top=Math.max(top,v);
    if(v<.4){still+=dt;waited+=dt}else still=0;
    if(still>25||best>9)break
   }
   keys();
   return result({arrived:s>=end-.5,exposed,from,to:end,s:+s.toFixed(1),top:+top.toFixed(1),waited:+waited.toFixed(1),damage:+(health-car.health).toFixed(1),arms})
  }

  const way=g.nav.path(P.pos.clone(),new V(...goal),{maxNodes:400000});
  if(!way?.length)return result({error:'no path'});
  let k=1,stuck=0,paused=false;const last=P.pos.clone();
  while(k<way.length&&t<150){
   const q=way[k],dx=q.x-P.pos.x,dz=q.z-P.pos.z;
   if(Math.hypot(dx,dz)<.8){k++;continue}
   P.yaw=Math.atan2(-dx,-dz);keys('forward');step();
   if(P.pos.distanceTo(last)>.5){last.copy(P.pos);stuck=0}else if((stuck+=dt)>4)break
  }
  keys();
  if(k>=way.length&&destination==='kerb'){
   paused=true;
   // Wait for a normal patrol cycle. Never move or turn a soldier.
   for(let i=0;i<3000;i++){
    step();
    if(i>=1800&&facing>=4&&(!drawn||O?.wanted))break
   }
  }
  return result({arrived:k>=way.length,paused,goal,miss:+Math.hypot(P.pos.x-goal[0],P.pos.z-goal[2]).toFixed(2),next:way[k]?.toArray()})
 },{goal,destination,drawn,roaming:has('roaming'),drive,survey,restart:i>0,hour:arg('hour')===undefined?null:Number(arg('hour'))});
 mkdirSync('shots/civilian-passage',{recursive:true});
 writeFileSync('shots/civilian-passage/'+name+'.json',JSON.stringify(r,null,1));
 console.log(name,JSON.stringify({...r,events:r.events?.slice(0,3),peak:Object.keys(r.peak||{})}));
 if(r.error||!r.arrived||r.errors?.length)process.exitCode=1;
 if(has('matrix')){
  const valid=r.start?.garrison>=14&&!r.start.wanted&&r.start.mission==='stairs'&&!!r.start.replay===has('replay');
  const hostile=r.events?.some(e=>e.n==='ai:sighting'||e.n==='city:brandish'||e.n==='city:heat'&&e.level>0);
  if(!valid||r.exposed||(kerb&&r.facing<1)||(!drawn&&(hostile||r.wanted||r.alert!=='calm'))||(drawn&&!hostile)){
   console.error(name,'unexpected start, alert or lack of positive control');process.exitCode=1
  }
 }
 }
}finally{clearTimeout(guard);await close()}
