import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as T from 'three';
import {createCheckpoints} from '../src/story/checkpoint.js';
import {Input} from '../src/core/input.js';
import {Physics} from '../src/core/physics.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {createMovement} from '../src/player/movement.js';
import {createInteract} from '../src/player/interact.js';
import {createFlight} from '../src/player/flight.js';

const v=(...a)=>new T.Vector3(...a);
function run(ph,pos,yaw,dt,action='jump'){
 const input=Object.assign(Object.create(Input.prototype),{enabled:true,held:new Set(),edge:new Set(),up:new Set(),move:{x:0,y:0}});
 const events=[],offers=[],g={physics:ph,input,THREE:T,state:'playing',story:{roaming:true},bus:{on(){},emit:(k,e)=>{if(k==='player:flight')events.push(e.phase)}},
  world:{markers:{playerSpawn:{pos}},uptown:{survey:true},bounds:new T.Box3(v(-3000,-100,-4000),v(1000,500,500))}};
 const p={alive:true,pos:pos.clone(),yaw,vel:v(),speed:0,stepOffset:0,healing:0,makeNoise(){},setHands(){},damage(n){this.taken=n}};
 Object.assign(g,{player:p,weapons:{},ai:{alert:'calm',enemies:[]}});
 p.eye=()=>p.pos;
 const cp=createCheckpoints(g,g.story);
 const move=createMovement(g,p),ui=createInteract(g,p,move,{});
 p._={move};p.flight=createFlight(g,p);move.reset();assert.ok(p.grounded);
 input.set('forward',true);input.set('jump',true);
 let air=0;
 for(let i=0;i<15/dt;i++){
  if(i===2&&action)input.set('jump',false);
  if(p.flight.active||p.flight.fallHint)assert.equal(cp.quiet(true),false);
  if(p.flight.fallHint){
   offers.push(p.promptText);
   if(action){input.set(action,true);input.set('forward',false)}
  }
  if(p.mode==='flight'&&!p.flight.chute&&++air*dt>.7)input.set('jump',true);
  move.update(dt);ui.update(dt);input.endFrame();
  if(p.grounded&&(events.length||p.taken||i*dt>4))break
 }
 if(p.grounded)assert.ok(cp.quiet(true));
 return {p,events,offers}
}
function roof(h,wall=false){
 const ph=new Physics(),C=new Colliders();
 C.box('stone',0,-.5,0,400,1,400);
 C.box('stone',0,0,6,10,h,12);
 if(wall)C.box('stone',0,0,-14,10,h+1,2);
 ph.build(C.build());return ph
}
test('Space is a fresh press on descent, holding it never deploys. No chute on short hops.',()=>{
 for(const h of [4,12,34]){
  const {events,p,offers}=run(roof(h),v(0,h,1),0,1/60,null);
  assert.deepEqual(events,[]);assert.equal(!!offers.length,h>4);
  if(h>4)assert.ok(p.taken>90)
 }
});
test('ordinary roof and tall roof facing a wall offer only the parachute, at three frame rates',()=>{
 for(const dt of [1/30,1/60,1/144])for(const h of [12,36]){
  const {events,p,offers}=run(roof(h,h>30),v(0,h,1),0,dt);
  assert.deepEqual(offers,['[Space] Open parachute']);
  assert.deepEqual(events,['chute','land']);assert.ok(p.grounded&&!p.taken&&!p.flight.fallHint)
 }
});
test('long clear jump lets E glide before Space deployment',()=>{
 const {events,p,offers}=run(roof(45),v(0,45,1),0,1/60,'interact');
 assert.match(offers[0],/Wingsuit/);assert.deepEqual(events,['suit','chute','land']);
 assert.ok(p.grounded&&!p.taken&&p.pos.z< -30)
});
test('surveyed army roof to street through the movement and interaction loop',async()=>{
 globalThis.location={search:'?city=1&survey=1'};
 const {buildSurvey}=await import('../src/city/survey.js');
 const m=new T.MeshBasicMaterial(),C=new Colliders(),ph=new Physics(),fetch=globalThis.fetch;
 globalThis.fetch=async url=>new Response(await fs.readFile(url));
 let u;
 try{u=await buildSurvey({heightAt:()=>8.52},new Batch(),C,{opaque:m,cutout:m,farWall:m},new T.Scene())}finally{globalThis.fetch=fetch}
 ph.build(C.build());
 // Square facing east used to leave the collision ribbon in flight.
 for(const [id,yaw] of [['square',Math.PI/2],['square',-Math.PI/2],['camera',0],['hillfoot',Math.PI]]){
  const r=u.roofPosts.find(r=>r.id===id);
  const {events,p,offers}=run(ph,r.pos,yaw,1/60);
  assert.deepEqual(events,['chute','land'],id+' '+yaw);
  assert.ok(offers.length===1&&p.grounded&&!p.taken&&r.pos.y-p.pos.y>8&&p.pos.y>0)
 }
});
