import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,BufferGeometry,BufferAttribute} from 'three';
import {MeshBVH} from 'three-mesh-bvh';
import {Body,collide} from '../src/vehicles/body.js';
import {CAR,BIKE} from '../src/vehicles/tune.js';
import {variants} from '../src/vehicles/transport.js';
import {lean} from '../src/vehicles/bike.js';
import {fixWheel} from '../src/vehicles/engine.js';
import {puncture,leak,flats,flatTyres} from '../src/vehicles/tyres.js';
const V=(...a)=>new Vector3(...a);
// a plane, sloping sideways by `k`
const ground=(k=0)=>{const n=V(-k,1,0).normalize();return {bvh:{raycastFirst:r=>{const t=(k*r.origin.x-r.origin.y)/(r.direction.y-k*r.direction.x);return t>0?{distance:t,point:r.origin.clone().addScaledVector(r.direction,t),face:{normal:n},faceIndex:0}:null},shapecast(){}},surfaces:['stone'],surf:[0],groundAt:x=>({point:V(x,k*x,0),normal:n})}};
const bike=(ridden=true,k=0)=>{const b=new Body(ground(k),variants.bike);b.place(V(0,CAR.ride,0),0);b.ridden=ridden;return b};
const run=(b,t,input={},each)=>{Object.assign(b.in,{throttle:0,steer:0,hand:false},input);for(let i=0;i<t*120;i++){b.step();each?.()}return b};
test('it stands on its stand, falls asleep and stays there',()=>{
 const b=run(bike(false),6);assert.ok(b.asleep);assert.ok(Math.abs(-lean(b)-BIKE.stand)<.05,lean(b));assert.ok(b.pos.length()<.8);
 const s=run(bike(false,.15),6);assert.ok(Math.abs(-lean(s)-BIKE.stand)<.08,lean(s));assert.ok(Math.hypot(s.pos.x,s.pos.z)<.6,s.pos.x)
});
test('straight and upright at full throttle, faster than the saloon off the line',()=>{
 const b=run(bike(),12,{throttle:1});assert.ok(Math.abs(b.pos.x)<.5&&Math.abs(lean(b))<.02);assert.ok(b.fwd>28&&b.fwd<34,b.fwd);
 const a=run(bike(),3,{throttle:1}).fwd,c=new Body(ground(),variants.sedan);c.place(V(0,CAR.ride,0),0);assert.ok(a>run(c,3,{throttle:1}).fwd);
 run(b,6,{throttle:-1});assert.ok(b.fwd<1)
});
test('it leans into the turn, both ways alike, and comes up again',()=>{
 for(const v of [6,14,24]){const got=[];
  for(const s of [1,-1]){const b=run(bike(),.5);while(b.fwd<v)run(b,.05,{throttle:1});let most=0,worst=1;run(b,2.5,{throttle:.35,steer:s},()=>{most=Math.max(most,-s*lean(b));worst=Math.min(worst,b.U.y)});
   assert.ok(most>.2&&most<1,v+' lean '+most);assert.ok(worst>.5,'fell at '+v+' '+worst);got.push(most);run(b,2);assert.ok(Math.abs(lean(b))<.06,'after '+lean(b))}
  assert.ok(Math.abs(got[0]-got[1])<.05,got.join())}
});
test('left is left',()=>{const b=run(bike(),2,{throttle:1});run(b,1,{throttle:.3,steer:1});assert.ok(b.pos.x<-1,b.pos.x);assert.ok(lean(b)<0)});
test('handbrake, slope and quick changes of side do not throw it over',()=>{
 for(const k of [0,.25]){const b=run(bike(true,k),2.5,{throttle:1});let worst=1;for(let i=0;i<10;i++)run(b,.35,{throttle:.6,steer:i%2?1:-1,hand:i%4===3},()=>worst=Math.min(worst,b.U.y));assert.ok(worst>.45,k+' '+worst)}
});
// real triangles, so that the hull can lie on them
function floor(size=60){const g=new BufferGeometry(),p=[],n=8,q=size/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const x=-size/2+i*q,z=-size/2+j*q;p.push(x,0,z,x,0,z+q,x+q,0,z, x+q,0,z,x,0,z+q,x+q,0,z+q)}g.setAttribute('position',new BufferAttribute(new Float32Array(p),3));const bvh=new MeshBVH(g);return {bvh,surfaces:['stone'],surf:new Uint8Array(p.length/9),groundAt:(x,z)=>({point:V(x,0,z),normal:V(0,1,0)})}}
test('knocked over it stays on its side, sleeps, and is lifted by getting on',()=>{
 for(const [v,w] of [[0,1.8],[9,1.8],[6,-1.8]]){
  const b=new Body(floor(200),variants.bike);b.place(V(0,CAR.ride,0),0);run(b,1);b.ridden=v>0;while(b.fwd<v)run(b,.05,{throttle:1});b.ridden=false;b.down=1;b.wake();b.w.addScaledVector(b.B,w);run(b,8);
  assert.ok(b.U.y<.45,v+' up '+b.U.y);assert.ok(b.pos.y>.1&&b.pos.y<.5,'height '+b.pos.y);assert.ok(b.asleep,'awake '+b.speed+' '+b.w.length());assert.ok(Math.abs(b.B.y)<.25,'nose '+b.B.y);
  {const c=new Body(floor(200),variants.bike);c.place(b.pos,0);c.q.copy(b.q);c.q0.copy(b.q);c.axes();run(c,4);assert.ok(c.U.y<.5,'saved lying, loaded '+c.U.y)}
  b.ridden=true;b.wake();run(b,1.5);assert.ok(b.U.y>.97,'lifted '+b.U.y);assert.ok(Math.abs(b.pos.y-.62)<.2,b.pos.y);run(b,2,{throttle:1});assert.ok(b.fwd>8)
 }
});
test('a jump and a landing on a slant',()=>{const b=new Body(floor(200),variants.bike);b.place(V(0,2.2,0),0);b.ridden=true;b.vel.set(0,0,-12);b.w.set(0,0,.5);let worst=1;run(b,3,{throttle:.5},()=>worst=Math.min(worst,b.U.y));assert.ok(worst>.6,worst);assert.ok(b.U.y>.99);assert.ok(b.hitV<6.5,'landing hit '+b.hitV)});
test('light in a collision; a car hardly notices it',()=>{
 const g=ground(),b=new Body(g,variants.bike),c=new Body(g,variants.sedan);b.place(V(0,CAR.ride,0),0);c.place(V(0,CAR.ride,3.6),0);c.vel.z=-8;for(let i=0;i<120;i++){b.step();c.step();collide(b,c)}
 assert.ok(b.vel.z<-4,b.vel.z);assert.ok(c.vel.z<-4.5,c.vel.z)
});
test('one tyre is two rays',()=>{const k={body:bike()};assert.ok(puncture(k,2,1));leak(k,2);assert.equal(flats(k),2);assert.equal(flatTyres(k),1);assert.deepEqual(k.body.wheels.map(w=>w.air),[1,1,0,0]);k.spare=1;assert.equal(fixWheel(k,2),'spare');assert.equal(flats(k),0)});
