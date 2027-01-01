import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3} from 'three';
import {outfitFor} from '../src/actors/wardrobe.js';
import {Bus} from '../src/core/bus.js';
import {installResidents} from '../src/city/residents.js';
import {streetCrowd} from '../src/city/pedestrians.js';

function fixture(){
 const actors=[];
 const g={state:'playing',scene:new Group(),bus:new Bus(),story:{},city:{weather:{hour:10},save:()=>true},
  world:{groundAt:()=>10},nav:{nearest:v=>v,path:(a,b)=>[a,b]},vehicles:{cars:[]},
  player:{pos:new Vector3(-127,10,29),mode:'walk',addInteractable(){}},physics:{raycast:()=>null},ai:{alert:'calm'},
  actors:{spawn(type,{variant,id,outfit}){
   const a={root:new Group(),key:type+variant,id,outfit:outfitFor(type+variant,{id,outfit}),setOutfit(v){this.outfit=v},setWeaponVisible(){},play(){},dispose(){},setMove(){}};
   actors.push(a);return a
  }}};
 return {g,actors}
}

test('Vakhtang and the first Baths walker retain distinct faces after streaming',()=>{
 const {g}=fixture(),r=installResidents(g);
 const pair=()=>r.people.filter(q=>q.id==='n0'||q.id==='w0').map(q=>q.actor);
 r.update(.1);
 assert.notEqual(pair()[0].outfit,pair()[1].outfit);
 const first=pair().map(a=>[a.id,a.key]);
 assert.deepEqual(first,[['resident-w0','civilian3'],['resident-n0','civilian0']]);
 g.player.pos.set(500,10,500);r.update(.1);
 assert.ok(pair().every(a=>!a));
 g.player.pos.set(-127,10,29);r.update(.1);
 assert.deepEqual(pair().map(a=>[a.id,a.key]),first)
});

test('the same two pooled actors keep distinct outfits when reassigned to distant pairs',()=>{
 const {g,actors}=fixture();
 const groups=[2,9].map((seed,i)=>({x:350*i,z:0,dx:1,dz:0,span:30,phase:4,pair:true,seed,side:1}));
 const run=streetCrowd(g,groups);
 const see=i=>{
  g.player.pos.set(350*i,10,6);run(.4);
  const pair=groups[i].actors;
  assert.equal(pair.length,2);assert.notEqual(pair[0].outfit,pair[1].outfit);
  return pair.map(a=>a.outfit)
 };
 const a=see(0),b=see(1);
 assert.notDeepEqual(a,b);assert.deepEqual(see(0),a);assert.equal(actors.length,2)
});
