import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Civilians} from '../src/story/civilians.js';
const V=THREE.Vector3;
// First legs of the survey c2 -> extraction Nav.path, bake 6a5ba73f.
// Walk through the real corner and onto the straight before raising the gun.
const path=[[-44.5,1.93,-29.5],[-41.5,1.69,-24.5],[-41.5,2.36,-16.5],[-41.5,3.56,-8.5],[-41.5,5.26,-.5]].map(v=>new V(...v));
function approach(){
 const actor={root:new THREE.Group(),setMove(speed,_,low){this.speed=speed;this.low=low}};
 const pos=new V(-41.5,2,-20),direction=new V(0,0,1),g={
  THREE,mission:{id:'baths'},player:{mode:'walk',pos,eye:()=>pos.clone().setY(pos.y+1.4)},
  actors:{spawn:()=>actor},world:{markers:{cages:[{id:'c2',who:'zaira',pos:new V(-45.5,2,-29)}],extraction:{pos:new V(-9.5,2.57,14)}}},
  physics:{raycast:()=>null,lineOfSight:()=>true},nav:{path:()=>path},
  camera:{getWorldDirection:d=>d.copy(direction)},weapons:{aiming:false},stats:{shots:0},ai:{alert:'notice'}
 };
 const civ=new Civilians(g);civ.reset();const c=civ.free('c2');
 const step=n=>{for(let i=0;i<n;i++)civ.update(1/30)};
 step(270);
 assert.equal(c.i,2);assert.equal(c.pos.x,-41.5);assert.ok(c.pos.z<-20.7);
 return {g,c,pos,direction,step,actor};
}
test('Zaira waits behind the shooter, advances on aim change and retains combat freeze',()=>{
 const {g,c,step,actor,direction}=approach();
 g.weapons.aiming=true;step(30);
 assert.ok(c.pos.z<-20.65&&c.pos.z>-21.3);assert.equal(actor.speed,0);assert.ok(actor.low);
 const z=c.pos.z;direction.set(0,-1,0);g.ai.alert='combat';step(10);assert.equal(c.pos.z,z);
 g.ai.alert='search';step(10);assert.ok(c.pos.z>z+.6);
});
test('wait before crossing the muzzle, keep moving if already in the lane',()=>{
 const {g,c,pos,direction,step}=approach();
 pos.set(-44,2,-20);direction.set(1,0,0);g.weapons.aiming=true;
 step(25);assert.ok(c.pos.z<-20.65&&c.pos.z>-21.3);
 direction.set(0,0,1);step(16);assert.ok(Math.abs(c.pos.z+20)<.2);
 direction.set(1,0,0);step(20);assert.ok(c.pos.z>-19);
});
test('a recent shot only interrupts briefly',()=>{
 const {g,c,pos,step,actor}=approach();
 pos.z=c.pos.z+1;g.stats.shots++;step(13);assert.equal(actor.speed,0);
 step(10);assert.equal(actor.speed,2.1);
});
test('no waiting through walls, steam, high aim, holstering or in another mission',()=>{
 for(const change of [
  ({g})=>g.physics.lineOfSight=()=>false,({g})=>g.city={steam:{blocks:()=>true}},
  ({direction})=>direction.set(0,1,0),({g})=>g.weapons.holstered=true,({g})=>g.mission.id='stairs'
 ]){
  const a=approach();a.g.weapons.aiming=true;change(a);a.step(40);assert.ok(a.c.pos.z>-20);
 }
});
