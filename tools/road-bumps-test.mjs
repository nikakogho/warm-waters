// Nothing unseen may stand in a road. The whole network of the surveyed city with the real old-town footprints at its edge:
// what is solid on the asphalt, and a saloon driven along every road and lane in both directions.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {Physics} from '../src/core/physics.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {Body} from '../src/vehicles/body.js';
import {variants} from '../src/vehicles/transport.js';
import {standing,drive} from './lib/road-bumps.mjs';
globalThis.location={search:'?city=1&survey=1&cityMast=0'};
const {edgeHouses,replaced}=await import('../src/world/maps/old-town-road.js');
const {default:MAP}=await import('../src/world/maps/city.js');
const {buildSurvey}=await import('../src/city/survey.js');
const {buildGeo}=await import('../src/world/geo.js');

const geo=JSON.parse(fs.readFileSync(new URL('../src/world/geo-data.json',import.meta.url)));
const G=buildGeo(geo),[x0,x1,z0,z1]=MAP.play,play=b=>b.c[0]>x0&&b.c[0]<x1&&b.c[1]>z0&&b.c[1]<z1;
const material=new T.MeshBasicMaterial(),C=new Colliders(),fetch=globalThis.fetch;let u;
try{globalThis.fetch=async url=>new Response(fs.readFileSync(url));u=await buildSurvey({heightAt:G.heightAt},new Batch(),C,{opaque:material,cutout:material,farWall:material},new T.Scene())}finally{globalThis.fetch=fetch}
const solid=list=>{for(const b of list){const ys=b.poly.map(p=>G.heightAt(...p)),top=Math.max(...ys)+3.2*(b.floors||2);C.walls('plaster',b.poly,Math.min(...ys)-2,top);C.poly('plaster',b.poly,top)}};
solid(edgeHouses(G.blds,MAP,play,true));
const ph=new Physics();ph.build(C.build());
const kit={ph,V:T.Vector3,Box:T.Box3,Body},start=(x,z)=>u.ground(x,z)??G.heightAt(x,z);
// drawn with the part itself: the row of parked cars and the army's posts at the kerb
const seen=id=>/^metal#door-(parked|army)-/.test(id);
const roads=[...u.roads.map((p,i)=>['avenue '+i,p,6.5,[-3,3]]),...u.lanes.map(l=>[l.label,l.points,4.1,[-2.1,2.1]])];
const north=p=>{const k=p.findIndex(q=>q[1]<-186);return p.slice(Math.max(0,k))}; // the first metres are the mouth of the old lane

test('a footprint of the old map that nobody draws is not solid',()=>{
 const past=G.blds.filter(b=>replaced(MAP,b.c,true)&&b.poly.some(([x,z])=>u.distance(x,z)<15));
 assert.ok(past.length>=10,'the plots at the end of Sololaki are gone: is this test still about anything?');
 const list=edgeHouses(G.blds,MAP,play,true);
 assert.ok(list.length>5);for(const b of past)assert.ok(!list.includes(b),'invisible house '+b.id+' at '+b.c.map(v=>v.toFixed(0)));
 // the rule in far.js, which decides what is drawn, is still the one used here
 assert.match(fs.readFileSync(new URL('../src/world/far.js',import.meta.url),'utf8'),/extended=\(x,z\)=>MAP\.city&&z<MAP\.fx\.z0&&\(survey\|\|x>=MAP\.fx\.x0&&x<=MAP\.fx\.x1\)/);
});
test('nothing stands on the asphalt, and it has no steps',()=>{
 for(const [name,points,half] of roads){const r=standing(kit,north(points),half,{start,ignore:seen});assert.deepEqual(r.found,[],name);assert.deepEqual(r.steps.slice(0,5),[],name)}
});
test('a car drives every road both ways without a knock',()=>{
 let km=0;
 for(const [name,points,,offs] of roads){const there=north(points);
  for(const p of [there,[...there].reverse()])for(const off of offs){const r=drive(kit,p,off,variants.sedan,16,{start,ignore:seen});km+=r.km;assert.deepEqual(r.hits.slice(0,4),[],name+' '+off)}}
 assert.ok(km>20,km+' km')
});
test('the check notices the houses that used to stand there',()=>{
 const list=G.blds.filter(b=>replaced(MAP,b.c,true)&&b.poly.some(([x,z])=>z>-180||u.distance(x,z)<6)),D=new Colliders();Object.assign(D.s,Object.fromEntries(Object.entries(C.s).map(([k,v])=>[k,v.slice()])));
 for(const b of list){const ys=b.poly.map(p=>G.heightAt(...p));D.walls('plaster',b.poly,Math.min(...ys)-2,Math.max(...ys)+6)}
 const old=new Physics();old.build(D.build());
 const first=north(u.roads[0]).slice(0,14),r=standing({...kit,ph:old},first,6.5,{start,ignore:seen});assert.ok(r.found.length>=4);
 assert.ok(drive({...kit,ph:old},[...first].reverse(),3,variants.sedan,16,{start,ignore:seen}).hits.some(h=>h.hit>7),'it cost hull points')
});
