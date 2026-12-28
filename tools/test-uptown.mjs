// Fast, CPU-only checks. This isolates northern colliders from Old Town geometry.
// Use test-city.mjs for integrated input travel, shot-uptown.mjs for visual checks.
import * as T from 'three';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

globalThis.location={search:'?city=1'};
// Signs are painted at construction time. They have no bearing on collision.
globalThis.document={createElement(){return {getContext(){return {fillRect(){},fillText(){},strokeRect(){}}}}}};
const {MAP}=await import('../src/world/maps/index.js');
const {buildUptown}=await import('../src/city/uptown.js');
const {Batch,Colliders}=await import('../src/world/batch.js');
const {buildGeo}=await import('../src/world/geo.js');
const {Physics}=await import('../src/core/physics.js');
const geo=JSON.parse(fs.readFileSync(new URL('../src/world/geo-data.json',import.meta.url)));
const G=buildGeo(geo),B=new Batch(),C=new Colliders();
Object.assign(G,{decks:[],climbs:[],MAP,scan:{put(){}}});
(await MAP.parts()).prepare(G);
const U=buildUptown(G,B,C,{},new T.Scene());
const physics=new Physics();
physics.build(C.build());
const close=(a,b,label)=>assert.ok(Math.abs(a-b)<.001,label+' expected '+b+' observed '+a);
const ray=(x,y,z,distance)=>physics.raycast(new T.Vector3(x,y,z),new T.Vector3(0,-1,0),distance);
test('shared Old Town edge agrees every quarter metre',()=>{
 assert.ok(MAP.city);
 for(let x=-497;x<=120;x+=.25)close(U.ground(x,-180),G.heightAt(x,-180),'north edge at '+x);
 assert.equal(U.ground(-400,-179),undefined);
});
test('car lanes on every northern road have continuous ground and a traversable grade',()=>{
 let n=0,peak=0;
 for(const path of U.roads)for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[r,t]=path[i],l=Math.hypot(x-r,z-t);
  for(let k=0;k<l;k++){
   const u=x+(r-x)*k/l,v=z+(t-z)*k/l;
   for(const s of [-1.5,0,1.5]){
    const a=u+(t-z)*s/l,b=v+(x-r)*s/l;
    if(b>-180)continue;
    const y=U.ground(a,b),h=ray(a,y+3,b,4);
    close(h?.point.y,y,'road at '+[a,b]);
    const grade=Math.sqrt(Math.max(0,1-h.normal.y**2))/h.normal.y;
    assert.ok(grade<.33,'grade '+grade+' at '+[a,b]);
    peak=Math.max(peak,grade);n++;
   }
  }
 }
 assert.ok(n>7000);
 console.log(n+' road samples, maximum grade '+peak.toFixed(3));
});
test('Nanuli’s street doors and internal ramp have headroom down to the receipt crate',()=>{
 function floor(x,z){
  const y=U.ground(x,z);
  close(ray(x,y+1.9,z,2.1)?.point.y,y,'room at '+[x,z]);
  return y;
 }
 for(let z=-226;z<=-215;z+=.25){floor(-352,z);floor(-358,z)}
 for(let x=-352;x>=-358;x-=.25)floor(x,-215.45);
 for(let z=-215;z<=-212.25;z+=.25)floor(-358,z);
 close(floor(-358,-212.25),7.6,'cellar');close(floor(-352,-216),10,'kitchen');
});
