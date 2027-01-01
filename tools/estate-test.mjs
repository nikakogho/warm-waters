import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import * as T from 'three';
import {readScan} from '../src/vehicles/scans.js';
import {propFilter} from './lib/package-props.mjs';
const bytes=readFileSync(new URL('../assets/vehicles/estate.glb',import.meta.url));
const end=20+bytes.readUInt32LE(12),glb=JSON.parse(bytes.subarray(20,end));
const credit=glb.asset.copyright,images=glb.images.length;
// Keep the real geometry and skip browser-only image decoding.
glb.materials=[{}];delete glb.images;delete glb.textures;
bytes.fill(32,20,end);bytes.write(JSON.stringify(glb),20);
const {parts,extras}=await readScan(Uint8Array.from(bytes).buffer);
const V=(...v)=>new T.Vector3(...v);
const bounds=g=>{g.computeBoundingBox();return g.boundingBox};
const tris=g=>g.index.count/3;
test('estate has attributed, packageable geometry with a low-detail alternative',()=>{
 assert.match(credit,/1990s Compact Hatchback.*mint\.gg.*CC0.*MMC Works.*CC BY 4\.0/);
 assert.ok(propFilter(join(import.meta.dirname,'../src'))('vehicles/estate.glb'));
 assert.deepEqual(extras.dials,[.37,1.078,.638,.55,.64]);
 assert.equal(images,2);assert.ok(bytes.length<2_000_000);
 assert.equal(extras.style,'estate');
 for(const g of Object.values(parts)){
  assert.ok(g.attributes.position.count<=65535);
  assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
  for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite));
 }
 const near=tris(parts.body)+tris(parts.cabin)+tris(parts.helm)+4*tris(parts.wheel)+tris(parts.glass);
 const far=tris(parts.distant)+4*tris(parts.distantWheel);
 assert.ok(near<38000&&far+tris(parts.glass)<6700);
});
test('estate glass boundaries separate windscreen, right, rear and left panes',()=>{
 const g=parts.glass,ends=extras.panesEnd;
 assert.equal(ends.length,4);assert.equal(ends.at(-1),g.index.count);
 for(const [k,last] of ends.entries()){
  const first=ends[k-1]??0;
  assert.ok(last-first>45&&last%3===0);
  const p=new T.Box3();
  for(const i of g.index.array.slice(first,last))p.expandByPoint(V().fromBufferAttribute(g.attributes.position,i));
  assert.ok([p.min.z>.34&&p.min.z<.39,p.max.x<-.46,p.max.z<-1.31,p.min.x>.46][k],JSON.stringify(p));
 }
});
test('estate wheel and steering centres align with the declared pivots and forward view is clear',()=>{
 const hub=bounds(parts.wheel).getCenter(V()),[x,r,z]=extras.axle;
 assert.ok(hub.distanceTo(V(x,r,z))<.004);
 assert.ok(bounds(parts.helm).getCenter(V()).distanceTo(V(...extras.helm))<.006);
 assert.ok(bounds(parts.body).min.y>.045);
 const shell=bounds(parts.body).getSize(V());
 assert.ok(shell.y<1.42&&shell.x<2.05&&shell.z>3.84&&shell.z<3.87);
 const mat=new T.MeshBasicMaterial({side:T.DoubleSide});
 const targets=['body','cabin','helm'].map(n=>new T.Mesh(parts[n],mat));
 for(const dx of [-.26,0,.26])for(const dy of [-.064,0,.074,.31]){
  const ray=new T.Raycaster(V(...extras.eye),V(dx,dy,1).normalize());
  assert.equal(ray.intersectObjects(targets).length,0,'view '+dx+' '+dy);
 }
});
