import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Box3} from 'three';
import {buildLineRooms} from '../src/city/subsurface-line-rooms.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {Physics} from '../src/core/physics.js';
import {Motor} from '../src/player/motor.js';
import {Nav} from '../src/core/nav.js';

test('line halls support four exits, patrols and screened workstations',async()=>{
 const x=-848,y=9,z=-525,at=(a,b,h=1)=>new Vector3(x+a,y+h,z+b);
 const B=new Batch(),C=new Colliders(),ph=new Physics();
 let rooms;
 B.at(x,y,z,0,()=>rooms=buildLineRooms(B,C,{at}));
 assert.ok(rooms.inside(x+3,z+15)&&!rooms.inside(x+3,z+5));
 assert.ok(rooms.walls.every(w=>w.length===4&&w.every(Number.isFinite)));
 // Model the last two metres of platform outside the four entrances.
 C.box('stone',x-10,y,z+6,100,1,2);
 ph.build(C.build());
 const nav=new Nav(ph);
 await nav.build(new Box3(at(-61,4,0),at(41,27,5)),{skip:['ceiling']});
 function route(points){
  const motor=new Motor(ph),p=at(...points[0]);
  motor.grounded=true;
  for(const q of points.slice(1)){
   const to=at(...q),delta=to.clone().sub(p).setY(0),n=Math.ceil(delta.length()/.065);
   assert.ok(nav.path(p,to),'navigation to '+q);
   delta.multiplyScalar(60/n);
   for(let i=0;i<n;i++)motor.move(p,delta.clone(),1.78,1/60);
   assert.ok(to.distanceTo(p)<.1,'physical route to '+q+' stopped at '+[p.x-x,p.z-z])
  }
 }
 route([[-48,6],[-48,9.5],[-35,9.5],[-35,21.3],[-24,21.3],[-16,21.3],[-16,6]]);
 route([[16,6],[16,12],[10,12],[10,13.75],[10,12],[16,12],[16,16],[34,16],[34,18.5],[34,15],[32,15],[32,6]]);
 route([[-31,13],[-19,13],[-19,21],[-31,21],[-31,13]]);
 route([[27,17],[19,17],[19,22],[27,22],[27,17]]);
 for(const [x,z,a,b,h] of [[-35,9.5,-35,8.23,2.4],[-24,21.3,-24,20,2.08],[10,13.75,10,14.66,2.07],[34,18.5,34,19.45,2.17]]){
  assert.ok(ph.lineOfSight(at(x,z,2.6),at(a,b,h)),'work surface '+x)
 }
 assert.ok(!ph.lineOfSight(at(-31,13,2.6),at(-35,9.5,2.6)));
 assert.ok(!ph.lineOfSight(at(19,17,2.6),at(10,13.75,2.6)));
 assert.ok(!ph.lineOfSight(at(27,22,2.6),at(34,18.5,2.6)));
 assert.ok(!ph.lineOfSight(at(-6,21,2.6),at(1,21,2.6)))
});
