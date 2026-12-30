import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Bus} from '../src/core/bus.js';
import {createInteract} from '../src/player/interact.js';
import {createFinds} from '../src/weapons/finds.js';
import {ATTACH,DEFS} from '../src/weapons/defs.js';

function fixture(){
 const bus=new Bus(),V=THREE.Vector3,player={alive:true,pos:new V(),mode:'walk',yaw:0,pitch:0};
 const markers={medkits:[new V()],ammoCrates:[new V(10,0,0)]};
 let tap=false,clear=true;
 const ctx={THREE,bus,player,world:{markers},nav:{nearest:p=>p},input:{pressed:()=>tap,down:()=>tap},
  physics:{lineOfSight:()=>clear,raycast:(p,d)=>d.y<0?{point:p.clone().setY(0),normal:new V(0,1,0)}:null}};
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
