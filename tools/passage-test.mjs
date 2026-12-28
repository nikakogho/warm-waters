import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {refusal,arrival,travel} from '../src/city/passage.js';

function setup(){
 const free=new Set(['baths','stairs']);
 return {
  free,state:'playing',world:{groundAt:()=>5},ai:{alert:'calm',enemies:[]},
  story:{roaming:true},player:{pos:new Vector3(0,5,0),mode:'walk',grounded:true,alive:true,teleport(at){this.pos.copy(at)}},
  weapons:{holstered:true},canTravel:()=>true,input:{tap(key){assert.equal(key,'map')}},ui:{},
  physics:{depenetrate:()=>({})},nav:{nearest:v=>v},
  city:{territories:{liberated:id=>free.has(id)},occupation:{},activities:{target:()=>null,locations:[{x:-355,z:-100}]},
   pin:{},footpath:[{}],save:()=>true,requestSave(){this.requested=true}}
 }
}
test('both ends must be liberated and the route cannot be a local escape shortcut',()=>{
 const g=setup();
 assert.match(refusal(g,'vera'),/Liberate/);assert.match(refusal(g,'baths'),/Already/);
 assert.equal(refusal(g,'stairs'),'');g.free.delete('baths');assert.match(refusal(g,'stairs'),/Depart/)
});
test('a live challenge, job, pursuit, operation, combat or ride prevents departure',()=>{
 for(const edit of [
  g=>g.story.roaming=false,g=>g.city.activities.target=()=>({}),g=>g.city.occupation.wanted=true,
  g=>g.ai.alert='red',g=>g.canTravel=()=>false,g=>g.player.grounded=false,g=>g.player.handsBusy=true,
  g=>g.player.mode='drive',g=>g.weapons.holstered=false,g=>g.city.funicular={active:true},g=>g.metro={active:true},
  g=>g.city.occupation.inspection={active:true},g=>g.city.save=()=>false
 ]){
  const g=setup();edit(g);assert.ok(travel(g,'stairs'),String(edit));assert.equal(g.player.pos.x,0)
 }
});
test('a blocked landing or guard near the destination prevents travel',()=>{
 const g=setup();g.ai.enemies.push({alive:true,pos:new Vector3(-355,5,-100)});
 assert.equal(arrival(g,'stairs'),undefined);
 g.ai.enemies=[];g.physics.depenetrate=()=>({wall:true});assert.ok(travel(g,'stairs'));
 g.physics.depenetrate=()=>({});g.nav.nearest=()=>null;assert.ok(travel(g,'stairs'))
});
test('a successful transfer clears stale routes and queues a destination save',()=>{
 const g=setup();assert.equal(travel(g,'stairs'),'');assert.equal(g.player.pos.x,-355);
 assert.equal(g.city.pin,null);assert.equal(g.city.footpath,null);assert.equal(g.city.requested,true)
});
