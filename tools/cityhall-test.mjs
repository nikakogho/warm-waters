import assert from 'node:assert/strict';
import test from 'node:test';
import {cityHall} from '../src/city/streetscape.js';
import {Batch} from '../src/world/batch.js';
import {L} from '../src/world/textures.js';

test('the council balcony clears the walkway and the clock keeps four neutral faces',()=>{
 const b=new Batch();
 cityHall(b,0,0,0,0);
 let rail=0,low=Infinity,faces=0;
 for(const [key,cell] of b.b){
  assert.match(key,/^opaque\|0\|/);
  for(let i=0;i<cell.v;i++){
   const x=cell.p[i*3],y=cell.p[i*3+1],z=cell.p[i*3+2];
   assert.ok(Number.isFinite(x+y+z));
   if(z>.8&&y<6){
    low=Math.min(low,y);
    if(cell.f[i*4]===L.metal)rail++
   }
   if(cell.f[i*4]===L.plaster&&Math.abs(y-11.61)<.001&&
      Math.abs(Math.hypot(x,z+1.94)-1.73)<.001)faces++
  }
 }
 assert.ok(rail>100&&low>2.35);
 assert.equal(faces,4*32);
 assert.ok(b.tris()<=7668,'stay within the former hall triangle count')
});
