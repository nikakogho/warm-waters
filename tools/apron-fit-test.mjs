import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Group,Matrix4,Raycaster,Mesh,MeshBasicMaterial,DoubleSide} from 'three';
import {Rig} from '../src/actors/rig.js';
import {NB} from '../src/actors/bones.js';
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
