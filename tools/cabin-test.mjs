// Saloon and taxi: the rear tyres stay out of the cabin and the wheel opening, and there is a bench.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildCar} from '../src/vehicles/model.js';
import {variants} from '../src/vehicles/transport.js';
import {ARCH} from '../src/vehicles/coachwork.js';
import {CAR} from '../src/vehicles/tune.js';
const V=(...a)=>new T.Vector3(...a),kinds=['sedan','taxi'];
const solid=k=>new T.Mesh(buildCar({},k).body.geometry,new T.MeshBasicMaterial({side:T.DoubleSide}));
test('no part of a rear tyre can be seen from the front seats, at rest or on a hard bump',()=>{
 for(const kind of kinds){
  const m=solid(kind),kit=variants[kind];
  for(const ex of [-.38,.38])for(const hub of [-.24,-.13])for(const s of [-1,1])for(const x of [.62,.74,.86])for(let i=0;i<24;i++){
   const q=V(s*x,hub+.385*Math.sin(i*Math.PI/12),kit.axle+.385*Math.cos(i*Math.PI/12)),eye=V(ex,kit.eye[1],kit.eye[2]),d=q.clone().sub(eye),n=d.length();
   assert.ok(new T.Raycaster(eye,d.normalize(),0,n-.001).intersectObject(m)[0],[kind,ex,hub,s,x,i].join(' '))
  }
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
