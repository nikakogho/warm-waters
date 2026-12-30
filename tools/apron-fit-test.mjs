import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Group,Matrix4,Raycaster,Mesh,MeshBasicMaterial,DoubleSide} from 'three';
import {Rig} from '../src/actors/rig.js';
import {B,NB} from '../src/actors/bones.js';
import {resolved} from '../src/actors/types.js';
import {Kit} from '../src/actors/kit.js';
import {apron} from '../src/actors/gear.js';
import {FEM,SHIRT,lapW,skirt} from '../src/actors/body.js';

function dressed(lod,layer,bones){
 const kit=new Kit({lod});
 layer(kit);
 const mesh=new Mesh(kit.build({ao:false}),new MeshBasicMaterial({side:DoubleSide}));
 const p=new Vector3(),q=new Vector3(),matrix=new Matrix4(),{position}=mesh.geometry.attributes;
 for(let i=0;i<position.count;i++){
  p.set(0,0,0);
  for(let j=4*i;j<4*i+4;j++)if(kit.sw[j]){
   matrix.fromArray(bones,kit.si[j]*16);
   p.addScaledVector(q.fromBufferAttribute(position,i).applyMatrix4(matrix),kit.sw[j])
  }
  position.setXYZ(i,p.x,p.y,p.z);
 }
 return mesh
}
const pinafore=k=>apron(k,{T:FEM},{c:0xe9e2d2,bottom:.40,flare:.078,wf:lapW});

test('Zaira’s apron follows the seated knee bend over the dress',()=>{
 const bones=new Float32Array(NB*16),r=new Rig(resolved('captive',{look:'zaira'}).spec,bones);
 const root=new Group();
 r.seed=.3;r.t=0;r.play('sit');
 for(let i=0;i<90;i++)r.update(1/30,root,()=>0,false);
 for(const lod of [0,1,2]){
  const outer=dressed(lod,pinafore,bones);
  const dress=dressed(lod,k=>skirt(k,{T:FEM},{c:0x3b5f8a,bottom:.30,flare:.05,wf:lapW}),bones);
  // Keep the knee panel inside the dress silhouette, without lowering
  // the lap under the palms. Distances are from joint centres to fabric.
  for(const m of [outer,dress])m.geometry.computeBoundingBox();
  for(const side of ['min','max']){
   const hem=Math.abs(outer.geometry.boundingBox[side].x);
   assert.ok(hem<Math.abs(dress.geometry.boundingBox[side].x)-.02,'ballooning hem '+[lod,side,hem])
  }
  for(const joint of [B.handL,B.handR,B.fbL,B.fbR]){
   const origin=new Vector3().fromArray(r.X,3*joint);
   const gap=new Raycaster(origin,new Vector3(0,-1,0)).intersectObject(outer)[0]?.distance;
   assert.ok(gap>.03&&gap<.063,'hand to lap gap '+[lod,joint,gap])
  }
  for(const y of [.42,.46,.50,.54,.58,.62]){
   // Sample the two knees and centre seam from the cage entrance.
   for(const x of [-.16,-.08,0,.08,.16]){
    const ray=new Raycaster(new Vector3(x,y,-1.2),new Vector3(0,0,1));
    const a=ray.intersectObject(outer)[0],b=ray.intersectObject(dress)[0];
    assert.ok(a&&b,'missing garment at '+[lod,x,y]);
    assert.ok(b.distance-a.distance>.002,'dress breaks through apron at '+[lod,x,y])
   }
  }
 }
});

test('Work aprons share the kit draw and simplify with distance',()=>{
 for(const layer of [pinafore,k=>apron(k,{T:SHIRT},{c:0x9a5a36,bottom:.56})]){
  let previous=1200;
  for(const lod of [0,1,2]){
   const k=new Kit({lod});
   layer(k);
   const count=k.i.length/3;
   assert.ok(count>0&&count<previous);
   previous=count;
   assert.ok(k.p.every(Number.isFinite)&&k.c.every(Number.isFinite));
   assert.equal(k.p.length,k.c.length);
   assert.equal(k.build({ao:false}).groups.length,0)
  }
 }
});

test('worker ties follow the shirt at the back and clear its front through three walking poses',async t=>{
 const {readFile}=await import('node:fs/promises');
 const {TextureLoader,Texture}=await import('three');
 const {loadPeople,withBody}=await import('../src/actors/people.js');
 t.mock.method(globalThis,'fetch',async path=>new Response(await readFile(path)));
 t.mock.method(TextureLoader.prototype,'loadAsync',async()=>new Texture());
 await loadPeople(['gia','gela']);
 const spec=resolved('civilian',{variant:5}).spec;
 for(const lod of [0,1,2]){
  const kit=new Kit({lod});spec.extras(kit);
  const g=withBody(kit.build({ao:false}),spec.body,lod);
  const mesh=new Mesh(g,new MeshBasicMaterial({side:DoubleSide}));
  const {position:p,skinIndex,skinWeight}=g.attributes,rest=p.clone();
  const root=new Group(),bones=new Float32Array(NB*16),r=new Rig(spec,bones,true);
  const v=new Vector3(),q=new Vector3(),matrix=new Matrix4();
  r.seed=r.phase=r.t=0;r.dt=1/24;
  for(let frame=0;frame<48;frame++){
   root.position.z-=1.4*r.dt;r.update(r.dt,root,()=>0,false);
   if(![24,30,36].includes(frame))continue;
   for(let i=0;i<p.count;i++){
    v.set(0,0,0);
    for(let j=i*4;j<i*4+4;j++)if(skinWeight.array[j]){
     matrix.fromArray(bones,skinIndex.array[j]*16);
     v.addScaledVector(q.fromBufferAttribute(rest,i).applyMatrix4(matrix),skinWeight.array[j]/255)
    }
    p.setXYZ(i,v.x,v.y,v.z)
   }
   const clearance=(angle,y)=>{
    const dir=new Vector3(Math.cos(angle),0,Math.sin(angle));
    const hits=new Raycaster(dir.clone().setY(y),dir.negate()).intersectObject(mesh);
    const first=group=>hits.find(h=>h.faceIndex*3>=group.start&&h.faceIndex*3<group.start+group.count).distance;
    return first(g.groups[1])-first(g.groups[0])
   };
   for(const y of [1,1.025,1.075,1.175,1.30])assert.ok(clearance(-Math.PI/2,y)>.003,'shirt through bib at '+[lod,frame,y]);
   const back=clearance(Math.PI/3,r.X[1]+.03);
   assert.ok(back>.001&&back<.037,'waist tie gap '+[lod,frame,back])
  }
  mesh.material.dispose();g.dispose()
 }
});
