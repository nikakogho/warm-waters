import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {publicPassage} from '../src/ai/public-passage.js';
import {look,hear} from '../src/ai/perception.js';
import stairs from '../src/missions/stairs.js';
import baths from '../src/missions/baths.js';
import {CITY_LANES} from '../src/world/maps/old-town-road.js';

function street(mission=stairs){
 const pos=new Vector3(-464,25.65,-131.5),player={pos,alive:true,mode:'walk'},weapons={holstered:true};
 const occupation={wanted:false};
 const ctx={mission,player,weapons,world:{MAP:{city:true},heightAt:()=>25.65},city:{occupation},vehicles:{}};
 const e={id:'street1',type:'rifleman',pos:new Vector3(-464,25.65,-121.5),eye:new Vector3(-464,27.25,-121.5),
  yaw:0,state:'post',alive:true,awareness:0,lastSeen:-99,mem:{pos:new Vector3()},stim:new Vector3()};
 const A={ctx,t:10,lastFight:-99,level:'calm',P:{active:true,pos,eye:pos.clone().setY(27.25),chest:pos.clone().setY(26.7),vis:1},
  running:true,enemies:[e],D:{detection:1},los:()=>true,apart:()=>false,bodies:[]};
 return {A,e,pos,ctx,player,weapons,occupation}
}
test('only unprovoked holstered walkers on the exit routes blend in, in campaign and replay',()=>{
 for(const mission of [stairs,baths])for(const replay of [false,true]){
  const {A,e,pos,ctx}=street(mission);if(replay)ctx.replayId=mission.id;
  for(const path of CITY_LANES)for(const [x,z] of path){pos.set(x,25.65,z);assert.ok(publicPassage(A,e))}
  for(const [x,z] of [[-464,-131.5],[-453,-137],[-451,-149],[-440,-152],[-431,-160],[-407,-194],[-84,21]]){
   pos.set(x,25.65,z);assert.ok(publicPassage(A,e));
   pos.y+=3;assert.ok(!publicPassage(A,e),'roof')
  }
  for(const [x,z] of [[-358,-109.8],[-457,-107],[-326,-18],[-313,-84],[-45,13],[-43,24],[-45,-29],[-10,14],[18,-47]]){
   pos.set(x,25.65,z);assert.ok(!publicPassage(A,e),'objective approach '+x+','+z)
  }
  ctx.world.MAP.city=false;pos.set(-464,25.65,-131.5);assert.ok(!publicPassage(A,e));
 }
});
test('ordinary steps do not provoke a guard, a drawn weapon does, and stowing cannot clear his suspicion',()=>{
 const {A,e,pos,weapons}=street();
 look(A,e,.1);hear(A,pos,18,'step');
 assert.equal(e.awareness,0);
 weapons.holstered=false;look(A,e,.1);assert.ok(e.rate>0);
 weapons.holstered=true;look(A,e,.1);assert.ok(e.rate>0)
});
test('drivers need a concealed sidearm and a civilian seat, and can still provoke a guard',()=>{
 const {A,e,ctx,weapons,player,pos}=street();
 const car=ctx.vehicles.mine={m:{paint:'sedan'}};
 player.mode='drive';player.crouched=true;player.handsBusy=true;weapons.holstered=false;weapons.hidden=true;
 look(A,e,.1);hear(A,pos,30,'engine');assert.equal(e.awareness,0);
 for(const paint of ['green','truck','apc','sand']){
  car.m.paint=paint;assert.ok(!publicPassage(A,e))
 }
 car.m.paint='taxi';assert.ok(publicPassage(A,e));
 ctx.vehicles.driver={post:true};assert.ok(!publicPassage(A,e));
 ctx.vehicles.driver.post=false;weapons.hidden=false;assert.ok(!publicPassage(A,e));
 weapons.hidden=true;hear(A,pos,20,'glass');assert.ok(e.awareness>.3)
});
test('no neutral shortcut during an alert, search, body carry or stealth action',()=>{
 for(const [owner,patch] of [
  ['A',{search:{on:true}}],['A',{level:'combat'}],['A',{squad:{known:true}}],['A',{raised:true}],['A',{lastFight:9}],
  ['occupation',{wanted:true}],['player',{mode:'climb'}],['player',{carrying:{}}],['player',{crouched:true}],['player',{hidden:true}],
  ['player',{handsBusy:true}],['player',{sprinting:true}],['e',{state:'alarm'}],['e',{state:'suspicious'}],['e',{state:'investigate'}],
  ['e',{mem:{known:true}}],['e',{id:'relief'}],['e',{streetPost:true}]
 ]){
  const f=street();Object.assign(f[owner],patch);
  assert.ok(!publicPassage(f.A,f.e),owner+JSON.stringify(patch))
 }
});

test('a close pass on a public street does not count as aggression',()=>{
 const {A,e,pos}=street();
 e.pos.copy(pos);e.pos.z+=.91;e.eye.copy(e.pos);e.eye.y+=1.6;
 A.P.noise=.5;A.t+=1;
 hear(A,pos,6,'step');look(A,e,.1);
 assert.equal(e.awareness,0);
 A.ctx.weapons.holstered=false;look(A,e,.1);assert.ok(e.rate>0);
});
