import test from 'node:test';
import assert from 'node:assert/strict';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import * as T from 'three';
import {lineFittings} from '../src/city/line-fittings.js';
import {lineBogie} from '../src/city/line-bogie.js';
const file='assets/street/line-fittings.glb';
const line={x:-848,y:9,z:-525,at(x,z,h=1){return new T.Vector3(this.x+x,this.y+h,this.z+z)}};
function game(){return {scene:new T.Scene(),player:{pos:line.at(0,0,12)}}}
async function load(){
 const doc=await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(file),root=doc.getRoot();
 assert.match(root.getAsset().copyright,/Alex Murias.*CC BY 4.0/);
 assert.equal(root.listTextures().length,1);
 assert.deepEqual(root.listTextures()[0].getSize(),[512,512]);
 const material=new T.MeshStandardMaterial({map:new T.Texture()}),scene=new T.Group();
 for(const n of root.listNodes()){
  const p=n.getMesh().listPrimitives()[0],v=p.getAttribute('POSITION'),geo=new T.BufferGeometry();
  const a=Array.from({length:v.getCount()},(_,i)=>v.getElement(i,[])).flat();
  geo.setAttribute('position',new T.Float32BufferAttribute(a,3));geo.setIndex(Array.from(p.getIndices().getArray()));
  const mesh=new T.Mesh(geo,material);mesh.name=n.getName();
  mesh.position.fromArray(n.getTranslation());mesh.scale.fromArray(n.getScale());scene.add(mesh);
 }
 return scene;
}
test('underframe stays inside the mechanical envelope',()=>{
 const bogie=lineBogie();
 assert.ok(bogie.index.count<=2700);bogie.computeBoundingBox();
 const b=bogie.boundingBox;
 assert.ok(b.min.distanceTo(new T.Vector3(-1.725,.16,-1.02))<.002);
 assert.ok(b.max.distanceTo(new T.Vector3(1.725,.81,1.02))<.002);
 assert.ok(bogie.attributes.color.array.every(c=>c>=0&&c<=1));
});
test('loaded PA fittings fit under existing carriers, tunnel signal clear of active train and exits',async()=>{
 const g=game(),decor=lineFittings(g,line,load);
 decor.update(1);assert.equal(decor.ready,undefined);
 g.player.pos.copy(line.at(0,5));decor.update(1);await decor.ready;
 assert.equal(decor.group.children.length,8);
 const offset=line.at(0,0,0).negate();
 for(const obj of decor.group.children){
  const b=new T.Box3().setFromObject(obj).translate(offset);
  if(obj.name==='wall'){
   assert.ok(b.min.y>2.8&&b.max.y<4.5);
   assert.ok(b.min.z>6.65&&b.max.z<=7.001);
  }else{
   assert.ok(b.min.y>=0&&b.max.y<1.7);
   assert.ok(Math.abs(b.min.z)>1.58&&Math.abs(b.max.z)>1.58);
   assert.ok(Math.abs(b.min.x)>74);
  }
 }
 let max=0,draws=0;
 for(let i=-72;i<=72;i++){
  g.player.pos.copy(line.at(i,4));decor.update(.2);
  const visible=decor.group.children.filter(c=>c.visible);
  max=Math.max(max,visible.reduce((n,c)=>n+c.geometry.index.count/3,0));
  draws=Math.max(draws,visible.length);
 }
 console.log({max,draws});assert.ok(max<=14000&&draws<=4);
 g.player.pos.copy(line.at(1,30));decor.update(.3);
 assert.equal(g.scene.children.length,0);
});
test('stream cancels in-flight loads and disposes shared atlas once on each exit',async()=>{
 const wait=[],g=game(),decor=lineFittings(g,line,()=>new Promise(resolve=>wait.push(resolve)));
 g.player.pos.copy(line.at(0,4));
 for(const cancel of [true,false]){
  decor.update(.25);const pending=decor.ready;
  if(cancel)decor.dispose();
  const scene=await load(),m=scene.children[0].material;
  let calls=0;
  for(const resource of [m.map,m,...scene.children.map(o=>o.geometry)])resource.addEventListener('dispose',()=>calls++);
  wait.shift()(scene);await pending;
  assert.equal(g.scene.children.length,cancel?0:1);
  decor.dispose();decor.dispose();assert.equal(calls,4);
 }
});
