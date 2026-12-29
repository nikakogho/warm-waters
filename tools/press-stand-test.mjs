import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {buildPressStand} from '../src/city/press-stand.js';
import {buildRibbon} from '../src/city/ribbon.js';
import {buildings} from '../src/world/frontage-data.js';

const data=JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url)));
const u=buildRibbon({heightAt:()=>8.52},{quad(){}},{quad(){}},null,null,data);
const scene=new T.Scene(),h=buildPressStand(u,scene);
test('press backs onto an actual facade and leaves a public route past the patrols',()=>{
 assert.equal(buildPressStand(u,scene),h);
 assert.equal(scene.children.length,1);
 const wall=buildings.find(([id])=>id===16743)[3];
 const edge=new T.Line3(...wall.slice(1,3).map(([x,z])=>new T.Vector3(x,0,z)));
 for(const [q,d,rise] of [[h.stand,48,0],[h.seal,73.6,1.1]]){
  const p=q.clone();p.y=0;
  assert.ok(p.distanceTo(edge.closestPointToPoint(p,true,new T.Vector3()))<1.1);
  assert.ok(Math.abs(q.y-u.ground(q.x,q.z)-rise)<.01);
  const approach=h.at(d,7.55);
  assert.ok(approach.distanceTo(q)<2.1&&h.inside(approach.x,approach.z));
 }
 for(const d of [48,73.6])for(const side of [-7,0,4.8]){
  const p=h.at(d,side);
  assert.ok(!h.inside(p.x,p.z))
 }
 for(const route of h.patrols)for(let i=0;i<route.length;i++)for(let j=0;j<=100;j++){
  const p=route[i].clone().lerp(route[(i+1)%route.length],j/100);
  assert.ok(u.navWhere(p.x,p.z)&&Number.isFinite(u.ground(p.x,p.z)));
  assert.ok(u.distance(p.x,p.z)>10&&u.distance(p.x,p.z)<13);
 }
});
test('pickup and publication share a bounded, culled batch and restore both editions',()=>{
 const mesh=name=>scene.getObjectByName(name);
 h.update(h.stand);assert.ok(h.group.visible);
 h.group.updateMatrixWorld(true);
 let tris=0,meshes=0;
 h.group.traverse(m=>{
  if(!m.isMesh)return;
  tris+=m.geometry.index.count/3;meshes++;
  const p=m.geometry.attributes.position;
  for(let i=0;i<p.count;i++){
   const v=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);
   assert.ok(Number.isFinite(v.y)&&u.distance(v.x,v.z)>13.1,'stand intrudes on walking line')
  }
 });
 assert.ok(tris<2000&&meshes<=5);
 assert.ok(mesh('Press seal').visible&&mesh('Closed press').visible&&!mesh('Free press').visible);
 h.collect(true);h.liberate(true,'index');
 assert.ok(!mesh('Press seal').visible&&!mesh('Closed press').visible&&mesh('Free press').visible);
 const uv=mesh('Free press').geometry.attributes.uv;
 const index=uv.getY(0);h.liberate(true,'schedule');assert.notEqual(index,uv.getY(0));
 h.collect(false);h.liberate(false);
 assert.ok(mesh('Press seal').visible&&mesh('Closed press').visible);
 h.update(new T.Vector3());assert.ok(!h.group.visible);
 console.log({tris,meshes})
});
