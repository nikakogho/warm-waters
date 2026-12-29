// Stage a completed chapter and a vacancy, then leave drivers, guards,
// witnesses and dispatch on their own clocks. No forced events or positions
// for traffic. An empty trace is a valid observation, not proof of a bug.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'watch',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:85000});
 const r=await p.evaluate(()=>{
  const g=window.__game,c=g.city,P=g.player;
  if(g.errors.length)throw Error(JSON.stringify(g.errors));
  g.step(.5);g.render=()=>{};
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  g.step(.45);if(!g.weapons.holstered)g.input.tap('holster');
  g.step(.5);
  if(!g.weapons.holstered)throw Error('Weapon still drawn');
  const q=c.posts.approaches.find(t=>t.post==='parliament');
  const road=c.life.transport.truck.road;
  const d=v=>Math.hypot(v.x-q.x,v.z-q.z);
  const v=road.pts.slice(0,road.pts.length>>1).reduce((a,b)=>d(a)<d(b)?a:b);
  const x=v.x-q.dx*34-q.dz*8,z=v.z-q.dz*34+q.dx*8;
  P.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.1,z),Math.atan2(x-q.x,z-q.z));
  c.forts.restore({barracks:{guards:[{hp:0},{hp:0}]}});
  let sec=0;
  const events=[];
  for(const key of ['reliefSent','reliefLanded','truckWitness','papersHeard','roadInspection','resistance','heat','shift']){
   g.bus.on('city:'+key,e=>events.push([sec,key,e.kind||e.stage||e.id||e.level,e.district]))
  }
  for(;sec<300&&P.health>0;sec++)g.step(1,1/20);
  return {sec,events:events.slice(0,45),truck:c.life.transport.truck.s,hp:P.health,errors:g.errors}
 });
 console.log(JSON.stringify(r));assert.deepEqual(r.errors,[]);assert.equal(r.sec,300)
}finally{await close()}
