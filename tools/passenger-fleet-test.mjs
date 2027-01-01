import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {passengerFleet,passengerSet} from '../src/metro/passenger.js';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {wheel,lamps} from '../src/city/line-train-art.js';
import {lineBogie} from '../src/city/line-bogie.js';
import {loadR46} from '../src/metro/r46.js';

function mock(){
 const kit={disposed:0,dispose(){this.disposed++}},material=new T.MeshStandardMaterial();
 for(const id of ['body','roof','interior','glass','doors'])
  kit[id]=new T.Mesh(new T.BoxGeometry(),material);
 for(const id of ['left','right','glassLeft','glassRight'])for(let j=0;j<4;j++){
  const x=-6+4*j+(id.toLowerCase().includes('left')?-.3:.3);
  kit[id+j]=new T.Mesh(new T.BoxGeometry(.6,2,.04).translate(x,2,1.32),material)
 }
 return kit
}
test('late R46 never replaces the next train and releases late assets once',async()=>{
 const train=new T.Group(),reserve=new T.Group(),route=new T.Texture(),requests=[];
 train.add(reserve);
 const fleet=passengerFleet(train,route,()=>new Promise(resolve=>requests.push(resolve)));
 const first=fleet.acquire(),a=mock();fleet.release();
 const second=fleet.acquire(),b=mock();
 assert.equal(fleet.acquire(),second);
 requests[0](a);assert.equal(await first,false);
 assert.equal(a.disposed,1);assert.ok(reserve.visible);
 fleet.open(1);requests[1](b);assert.equal(await second,true);
 assert.equal(train.userData.r46,true);assert.equal(reserve.visible,false);
 const [back,middle,front]=train.children[1].children;
 for(const coach of [back,middle,front]){
  assert.equal(coach.getObjectByName('left').geometry,middle.getObjectByName('left').geometry);
  assert.equal(coach.getObjectByName('right').position.x,.565)
 }
 const ray=new T.Raycaster(new T.Vector3(0,1.58,3),new T.Vector3(0,0,-1),0,3);
 const gate=()=>{train.updateMatrixWorld();return ray.intersectObjects(middle.children.filter(m=>m.userData.slide)).length};
 assert.equal(gate(),0);fleet.open(0);assert.ok(gate()>0);fleet.open(1);assert.equal(gate(),0);
 fleet.release();fleet.release();
 assert.equal(b.disposed,1);assert.deepEqual(train.children,[reserve]);assert.ok(reserve.visible)
});

test('real R46 opens onto a clear boarding lane, with no seats or poles at eye height',async()=>{
 const source=new T.Group(),material=new T.MeshStandardMaterial({map:new T.Texture()});
 const doc=await new NodeIO().registerExtensions(ALL_EXTENSIONS).read('assets/street/r46.glb');
 for(const n of doc.getRoot().listNodes()){
  const p=n.getMesh().listPrimitives()[0],v=p.getAttribute('POSITION'),geo=new T.BufferGeometry();
  const a=Array.from({length:v.getCount()},(_,i)=>v.getElement(i,[])).flat();
  geo.setAttribute('position',new T.Float32BufferAttribute(a,3));geo.setIndex(Array.from(p.getIndices().getArray()));
  geo.applyMatrix4(new T.Matrix4().fromArray(n.getWorldMatrix()));
  const mesh=new T.Mesh(geo,material);mesh.name=n.getName();source.add(mesh)
 }
 const kit=await loadR46(true,async()=>source);
 const s=passengerSet(Object.assign(kit,{wheel,lamps,lineBogie}),new T.Texture());
 s.roll(23.5);
 const cast=(x,y)=>{
  const ray=new T.Raycaster(new T.Vector3(x,y,3),new T.Vector3(0,0,-1),0,3.25);
  return ray.intersectObject(s.group)
 };
 s.group.updateMatrixWorld(true);
 assert.ok(cast(.19,.82).length);
 s.open(1);s.group.updateMatrixWorld(true);
 for(const x of [-.31,0,.31])for(const y of [.27,.82,1.25,1.58,1.81]){
  const hits=cast(x,y);
  assert.equal(hits.length,0,JSON.stringify({x,y,hit:hits[0]?.point,part:hits[0]?.object.name}))
 }
 for(const side of [-1,1])for(const x of [-.68,0,.68])for(const y of [1.926,1.985,2.044]){
  const eye=new T.Vector3(0,1.58,0),direction=new T.Vector3(x,y,.91*side).sub(eye).normalize();
  const hits=new T.Raycaster(eye,direction,0,2).intersectObject(s.group);
  assert.equal(hits[0]?.object.name,'M1 roller blinds',JSON.stringify({x,y,side,hit:hits[0]?.point}))
 }
 s.dispose()
});
