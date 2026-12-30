import {Group,Vector3,Quaternion} from 'three';
import assert from 'node:assert/strict';
import test from 'node:test';
import {Bus} from '../src/core/bus.js';
import {streetCrowd} from '../src/city/pedestrians.js';
import {Rig} from '../src/actors/rig.js';
import {NB,B} from '../src/actors/bones.js';
import {resolved} from '../src/actors/types.js';

function setup(){
 const w={x:0,z:0,dx:1,dz:0,span:40,seed:1040,pair:true,phase:10};
 const soldier={alive:true,pos:new Vector3(51,0,0)};
 const g={bus:new Bus(),weapons:{holstered:true},vehicles:{cars:[]},player:{pos:new Vector3(5,0,0),mode:'walk'},
  ai:{enemies:[soldier]},city:{weather:{hour:11},territories:{liberated:()=>g.free},life:{traffic:[]}},
  rays:0,physics:{lineOfSight(){g.rays++;return !g.obstructed}},world:{groundAt:()=>0},
  actors:{spawn(_,o){
   const rig=new Rig(resolved('civilian',o).spec,new Float32Array(NB*16),true);rig.snap=true;
   return {root:new Group(),rig,scale:1,play:p=>rig.play(p),setMove:s=>rig.vf=s}
  }}};
 const tick=streetCrowd(g,[w]);
 function run(n){
  for(let i=0;i<n;i++){
   tick(1/30);
   for(const a of w.actors){
    a.rig.dt=1/30;a.rig.update(1/30,a.root,()=>0,false);a.afterPose?.(a,4)
   }
  }
 }
 run(105);
 const paper=w.actors[1].root.getObjectByName('Tailor · The Voice');
 assert.equal(w.pose,'read');assert.ok(paper.visible);assert.ok(paper.scale.x>.20&&paper.scale.x<.37);
 assert.ok(paper.position.y>1.17&&paper.position.y<1.5);
 return {w,g,run,soldier,paper}
}
test('street paper folds only when the uniform comes into sight and stays tucked after it passes',()=>{
 const {g,w,run,soldier,paper}=setup();
 assert.equal(g.rays,0);g.obstructed=true;soldier.pos.x=17;run(12);
 assert.equal(w.pose,'read');assert.ok(g.rays>0&&g.rays<=2);
 g.obstructed=false;run(9);assert.equal(w.pose,'tuck');
 soldier.pos.x=50;run(18);assert.ok(!paper.visible);assert.notEqual(w.pose,'read');
 run(230);assert.equal(paper.parent,null);assert.ok(!w.actors[1].afterPose);
});
test('a liberated street ignores uniforms but gunfire still interrupts both readers',()=>{
 const {g,w,run,soldier,paper}=setup();g.free=true;soldier.pos.x=16;run(20);
 assert.equal(g.rays,0);assert.equal(w.pose,'read');assert.ok(paper.visible);
 g.bus.emit('shot',{pos:soldier.pos});run(1);assert.equal(w.pose,'panic');
 assert.equal(paper.parent,null);assert.ok(!w.actors[1].afterPose)
});
test('only a live army patrol interrupts the reading, no actor or paper left on streaming out',()=>{
 const {g,w,run,paper}=setup();
 const car={army:'apc',away:true,mesh:{position:new Vector3(18,0,0)}};
 g.city.life.traffic.push(car);run(9);assert.equal(w.pose,'read');
 car.away=false;run(9);assert.equal(w.pose,'tuck');
 g.player.pos.x=500;run(12);assert.equal(paper.parent,null);assert.equal(w.actors.length,0)
});
test('a passing rooftop guard or surrendered soldier does not interrupt the conversation below',()=>{
 const {g,w,run,soldier,paper}=setup();
 soldier.pos.set(17,6,0);run(10);soldier.yielded=true;soldier.pos.y=0;run(10);
 assert.equal(g.rays,0);assert.equal(w.pose,'read');assert.ok(paper.visible)
});
test('palms do not cross while opening or tucking the paper in any street body',()=>{
 for(let variant=0;variant<6;variant++){
  const rig=new Rig(resolved('civilian',{variant}).spec,new Float32Array(NB*16),true);
  const root=new Group();rig.snap=true;
  function grip(b){
   const palm=new Vector3(b===B.handR?-.016:.016,-.069,0);
   return palm.applyQuaternion(new Quaternion().fromArray(rig.Q,4*b)).x+rig.X[b*3]
  }
  for(const clip of ['readPaper','tuckPaper']){
   rig.play(clip);
   for(let step=0;step<(clip==='readPaper'?45:14);step++){
    rig.dt=1/30;rig.update(rig.dt,root,()=>0,false);
    assert.ok(grip(B.handR)-grip(B.handL)>.05,variant+' '+clip+' '+step)
   }
  }
 }
});
