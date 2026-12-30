import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {streetCrowd,crowdOf} from '../src/city/pedestrians.js';
import {installResistance} from '../src/city/resistance.js';
import {hearCourier} from '../src/city/courier-look.js';

function scene(pair=false){
 const w={x:-650,z:-551,dx:1,dz:0,span:60,phase:20,seed:3,pair};
 const p={pos:new Vector3(-630,0,-549.1),mode:'walk',addInteractable(q){if(q.id==='street-contact')this.offer=q}};
 const guard={pos:new Vector3(-640,0,-551),alive:true};
 const g={player:p,bus:new Bus(),world:{uptown:{survey:true},groundAt:()=>0},
  mission:{id:'stairs'},story:{roaming:true},vehicles:{cars:[]},weapons:{holstered:true},
  ai:{alert:'calm',enemies:[guard]},city:{life:{walkers:[w]},weather:{hour:9}},
  actors:{spawn:()=>({root:new Group(),play(name){this.clip=name},setMove(v){this.speed=v},aimAt(pos){this.target=pos?.clone()}})},
  physics:{lineOfSight(){g.checks++;return !g.wall}},checks:0};
 const crowd=streetCrowd(g,[w]),a=installResistance(g);
 g.bus.emit('reset');crowd(.01);a.update(1);
 const [actor,other]=w.actors;
 const run=n=>{for(let i=0;i<n;i++)crowd(1/30)};
 return {g,w,p,actor,other,a,guard,run}
}
test('contact listens and nods, checks the actual patrol once, then leaves with the same route and reward',()=>{
 const {p,w,a,actor,guard,g,run}=scene();
 const start=w.phase;
 assert.ok(p.offer.enabled());p.offer.onUse();
 assert.equal(a.report('liberty').intel,2);assert.equal(a.snapshot().contactIn,90);
 run(21);assert.equal(w.pose,'listen');assert.equal(actor.speed,0);
 assert.equal(actor.target.z,p.pos.z);const high=actor.target.y;
 run(5);assert.ok(actor.target.y<high-.32);
 const facing=actor.root.rotation.y;
 run(24);assert.equal(g.checks,1);assert.equal(actor.target.x,guard.pos.x);
 assert.ok(Math.abs(facing-actor.root.rotation.y)<=.851);
 guard.pos.x+=2;run(5);assert.notEqual(actor.target.x,guard.pos.x);
 assert.equal(w.phase,start);run(12);
 assert.ok(!actor.target&&!w.courier&&w.phase>start&&actor.speed>0)
});
test('partners keep their spacing and a wall hides the patrol',()=>{
 const {g,w,p,actor,other,run}=scene(true);
 g.wall=true;w.wait=6;w.chat=true;
 p.offer.onUse();run(48);
 assert.equal(g.checks,1);assert.ok(actor.target.x>actor.root.position.x);
 assert.ok(!other.target&&Math.abs(actor.root.position.distanceTo(other.root.position)-1.04)<.001);
 run(20);assert.ok(!actor.target&&w.wait>3&&actor.speed===0&&other.speed===0)
});
test('a shot, inspection or stream-out clears the courier focus immediately',()=>{
 for(const event of ['shot','held','leave']){
  const {g,w,p,actor,run}=scene();
  p.offer.onUse();run(25);assert.ok(actor.target);
  if(event==='shot')g.bus.emit('shot',{pos:p.pos});
  if(event==='held')crowdOf(g).hold(w);
  if(event==='leave'){p.pos.z+=200;run(10)}
  assert.ok(!actor.target&&!w.courier,event)
 }
});
test('the courier never overwrites ongoing interactions, crossings or handoffs',()=>{
 for(const extra of [{cross:true},{browsing:true,hatch:{}},{paper:{},chat:true},{watch:{}},{resting:true}]){
  const w={...extra,wait:.85};hearCourier(w);assert.equal(w.wait,.85);assert.ok(!w.courier)
 }
});
