import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {Vector3} from 'three';
globalThis.location={search:'?city=1&survey=1'};
const {Batch,Colliders}=await import('../src/world/batch.js');
const {buildGeo}=await import('../src/world/geo.js');
const {Physics}=await import('../src/core/physics.js');
const {buildRibbon}=await import('../src/city/ribbon.js');
const {buildPrisonSites}=await import('../src/city/prison-sites.js');
const load=f=>JSON.parse(fs.readFileSync(new URL('../src/world/'+f+'.json',import.meta.url)));
const G=buildGeo(load('geo-data')),B=new Batch(),C=new Colliders();
const u=buildRibbon(G,B,C,null,null,load('tbilisi-route'));
buildPrisonSites(B,C,u);
const ph=new Physics();ph.build(C.build());
const down=new Vector3(0,-1,0);
test('southern opening matches the width of the causeway and clips no unrelated edge',()=>{
 const s=u.prisons.find(s=>s.id==='baths');
 assert.deepEqual(u.prisonAccess.cutSouth(-496,119,164),[[-496,s.x-4.5],[s.x+4.5,119]]);
 assert.deepEqual(u.prisonAccess.cutSouth(-496,119,0),[[-496,119]]);
 assert.equal(u.prisons.length,6)
});
for(const s of u.prisons)test(s.id+' has connected physical approaches at both gates',()=>{
 const point=(x,n)=>{
  const p=s.at(x,n),y=u.ground(p.x,p.z)??G.heightAt(p.x,p.z);
  const label=s.id+' '+[x,n];
  assert.ok(u.prisonAccess.inside(p.x,p.z),label);
  // The old city's fine terrain is built separately. Its first few
  // pavement metres are outside this isolated collision test.
  if(p.z>=-180&&p.z<164&&n>s.local(s.approach.x,s.approach.z)[1]-3.01)return;
  p.y=y+1.8;
  const hit=ph.raycast(p,down,2.1);
  assert.ok(hit&&Math.abs(hit.point.y-y)<.07,label+' ground='+y+' collision='+hit?.point.y);
  assert.ok(hit.normal.y>.935,label+' too steep');
  return p
 };
 function clear(p,q){
  if(!p||!q)return;
  const ray=q.clone().sub(p),length=ray.length();
  assert.ok(!ph.raycast(p,ray.normalize(),length),'obstruction '+p.toArray())
 }
 const end=s.local(s.approach.x,s.approach.z)[1];
 for(const x of [-3,0,3]){
  let previous;
  for(let n=31;n<end-.1;n+=.25){
   const p=point(x,n);clear(previous,p);clear(p,previous);previous=p
  }
 }
 let previous;
 for(let x=-23;x<=0;x+=.5){const p=point(x,36);clear(previous,p);previous=p}
 clear(point(-23,31),point(-23,36))
});
