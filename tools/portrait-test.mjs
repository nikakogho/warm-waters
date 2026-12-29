import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {BufferAttribute,BufferGeometry,Texture,TextureLoader} from 'three';
import {hasBody,loadPeople,withBody} from '../src/actors/people.js';

test('Portrait lighting stays on both upper eye globes in the civilian atlas',async t=>{
 const faces=['otar','gia','eteri','luka','gela','boy','tako','maro','zaira','nanuli','man'];
 t.mock.method(globalThis,'fetch',async path=>new Response(await readFile(path)));
 t.mock.method(TextureLoader.prototype,'loadAsync',async()=>new Texture());
 await loadPeople(faces);
 for(const set of faces){
  assert.ok(hasBody(set),set);
  const kit=new BufferGeometry();
  for(const key of ['position','color'])kit.setAttribute(key,new BufferAttribute(new Float32Array(),3));
  for(const key of ['aMat','aSurf'])kit.setAttribute(key,new BufferAttribute(new Uint8Array(),4,true));
  kit.setIndex([]);
  const mesh=withBody(kit,{set,parts:[set==='otar'?'elder':'head']},0);
  const {position:p,uv,color}=mesh.attributes;
  const eyes=[[],[]];
  for(let i=0;i<p.count;i++){
   if(uv.getX(i)<.60||uv.getX(i)>.664||uv.getY(i)>.13)continue;
   if(Math.abs(p.getY(i)-1.668)>.023||Math.abs(p.getX(i))>.053||p.getZ(i)>-.05)continue;
   eyes[+(p.getX(i)>0)].push({y:p.getY(i),light:color.getX(i)})
  }
  for(const eye of eyes){
   assert.ok(eye.length>35,set);
   const upper=eye.filter(v=>v.y>1.674),lower=eye.filter(v=>v.y<1.66);
   assert.ok(upper.length&&lower.length,set);
   assert.ok(upper.every(v=>v.light>0&&v.light<.4)&&lower.every(v=>v.light>.5),set)
  }
  mesh.dispose()
 }
});
