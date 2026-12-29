// Saloon and taxi: the rear tyres stay out of the cabin and the wheel opening, and there is a bench.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildCar} from '../src/vehicles/model.js';
import {variants} from '../src/vehicles/transport.js';
import {ARCH,FLOOR} from '../src/vehicles/coachwork.js';
import {CAR} from '../src/vehicles/tune.js';
const V=(...a)=>new T.Vector3(...a),kinds=['sedan','taxi'],tall=['bus','truck'];
const solid=k=>new T.Mesh(buildCar({},k).body.geometry,new T.MeshBasicMaterial({side:T.DoubleSide}));
test('no part of a rear tyre can be seen from the front seats, at rest or on a hard bump',()=>{
 for(const kind of [...kinds,...tall])for(const axle of tall.includes(kind)?[-1,1]:[1]){
  const m=solid(kind),kit=variants[kind];
  for(const ex of [-.38,.38])for(const hub of [-.24,-.13])for(const s of [-1,1])for(const x of [.62,.74,.86])for(let i=0;i<24;i++){
   const q=V(s*x,hub+.385*Math.sin(i*Math.PI/12),axle*kit.axle+.385*Math.cos(i*Math.PI/12)),eye=V(ex,kit.eye[1],kit.eye[2]),d=q.clone().sub(eye),n=d.length();
   assert.ok(new T.Raycaster(eye,d.normalize(),0,n-.001).intersectObject(m)[0],[kind,ex,hub,s,x,i].join(' '))
  }
 }
});
test('van and light truck: a low floor, seats above it, walls below the windows, open wheel arches, a clear road',()=>{
 for(const kind of tall){
  const m=solid(kind),kit=variants[kind],hit=(o,d,far=3)=>new T.Raycaster(o,d.normalize(),0,far).intersectObject(m)[0],front=kit.eye[2];
  const down=(x,z)=>hit(V(x,1.05-CAR.ride,z),V(0,-1,0))?.point.y+CAR.ride;
  for(const [x,z] of [[.30,-1.42],[.47,-1.42],[-.44,-1.5],...(kind==='bus'?[[0,.6],[0,1.6],[.3,.6]]:[[.4,-.4],[0,-.3]])])assert.ok(Math.abs(down(x,z)-FLOOR)<.02,kind+' floor '+[x,z,down(x,z)]);
  const cushion=hit(V(.38,1.2-CAR.ride,front),V(0,-1,0)).point.y+CAR.ride;assert.ok(cushion>FLOOR+.3&&cushion<1.03,'seat '+cushion);
  for(const s of [-1,1])for(const y of [.7,.95,1.2])for(const z of [-.7,-.3])assert.ok(hit(V(s*.7,y-CAR.ride,z),V(s,0,0),.4),kind+' wall '+[s,y,z]);
  for(const s of [-1,1])for(const a of [-1,1])for(const dz of [-.3,-.1,0,.1,.3])assert.ok(!hit(V(s*2,.38-CAR.ride,a*kit.axle+dz),V(-s,0,0),2-.875),kind+' wheel hidden '+[s,a,dz]);
  const eye=V(...kit.eye);for(let a=-.3;a<=.35;a+=.05)for(const y of [.1,0,-.15,-.22])assert.ok(!hit(eye,V(a,y,-1),30),kind+' road '+[a.toFixed(2),y])
 }
});
test('the housing clears the tyre',()=>{
 const {x,w,r}=CAR.wheel;assert.ok(ARCH.x<x-w/2-.02);
 for(let i=0;i<=12;i++){const a=i*Math.PI/12,y=-.13+CAR.ride-ARCH.y+r*Math.sin(a),z=r*Math.cos(a);if(y>0)assert.ok((y/ARCH.h)**2+(z/ARCH.z)**2<1,'angle '+i)}
});
test('one bench across the car, below the rear window sill, wheel openings open from outside',()=>{
 for(const kind of kinds){
  const m=solid(kind),kit=variants[kind],down=x=>new T.Raycaster(V(x,.4,.95),V(0,-1,0),0,2).intersectObject(m)[0]?.point.y+CAR.ride;
  for(const x of [-.5,-.1,.1,.5])assert.ok(Math.abs(down(x)-.685)<.03,kind+' seat '+x+' '+down(x));
  // from the side at hub height: nothing in front of the wheel, as far in as the tyre's outer face
  for(const s of [-1,1])for(const dz of [-.3,0,.1,.3]){const h=new T.Raycaster(V(s*2,.38-CAR.ride,kit.axle+dz),V(-s,0,0),0,2-.87).intersectObject(m)[0];assert.ok(!h,kind+' '+s+' '+dz)}
  // between the front seats, out of the rear window over the bench
  const eye=V(0,kit.eye[1],.5);assert.ok(!new T.Raycaster(eye,V(0,-.02,1).normalize(),0,12).intersectObject(m)[0],'view back');
 }
});

test('tapered city cars keep a full tint on shards and share their road wheels',()=>{
 const taxi=buildCar({},'taxi'),saloon=buildCar({},'sedan');
 assert.equal(taxi.wheels[0].m.geometry,saloon.wheels[0].m.geometry);
 for(const car of [taxi,saloon]){
  const nodes=[];
  car.root.traverse(o=>{if(o.isMesh)nodes.push(o)});
  const glass=nodes.find(m=>m.material.transparent),a=glass.geometry.attributes;
  assert.equal(nodes.length,7);
  assert.equal(a.position.count,a.color.count);
  assert.ok(a.position.getX(1)>a.position.getX(5)&&a.color.getY(1)<a.color.getY(5));
  for(let i=0;i<4;i++)car.windows.break(i);
  assert.ok(glass.geometry.index.count>24);
  for(const i of glass.geometry.index.array)assert.ok(Number.isFinite(a.color.getX(i)));
  car.windows.mend();assert.equal(glass.geometry.index.count,24)
 }
});
