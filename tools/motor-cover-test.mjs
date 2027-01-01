import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {installMotorCover} from '../src/city/motor-cover.js';
import {hear} from '../src/ai/perception.js';

let clock=0;
function setup(){
 const at=(x,z=0,y=0)=>new Vector3(x,y,z);
 const truck={army:'truck',id:'supply-2',speed:7,mesh:{visible:true,position:at(1,6)}};
 const p={pos:at(0),grounded:true,mode:'walk',noise:.62};
 const g={bus:new Bus(),player:p,city:{life:{traffic:[truck]},occupation:{wanted:true}},
  world:{uptown:{survey:true,ground:()=>0}},physics:{lineOfSight:()=>true,raycast:()=>null}};
 const cover=g.city.motorCover=installMotorCover(g);
 const soldier=x=>({streetPost:true,alive:true,state:'post',pos:at(x),eye:at(x,0,1.6),stim:at(0),awareness:0});
 const near=soldier(2),far=soldier(7),other=soldier(-11);
 const A={ctx:g,t:clock+=50,running:true,enemies:[far],los:()=>true,apart:()=>false};
 cover.update(.13);
 function pulse(kind='step',radius=14){
  for(let n=0;n<4;n++){A.t+=.3;hear(A,p.pos,radius,kind)}
 }
 return {g,truck,cover,p,A,near,far,other,pulse,at}
}
test('Only the listener close to a moving motor loses the step. Touch and foot noise stay live',()=>{
 const {A,p,near,far,other,pulse}=setup();
 A.enemies.push(near,other);pulse();
 assert.equal(far.awareness,0);assert.ok(other.awareness>0);assert.equal(near.heard,'step');
 assert.equal(p.noise,.62);
 pulse('slide');assert.equal(far.heard,'slide')
});
test('The ordinary street exemption still applies. Wanted streets outside the engine window still hear footsteps',()=>{
 const {g,truck,far,pulse}=setup();
 g.city.occupation.wanted=false;truck.speed=0;pulse();assert.equal(far.awareness,0);
 g.city.occupation.wanted=true;pulse();assert.equal(far.heard,'step')
});
test('Enclosures, other floors, idle or seized vehicles and other sources confer no cover',()=>{
 for(const change of [
  q=>q.p.pos.y=5,q=>q.far.pos.y=5,q=>q.p.grounded=false,q=>q.p.mode='climb',
  q=>q.g.physics.raycast=()=>true,q=>q.g.physics.lineOfSight=()=>false,
  q=>q.truck.speed=4,q=>q.truck.mesh.visible=false,q=>q.truck.army=null,
  ...['captured','away','held','wreck','driverOut','stop','ghost'].map(k=>q=>q.truck[k]=true)
 ]){
  const q=setup();change(q);q.pulse();assert.equal(q.far.heard,'step',String(change))
 }
 const {far,cover,p}=setup();assert.equal(cover.masks(far,new Vector3(4,0,0)),false);
 far.state='combat';assert.equal(cover.masks(far,p.pos),false)
});
test('Shots are never damped. The mixer tracks the two closest military motors and clears at pause',()=>{
 const {A,g,truck,cover,pulse,at}=setup();
 let shots=0;A.heardFight=()=>shots++;pulse('shot');assert.equal(shots,4);
 for(const x of [10,9,3,4])g.city.life.traffic.push({...truck,id:'apc-'+x,mesh:{visible:true,position:at(x)}});
 cover.update(.2);assert.deepEqual(cover.engines.map(c=>c.id).sort(),['apc-3','apc-4']);
 g.bus.emit('state',{state:'paused'});assert.ok(cover.engines.every(c=>!c.source))
});
