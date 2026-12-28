import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {goodsGeometry,installGoods} from '../src/city/shop-goods.js';
import {shoti} from '../src/city/goods-bread.js';

test('both levels of the tapered shoti have a through vent, baked shoulders and valid atlas bounds',()=>{
 for(const high of [false,true])for(let seed=0;seed<12;seed++){
  const g=shoti(seed,high);
  const {position:p,uv}=g.attributes;
  g.computeBoundingBox();
  const size=g.boundingBox.getSize(new T.Vector3());
  assert.ok(size.x>.58&&size.x<.66&&size.y>.042&&size.y<.074&&size.z>.16&&size.z<.22);
  const loaf=new T.Mesh(g,new T.MeshBasicMaterial());
  const ray=(x,z)=>new T.Raycaster(new T.Vector3(x,1,z),new T.Vector3(0,-1,0)).intersectObject(loaf);
  assert.equal(ray(0,-.024).length,0);
  assert.ok(ray(.105,-.016).length>0);
  for(let i=0;i<p.count;i++){
   assert.ok(uv.getX(i)>0&&uv.getX(i)<1);
   assert.ok(uv.getY(i)>.5&&uv.getY(i)<1);
   if(Math.abs(p.getX(i))>.307)assert.ok(p.getZ(i)>.018)
  }
 }
});

test('prop batches keep the ledger area free and fit a four MiB geometry budget',()=>{
 let bytes=0;
 for(const id of ['bread','house','car','med','arms'])for(const inside of [false,true]){
  let full;
  for(const high of [true,false]){
   const g=goodsGeometry(id,inside,high);
   if(inside)bytes+=[g.index,...Object.values(g.attributes)].reduce((n,a)=>n+a.array.byteLength,0);
   const n=g.index.count/3;
   if(high){full=n;assert.ok(n<23500)}else assert.ok(n<full*.55);
   for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
   const p=g.attributes.position;
   for(let i=0;i<p.count;i++)assert.ok(Math.abs(p.getX(i))>.60,id+' board obstructed')
  }
 }
 assert.ok(bytes<4*1024**2,'byte count '+bytes)
});

test('one visible draw, distance hysteresis and geometry reuse',()=>{
 const root=new T.Group(),show=installGoods(root,'car',true,new T.MeshBasicMaterial());
 assert.equal(root.children.length,1);const mesh=root.children[0],far=mesh.geometry;
 show(9**2);assert.equal(mesh.geometry,far);show(7**2);const near=mesh.geometry;
 assert.notEqual(near,far);show(9**2);assert.equal(mesh.geometry,near);
 show(12**2);assert.equal(mesh.geometry,far);show(37**2);assert.equal(mesh.visible,false);
 show(1);assert.equal(mesh.visible,true);assert.equal(mesh.geometry,near)
});
