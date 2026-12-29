import test from 'node:test';
import assert from 'node:assert/strict';
import {Batch,Colliders} from '../src/world/batch.js';
import {L} from '../src/world/textures.js';
import {wallCell,house} from '../src/world/buildings.js';

function near(B){
 const cells=[...B.b].filter(([key])=>key.includes('|2|'));
 let vertices=0;
 for(const [key,b] of cells){
  assert.match(key,/^opaque/);
  assert.ok(b.p.subarray(0,b.v*3).every(Number.isFinite));
  assert.ok(b.u.subarray(0,b.v*2).every(Number.isFinite));
  vertices+=b.v
 }
 return vertices/2
}
function cell(options){
 const B=new Batch();
 wallCell(B,(x,y,z=0)=>[x,y,z],0,3,0,3.2,L.plaster,0xffffff,()=>1,
  {street:true,layer:L.glass,c:1.5,w:1.2,b:.7,t:2.5,...options});
 assert.equal(B.lod,0);
 return near(B)
}
test('only exposed fixed sashes and panel doors get fine joinery',()=>{
 assert.deepEqual([0,1,2,3].map(pane=>cell({pane})),[12,18,6,12]);
 assert.ok(cell({layer:L.door,d:.22})<=136);
 for(const options of [{open:true},{street:false},{boards:true},{closed:true},{grille:true},{layer:L.brick},{layer:L.door,open:true}]){
  assert.equal(cell(options),0)
 }
});
test('a two-storey house streams fine trim on street faces with identical collision',()=>{
 function fixture(d){
  const B=new Batch(),C=new Colliders(),G={heightAt:()=>0,bldAt:()=>false,roadDist:()=>d};
  house(G,B,C,{id:8041,A:96,poly:[[0,0],[0,8],[12,8],[12,0]]},{noBal:true,floors:2});
  return {triangles:near(B),collision:C.s}
 }
 const street=fixture(6),back=fixture(16);
 assert.deepEqual(street.collision,back.collision);
 assert.equal(back.triangles,0);
 assert.ok(street.triangles>=124&&street.triangles<700);
 console.log('Additional triangles for all four street faces',street.triangles)
});
