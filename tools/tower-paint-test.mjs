import test from 'node:test';
import assert from 'node:assert/strict';
import {install} from '../src/world/mast.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {L,LAYERS,FOL} from '../src/world/textures.js';
import {bands,coat,enamel,porcelain,towerFinish} from '../src/world/tower-paint.js';

test('tower enamel shares the existing opaque material and excludes safety colours',()=>{
 assert.ok(towerFinish>=LAYERS.length&&towerFinish<FOL);
 const b=new Batch(),g={heightAt:()=>0,climbs:[]},beams=[],skins=[];
 const beam=b.beam,cyl=b.cyl;
 b.beam=function(a,p,w,h,l,c,...opts){
  beams.push({l,c});
  return beam.call(this,a,p,w,h,l,c,...opts)
 };
 b.cyl=function(x,y,z,r,h,n,l,c,...opts){
  if(bands.includes(y)&&h===bands[bands.indexOf(y)+1]-y&&x===0&&z===0)skins.push({y,l,c});
  return cyl.call(this,x,y,z,r,h,n,l,c,...opts)
 };
 install(g,b,new Colliders());
 for(const y of bands.slice(0,-1)){
  const skin=skins.find(s=>s.y===y);
  assert.ok(skin);
  assert.equal(skin.l,towerFinish);
  assert.equal(skin.c,coat(y))
 }
 assert.ok(skins.some(s=>s.c===enamel)&&skins.some(s=>s.c===porcelain));
 for(const colour of [enamel,porcelain]){
  const legs=beams.filter(m=>m.c===colour);
  assert.ok(legs.length>100&&legs.every(m=>m.l===towerFinish))
 }
 assert.ok(beams.some(m=>m.c===0xf3ae29&&m.l===L.metal));
 assert.equal(g.climbs.length,3);
 assert.ok([...b.b.keys()].every(k=>k.startsWith('opaque|')))
});
