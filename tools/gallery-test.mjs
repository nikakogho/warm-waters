import test from 'node:test';
import assert from 'node:assert/strict';
import {Batch} from '../src/world/batch.js';
import {L} from '../src/world/textures.js';
import {trim} from '../src/city/frontage-trim.js';

test('full height surveyed galleries alternate open fretwork and closed, recessed glass',()=>{
 let enclosed=0,open=0;
 for(let seed=0;seed<65;seed++){
  const b=new Batch(),faces=[],quad=b.quad;
  b.quad=function(a,u,c,d,l,...args){
   if(l===L.galleryWin||l===L.lattice||l===L.fret)faces.push({a,u,c,d,l,kind:this.kind});
   return quad.call(this,a,u,c,d,l,...args)
  };
  b.with(1,()=>trim(b,12,3,4,seed,true,9.6,2,seed,()=>({tint:0x365478})));
  const glass=faces.filter(f=>f.l===L.galleryWin),fret=faces.filter(f=>f.l===L.fret);
  const rails=faces.find(f=>f.l===L.lattice&&f.u[0]>f.a[0]);
  assert.equal(rails.kind,'cutout');
  if(glass.length){
   assert.equal(fret.length,0);
   assert.equal(glass.length,3);
   assert.ok(glass.every(f=>f.kind==='opaque'));
   assert.ok(glass[0].a[2]<rails.a[2]&&glass[0].c[1]>rails.c[1]);
   enclosed++
  }else{
   assert.equal(fret.length,1);
   assert.equal(fret[0].kind,'cutout');
   open++
  }
  assert.equal(b.kind,'opaque')
 }
 assert.ok(enclosed>10&&open>enclosed)
});
