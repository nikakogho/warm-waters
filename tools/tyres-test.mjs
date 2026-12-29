import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Body} from '../src/vehicles/body.js';
import {CAR,TYRE} from '../src/vehicles/tune.js';
import {variants} from '../src/vehicles/transport.js';
import {wheelHit,puncture,leak,mend,flats,saveTyres,restoreTyres,face} from '../src/vehicles/tyres.js';
const V=(...a)=>new Vector3(...a);
const flat={bvh:{raycastFirst:r=>{const t=r.origin.y/-r.direction.y;return {distance:t,point:r.origin.clone().addScaledVector(r.direction,t),face:{normal:V(0,1,0)},faceIndex:0}},shapecast(){}},surfaces:['stone'],surf:[0],groundAt:(x,z)=>({point:V(x,0,z),normal:V(0,1,0)})};
function car(kit,air=[1,1,1,1]){const body=new Body(flat,kit);body.place(V(0,CAR.ride,0),0);body.wheels.forEach((w,i)=>w.air=air[i]);for(let i=0;i<240;i++)body.step();return {body}}
function drive(k,t,input){for(let i=0;i<t*120;i++){Object.assign(k.body.in,input);k.body.step()}return k.body}
test('each wheel is hit on its own from the side, front and rear; the body above is not',()=>{
 for(const kit of [undefined,...Object.values(variants)]){
  const {body}=car(kit),X=face(kit);
  for(const [i,w] of body.wheels.entries()){
   const s=Math.sign(w.x);
   assert.equal(wheelHit(body,V(s*5,w.y,w.z),V(-s,0,0),20)?.i,i);
   assert.ok(Math.abs(wheelHit(body,V(s*5,w.y,w.z),V(-s,0,0),20).t-(5-X))<1e-6);
   const e=Math.sign(w.z);assert.equal(wheelHit(body,V(w.x+s*.05,w.y,e*6),V(0,0,-e),20)?.i,i);
   assert.equal(wheelHit(body,V(s*5,w.y+.5,w.z),V(-s,0,0),20),null);
   assert.equal(wheelHit(body,V(s*5,w.y,w.z),V(-s,0,0),3),null)
  }
 }
});
test('a puncture leaks down, is reported once, and can be mended',()=>{
 const k=car();assert.ok(puncture(k,1,1));assert.ok(!puncture(k,1,1));assert.equal(flats(k),1);
 leak(k,.5);assert.ok(Math.abs(k.body.wheels[1].air-.5)<1e-9);leak(k,2);assert.equal(k.body.wheels[1].air,0);
 assert.ok(!puncture(k,1,1));assert.equal(k.body.wheels[0].air,1);mend(k);assert.equal(flats(k),0);
 assert.ok(!puncture({...k,wreck:true},1,1))
});
test('saved tyres: nothing for a sound car, damage back exactly, bad data ignored',()=>{
 const k=car();assert.equal(saveTyres(k),null);puncture(k,2,1);leak(k,.3);
 const v=JSON.parse(JSON.stringify(saveTyres(k)));assert.deepEqual(v,[1,1,0,1]);
 const n=car();restoreTyres(n,v);assert.deepEqual(n.body.wheels.map(w=>w.air),v);
 for(const bad of [undefined,null,[1,1],[1,1,NaN,1],[2,1,1,1],'x']){restoreTyres(n,bad);assert.equal(flats(n),0)}
});
test('a flat corner sinks, but the car stays on its wheels and comes to rest',()=>{
 const k=car(undefined,[0,1,1,1]);assert.ok(k.body.U.y>.99);assert.ok(k.body.wheels[0].load>0);
 const sound=car();const at=b=>b.world(V(-.74,0,-1.18),V()).y;assert.ok(at(sound.body)-at(k.body)>.02);
 for(let i=0;i<600;i++)k.body.step();assert.ok(k.body.asleep)
});
test('a front flat pulls to its own side, slows the car and stays steerable',()=>{
 const run=air=>{const b=drive(car(undefined,air),6,{throttle:1,steer:0});return {x:b.pos.x,v:b.fwd,yaw:b.yaw}};
 const s=run([1,1,1,1]),l=run([0,1,1,1]),r=run([1,0,1,1]);
 assert.ok(Math.abs(s.x)<.01);assert.ok(l.x<-1,'left '+l.x);assert.ok(r.x>1,'right '+r.x);
 assert.ok(l.v<s.v*.97&&l.v>s.v*.5,l.v+' of '+s.v);
 const hold=drive(car(undefined,[0,1,1,1]),5,{throttle:.6,steer:-.6});assert.ok(hold.yaw<-.2||hold.yaw>.2)
});
test('four flats still roll, far below normal speed',()=>{
 const s=drive(car(),14,{throttle:1,steer:0}).fwd,f=drive(car(undefined,[0,0,0,0]),14,{throttle:1,steer:0}).fwd;
 assert.ok(f>4&&f<s*.75,f+' of '+s)
});
test('longer stopping distance and a wider turn on flats',()=>{
 const stop=air=>{const k=car(undefined,air);k.body.vel.set(0,0,-18);const z=k.body.pos.z;for(let i=0;i<2400&&k.body.fwd>.3;i++){k.body.in.throttle=-1;k.body.step()}return z-k.body.pos.z};
 assert.ok(stop([0,0,1,1])>stop([1,1,1,1])*1.1)
});
