import test from 'node:test';
import assert from 'node:assert/strict';
import {Batch} from '../src/world/batch.js';
import {bedModel} from '../src/world/bed-model.js';

function bed(seed,yaw=0){
 const B=new Batch({chunk:0});
 B.with(1,()=>B.at(0,0,0,yaw,()=>bedModel(B,seed)));
 assert.equal(B.b.size,1);
 assert(B.tris()<=1400);
 const b=B.b.get('opaque|1|0,0');
 assert(b.v*15<=40000);
 return B.geometry(b)
}
test('single beds stay within the old room footprint over all colour variants',()=>{
 const colors=new Set();
 for(let i=-12;i<12;i++){
  const g=bed(i),{min,max}=g.boundingBox;
  assert(min.x>=-.475&&max.x<=.475&&min.z>=-1&&max.z<=1);
  assert(min.y===0&&max.y<=1&&max.y>.85);
  for(const v of Object.values(g.attributes))assert(v.array.every(Number.isFinite));
  const {position,color}=g.attributes;
  // Swatch on the middle of the quilt, away from the edging.
  for(let v=0;v<position.count;v++){
   if(Math.abs(position.getX(v))<.05&&position.getY(v)>.52&&Math.abs(position.getZ(v)-.18)<.03){
    colors.add(color.array.slice(4*v,4*v+3).join());
    break
   }
  }
 }
 assert.equal(colors.size,6);
 assert.deepEqual(bed(6).attributes.position.array,bed(6).attributes.position.array)
});
test('smooth cloth normals follow the actual orientation of the bed',()=>{
 const a=bed(18).attributes.normal,b=bed(18,Math.PI/2).attributes.normal;
 for(let i=0;i<a.count;i++){
  assert(Math.abs(b.getX(i)-a.getZ(i))<.02);
  assert(Math.abs(b.getZ(i)+a.getX(i))<.02)
 }
});
