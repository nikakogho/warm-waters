import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {cellar} from '../src/city/boxing-cellar.js';

// The real canvas pixels and lights are checked with the native club probe.
// Exercise geometry, placement and cleanup here without a renderer.
function fixture(){
 const scene=new T.Scene(),old=globalThis.document,blank=new T.Mesh();
 const noop=()=>{},ctx=new Proxy({
  getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  createRadialGradient:()=>({addColorStop:noop})
 },{get:(o,k)=>o[k]??noop});
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 scene.add(blank);
 let close;
 try{close=cellar(scene)}finally{
  if(old!==undefined)globalThis.document=old;else delete globalThis.document
 }
 scene.updateMatrixWorld();
 return {scene,blank,root:scene.children[1],close}
}

test('cellar frame fits the ring, floor and opponent sight line without any shadow pass',()=>{
 const {root,close}=fixture();
 try{
  const V=(...a)=>new T.Vector3(...a);
  const ray=(from,to)=>new T.Raycaster(from,to.clone().sub(from).normalize()).intersectObject(root)[0];
  for(const s of [-1,0,1]){
   const floor=ray(V(2*s,1,-2*s),V(2*s,-.5,-2*s));
   assert.equal(floor.object.name,'Ring canvas');assert.ok(Math.abs(floor.point.y)<.0001);
   for(const h of [.8,1.55,2.04]){
    const hit=ray(V(s*.4,1.61,1.1),V(-s*.25,h,-.25));
    assert.ok(hit.distance>3,'keep the space between both boxers clear')
   }
  }
  root.traverse(o=>assert.ok(!o.castShadow))
 }finally{close()}
});
test('club uses bounded merged geometry and returns every local resource on exit',()=>{
 const {scene,blank,root,close}=fixture();
 let calls=0,tris=0,bytes=0,pixels=0,disposed=0,count=0;
 const track=x=>{count++;x.addEventListener('dispose',()=>disposed++)};
 root.traverse(o=>{
  if(!o.isMesh)return;
  const g=o.geometry,m=o.material;track(g);track(m);
  calls++;tris+=g.index.count/3;
  for(const attr of [...Object.values(g.attributes),g.index]){
   const data=attr.array;bytes+=data.byteLength;
   for(const n of data)if(!Number.isFinite(n))assert.fail('nonfinite cellar geometry')
  }
  if(m.map){track(m.map);pixels+=m.map.image.width*m.map.image.height}
 });
 close();
 assert.equal(scene.children.length,1);assert.equal(scene.children[0],blank);
 assert.equal(disposed,count);
 console.log({calls,tris,bytes,pixels});
 assert.ok(calls>0&&calls<=7);assert.ok(tris<25000);
 assert.ok(bytes<2*1024*1024&&pixels<=1024*1024)
});
