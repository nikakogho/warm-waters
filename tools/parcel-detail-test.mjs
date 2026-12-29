import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Group} from 'three';
import {Bus} from '../src/core/bus.js';
import {create} from '../src/ai/index.js';
import {thinkCalm} from '../src/ai/calm.js';
import {move} from '../src/ai/move.js';
import {Rig} from '../src/actors/rig.js';
import {NB,B} from '../src/actors/bones.js';
import {I} from '../src/actors/poses.js';
import {parcelDetail} from '../src/city/parcel-detail.js';

const at=(x,z,y=0)=>new Vector3(x,y,z);
const truck={dir:at(0,1)},tail=at(0,0,1.43);
function trial(yard=false){
 function spawn(){
  const rig=new Rig({gun:'rifle'},new Float32Array(NB*16));
  return {rig,root:new Group(),setMove(vf,vs,c){Object.assign(rig,{vf,vs,crouch:c})},
   hand(left,out){assert.ok(left);return this.root.localToWorld(out.fromArray(rig.X,B.handL*3))}}
 }
 const g={bus:new Bus(),difficulty:{enemyHealth:1},world:{MAP:{city:true},groundAt:()=>0},actors:{spawn},
  city:{life:{transport:{truck}}},physics:{lineOfSight:()=>false,raycast(){},depenetrate(){}}};
 const ai=g.ai=create(g),A=ai.debug;
 A.running=true;A.paths={snap:p=>p.clone(),cancel(){},ok:()=>true,request:(e,from,to,send)=>send([to.clone()])};
 const e=ai.placePost({id:yard?'fort-radio-3':'post-park-foot',type:'rifleman',pos:at(yard?15:6,-3),
  patrol:[at(6,-8),at(6,-3)]});
 if(yard)e.fortGuard='radio';
 const bag=at(yard?20:6,0),detail=parcelDetail(g);
 const start=()=>detail.start({id:yard?'radio':'park'},yard?tail:bag,yard?bag:tail,!yard);
 const {root,rig}=e.actor;
 function tick(job){
  const before=e.pos.clone(),dt=1/30;
  if(A.frame++%5===0)thinkCalm(A,e,dt*5);
  move(A,e,dt);rig.update(dt,root,()=>0,true);job.update(dt);
  assert.ok(before.distanceTo(e.pos)<.08)
 }
 return {g,A,e,start,tick,rig}
}

for(const yard of [false,true])test((yard?'Yard':'Road')+' guard uses his left hand, keeps the rifle, resumes the same patrol',()=>{
 const {e,start,tick,rig}=trial(yard),home=e.home.clone(),route=e.route;
 const job=start();assert.ok(job);assert.equal(start(),null);
 let carried=0;
 for(let n=0;n<1200&&!job.done;n++){
  tick(job);assert.ok(!job.failed);
  if(job.carrying){
   assert.deepEqual(job.pos,e.actor.hand(true,new Vector3()));assert.deepEqual(job.drop,e.pos);
   if(++carried>20){
    assert.ok(rig.P[I.wl]<.05&&rig.P[I.wr]>.95&&rig.weaponVis);
    assert.ok(job.pos.y>.35&&job.pos.y<1.8)
   }
  }
 }
 assert.ok(job.done&&job.picked&&carried>30);assert.equal(e.state,'return');
 assert.equal(rig.parcelGrip,null);assert.equal(e.duty,null);
 for(let i=0;i<30;i++)tick(job);
 assert.ok(rig.P[I.wl]>.95);assert.deepEqual(e.home,home);assert.equal(e.route,route)
});
test('Combat interruption drops at the last safe footfall and preserves the combat goal',()=>{
 const {e,start,tick,rig}=trial(),job=start();
 for(let i=0;i<250&&!job.carrying;i++)tick(job);
 assert.ok(job.carrying);const safe=e.pos.clone();
 e.state='combat';e.goal.copy(at(30,5));e.pos.copy(at(55,40));job.update(.1);
 assert.ok(job.failed&&job.picked&&!job.carrying);assert.deepEqual(job.drop,safe);
 assert.equal(e.state,'combat');assert.deepEqual(e.goal,at(30,5));assert.equal(e.duty,null);assert.equal(rig.parcelGrip,null)
});
test('No volunteer while distracted, and a blocked route never acquires the case',()=>{
 const {A,e,start,tick}=trial();
 e.chat={};assert.equal(start(),null);e.chat=null;
 A.paths.request=(e,a,b,send)=>send(null);
 const job=start();for(let i=0;i<20;i++)tick(job);
 assert.ok(job.failed&&!job.picked&&!job.carrying);assert.equal(e.duty,null)
});
test('A distracted sentry cannot dispatch the opposite shift across moving traffic',()=>{
 const {g,e,start}=trial();e.held=true;
 g.ai.placePost({id:'post-park',type:'rifleman',pos:at(-15,0)});
 assert.equal(start(),null)
});

test('The inspector walks the confiscated case from the window to the curb before returning',()=>{
 const {g,e,tick,rig}=trial(),detail=parcelDetail(g);
 const job=detail.seize(e,at(11,0));
 assert.ok(job.carrying&&job.picked);
 assert.equal(rig.parcelGrip,'carry');
 assert.equal(detail.seize(e,at(11,0)),null);
 for(let n=0;n<250&&!job.done;n++){tick(job);assert.ok(!job.failed)}
 assert.equal(e.duty,null);assert.ok(job.done);
 assert.ok(e.pos.distanceTo(at(11,0))<1);
 assert.equal(rig.parcelGrip,null);assert.equal(e.state,'return')
});
