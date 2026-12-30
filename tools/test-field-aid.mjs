// Stage a wounded rifleman and his partner behind actual cover. Leave nav, perception,
// surrender, role assignment, rig motion and the treatment timer live.
import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
const {p,close}=await open({page:'?legacy=1&mission=rustaveli&hold=1',tag:'field-aid',args:['--mute-audio','--ww-hidden']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:190000});
 const out=await p.evaluate(()=>{
  const g=window.__game,A=g.ai.debug,V=g.THREE.Vector3;
  g.startMission('rebel',{skipIntro:true});g.hold=true;g.step(.2);
  const [patient,helper]=A.enemies.filter(e=>e.alive&&e.type==='rifleman'&&!e.script);
  const origin=g.player.pos,visible=q=>[.9,1.12,1.64].some(h=>[.95,1.6].some(y=>
   A.los(origin.clone().setY(origin.y+y),q.clone().setY(q.y+h))));
  let a,b;
  lane:for(let r=12;r<38;r+=2)for(let i=0;i<40;i++){
   const angle=i*Math.PI/20;
   const q=A.paths.snap(new V(origin.x+r*Math.cos(angle),origin.y,origin.z+r*Math.sin(angle)),new V(),2);
   if(!q||Math.abs(q.y-origin.y)>2||visible(q))continue;
   for(const [x,z] of [[3,0],[-3,0],[0,3],[0,-3]]){
    const end=q.clone().add(new V(x,0,z));
    if(!A.paths.ok(end.x,end.y,end.z)||visible(end)||[.25,.5,.75].some(t=>{
     const v=q.clone().lerp(end,t);
     return !A.paths.ok(v.x,v.y,v.z)||visible(v)
    })||!A.los(q.clone().setY(q.y+.86),end.clone().setY(end.y+.86)))continue;
    a=q;b=end;break lane
   }
  }
  if(!a)throw Error('No protected lane');
  A.raised=true;
  const events=[];
  g.bus.on('enemy:aid',e=>events.push({...e,time:A.t,states:[patient,helper].map(q=>[q.pos.toArray(),q.sees,q.state,q.role,q.noPath,q.giveT])}));
  for(const [e,q] of [[patient,a],[helper,b]]){
   e.pos.copy(q);e.gy=q.y;e.eye.copy(q);e.eye.y+=1.64;
   e.mem.pos.copy(origin);e.mem.t=A.t;A.engage(e,{quiet:true});A.report(e);
   Object.assign(e,{role:'hold',wait:5,spotCd:6,react:1,token:2})
  }
  patient.health=patient.maxHealth*.22;patient.fled=true;
  const first=patient.health,mag=helper.mag;
  let low=0,gap=0;
  for(let i=0;i<60;i++){
   g.step(.1,1/60);
   if(helper.aid&&helper.crouch){
    low=Math.max(low,helper.actor.rig.crouchW);
    gap=helper.pos.distanceTo(patient.pos)
   }
   if(events.length>=3)break
  }
  return {events,first,after:patient.health,max:patient.maxHealth,ammo:mag-helper.mag,low,gap,
   roles:[helper.role,patient.role],at:[a.toArray(),b.toArray()],errors:g.errors}
 });
 console.log(JSON.stringify(out));
 assert.deepEqual(out.errors,[]);
 assert.deepEqual(out.events.map(e=>e.stage),['approach','treating','treated']);
 assert.ok(out.after>out.first&&out.after<out.max*.5);
 assert.ok(out.low>.7&&out.gap>=.65&&out.gap<=1.1);assert.equal(out.ammo,0)
}finally{await close()}
