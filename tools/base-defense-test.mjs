import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Quaternion,Scene,Vector3} from 'three';
import {Rig} from '../src/actors/rig.js';
import {B,NB} from '../src/actors/bones.js';
import {resolved} from '../src/actors/types.js';
import {Bus} from '../src/core/bus.js';
import {bathsBase} from '../src/city/base-sites.js';
import {baseDefense} from '../src/city/base-defense.js';
import {baseDetail} from '../src/city/base-guards.js';
import {installBasePulse} from '../src/city/base-pulse.js';

function post(){
 const s=bathsBase(),m=baseDetail(s).find(q=>q.mount);
 s.gunner=m.id;s.powerOff=value=>s.dark=value;
 const c={prototypes:{jammed:()=>!!s.jam},steam:{blocks:()=>!!s.smoke},requestSave:()=>s.saved=true};
 const actions=new Map(),shots=[],e={...m,alive:true,baseMount:true,eye:s.at(-27,33,1.65),state:'combat',sees:1,tagged:true};
 const p={mode:'walk',alive:true,pos:s.at(0,48),grounded:true,eye:()=>p.pos.clone().setY(s.y+1.65),
  addInteractable(i){actions.set(i.id,i);return ()=>actions.delete(i.id)}};
 const guards={placed:new Map([[m.id,e]]),alerted:()=>!s.calm};
 const g={scene:new Scene(),player:p,city:c,bus:new Bus(),ai:{enemies:[e]},ui:{toast(){}},
  weapons:{enemyFire:(a,b,o)=>shots.push({a,b,...o})},physics:{lineOfSight:()=>!s.wall}};
 const d=baseDefense(g,[s],guards,()=>s.pass,()=>s.taken);
 const step=(n=1,on=true)=>{for(let i=0;i<n;i++)d.update(1/60,on)};
 const nearMiss=(distance=40)=>{
  const pos=p.eye(),dir=e.eye.clone().sub(pos).normalize();
  g.bus.emit('shot',{by:'player',pos,dir});
  g.weapons.lastShot={dir,distance};step()
 };
 return {s,e,g,p,guards,d,actions,step,shots,nearMiss}
}
test('crewed gun respects difficulty, follows the actual tagged soldier and pauses between bursts',()=>{
 const {g,e,step,shots}=post();
 g.difficulty={reaction:1,enemyDamage:.5};
 step(59);assert.equal(shots.length,0);
 step(57);assert.equal(shots.length,6);
 assert.ok(shots.every(q=>q.enemy===e&&q.type==='lmg'&&q.damage===6&&Math.abs(q.b.length()-1)<1e-5));
 assert(e.tagged&&e.busyT>0);step(20);assert.equal(shots.length,6);
 e.alive=false;step(120);assert.equal(shots.length,6)
});
test('never opens fire outside the walls, through cover or on a cleared approach',()=>{
 const t=post(),{s,e,g,p,step,shots}=t;
 for(const [obj,key,value] of [[s,'pass',true],[s,'calm',true],[s,'smoke',true],[s,'wall',true],[s,'jam',true],
  [e,'held',true],[e,'disarmed',true],[e,'yielded',true],[e,'state','search'],[e,'sees',0],[e,'stagger',1],
  [p,'pos',s.at(0,55)],[p,'pos',s.at(-35,37)],[p,'mode','struggle']]){
  const old=obj[key];obj[key]=value;step(95);assert.equal(shots.length,0,key);obj[key]=old
 }
 g.ai.enemies.push({alive:true,eye:s.at(-12,41.35,1.56)});step(90);assert.equal(shots.length,0);g.ai.enemies.pop();
 // The guard has a sightline, but the gun barrel is behind a low wall.
 g.physics.lineOfSight=a=>a===e.eye;step(80);assert.equal(shots.length,0);
 g.physics.lineOfSight=()=>true;step(75);assert(shots.length>0);
 s.smoke=true;const count=shots.length;step(20);assert.equal(shots.length,count);
 s.smoke=false;step(20);assert.equal(shots.length,count)
});
test('near misses have to cross the gun position to interrupt the burst',()=>{
 const {step,nearMiss,shots,e}=post();
 step(39);nearMiss(1);nearMiss(1);step(5);assert.equal(shots.length,1);
 nearMiss();nearMiss();assert(e.crouch);step(40);assert.equal(shots.length,1);
 step(60);assert(!e.crouch&&shots.length>1)
});
test('EMP stops shooting temporarily. A physical power cut persists across restore then reset and releases the rifleman',()=>{
 const {g,p,e,d,s,step,shots,actions}=post();
 s.jam=true;step(120);assert(d.muted(s));assert.equal(shots.length,0);assert.deepEqual(d.snapshot(),{});
 s.jam=false;step(70);assert(shots.length>0);
 const action=actions.get('base-power-'+s.id);
 assert(!action.enabled());p.pos.copy(s.at(-13,46.4));assert(action.enabled());
 action.onUse();step();assert(s.saved&&s.dark&&d.muted(s)&&!e.baseMount&&!actions.size);
 const saved=d.snapshot();d.restore({});assert(!d.muted(s));
 d.restore(saved);g.bus.emit('reset');step(120);assert(s.dark&&d.muted(s)&&!actions.size)
});
test('one pair of shared small meshes per site, no controls while away',()=>{
 const {g,p,s,step,actions}=post();
 step();assert.equal(actions.size,1);
 p.pos.copy(s.at(200,33));step();assert.equal(actions.size,0);
 assert(g.scene.children.every(o=>!o.visible));
 assert(g.scene.children.reduce((n,o)=>n+o.geometry.index.count/3,0)<800);
 p.pos.copy(s.at(0,48));step(10,false);assert(!actions.size)
});
test('the actual pulse reaches the tripod a few steps into the side gate, never from across the yard',()=>{
 for(const [x,z,muted] of [[-41,51,true],[-13,45,true],[0,53,false]]){
  const {g,d,s}=post();s.lab=s.at(0,-38);g.city.bases={sites:[s]};
  const pulse=g.city.prototypes=installBasePulse(g);
  assert(pulse.unlock(s.id));assert(pulse.activate(s.at(x,z)));
  assert.equal(d.muted(s),muted);
  pulse.update(13);assert(!d.muted(s))
 }
});
test('both palms follow the paired handles and release immediately at surrender',()=>{
 for(let variant=0;variant<4;variant++){
  const {s,e,step}=post(),root=new Group();
  const rig=new Rig(resolved('rifleman',{variant}).spec,new Float32Array(NB*16));
  e.actor={rig,setWeaponVisible(on){rig.weaponVis=on}};
  root.position.copy(e.pos);root.rotation.y=e.yaw;
  for(let frame=0;frame<12;frame++){
   step();rig.dt=1/60;rig.update(rig.dt,root,()=>s.y,false);
   for(const [i,h] of [B.handR,B.handL].entries()){
    const wrist=new Vector3().fromArray(rig.X,h*3);
    const contact=new Vector3(i?.038:-.038,-.078,.002)
     .applyQuaternion(new Quaternion().fromArray(rig.Q,h*4)).add(wrist).multiplyScalar(rig.scale)
     .applyEuler(root.rotation).add(root.position);
    const error=contact.distanceTo(rig.mountGrips.points[i]);
    assert(error<.01,'hand '+i+' off by '+error+' m')
   }
  }
  e.yielded=true;step();assert.equal(rig.mountGrips,null)
 }
});
