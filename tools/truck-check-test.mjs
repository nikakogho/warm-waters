import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {truckCheck} from '../src/city/truck-check.js';
import {readHull} from '../src/city/convoy-optics.js';

function setup(){
 const stages=[],motions=[],transport={manifest:[]};
 const make=z=>({mesh:{position:new Vector3(-5.4,0,z)},speed:10.5,dir:new Vector3(0,0,1),shift:0,limit:10.5});
 const truck=make(-16),escort=make(2);
 truck.i=1;
 const e={id:'post-camera',state:'post',pos:new Vector3(-11.5,0,0),streetPost:true,alive:true,awareness:0,actor:{play:q=>motions.push(q)}};
 const c={life:{transport},posts:{approaches:[{post:'camera',x:0,z:0,dx:0,dz:1}]}};
 const g={city:c,player:{pos:new Vector3(),alive:true},mission:{id:'stairs'},story:{roaming:true},
  bus:{emit:(k,q)=>{assert.equal(k,'city:truckCheck');assert.equal(q.observer,e.id);stages.push(q.stage)}},
  ai:{alert:'calm',isReal:true,enemies:[e]},physics:{lineOfSight:()=>true}};
 const check=truckCheck(g,escort,truck,transport);
 function advance(n=1){
  for(let i=0;i<n;i++){
   truck.limit=10.5;check.update(1/30);
   truck.speed=Math.max(truck.speed-17/30,Math.min(truck.speed+3.4/30,truck.limit));
   truck.mesh.position.z+=truck.speed/30;escort.mesh.position.z+=escort.speed/30
  }
 }
 return {c,g,truck,escort,e,check,stages,motions,advance,transport}
}
test('a staffed check holds only the following truck, leaving an exploitable gap without a cumulative delay',()=>{
 const s=setup();s.advance(100);
 assert.deepEqual(s.stages,['brake','papers']);assert.equal(s.truck.speed,0);
 assert.ok(Math.abs(s.truck.mesh.position.z+1.56)<.25);
 assert.equal(readHull(s.truck,s.c.life),'Army truck · Checking in');
 s.advance(280);assert.deepEqual(s.stages,['brake','papers','clear']);
 assert.deepEqual(s.motions,['talk','salute']);
 assert.equal(s.truck.speed,10.5);assert.equal(s.escort.speed,10.5);
 const gap=s.escort.mesh.position.z-s.truck.mesh.position.z;
 assert.ok((gap-7)/10.5>5&&(gap-7)/10.5<8);
 s.truck.mesh.position.z=-16;s.escort.mesh.position.z=-16+gap;
 s.e.turnT=0;s.advance(30);assert.equal(s.stages.length,3)
});
test('no absent, distracted or remote post, active job, alarm, return lane or cargo can delay the circuit',()=>{
 for(const change of [
  s=>s.g.ai.enemies=[],s=>s.e.alive=false,s=>s.e.held=true,s=>s.e.duty=()=>{},
  s=>s.e.pos.z=18,s=>s.e.pos.x=11.5,s=>s.g.physics.lineOfSight=()=>false,s=>s.g.player.pos.x=240,
  s=>s.c.occupation={wanted:true},s=>s.c.smuggling={phase:'loaded'},s=>s.c.territories={liberated:()=>true},
  s=>s.g.ai.alert='search',s=>s.c.chapters={running:true},s=>s.c.roadInspections={active:{post:'camera'}},
  s=>s.escort.captured=true,s=>s.escort.wreck=true,s=>s.truck.dir.z=-1,s=>s.transport.manifest.push({}),
  s=>s.c.seizures={truckBusy:true},s=>s.g.story.roaming=false]){
  const s=setup();change(s);s.advance(30);assert.deepEqual(s.stages,[],String(change))
 }
});
test('cargo, combat and guard loss abort in place, reloading a stopped truck never repeats the check',()=>{
 for(const change of [s=>s.transport.manifest.push({}),s=>s.c.life.alerted=true,s=>s.e.alive=false,
  s=>s.c.occupation={inspection:{active:true}},s=>s.e.duty=()=>{}]){
  const s=setup();s.advance(95);change(s);s.advance(1);
  assert.deepEqual(s.stages,['brake','papers','cancel']);
  assert.ok(s.truck.speed>0&&!s.truck.checkingIn)
 }
 const s=setup();s.advance(95);s.check.reset();s.advance(90);
 assert.ok(s.truck.speed>8&&!s.truck.checkingIn);assert.deepEqual(s.stages,['brake','papers'])
});
