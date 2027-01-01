import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Bus} from '../src/core/bus.js';
import {createInteract} from '../src/player/interact.js';
import {createFinds} from '../src/weapons/finds.js';
import {ATTACH,DEFS} from '../src/weapons/defs.js';

// ground: y of the street and its normal at a place; level unless a test says otherwise
const LEVEL={y:()=>0,n:()=>new THREE.Vector3(0,1,0)};
const hill=(slope,flat=()=>false)=>({y:x=>flat(x)?0:slope*x,n:x=>flat(x)?new THREE.Vector3(0,1,0):new THREE.Vector3(-slope,1,0).normalize()});
function fixture(ground=LEVEL){
 const bus=new Bus(),V=THREE.Vector3,player={alive:true,pos:new V(),mode:'walk',yaw:0,pitch:0};
 const markers={medkits:[new V()],ammoCrates:[new V(10,0,0)]};
 let tap=false,clear=true;
 const ctx={THREE,bus,player,world:{markers},nav:{nearest:p=>p.clone().setY(ground.y(p.x))},input:{pressed:()=>tap,down:()=>tap},
  physics:{lineOfSight:()=>clear,raycast:(p,d)=>d.y<0?{point:p.clone().setY(ground.y(p.x)),normal:ground.n(p.x)}:null}};
 const interact=createInteract(ctx,player,{},{}),mounted=new Set();
 const weapons={has:(id,a)=>mounted.has(id+' '+a),def:id=>DEFS[id],
  fit(a,id){assert.ok(ATTACH[a].fits[id]);mounted.add(id+' '+a);return id}};
 const finds=createFinds(ctx,weapons,{mats:{},mk:make=>make()});
 function reset(){interact.reset();mounted.clear();bus.emit('reset')}
 reset();
 return {finds,player,weapons,reset,clear:v=>clear=v,tick(v=false){tap=v;interact.update(.1)}}
}

for(const id of ['reddot','suppressor'])test(id+' keeps its original placement, lifts out with the wrap, and leaves the bare shell',()=>{
 const {finds,player,weapons,reset,clear,tick}=fixture();
 const s=finds.spots[id],anchor=id==='reddot'?0:10;
 assert.ok(Math.abs(s.pos.distanceTo(new THREE.Vector3(anchor,0,0))-1.8)<1e-6);
 const wrap=s.thing.getObjectByName('tool wrap');
 assert.equal(wrap.children.length,1);
 const bounds=new THREE.Box3().setFromObject(s.g,true);
 assert.ok(Math.abs(bounds.max.y-.35)<.01);
 player.pos.copy(s.pos);player.pos.z+=1.2;
 clear(false);tick(true);assert.equal(finds.left[id],1);assert.equal(player.promptText,null);
 clear(true);tick();assert.match(player.promptText,/Take the (red dot sight|suppressor)/);
 tick(true);tick();assert.ok(weapons.has('ak',id));
 assert.equal(finds.left[id],0);assert.equal(s.thing.visible,false);assert.equal(s.g.visible,true);
 assert.equal(player.promptText,null);
 const saved=finds.snapshot();reset();assert.ok(s.thing.visible);
 finds.restore(saved);assert.equal(s.thing.visible,false);
 clear(false);reset();assert.equal(s.g.visible,false);assert.equal(finds.left[id],0)
});

test('on a street that slopes everywhere the tin lies along the ground and can be taken',()=>{
 // The Stairs in the shared city: about 19 degrees round the second ammunition box
 const {finds,player,weapons,tick}=fixture(hill(.35)),s=finds.spots.reddot;
 assert.ok(s,'placed');assert.equal(finds.left.reddot,1);
 const up=new THREE.Vector3(0,1,0).applyQuaternion(s.g.quaternion);
 assert.ok(up.distanceTo(hill(.35).n(0))<1e-6,'its floor lies on the slope');
 assert.ok(Math.abs(s.pos.y-.35*s.pos.x)<1e-6);
 player.pos.copy(s.pos);player.pos.z+=1.2;
 tick();assert.match(player.promptText,/Take the red dot sight/);
 tick(true);assert.ok(weapons.has('ak','reddot'));assert.equal(finds.left.reddot,0)
});

test('level ground further off is still preferred to a slope nearby',()=>{
 const {finds}=fixture(hill(.35,x=>x>3.5&&x<8)),s=finds.spots.reddot;
 assert.ok(s.pos.x>3.5);assert.equal(s.pos.y,0);
 assert.ok(new THREE.Vector3(0,1,0).applyQuaternion(s.g.quaternion).y>1-1e-9)
});

test('ground too steep to lay a tin on gets none',()=>{
 const {finds}=fixture(hill(.55));assert.equal(finds.left.reddot,0);assert.equal(finds.spots.reddot,undefined)
});
