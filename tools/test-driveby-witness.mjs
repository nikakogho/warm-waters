// Native daytime drive-by, on the survey park approach. The parked vehicle,
// chapter progress and time are staged, then the real seat and pistol fire.
import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
const {p,close}=await open({page:'?city=1&mission=stairs&survey=1&auto=1&hold=1',tag:'driveby',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:300000});
 const data=await p.evaluate(()=>{
  const g=__game,p=g.player,I=g.input,V=g.vehicles,c=g.city,w=g.weapons,draw=g.render;
  const step=t=>g.step(t,1/60),point=(x,z,h)=>new g.THREE.Vector3(x,g.world.groundAt(x,z)+h,z);
  try{
   step(.25);g.render=()=>{};p.godMode=true;
   if(!w.holstered)I.tap('holster');
   for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
   c.weather.advance((12-c.weather.hour+24)%24);step(1.25);
   const {x,z,dx,dz}=c.posts.approaches.find(q=>q.post==='park');
   const v=V.cars.find(q=>q.id==='liberty-saloon');
   const yaw=Math.atan2(-dx,-dz);
   p.teleport(point(x-6*dx+dz*4,z-6*dz-dx*4,.1),yaw);
   v.body.place(point(x-6*dx,z-6*dz,.7),yaw);
   step(.65);
   const entered=V.driver.enter(v);
   I.set('jump',true);step(.7);
   I.set('aim',true);step(.85);
   const desk=c.occupation,before=desk.heat;
   const events=[],shots=[];
   g.bus.on('city:brandish',e=>events.push(e.observer));
   g.bus.on('shot',e=>{if(e.by==='player')shots.push(e.weapon)});
   p.pitch=.4;I.tap('fire');step(.12);
   const guards=g.ai.enemies.filter(e=>e.id.startsWith('post-park')).map(e=>({id:e.id,state:e.state,known:e.mem.known,dist:e.pos.distanceTo(p.pos)}));
   return {entered,before,shots,events,guards,car:v.id,plate:desk.trackedPlate,heat:desk.heat,day:c.weather.daylight,errors:g.errors}
  }finally{I.clear();g.render=draw}
 });
 console.log(data);
 assert.deepEqual(data.errors,[]);assert.ok(data.entered&&data.day>.95);
 assert.equal(data.before,0);assert.equal(data.plate,data.car);
 assert.ok(data.shots.includes('pistol')&&data.heat>=3);
 assert.ok(data.guards.some(e=>data.events.includes(e.id)&&e.known&&e.state==='combat'))
}finally{await close()}
