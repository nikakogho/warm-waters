import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {buildRibbon} from '../src/city/ribbon.js';
import {buildFrontage} from '../src/city/frontage.js';
import {planeTree} from '../src/city/street-trees.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {L} from '../src/world/textures.js';

test('Parliament tree pits sit on the true walk, clear of both kerb and lawn',()=>{
 const data=JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url)));
 const noop={quad(){}},u=buildRibbon({heightAt:()=>8.52},noop,noop,null,null,data);
 const scene=new T.Scene(),m=new T.MeshBasicMaterial();
 buildFrontage({},new Batch(),new Colliders(),{opaque:m,cutout:m,farWall:m},scene,data,u);
 let n=0,first=Infinity,min=Infinity;
 for(const mesh of scene.children){
  if(!mesh.name.startsWith('w:avenue-opaque'))continue;
  const {position:p,fx,normal}=mesh.geometry.attributes;
  for(let i=0;i<p.count;i+=4){
   if(fx.array[4*i]!==L.leafLitter)continue;
   n++;
   assert.ok(normal.getY(i)>.9);
   const mid=[0,0,0];
   for(let j=i;j<i+3;j++){
    const x=p.getX(j),z=p.getZ(j),y=p.getY(j);
    assert.ok(Math.abs(y-u.ground(x,z)-.022)<.001);
    const d=u.distance(x,z);
    assert.ok(d>10.5&&d<15);
    first=Math.min(first,Math.hypot(x+900.97,z+865.07));
    mid[0]+=x/3;mid[1]+=y/3;mid[2]+=z/3
   }
   min=Math.min(min,mid[1]-u.ground(mid[0],mid[2]))
  }
 }
 assert.ok(first<11&&n>=80&&n<=240,'include the close tree and bound the number of beds');
 assert.ok(min>.003,'buried soil '+min)
});

test('tree wells add no collisions, extra material batches or tree silhouette changes',()=>{
 function tree(withBed){
  const B=new Batch({chunk:0}),C=new Colliders();
  planeTree(B,C,-901,24,-868,10,4,withBed?((x,z)=>24+.04*(x+901)+.09*(z+868)):undefined,1,-2);
  return {C,b:[...B.b.values()],keys:[...B.b.keys()]}
 }
 const plain=tree(false),dressed=tree(true);
 assert.deepEqual(dressed.C.s,plain.C.s);
 assert.deepEqual(dressed.keys,plain.keys);
 let vertices=0;
 for(const [i,base] of plain.b.entries()){
  const extra=dressed.b[i],offset=extra.v-base.v;
  assert.deepEqual(base.p.slice(0,3*base.v),extra.p.slice(3*offset,3*extra.v));
  vertices+=offset
 }
 assert.ok(vertices>0&&vertices<=88)
});
