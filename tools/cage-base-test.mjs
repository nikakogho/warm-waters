import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildGeo} from '../src/world/geo.js';
import baths from '../src/world/maps/abanotubani.js';
import {steps} from '../src/world/terrain.js';
import {cageBase} from '../src/world/interact.js';
import {Batch} from '../src/world/batch.js';
import {L} from '../src/world/textures.js';

const g=buildGeo(JSON.parse(fs.readFileSync(new URL('../src/world/geo-data.json',import.meta.url))));
const cage=baths.cages.find(q=>q.id==='c2'),[x,z]=cage.at,y=g.heightAt(x,z);
const w=1.25;
test('The washhouse stairs keep their northern walk clear of the bars and threshold',()=>{
 let checked=0;
 steps({...g,roads:g.roads.filter(r=>r.id===551)},{box(a,b,c,sx,sy,sz,l,m,{ry}){
  if(a<x-w-.2||a>x+w+.9)return;
  checked++;
  assert.ok(sz>1.4&&Math.abs(b+sy-g.heightAt(a,c))<.1);
  assert.ok(c+Math.abs(sx*Math.sin(ry)/2)+sz*Math.cos(ry)/2<z-w-.05);
  assert.ok(c-sz*Math.cos(ry)/2<z-2.8)
 }});
 assert.ok(checked>=8)
});

test('Boards span the entire cage and follow the existing foot surface, including the doorway',()=>{
 assert.equal(cage.yaw,-Math.PI/2);
 const b=new Batch({chunk:0});
 cageBase(b,g,{...cage,pos:{x,y,z}},w);
 const [mesh]=b.b.values();
 assert.ok(mesh.v<256);
 let area=0;
 for(let i=0;i<mesh.v;i+=4){
  if(mesh.f[4*i]!==L.planks)continue;
  const v=[0,1,2,3].map(j=>Array.from(mesh.p.subarray((i+j)*3,(i+j+1)*3)));
  assert.ok(mesh.n[3*i+1]>115);
  area+=(v[1][0]-v[0][0])*(v[0][2]-v[2][2]);
  for(const tri of [[0,1,2],[0,2,3]]){
   for(let j=0;j<=5;j++)for(let k=0;k<=5-j;k++){
    const [u,h,d]=v[0].map((_,a)=>(v[tri[0]][a]*(5-j-k)+v[tri[1]][a]*j+v[tri[2]][a]*k)/5);
    const lift=h+y-g.heightAt(x-d,z+u);
    assert.ok(lift>.008&&lift<.05,'floor offset '+lift+' at '+[u,d])
   }
  }
 }
 assert.ok(Math.abs(area-2.6**2)<.001)
});

test('Other cages retain their original bedroll alone',()=>{
 for(const c of baths.cages.filter(q=>q.id!=='c2')){
  const b=new Batch();cageBase(b,g,c,w);assert.equal(b.tris(),10)
 }
});
