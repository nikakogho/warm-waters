import test from 'node:test';
import assert from 'node:assert/strict';
import {Batch,Colliders} from '../src/world/batch.js';
import {buildLounge} from '../src/city/hotel-lounge.js';

test('lobby furnishings fit the guest route at rotated hotel coordinates',()=>{
 const B=new Batch(),C=new Colliders();
 const s={x:-712,z:1172,y:27,yaw:Math.PI/2,at:(x,z,h)=>({x:-712+z,y:27+h,z:1172-x})};
 B.at(s.x,0,s.z,s.yaw,()=>buildLounge(B,C,s));
 function check(p){
  for(let i=0;i<p.length;i+=3){
   const x=s.z-p[i+2],z=p[i]-s.x,h=p[i+1]-s.y;
   assert.ok(h>=0 && h<2.5);
   assert.ok(x>=-19 && x<=-6 && z>=-3 && z<=9 || x>=7 && x<=20 && z>=4 && z<=10);
  }
 }
 let budget=0;
 for(const [key,buf] of B.b){
  assert.match(key,/^opaque\|1\|/);
  check(buf.p.subarray(0,buf.v*3));
  budget+=buf.v/2;
 }
 assert.ok(budget>2500 && budget<=4000);
 assert.equal(C.s.wood.length,8*12*9);
 check(C.s.wood);
});
