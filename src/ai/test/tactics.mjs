// node --test src/ai/test/tactics.mjs — pure rule checks. For full integration run tools/check.mjs --only tactics.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {resolvePlate,PLATE,HELMET,takedownTarget} from '../targets.js';
import {look} from '../perception.js';
import {createCombat} from '../../player/combat.js';
const v=(...a)=>new THREE.Vector3(...a);
test('exposed parts bypass the plate and helmet absorbs frontal headshots until broken, every compass direction',()=>{
 for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]){
  const e={type:'heavy',yaw,armor:PLATE,helmet:HELMET};
  const hit=(sign,part='body',weapon='ak')=>resolvePlate(e,{part,weapon,dir:v(Math.sin(yaw)*sign,0,Math.cos(yaw)*sign)},40);
  // Rear flank bypasses front plate with 1.5x bonus; limbs and explosives bypass both plates.
  assert.equal(hit(-1),60);assert.equal(hit(1,'arms'),40);assert.equal(hit(1,'body','explosion'),40);
  assert.equal(e.armor,PLATE);assert.equal(e.helmet,HELMET);
  // Intact Altyn helmet absorbs 80% of headshot damage until broken, then exposed head takes full damage.
  assert.equal(hit(1,'head')+hit(1,'head')+hit(1,'head'),120-HELMET);
  assert.equal(e.helmet,0);assert.equal(hit(1,'head'),40);
  // Intact chest plate absorbs 75% of frontal chest hits until shattered, then exposed torso takes full damage.
  assert.equal(hit(1)+hit(1)+hit(1)+hit(1),160-PLATE);
  assert.equal(e.armor,0);assert.equal(hit(1),40);
 }
});
test('a heavy must be flanked even before he notices you',()=>{
 const e={type:'heavy',pos:v(),yaw:0,alive:true,awareness:0};
 const A={enemies:[e],t:1,los:()=>true};
 assert.equal(takedownTarget(A,v(0,0,-1),Math.PI),null);
 assert.equal(takedownTarget(A,v(0,0,1),0),e);
});
test('rooftop advantage does not apply downhill, in search, or to the same extent against snipers',()=>{
 function rate(dy,state='post',type='rifleman',blocked=false){
  const e={eye:v(),yaw:0,type,state,lastSeen:-3,awareness:0,calmT:0};
  const P={eye:v(0,dy,-8),chest:v(0,dy-.5,-8),vis:1,lit:-1,active:true};
  look({P,D:{detection:1},ctx:{},t:1,los:()=>!blocked,bodies:[]},e,.1);
  return e.rate
 }
 assert.equal(rate(8),0);assert.ok(rate(-8)>0);assert.ok(rate(8,'search')>0);
 assert.ok(rate(8,'post','sniper')>0);assert.equal(rate(8,'search','sniper',true),0);
});
test('a committed drop misses through glass, over a void, or if the guard escapes',()=>{
 function drop({blocked=false,moves=false,voidBelow=false,alert=false}={}){
  const e={pos:v(),alive:true,sees:alert?1:0,state:alert?'combat':'post'};
  const P={pos:v(0,3,.6),vel:v(0,-12,0),mode:'walk',yaw:0,setHands(){},makeNoise(){}};
  let press=true;
  const ctx={THREE,bus:{emit(){},on(){}},camera:new THREE.PerspectiveCamera(),input:{pressed:()=>press},
   ai:{enemies:[e],takedown:q=>{q.alive=false}},world:{},physics:{lineOfSight:()=>true,raycast:()=>blocked}};
  const motor={support:()=>({y:0,hit:!voidBelow}),fits:()=>true,resolve(){}};
  const c=createCombat(ctx,P,{motor},{punch(){}});
  c.update(.05);assert.equal(e.alive,true);press=false;
  if(moves)e.pos.x=3;
  for(const h of [2.46,1.86,1.09]){P.pos.y=h;c.update(.05)}
  return !e.alive
 }
 assert.ok(drop());assert.ok(!drop({moves:true}));assert.ok(!drop({voidBelow:true}));
 assert.ok(!drop({blocked:true}));assert.ok(!drop({alert:true}));
});
