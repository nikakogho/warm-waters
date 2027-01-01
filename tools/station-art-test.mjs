import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3} from 'three';
import {Batch} from '../src/world/batch.js';
import {stationArt} from '../src/city/station-art.js';

test('Shelter ornament fits two existing streamed cells without taking over the city texture budget',()=>{
 const B=new Batch();
 B.at(-904,15.5,-760,0,()=>stationArt(B));
 assert.equal(B.lod,0);assert.equal(B.M,null);
 assert.deepEqual([...B.b.keys()].sort(),['opaque|1|-21,-17','opaque|1|-21,-18']);
 assert.ok(B.tris()<=7000);
 for(const b of B.b.values()){
  assert.ok(b.p.subarray(0,3*b.v).every(Number.isFinite));
  assert.ok(b.u.subarray(0,2*b.v).every(Number.isFinite));
  assert.ok(b.x[0]>=-917&&b.x[3]<=-891&&b.x[1]>=15.5&&b.x[4]<=20.31&&b.x[2]>=-780&&b.x[5]<=-740)
 }
});

test('Walkways stay clear at guard height and leave the carbon sheet on the counter exposed',()=>{
 const B=new Batch();stationArt(B);
 const pos=[],faces=[];
 for(const {p,v} of B.b.values())for(let i=0;i<v;i+=4){
  const corners=Array.from({length:4},(_,k)=>new Vector3().fromArray(p,3*(i+k)));
  faces.push(new Box3().setFromPoints(corners));
  pos.push(...corners.map(q=>q.toArray()))
 }
 const clear=(lo,hi)=>{
  const path=new Box3(new Vector3(...lo),new Vector3(...hi));
  assert.ok(!faces.some(q=>path.intersectsBox(q)))
 };
 for(const x of [-5.5,0,6,11])clear([x-.5,.05,-18.5],[x+.5,2.2,18.5]);
 clear([-6,.05,11.5],[6.5,2.2,12.5]);
 clear([-9.57,.9,-12.26],[-8.93,1.5,-11.74]);
 for(const [x,y,z] of [[-12.65,1,3],[-9,1.4,19.8]])assert.ok(pos.some(([a,b,c])=>Math.hypot(x-a,y-b,z-c)<.25))
})
