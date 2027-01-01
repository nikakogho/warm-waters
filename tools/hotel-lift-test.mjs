import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Bus} from '../src/core/bus.js';
import {Physics} from '../src/core/physics.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {Motor} from '../src/player/motor.js';
import {createInteract} from '../src/player/interact.js';
import {buildHotel} from '../src/city/hotel-architecture.js';
import {installHotelLift,liftStops} from '../src/city/hotel-lift.js';

function setup(){
 const B=new Batch(),C=new Colliders(),physics=new Physics(),yaw=-.78,c=Math.cos(yaw),d=Math.sin(yaw);
 const s={x:-1428,z:-1754,y:38.25,yaw,at:(x,z,h=0)=>new THREE.Vector3(s.x+c*x+d*z,s.y+h,s.z+c*z-d*x),
  local:(x,z)=>[(x-s.x)*c-(z-s.z)*d,(x-s.x)*d+(z-s.z)*c]};
 C.box('stone',s.x,s.y-1,s.z,52,1,52,yaw);
 B.at(s.x,0,s.z,yaw,()=>buildHotel(B,C,s));physics.build(C.build());
 const p={alive:true,grounded:true,mode:'walk',pos:s.at(0,-5),vel:new THREE.Vector3(),yaw,pitch:0};
 let press=false;
 const g={THREE,bus:new Bus(),physics,scene:new THREE.Scene(),player:p,city:{},ai:{enemies:[]},state:'playing',
  input:{down:()=>press,pressed:a=>a==='interact'&&press},settings:{},world:{uptown:{iveria:s},markers:{},materials:{opaque:new THREE.MeshBasicMaterial()}}};
 const interact=createInteract(g,p,{},{}),lift=installHotelLift(g);
 function reset(){interact.reset();g.bus.emit('reset');lift.update(.02)}
 reset();
 function aim(q){
  p.yaw=Math.atan2(p.pos.x-q.x,p.pos.z-q.z);
  interact.update(.1);return interact.current
 }
 function use(q,id){
  const cur=aim(q);assert.equal(cur?.id,id);
  press=true;interact.update(.1);press=false;interact.update(.1)
 }
 function button(i,k){
  const j=[0,1,2].filter(v=>v!==i).indexOf(k);
  return s.at(j?.32:-.32,-11.39,liftStops[i].h+1.23)
 }
 function trip(i,k){
  assert.equal(lift.state.from,i);
  const start=p.pos.clone(),motor=new Motor(physics);
  use(button(i,k),'iveria-'+i+'-to-'+k);
  assert.equal(p.mode,'scene');assert.equal(lift.active,true);
  const from=liftStops[i].h,to=liftStops[k].h;
  let last=from,steps=0;
  while(lift.active&&steps++<900){
   lift.update(1/50);
   assert.equal(p.pos.x,start.x);assert.equal(p.pos.z,start.z);
   const y=p.pos.y-s.y;
   assert.ok(Math.abs(y-last)<.16&&(to-from)*(y-last)>=-1e-6);
   assert.ok(Math.abs(lift.state.y-y)<1e-6);
   for(const [n,{h}] of liftStops.entries()){
    const open=physics.lineOfSight(s.at(0,-8.6,h+1.5),s.at(0,-7,h+1.5));
    assert.equal(open,!lift.active&&n===k,JSON.stringify([n,k,lift.state,[...physics.parts.keys()]]))
   }
   last=y
  }
  assert.ok(steps>100);assert.equal(p.mode,'walk');assert.equal(p.pos.y,to+s.y);
  for(let n=0;n<=20;n++){
   const q=s.at(0,-9.6+n*.18,to);
   assert.ok(motor.fits(q,1.78));assert.ok(Math.abs(motor.support(q,.4,.5).y-q.y)<.003)
  }
 }
 return {s,p,lift,trip,g,button,reset,aim,use}
}

test('Real panel E selects both destinations at all three stops; cab stays continuous and landing doors interlock',()=>{
 const {s,p,trip}=setup();p.pos.copy(s.at(0,-9.6));
 for(const [i,j] of [[0,1],[1,2],[2,0],[0,2],[2,1],[1,0]])trip(i,j)
});
test('Calling from above moves an empty car. A restored interior always opens its own landing',()=>{
 const {s,p,lift,use,reset,g}=setup();
 p.pos.copy(s.at(1.37,-6,72));use(s.at(1.37,-7.45,73.26),'iveria-2-call');
 assert.equal(lift.active,false);assert.equal(lift.state.to,2);
 for(let n=0;n<800;n++)lift.update(.02);
 assert.equal(lift.state.from,2);assert.equal(lift.state.phase,'open');assert.deepEqual(p.pos,s.at(1.37,-6,72));
 p.pos.copy(s.at(.3,-8.1,64));reset();
 assert.equal(lift.state.from,1);assert.ok(g.physics.lineOfSight(s.at(0,-8.6,65),s.at(0,-7,65)))
});
test('Door obstruction, physical escort, and a cutscene all prevent boarding safely',()=>{
 const {s,p,g,button,lift,use,aim}=setup();
 p.pos.copy(s.at(0,-9.6));
 g.ai.enemies.push({alive:true,pos:s.at(0,-7.74)});
 use(button(0,2),'iveria-0-to-2');assert.equal(lift.active,false);
 g.ai.enemies.length=0;g.city.prisons={active:true};
 assert.match(aim(button(0,2)).deny,/escort/);
 g.city.prisons.active=false;g.city.secondKey={active:true};
 assert.match(aim(button(0,1)).deny,/escort/);assert.equal(lift.active,false);
 g.city.secondKey.active=false;assert.equal(aim(button(0,1)).deny,null);
 p.mode='scene';assert.equal(aim(button(0,2)),null)
});
