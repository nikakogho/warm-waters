// A cheap footprint and grade preflight. Live driving is still required for
// vehicle handling, adaptive navigation and clearance against street props.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {CITY_LANES} from '../src/world/maps/old-town-road.js';

globalThis.location={search:'?city=1'};
const {MAP}=await import('../src/world/maps/index.js');
const {buildGeo,densify,inside,polyDist}=await import('../src/world/geo.js');
const G=buildGeo(JSON.parse(readFileSync(new URL('../src/world/geo-data.json',import.meta.url))));
Object.assign(G,{decks:[],climbs:[],MAP});
(await MAP.parts()).prepare(G);

test('each outpost keeps its own raised tower and deck',()=>{
 assert.equal(MAP.city,true);
 assert.notEqual(G.TOWER.x,G.stairsTower.x);
 for(const t of [G.TOWER,G.stairsTower]){
  assert.ok(t.y>G.heightAt(t.x,t.z)+4);
  assert.equal(G.decks.find(d=>d.in(t.x,t.z)).y,t.y);
 }
});

for(const [i,name] of ['Betlemi','west link','east link'].entries()){
 test(name+' preserves a 4 m corridor through the footprints and a traversable grade',()=>{
  let last;
  for(const [x,z] of densify(CITY_LANES[i],.5)){
   const y=G.heightAt(x,z);
   assert.ok(G.inFine(x,z)&&Number.isFinite(y));
   if(last){
    const grade=Math.abs(y-last.y)/Math.hypot(x-last.x,z-last.z);
    assert.ok(grade<.33,'grade '+grade+' at '+[x,z]);
   }
   for(const b of G.blds){
    if(Math.abs(x-b.c[0])>b.r+2||Math.abs(z-b.c[1])>b.r+2)continue;
    assert.ok(!inside(b.poly,x,z)&&polyDist(b.poly,x,z)>=2,'building '+b.id+' at '+[x,z]);
   }
   last={x,z,y};
  }
 });
}
