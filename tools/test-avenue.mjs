// Stage earlier receipts and approaches. Exercise walk, held interaction and city reward.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'avenue',args:['--mute-audio','--ww-hidden']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:180000});
 const result=await p.evaluate(async cover=>{
  const g=window.__game,P=g.player,I=g.input,ch=g.city.chapters,V=g.THREE.Vector3;
  const {landing}=await import('/src/city/doorsteps.js');
  const render=g.render,world=g.world;
  g.step(.3);g.render=()=>{};
  if(!g.weapons.holstered)I.tap('holster');g.step(.5);
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  ch.restore({done:['winter','cups','vera']});
  const anchor=landing(world.uptown,'rustaveli'),[x,z]=anchor.at(0,2.5);
  P.teleport(new V(x,world.groundAt(x,z)+.08,z),anchor.yaw);P.pitch=.01;g.step(.55);
  I.set('forward',true);g.step(1.55,1/60);I.clear();g.step(.6);
  const a=ch.avenue;
  if(!a?.running)return {failed:'gate',snapshot:ch.snapshot(),errors:g.errors};
  let detail=null;
  if(cover){
   // Stage one outbound saloon behind Camera. Keep the real patrol, examiner,
   // AI, brakes, officer selection, binoculars and release timing.
   const {boulevardCircuit}=await import('/src/city/survey-life.js');
   const {projectDistance}=await import('/src/city/supply-road.js');
   const c=g.city,road=boulevardCircuit(world),q=c.posts.approaches.find(t=>t.post==='camera');
   const events=[],heard=[],site=a.sites[1];
   let distance=Infinity,start;
   for(const [j,v] of road.pts.entries()){
    if(j*road.step>road.length/2)break;
    const d=Math.hypot(v.x-q.x,v.z-q.z);
    if(d<distance){distance=d;start=j*road.step}
   }
   const x=q.x-q.dx*42-q.dz*8,z=q.z-q.dz*42+q.dx*8;
   P.teleport(new V(x,world.groundAt(x,z)+.08,z),Math.atan2(x-q.x,z-q.z));
   if(!g.weapons.holstered)I.tap('holster');g.step(.45);
   const guard=g.ai.enemies.find(e=>e.id==='dispatch-1-0');
   if(!guard)throw Error('No Dispatch patrol at Camera');
   // Wait for the near end of this real pavement patrol.
   for(let j=0;j<640&&guard.pos.distanceTo(site.cover)>11;j++)g.step(.1,1/30);
   const conf=c.life.snapshot(),car=c.life.traffic[2],v=conf.traffic[2];
   v.s=car.road?projectDistance(road,car.road,start-21):start-21;v.stop=0;v.speed=9;
   c.life.restore(conf);c.roadInspections.restore(null);
   g.bus.on('city:roadInspection',e=>events.push([e.stage,e.post,e.observer,guard.state,guard.pos.distanceTo(site.cover),!!guard.duty]));
   g.bus.on('city:papersHeard',e=>heard.push([e.post,P.binoculars,P.handsBusy]));
   I.tap('binoculars');
   let gap=100,away=0,previous=guard.pos.clone(),largest=0,duty=false;
   for(let j=0;j<300;j++){
    const aim=car.mesh.position.clone().sub(P.eye());aim.y+=1.12;
    P.yaw=Math.atan2(-aim.x,-aim.z);P.pitch=Math.atan2(aim.y,Math.hypot(aim.x,aim.z));
    g.step(.1,1/30);
    largest=Math.max(largest,guard.pos.distanceTo(previous));previous.copy(guard.pos);
    if(guard.duty){duty=true;gap=Math.min(gap,guard.pos.distanceTo(site.cover));away=Math.max(away,guard.pos.distanceTo(site.pos))}
    else if(duty)break
   }
   detail={events,heard,gap,away,largest,returned:!guard.duty,alert:g.ai.alert};
   if(P.binoculars)I.tap('binoculars');g.step(.5)
  }
  const rows=[],notes=[];
  g.ui.note=n=>notes.push(n.id);
  // No combat in this interaction probe. Guards still spawn and are counted.
  g.ai.update=()=>{};
  if(!g.weapons.holstered){I.tap('holster');g.step(.7)}
  const shots=[];
  for(const [i,s] of a.sites.entries()){
   const x=s.pos.x+Math.sin(s.yaw||0)*1.35,z=s.pos.z+Math.cos(s.yaw||0)*1.35;
   P.teleport(new V(x,world.groundAt(x,z)+.1,z),s.yaw||0);P.pitch=-.48;
   g.step(.7);
   if(i<3){render(.03);shots.push(g.renderer.domElement.toDataURL('image/jpeg',.87).split(',')[1])}
   if(i===3){
    // Simulate hiding until the last report expires. Never bypass the handoff guard.
    for(let n=0;n<160&&(g.city.life.alerted||g.city.occupation.wanted);n++){
     g.city.life.update(.25);g.city.occupation.update(.25)
    }
   }
   const prompt=P.promptText;
   I.set('interact',true);g.step(2.5,1/60);I.clear();g.step(.6);
   rows.push([prompt,a.snapshot().bits,P.pos.distanceTo(s.pos),g.ai.alert,g.city.life.alerted,g.city.occupation.wanted,g.weapons.holstered]);
   g.city.occupation.restore(null)
  }
  g.render=render;
  return {rows,notes,detail,guards:g.ai.enemies.filter(e=>e.dispatchGuard).length,done:ch.snapshot().done,paid:g.city.progression.claimed('mission:rustaveli'),same:world===g.world,shots,errors:g.errors}
 },process.argv.includes('--cover'));
 const {shots,...summary}=result;console.log(JSON.stringify(summary));
 shots?.forEach((s,i)=>writeFileSync('shots/milestones/dispatch-'+i+'.jpg',Buffer.from(s,'base64')));
 assert.deepEqual(result.errors,[]);assert.ok(result.same&&result.paid);
 if(process.argv.includes('--cover')){
  const d=result.detail;
  assert.ok(d.gap<2.5&&d.away>22&&d.largest<1&&d.returned&&d.alert==='calm');
  assert.deepEqual(d.heard,[['camera',true,true]])
 }
 assert.deepEqual(result.notes,['carbon','dispatch']);assert.ok(result.done.includes('rustaveli'))
}finally{await close()}
