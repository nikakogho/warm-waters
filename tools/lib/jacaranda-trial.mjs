// Offline trial on the existing CC0 Poly Haven Jacaranda. Write only to shots/.
// Branches and trunk are opaque. Keep the alpha-tested leaf cards exactly intact.
import assert from 'node:assert/strict';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptSimplifier as MS} from 'meshoptimizer';

export async function reduceWood(doc){
 await MS.ready;
 const parts=doc.getRoot().listMeshes()[0].listPrimitives();
 assert.deepEqual(parts.map(p=>p.getMaterial().getName()),['jacaranda_tree_branches','jacaranda_tree_trunk','jacaranda_tree_leaves']);
 const result=[];
 for(const [i,p] of parts.slice(0,2).entries()){
  const a=p.getIndices(),pos=p.getAttribute('POSITION').getArray();
  const [ix,error]=MS.simplify(Uint32Array.from(a.getArray()),pos,3,300,[.0065,.02][i],
   ['Permissive','ErrorAbsolute','PreserveFolds']);
  const [remap,count]=MS.compactMesh(ix);
  assert(count<65536&&ix.length>0);
  result.push({before:a.getCount()/3,after:ix.length/3,error});
  a.setArray(Uint16Array.from(ix));
  for(const attr of p.listAttributes()){
   const old=attr.getArray(),size=attr.getElementSize(),next=new old.constructor(count*size);
   for(let j=0;j<remap.length;j++)if(remap[j]<count)
    next.set(old.subarray(j*size,j*size+size),remap[j]*size);
   attr.setArray(next);
  }
 }
 return result
}

export async function candidate(){
 const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
 const src='assets/props/jacaranda_tree.lod2.glb',doc=await io.read(src);
 const parts=d=>d.getRoot().listMeshes()[0].listPrimitives();
 const tris=d=>parts(d).map(p=>p.getIndices().getCount()/3);
 const before=tris(doc);
 assert.deepEqual(before,[13212,12880,1740],'This pilot expects the original Jacaranda LOD2');
 const arrays=p=>[p.getIndices(),...p.listAttributes()].map(a=>a.getArray());
 const original=arrays(parts(doc)[2]).map(a=>a.slice());
 const wood=await reduceWood(doc),bytes=await io.writeBinary(doc);
 const check=await io.readBinary(bytes);
 assert.deepEqual(arrays(parts(check)[2]),original);
 const after=tris(check);
 assert(after[0]+after[1]<9000);
 console.log({before,after,wood,bytes:bytes.length});
 return bytes
}

