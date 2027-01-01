import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3} from 'three';
import {frameInspector} from '../src/city/frame-inspector.js';
import {Rig} from '../src/actors/rig.js';
import {NB} from '../src/actors/bones.js';

function fixture(){
 const site={tail:new Vector3(),counter:new Vector3(0,0,-2),desk:new Vector3(0,0,-3),truck:new Vector3(1,0,2)};
 const s={started:false},paths={ok:()=>true,cancel(){},request(e,a,b,cb){cb([b.clone()])}};
 const ai={alert:'calm',debug:{paths},enemies:[],placePost(m){
  const actor={root:new Group(),rig:new Rig({gun:'rifle'},new Float32Array(NB*16)),scale:1};
  const e={...m,pos:m.pos.clone(),goal:new Vector3(),state:'post',alive:true,actor,awareness:0,health:80,maxHealth:80};
  this.enemies.push(e);return e
 }};
 const g={ai,bus:{on(){}},player:{pos:new Vector3(40,0,0)},city:{}};
 const job=frameInspector(g,site,s,{});
 function step(n=1){
  for(let j=0;j<n;j++){
   job.update(.05);
   const e=job.enemy;
   if(!e)continue;
   e.duty?.(ai.debug,e,.05);
   if(e.path){
    const end=e.path[0];
    if(e.pos.distanceTo(end)<.06)e.path=null;
    else e.pos.addScaledVector(end.clone().sub(e.pos).normalize(),.055)
   }
   const a=e.actor;
   a.root.position.copy(e.pos);
   a.rig.dt=.05;a.rig.update(.05,a.root,()=>0,true);a.afterPose?.(a)
  }
 }
 return {job,site,g,s,step}
}
test('real rifle rig carries both visible anchors from the truck, turns at the desk and returns empty',()=>{
 const {job,site,s,step}=fixture();
 step();assert(!job.enemy);
 s.started=true;step(42);assert(job.working);
 assert(job.cuff.distanceTo(job.bolt)>.2);
 const {root}=job.enemy.actor;
 assert.deepEqual(root.getObjectByName('Inspection cuff').getWorldPosition(new Vector3()),job.cuff);
 assert.deepEqual(root.getObjectByName('Seized cloth').getWorldPosition(new Vector3()),job.bolt);
 step(80);assert(job.working);assert(job.enemy.pos.distanceTo(site.counter)<.1);
 assert(Math.abs(job.enemy.faceYaw)>3);
 step(54);assert(!job.working);assert.equal(job.cuff,null);
 step(74);assert(job.working);job.dispose();assert(!root.children.length)
});
test('combat releases the rifle, calm resumes work, truck departure ends it',()=>{
 const {job,s,g,step}=fixture();
 s.started=true;step(34);const e=job.enemy;
 g.ai.alert='combat';e.state='combat';step();assert(!job.working);
 assert.equal(e.duty,null);assert.equal(e.actor.rig.parcelGrip,null);
 e.state='post';g.ai.alert='calm';step(42);assert(job.working);
 s.departed=true;step();assert(!job.working);assert.equal(e.duty,null)
});
for(const status of ['dead','yielded'])test(status+' inspector stays lost after restore',()=>{
 const {job,s,g,step}=fixture();
 s.started=true;step(30);const e=job.enemy;
 if(status==='dead'){e.alive=false;e.state='dead'}else e.yielded=true;
 step();assert(job.lost);job.snapshot();g.ai.enemies.length=0;job.restore();
 step(45);assert(job.lost);assert(!job.enemy)
});
