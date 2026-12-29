import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Physics} from '../src/core/physics.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {Nav} from '../src/core/nav.js';
import {restoreNav} from '../src/core/nav-bake.js';
import {Paths} from '../src/ai/paths.js';
import {supplyRoad} from '../src/city/supply-road.js';
import {dropArc} from '../src/city/troop-carrier.js';
import {districtAt} from '../src/city/occupation.js';
globalThis.location={search:'?city=1&survey=1'};
const {buildSurvey}=await import('../src/city/survey.js');
const material=new T.MeshBasicMaterial(),C=new Colliders(),ph=new Physics(),scene=new T.Scene();
const mats={opaque:material,cutout:material,farWall:material};
globalThis.fetch=async url=>new Response(await fs.readFile(url));
const u=await buildSurvey({heightAt:()=>8.52},new Batch(),C,mats,scene);
ph.build(C.build());
// The CPU geometry omits summit art. Use the full city navigation bounds.
const x=Math.min(u.limits[0],-2520),z=u.limits[1],n=new Nav(ph); n.b={min:{x,z}};n.nx=Math.floor(120-x);n.nz=Math.floor(165-z);n.cols=new Array(n.nx*n.nz);
const key=JSON.parse(await fs.readFile('./assets/baked/nav-index.json')).survey;
console.log(key,u.limits);
restoreNav(n,(await fs.readFile('./assets/baked/'+key+'.bin')).subarray(32));
const p=new Paths(n);console.log(n.nodes.length,p.main);
assert.equal(u.forts.length,5);
const road=supplyRoad({uptown:u,groundAt:u.ground});
for(const t of u.forts){
  let max=0,count=0,failed=[];
  function route(a,b,label){
    const aa=p.snap(a,undefined,2),bb=p.snap(b,undefined,2);
    if(!aa||!bb){failed.push([label,'snap',!!aa,!!bb]);return}
    max=Math.max(max,aa.distanceTo(a),bb.distanceTo(b));
    let path;p.request({},aa,bb,q=>path=q);p.update(3000);
    if(!path)failed.push([label,'route']);else count++;
  }
  let a=t.guards[1];
  for(const [i,b] of t.patrol.concat(t.patrol[0]).entries()){route(a,b,'patrol'+i);a=b}
  const d=t.drop||t.at(0,14),arc=dropArc(road,d);
  for(const [i,b] of t.guards.entries()){
    route(t.at(0,17),b,'street'+i);
    if(arc!=null)route(road.pts[(Math.round(arc/road.step)+road.pts.length-3)%road.pts.length],b,'truck'+i);
  }
  for(const [i,a] of [t.at(0,17),t.at(-22,1.6),t.at(-10.5,-10),t.at(22,1.6)].entries()){
    route(a,t.at(0,-.4),'flag'+i)
  }
  console.log(t.id,districtAt(t,true),arc,count,max,failed);
  assert.equal(t.district,districtAt(t,true));
  assert.deepEqual(failed,[]);
  assert.equal(count,9+2*t.guards.length);
}
