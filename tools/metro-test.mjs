import assert from 'node:assert/strict';
import {test} from 'node:test';
import fs from 'node:fs';
import {portals,pointAt,buildStations} from '../src/metro/entrances.js';
import {railway} from '../src/metro/railway.js';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {Batch,Colliders} from '../src/world/batch.js';

test('Metro portals face the road, exit on paving, solids stay outside walking lane',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url)));
 const survey=makeSurvey(data),B=new Batch(),C=new Colliders();
 buildStations(B,C,{ground:roadHeight});
 for(const s of portals){
  const start=survey.distance(s.x,s.z),exit=survey.distance(...pointAt(s,2.35));
  assert.ok(start>16&&start<18);
  assert.ok(exit>13&&exit<15);
  assert.ok(survey.distance(...pointAt(s,6))<exit)
 }
 for(const m of C.build()){
  const a=m.geometry.attributes.position;
  for(let k=0;k<a.count;k++)assert.ok(survey.distance(a.getX(k),a.getZ(k))>14.25)
 }
 let bytes=0;
 for(const b of B.b.values()){
  const geo=B.geometry(b);
  for(const attr of [...Object.values(geo.attributes),geo.index])bytes+=attr.array.byteLength
 }
 console.log({portalBytes:bytes,triangles:B.tris()});
 assert.ok(bytes<350000)
});

test('one set of coach buffers and textures handles both directions and all door leaves',()=>{
 const original=globalThis.document,drawn=[];
 try{
  const noop=()=>{},ctx={fillRect:noop,createRadialGradient:()=>({addColorStop:noop}),fillText:s=>drawn.push(s)};
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  const r=railway({id:'stairs',ka:'A',en:'Liberty Square'},{id:'rustaveli',ka:'B',en:'Rustaveli'});
  const [a,b]=r.scene.children;
  r.depart(0);assert.match(drawn.at(-1),/RUSTAVELI/);
  assert.equal(a.position.x,0);assert.equal(b.position.x,r.distance);
  r.depart(1);assert.match(drawn.at(-1),/LIBERTY SQUARE/);
  assert.equal(b.position.x,0);assert.equal(a.position.x,r.distance);
  const [left,mid,right]=r.train.children;
  for(const [i,m] of mid.children.entries()){
   assert.equal(m.geometry,left.children[i].geometry);assert.equal(m.geometry,right.children[i].geometry)
  }
  const doors=r.train.children.flatMap(c=>c.children.filter(d=>d.userData.door));assert.equal(doors.length,18);
  for(const t of [0,1,0]){
   r.open(t);
   for(const d of doors)assert.equal(d.position.x,d.userData.door.x+t*.77*d.userData.door.k)
  }
  const textures=new Set(),geometry=new Set();
  r.scene.traverse(o=>{if(o.material?.map)textures.add(o.material.map);if(o.geometry)geometry.add(o.geometry)});
  let meshBytes=0,rgbaBytes=0;
  for(const t of textures)rgbaBytes+=4*t.image.width*t.image.height;
  for(const g of geometry)for(const attr of Object.values(g.attributes))meshBytes+=attr.array.byteLength;
  console.log({textures:textures.size,meshBytes,rgbaBytes});
  assert.equal(textures.size,5);assert.ok(rgbaBytes+meshBytes<9000000)
 }finally{if(original===undefined)delete globalThis.document;else globalThis.document=original}
});
