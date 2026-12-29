import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Mesh,Raycaster} from 'three';
import {glazing} from '../src/vehicles/coachwork.js';
import {variants} from '../src/vehicles/transport.js';
import {createWindows,saveWindows,restoreWindows} from '../src/vehicles/windows.js';
const V=(...a)=>new Vector3(...a);
const kinds=Object.entries(variants).filter(([,kit])=>!kit.bike).map(([key,kit])=>{const g=glazing(key,kit);return {key,kit,g,w:createWindows(g)}});
const mid=v=>V(...[0,1,2].map(k=>v.q.reduce((s,q)=>s+q[k]/4,0)));
test('each pane is found on its own from outside, and from the seat outwards',()=>{
 for(const {key,kit,w} of kinds){
  assert.deepEqual(w.panes.map(v=>[Math.sign(Math.round(v.n[0]*2)),Math.sign(Math.round(v.n[2]*2))].join()),['0,-1','1,0','0,1','-1,0'],key);
  for(const [i,v] of w.panes.entries()){
   const m=mid(v),n=V(...v.n),o=m.clone().addScaledVector(n,5),d=n.clone().negate(),h=w.cross(o,d);
   assert.equal(h.i,i,key);assert.ok(Math.abs(h.t-5)<1e-5);assert.equal(w.cross(o,d,4),null);
   const eye=V(...kit.eye);assert.equal(w.cross(eye,m.clone().sub(eye).normalize(),1e9,true)?.i,i,key+' from the seat')
  }
  assert.equal(w.cross(V(5,0,0),V(-1,0,0)),null,'the door below is not glass')
 }
});
test('a broken pane leaves shards round an open middle; the others stay whole',()=>{
 for(const {key,g,w} of kinds){
  const mesh=new Mesh(g),ray=(v)=>{const m=mid(v).addScaledVector(V(...v.q[0]).sub(V(...v.q[1])),.03),n=V(...v.n);return new Raycaster(m.clone().addScaledVector(n,3),n.negate()).intersectObject(mesh).length};
  assert.equal(ray(w.panes[1]),1);assert.ok(w.break(1));assert.ok(!w.break(1));
  assert.equal(ray(w.panes[1]),0,key);for(const i of [0,2,3])assert.equal(ray(w.panes[i]),1,key);
  assert.ok(g.index.count>18&&[...g.index.array].every(i=>i<g.attributes.position.count));assert.ok(g.attributes.position.array.every(Number.isFinite));
  w.mend();assert.equal(g.index.count,24);assert.equal(ray(w.panes[1]),1)
 }
});
test('saves: nothing while whole, broken panes back, open scout and bad data ignored',()=>{
 const k={view:{windows:kinds[0].w}};assert.equal(saveWindows(k),null);kinds[0].w.break(0);kinds[0].w.break(3);
 const v=JSON.parse(JSON.stringify(saveWindows(k)));assert.deepEqual(v,[1,0,0,1]);kinds[0].w.mend();restoreWindows(k,v);assert.deepEqual(saveWindows(k),v);
 for(const bad of [null,undefined,[1],'x',[2,'1',true,NaN]]){restoreWindows(k,bad);assert.equal(saveWindows(k),null)}
 assert.equal(saveWindows({view:{}}),null);restoreWindows({view:{}},[1,1,1,1])
});
