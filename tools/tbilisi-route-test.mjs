// No Overpass cache or Electron needed. Test the committed centerlines as the game would read them.
import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {WEST_APPROACH} from '../src/world/maps/old-town-road.js';
import mast from '../src/world/maps/mast.js';
import rustaveli from '../src/world/maps/rustaveli.js';
import vera from '../src/world/maps/vera.js';
const data=JSON.parse(fs.readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url)));
const {routes,ways,anchors}=data;
const diff=(a,b)=>Math.abs((a-b+540)%360-180);
const get=(a,b)=>routes.find(r=>r.mode==='drive'&&r.start===a&&r.end===b);

test('Royal Bath projection, chapter anchors and road offsets agree',()=>{
 assert.deepEqual(anchors.betlemi.reference,WEST_APPROACH.at(-1));
 for(const map of [rustaveli,vera]){
  const [x,,z]=map.elsewhere;
  assert.deepEqual(anchors[map.id].reference,[-x,-z]);
  const [u,v]=anchors[map.id].xz,[x0,x1,z0,z1]=map.bounds;
  assert.ok(x+u>x0&&x+u<x1&&z+v>z0&&z+v<z1)
 }
 const [lat,lon]=data.origin,[mx,mz]=data.metresPerDegree;
 const [x,,z]=mast.elsewhere;
 // The authored mast block used its own local metres per degree in tools/geo/mast/build.py.
 const [towerLat,towerLon]=JSON.parse(fs.readFileSync(new URL('../src/world/mast-geo.json',import.meta.url))).origin;
 assert.ok(Math.hypot((towerLon-lon)*83100+x,(lat-towerLat)*111070+z)<.2);
 assert.ok(Math.hypot((towerLon-lon)*mx+x,(lat-towerLat)*mz+z)<1.25)
});

test('every route is continuous with metre-based lengths, way IDs and renderer headings',()=>{
 assert.equal(routes.length,11);
 for(const {start,end,steps,metres,mode} of routes){
  assert.deepEqual(steps[0].slice(0,3),[anchors[start].node,...anchors[start].xz]);
  assert.deepEqual(steps.at(-1).slice(0,3),[anchors[end].node,...anchors[end].xz]);
  assert.equal(new Set(steps.map(p=>p[0])).size,steps.length);
  let d=0;
  for(const [i,[,x,z,s,b,y,w,reverse]] of steps.entries()){
   assert.ok(Math.abs(d-s)<.006);
   if(i===steps.length-1)break;
   const dx=steps[i+1][1]-x,dz=steps[i+1][2]-z,n=Math.hypot(dx,dz);
   assert.ok(ways[w].highway&&n>.01&&n<160);
   assert.ok(Math.hypot(dx/n+Math.sin(y),dz/n+Math.cos(y))<1e-6);
   assert.ok(diff(b,-y*180/Math.PI)<.001);
   if(mode==='drive'){
    assert.equal(reverse,0);
    if(i)assert.ok(diff(b,steps[i-1][4])<=130)
   }
   d+=n
  }
  assert.ok(Math.abs(metres-d)<.006)
 }
});

test('outbound and return legs join without forcing a U-turn at the chapter origins',()=>{
 for(const chain of [['betlemi','liberty','rustaveli','vera'],['betlemi','liberty','funicular']]){
  for(const ids of [chain,[...chain].reverse()]){
   let last=null;
   for(let i=1;i<ids.length;i++){
    const r=get(ids[i-1],ids[i]);
    if(last!==null)assert.ok(diff(last,r.steps[0][4])<25);
    last=r.steps.at(-2)[4]
   }
  }
 }
});
