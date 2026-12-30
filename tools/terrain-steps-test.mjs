import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {buildGeo} from '../src/world/geo.js';
import {steps} from '../src/world/terrain.js';
import {Batch} from '../src/world/batch.js';
import {L} from '../src/world/textures.js';

const g=buildGeo(JSON.parse(fs.readFileSync(new URL('../src/world/geo-data.json',import.meta.url))));
const road=g.roads.find(r=>r.id===325);
const faces=[];
steps({...g,roads:[road]},{box(){},quad(a,b,c,d,material){faces.push({a,b,c,d,material})}});
const ground=p=>g.heightAt(p[0],p[2]);
test('The linen flight keeps its tread tops level and closes both banks into the actual slope',()=>{
 assert.ok(faces.length>=150&&faces.length%5===0);
 for(let i=0;i<faces.length;i+=5){
  const {a,b,c,d}=faces[i];
  const mid=a.map((v,k)=>(v+c[k])/2);
  assert.ok(mid[2]>18.5&&mid[2]<33);
  assert.ok(Math.abs(ground(mid)+.04-mid[1])<1e-5);
  assert.ok([a,b,c,d].every(v=>v[1]===mid[1]));
  for(const side of [faces[i+1],faces[i+2]]){
   for(let j=0;j<=10;j++){
    const p=side.a.map((v,k)=>v+(side.b[k]-v)*j/10);
    assert.ok(ground(p)>p[1],'exposed underside at '+p)
   }
  }
 }
});

test('The two shoulders face upwards and out with the original five quads per block',()=>{
 const batch=new Batch({chunk:0});
 for(const q of faces){
  assert.equal(q.material,L.concrete);
  batch.quad(q.a,q.b,q.c,q.d,q.material)
 }
 const [buf]=batch.b.values();
 assert.equal(buf.v,faces.length*4);
 for(let i=0;i<buf.v;i+=20){
  assert.equal(buf.n[i*3+1],127);
  for(const j of [i+4,i+8]){
   const side=faces[j/4],top=faces[i/4],n=buf.n.subarray(j*3,j*3+3);
   const delta=k=>side.a[k]+side.b[k]-top.a[k]-top.c[k];
   assert.ok(n[0]*delta(0)+n[2]*delta(2)>0);
   assert.ok(n[1]>0);
   if(delta(0)<0&&delta(2)<0)assert.ok(n[1]>64,'garden edge still wall-shaded '+n)
  }
 }
});
