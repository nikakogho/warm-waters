import test from 'node:test';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {loadR46} from '../src/metro/r46.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildLineTrain,TRAIN} from '../src/city/line-train-art.js';

function fixture(){
 const map=new T.Texture(),material=new T.MeshStandardMaterial({map});
 const geo=new T.BoxGeometry(17.67,2.65,2.8).translate(0,2.325,0);
 const kit={released:0,dispose(){this.released++;material.dispose();map.dispose();geo.dispose()}};
 for(const id of ['body','interior','glass','roof','doors'])kit[id]=new T.Mesh(geo,material);
 return kit
}
const game=()=>({player:{pos:new T.Vector3(0,1,4)}});
const byName=(train,name)=>train.root.getObjectByName(name);

test('late shell replaces the moving proxy, keeps three outward-facing cars on the same hazard',async()=>{
 let resolve;
 const g=game(),source=fixture(),train=buildLineTrain(g,()=>new Promise(r=>{resolve=r}));
 train.update(.1,1,false,10);
 assert.equal(byName(train,'Emergency work train silhouette').count,3);
 resolve(source);await train.ready;
 assert.equal(train.root.userData.r46,true);
 assert(!byName(train,'Emergency work train silhouette'));
 const body=byName(train,'R46 work train body'),cab=byName(train,'R46 work train interior');
 assert.equal(body.count,3);assert.equal(body.geometry,source.body.geometry);
 assert.equal(body.material.map,source.body.material.map);
 const matrix=new T.Matrix4();
 for(let i=0;i<3;i++){
  body.getMatrixAt(i,matrix);
  assert.equal(matrix.elements[12],(i-1)*18);
  assert.equal(matrix.elements[0],i===0?-1:1)
 }
 assert.deepEqual(TRAIN,{length:54,width:2.8,height:3.65});
 assert.equal(cab.count,3);
 g.player.pos.x=50;train.update(.1,1,false,10);assert.equal(cab.count,1);
 g.player.pos.x=75;train.update(.1,1,false,10);assert(!cab.visible);
 g.player.pos.x=0;train.update(.1,-1,true,12);assert.equal(cab.count,3);
 assert.equal(body.count,3);
 const lamp=byName(train,'Reversing head and stop lamps'),axles=byName(train,'Rolling axles');
 assert.equal(axles.count,24);const prior=axles.instanceMatrix.array[0];
 assert(lamp.instanceColor.array[1]>lamp.instanceColor.array[4]);
 train.update(.11,1,false,10);
 assert(lamp.instanceColor.array[1]<lamp.instanceColor.array[4]);
 assert.notEqual(axles.instanceMatrix.array[0],prior);
 train.dispose();train.dispose();assert.equal(source.released,1)
});

test('a cancelled shell read cannot resurrect the train',async()=>{
 const source=fixture(),train=buildLineTrain(game(),async()=>source);
 train.dispose();await train.ready;
 assert.equal(source.released,1);assert(!train.root.userData.r46);
 assert(!byName(train,'R46 work train body'))
});

// Decode actual positions, normals, UVs and indices. The texture's dimensions
// are read from the GLB, while the GPU image upload is stubbed in this CPU test.
async function read(){
 const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
 const doc=await io.read('assets/street/r46.glb'),root=doc.getRoot();
 assert.deepEqual(root.listTextures()[0].getSize(),[2048,2048]);
 for(const texture of root.listTextures())texture.dispose();
 const {scene}=await new GLTFLoader().parseAsync((await io.writeBinary(doc)).buffer,'');
 const map=new T.Texture();
 scene.traverse(m=>{if(m.isMesh)m.material.map=map});
 return scene
}
test('authored R46 fits the live hazard with one atlas and fixed coach identities',async()=>{
 const g=game(),kit=await loadR46(false,read),train=buildLineTrain(g,async()=>kit);
 await train.ready;
 await import('../src/city/line-bogie.js');
 const bounds=new T.Box3().setFromObject(train.root);
 const high=bounds.max,low=bounds.min;
 assert(low.x>=-27&&high.x<=27&&high.x>26.98&&low.x< -26.98);
 assert(low.y>=-.001&&high.y<=3.65);
 assert(low.z>=-1.4&&high.z<=1.4);
 let bytes=0,triangles=0;
 const maps=new Set();
 for(const m of train.root.children){
  const geo=m.geometry;
  for(const attr of [...Object.values(geo.attributes),geo.index].filter(Boolean)){
   assert(attr.array.every(Number.isFinite));bytes+=attr.array.byteLength
  }
  if(m.material.map)maps.add(m.material.map);
  triangles+=(m.count??1)*(geo.index??geo.attributes.position).count/3
 }
 assert.equal(maps.size,1);
 assert.equal(train.root.children.length,11);
 const driver=byName(train,'Work train operator');
 for(const dir of [1,-1]){
  g.player.pos.set(31*dir,2,.85*dir);train.update(.01,dir,false,10);train.root.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(driver);
  assert(bounds.min.y>1.42&&bounds.max.y<2.3);
  assert(Math.max(Math.abs(bounds.min.z),Math.abs(bounds.max.z))<1.2);
  assert(Math.max(Math.abs(bounds.min.x),Math.abs(bounds.max.x))<26.2);
  assert(driver.visible&&driver.position.x*dir>25);
  const ray=new T.Raycaster(new T.Vector3(31*dir,2.09,.85*dir),new T.Vector3(-dir,0,0),0,6);
  const hits=ray.intersectObjects(train.root.children).map(h=>h.object.name);
  assert.deepEqual(hits.slice(0,2),['R46 work train glass',driver.name]);
  g.player.pos.x=-31*dir;train.update(.01,dir,false,10);assert(!driver.visible)
 }
 for(const h of [3.16,3.25,3.38,3.5])for(const side of [-1,1]){
  const seam=new T.Raycaster(new T.Vector3(0,h,side*2),new T.Vector3(0,0,-side),0,2);
  assert(seam.intersectObject(byName(train,'R46 work train roof')).length)
 }
 assert(kit.body.geometry.index.count>30000);assert(kit.interior.geometry.index.count>30000);
 assert(byName(train,'R46 work train glass').material.transparent);
 const symbols=byName(train,'Weigh office identifiers').geometry;
 const pos=symbols.attributes.position,c=symbols.attributes.color;
 const groups=[new Set(),new Set(),new Set()];
 for(let i=0;i<pos.count;i++)if(Math.abs(pos.getZ(i))>1.3989){
  const index=Math.round(pos.getX(i)/18)+1;
  groups[index].add(new T.Color().fromBufferAttribute(c,i).getHex())
 }
 assert.deepEqual(groups.map(m=>[...m]),[[0xffcc49],[0xff682d],[0x72d5ff]]);
 const cabin=byName(train,'R46 work train interior');
 g.player.pos.x=88;train.update(.2,-1,true,10);assert(!cabin.visible);
 const far=triangles-kit.interior.geometry.index.count-driver.geometry.attributes.position.count/3;
 console.log({bounds:[low.toArray(),high.toArray()],bytes,triangles,far});
 train.dispose()
});
