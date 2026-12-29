import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {create} from '../src/ai/index.js';
import {thinkCalm} from '../src/ai/calm.js';
import {move} from '../src/ai/move.js';
import {inspectionDetail} from '../src/city/inspector.js';

const at=(x,z)=>new Vector3(x,0,z);
function setup(){
 const a={mesh:new Group(),speed:0,dir:at(0,1),width:.92};
 const g={bus:new Bus(),difficulty:{enemyHealth:1},vehicles:{cars:[]},city:{life:{traffic:[a]}},
  world:{MAP:{city:true},groundAt:()=>0},actors:{spawn:()=>({root:new Group(),aimAt(t){this.target=t}})},
  physics:{lineOfSight:()=>true,raycast(){},depenetrate(){}}};
 const ai=g.ai=create(g),A=ai.debug;
 A.running=true;A.paths={snap:p=>p.clone(),cancel(){},ok:()=>true,
  request:(e,from,to,send)=>send([to.clone()])};
 const e=ai.placePost({id:'post-square',type:'rifleman',pos:at(-6,4),yaw:0});
 const start=()=>inspectionDetail(g).start(e,a);
 function run(job,frames=160){
  for(let i=0;i<frames;i++){
   const before=e.pos.clone();A.frame++;A.t+=1/30;
   if(i%5===0)thinkCalm(A,e,1/6);
   move(A,e,1/30);
   job.update(1/30);
   if(!e.duty&&e.state==='post')break;
   assert.ok(before.distanceTo(e.pos)<.08);
   assert.ok(e.pos.x< -a.width-.42)
  }
 }
 return {g,A,e,a,start,run}
}

test('Examiner visits the front window, faces the cabin, stays present and walks home',()=>{
 const {e,start,run}=setup(),job=start(),home=e.home.clone();
 assert.equal(e.duty,job.duty);assert.equal(start(),null);assert.ok(!job.ready);
 run(job);assert.ok(job.ready);assert.equal(e.state,'post');
 assert.ok(e.pos.distanceTo(at(-1.70,.18))<.19);
 assert.ok(Math.sin(e.yaw)<-.95&&e.actor.target.y>1);
 run(job,300);assert.ok(job.ready);
 job.cancel();assert.equal(e.duty,null);assert.equal(e.actor.target,null);
 run(job);assert.equal(e.state,'post');assert.ok(e.pos.distanceTo(home)<.2)
});
test('Wrong shoulder, other vehicle, moving target and occupied guard cannot start a stop',()=>{
 const {g,e,a,start}=setup();
 e.pos.x=6;assert.equal(start(),null);e.pos.x=-6;
 g.vehicles.cars.push({body:{pos:at(-4,2)}});assert.equal(start(),null);
 g.vehicles.cars.length=0;a.speed=1;assert.equal(start(),null);
 a.speed=0;e.held=true;assert.equal(start(),null)
});
test('A diversion releases the guard without stealing the investigation',()=>{
 const {e,start,run}=setup(),job=start();
 run(job);e.awareness=.65;e.heard='horn';e.stim.set(-6,0,10);
 run(job,2);assert.ok(job.failed&&!job.ready);assert.equal(e.state,'suspicious');
 assert.equal(e.duty,null);assert.equal(e.actor.target,null);assert.equal(e.heard,'horn')
});
test('A blocked route or a driver pulling away cancels the approach',()=>{
 for(const obstacle of ['path','traffic','driver']){
  const {g,A,a,e,start,run}=setup(),job=start();
  if(obstacle==='path')A.paths.request=(e,from,to,send)=>send(null);
  else if(obstacle==='traffic')g.vehicles.cars.push({body:{pos:at(-4,2)}});
  else a.mesh.position.z=1;
  run(job,15);assert.ok(job.failed&&!job.ready);assert.equal(e.duty,null)
 }
});
test('Optional transfer leaves the sentry in place and supports rollback',()=>{
 for(const success of [true,false]){
  const {e,start,run}=setup(),job=start();
  run(job);job.cancel(true);assert.equal(e.state,'post');assert.equal(e.duty,null);
  const next=()=>{};
  if(success)e.duty=next;
  job.resume();
  if(success){assert.equal(e.duty,next);assert.equal(e.state,'post')}
  else assert.equal(e.state,'return')
 }
});
