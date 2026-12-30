import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3} from 'three';
import {walkerArt} from '../src/city/base-walker-art.js';

test('engineering walker stays within its short chassis, with two planted pads and linked pivots',()=>{
 const a=walkerArt(),root=a.root,group=name=>root.children.filter(m=>m.name==='walker-'+name);
 assert.ok(!root.parent&&root.children.length<=15);
 assert.ok(root.children.reduce((sum,m)=>sum+m.geometry.index.count/3,0)<7000);
 const feet=group('pad'),upper=group('thigh'),lower=group('shin');
 assert.equal(feet.length,4);
 for(const [speed,turn] of [[0,0],[4.5,0],[-2.5,0],[0,-1.45],[4.5,1.45]]){
  for(let i=0;i<22;i++){
   a.step(1/45,speed,turn);
   const b=new Box3().expandByObject(root,true);
   assert.ok(b.min.y>-.001&&b.max.y<=2.35&&b.min.x>=-1.43&&b.max.x<=1.43&&b.min.z>=-1.82&&b.max.z<=1.9);
   assert.ok(feet.filter(m=>m.position.y<.001).length>=2);
   for(let j=0;j<4;j++){
    const pivot=m=>new Vector3(0,-.601,0).applyMatrix4(m.matrixWorld);
    assert.ok(pivot(upper[j]).distanceTo(lower[j].position)<1e-6);
    assert.ok(pivot(lower[j]).distanceTo(feet[j].position.clone().add(new Vector3(0,.19,0)))<1e-6);
   }
  }
 }
 a.ram();a.step(.125,0,0);
 assert.ok(group('blade')[0].position.z>.24);
 a.step(0,0,0);assert.equal(group('blade')[0].position.z,0);
 a.disable();a.ram();a.step(.125,4,0);
 assert.ok(feet.every(p=>p.position.y===0));
 a.disable(false);a.step(.125,4,0);
 assert.ok(feet.some(p=>p.position.y>0));
});
