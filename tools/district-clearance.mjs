import {fieldSites} from '../src/city/avenue.js';
import {recesses} from '../src/city/caches.js';
// Node-only static survey integration audit. Dynamic vehicles and mission NPCs
// are separate tests. This builds the actual collider BVH with a flat seam.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Physics} from '../src/core/physics.js';
import {Batch,Colliders} from '../src/world/batch.js';

globalThis.location={search:'?city=1&survey=1'};
const {buildSurvey}=await import('../src/city/survey.js');
const {portals,pointAt}=await import('../src/metro/entrances.js');
const {surveyPosts}=await import('../src/city/survey-posts.js');
const {landing,covered}=await import('../src/city/doorsteps.js');
const {circuits}=await import('../src/city/grid.js');
const {surveyRoute}=await import('../src/ui/directory.js');
const {boardsFor}=await import('../src/city/activity-data.js');
const {locationsFor}=await import('../src/city/shop-sites.js');
const {pavementWalks,footCrossings}=await import('../src/city/survey-life.js');
const {crossings}=await import('../src/city/pavement.js');
async function localSurvey(){
 const material=new T.MeshBasicMaterial(),C=new Colliders(),ph=new Physics(),scene=new T.Scene();
 const mats={opaque:material,cutout:material,farWall:material};
 const fetch=globalThis.fetch;
 let u;
 try{
  globalThis.fetch=async url=>{
   assert.equal(url.protocol,'file:');
   return new Response(await fs.readFile(url))
  };
  u=await buildSurvey({heightAt:()=>8.52},new Batch(),C,mats,scene);
 }finally{globalThis.fetch=fetch}
 ph.build(C.build());
 return {u,ph}
}
const {u,ph}=await localSurvey(),feet=new T.Vector3(),down=new T.Vector3(0,-1,0);
const issues=new Map(),stats={};
function sample(label,x,z){
 const kind=label.split('/')[0];stats[kind]=(stats[kind]||0)+1;
 const h=u.ground(x,z);
 const problem=what=>{
  if(!issues.has(label))issues.set(label,{what,x:+x.toFixed(3),z:+z.toFixed(3),samples:0});
  issues.get(label).samples++
 };
 if(x<u.limits[0]+1.2||z<u.limits[1]+1.2)return problem('past recovery clamp');
 if(!Number.isFinite(h))return problem('outside ground');
 const hit=ph.raycast(feet.set(x,h+.19,z),down,.3);
 if(!hit||hit.normal.y<.64)return problem('missing floor');
 const result=ph.depenetrate(feet.set(x,h+.02,z),.35,1.85);
 if(result.wall||result.ceil)problem(result.wall?'wall':'ceiling')
}
for(const s of fieldSites(u)){
 sample('dispatch/'+s.label,s.pos.x,s.pos.z);
 for(const e of s.guards)for(const p of [e.pos,...e.patrol])sample('escort/'+e.id,p.x,p.z)
}
for(const s of recesses(u)){
 for(let d=0;d<2;d+=.15)sample('cache/'+s.label,s.x-s.nx*d,s.z-s.nz*d)
}
function line(label,x,z,a,b){
 const n=Math.max(1,Math.ceil(Math.hypot(a-x,b-z)/.2));
 for(let i=0;i<=n;i++)sample(label,x+(a-x)*i/n,z+(b-z)*i/n)
}
const walks=pavementWalks(u),active=footCrossings(u,walks);
for(const w of walks){
 for(const r of w.pair?[.52,-.52]:[0]){
  const x=w.x+r*w.dz,z=w.z-r*w.dx;
  line('walker/'+w.seed+'/'+r,x,z,x+w.span*w.dx,z+w.span*w.dz)
 }
}
for(const {x,z,dx,dz,s} of crossings(u.roads)){
 line('stripe/'+s,x+dz*10.8,z-dx*10.8,x-dz*10.8,z+dx*10.8)
}
for(const [label,x,z,,a,b] of surveyPosts(u.roads).stations)line('post/'+label,x,z,a,b);
for(const [id,,x,z] of u.parking)sample('car/'+id,x,z);
for(const [id,[x,z]] of Object.entries(u.chapters))sample('chapter/'+id,x,z);
function resume(name,[x,z]){
 const [a,y,b]=u.resumePosition([x,u.ground(x,z),z]);
 assert.ok(Math.hypot(a-x,b-z)>.5&&Math.abs(y-u.ground(a,b))<.1,'Legacy spawn was not relocated');
 sample('resume/'+name,a,b)
}
for(const id of covered){
 const {at,local,yaw,x,z}=landing(u,id);
 resume(id,at(1.66,-.97));
 const [ax,az]=at(0,1);
 assert.ok(Math.abs(ax-x-Math.sin(yaw))<1e-6&&Math.abs(az-z-Math.cos(yaw))<1e-6);
 assert.ok(u.distance(ax,az)<u.distance(x,z),'Door faces away from road: '+id);
 for(const lateral of [-.5,0,.5]){
  const [px,pz]=at(lateral,-2.65),[side,depth]=local({x:px,z:pz});
  assert.ok(Math.abs(side-lateral)<1e-6&&Math.abs(depth+2.65)<1e-6);
  line('entry/'+id,...at(lateral,2),px,pz)
 }
}
for(const [i,[x,z]] of u.relays.entries())sample('relay/'+i,x,z);
for(const [s,d] of [[815,-12.8],[1550,12.8],[2878,-13],[1122,-12.8]]){
 const [x,z]=u.along(u.roads[s===1122?1:0],s,d);
 sample('neighbour/'+s,x,z);
 if(s===2878){
  for(const n of [-1,1])sample('opponent/'+n,x+n,z);
  line('table/vera',x,z+1.45,x,z+.4)
 }
}
for(const {x,z,yaw,id} of locationsFor(u)){
 const dx=Math.sin(yaw),dz=Math.cos(yaw);
 line('shop/'+id,x+dx*6.3,z+dz*6.3,x+dx*.85,z+dz*.85)
}
for(const {district,x,z,yaw} of boardsFor(u)){
 if(z>=-180)continue;
 const dx=Math.sin(yaw),dz=Math.cos(yaw);
 line('board/'+district,x+dx*3,z+dz*3,x+dx*1.3,z+dz*1.3)
}
const boxes=circuits(u.roads,u.streetLamps);
assert.equal(boxes.length,surveyPosts(u.roads).approaches.length);
for(const {id,pos,yaw} of boxes){
 const dx=Math.sin(yaw),dz=Math.cos(yaw);
 line('power/'+id,pos.x+.65*dx,pos.z+.65*dz,pos.x+2.1*dx,pos.z+2.1*dz)
}
for(const {label,points} of u.lanes||[]){
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],[a,b]=points[i],len=Math.hypot(a-x,b-z);
  if(!len)continue;
  for(const r of [0,-1.35,1.35]){
   const dx=(b-z)*r/len,dz=(x-a)*r/len;
   line('lane/'+label+'/'+r,x+dx,z+dz,a+dx,b+dz)
  }
 }
}
for(const [i,s] of portals.entries()){
 resume('station'+i,pointAt(s,-1));
 for(const offset of [-1,-.5,0,.5,1])line('Metro/'+i+'/'+offset,...pointAt(s,.6,offset),...pointAt(s,6,offset))
}
const nodes=[...u.stops,...portals,...locationsFor(u),...boxes.map(q=>q.pos),
 ...Object.values(u.chapters).map(([x,z])=>({x,z})),
 ...(u.lanes||[]).map(({points})=>{const [x,z]=points[Math.floor(points.length/2)];return {x,z}})];
let routes=0;
for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
 const path=surveyRoute([...u.roads,...(u.lanes||[]).map(q=>q.points)],nodes[i],nodes[j]);
 assert.ok(path.length>0,'Disconnected pins '+i+' and '+j);
 for(const {x,z} of path)assert.ok(Number.isFinite(x+z)&&u.distance(x,z)<6,'Route leaves the road');
 routes++
}
console.log({stats,routes,total:Object.values(stats).reduce((a,b)=>a+b),walks:walks.length,active:active.length,lanes:u.lanes?.length||0});
if(issues.size)console.table(Object.fromEntries(issues));
assert.equal(issues.size,0,'Blocked walking samples')
