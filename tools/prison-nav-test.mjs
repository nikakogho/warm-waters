// Exercise the real survey mesh and motor without loading textures or rendering.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Scene,MeshBasicMaterial} from 'three';
import {Physics} from '../src/core/physics.js';
import {Nav} from '../src/core/nav.js';
import {Motor} from '../src/player/motor.js';
import {Paths} from '../src/ai/paths.js';
globalThis.location={search:'?mission=stairs&city=1&survey=1&cityMast=0'};
const {worldExtent,surveyBoundary}=await import('../src/world/index.js');
const {MAP}=await import('../src/world/maps/index.js');
const {buildGeo}=await import('../src/world/geo.js');
const {Batch,Colliders}=await import('../src/world/batch.js');
const {terrain}=await import('../src/world/terrain.js');
const {buildSurvey}=await import('../src/city/survey.js');
const {prisonDetail}=await import('../src/city/prison-guards.js');
const {CELLS}=await import('../src/city/prison-hall.js');

const data=JSON.parse(readFileSync(new URL('../src/world/geo-data.json',import.meta.url)));
const G=buildGeo(data),B=new Batch(),C=new Colliders(),m=new MeshBasicMaterial(),scene=new Scene();
Object.assign(G,{geo:data,ground:G.heightAt,decks:[]});
const colliders=terrain(G,{terrain:m},scene,B,C,data.water.find(w=>w.area&&w.cls==='river').pts);
const fetch=globalThis.fetch;
let u;
try{
 globalThis.fetch=async url=>new Response(readFileSync(url));
 u=await buildSurvey({heightAt:G.heightAt},B,C,{opaque:m,cutout:m,farWall:m},scene);
}finally{globalThis.fetch=fetch}
surveyBoundary(C,MAP.bounds,u.prisonAccess);
const ph=new Physics();
ph.build([...colliders,...u.colliders,...C.build()]);
for(const s of u.prisons)u.prepGates(ph,s);
const {navBounds,bounds,navAreas,navWhere,navSkip}=worldExtent(MAP,u,true);

test('survey bounds include every platform without opening adjacent voids',()=>{
 assert.equal(u.prisons.length,6);
 assert.equal(navWhere(-50,195),false);
 for(const s of u.prisons){
  for(const x of [-31,31])for(const z of [-31,31]){
   const p=s.at(x,z);
   assert.ok(navBounds.containsPoint(p)&&bounds.containsPoint(p)&&navWhere(p.x,p.z),s.id)
  }
 }
});

test('existing patrols stay outside the yards and access ramps',()=>{
 function route(id,pts){
  for(const [i,b] of pts.entries()){
   const a=pts[i-1]??b,steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)*2));
   for(let j=1;j<=steps;j++){
    const x=a.x+(b.x-a.x)*j/steps,z=a.z+(b.z-a.z)*j/steps;
    // An existing patrol may pass the street end of an approach.
    if(u.prisonAccess.inside(x,z))assert.ok(u.prisons.some(s=>Math.hypot(x-s.approach.x,z-s.approach.z)<5),id)
   }
  }
 }
 for(const s of u.army.beats)route(s.id,[s.a,s.b]);
 for(const s of u.army.loops)route(s.district,s.pts);
 for(const s of u.forts)route(s.id,s.patrol);
 for(const s of [...u.forts,...u.army.gates])for(const p of s.guards)route(s.id,[p]);
 for(const s of u.outposts)for(const q of s.men)route(s.id,[q.pos,...q.walk])
});

// Walk continuously along the ramp and across a gateway. The only vertical
// corrections permitted are the real player's foot support and step-up.
function walk(s,points){
 const motor=new Motor(ph),pos=points[0].clone();
 pos.y=(u.ground(pos.x,pos.z)??G.heightAt(pos.x,pos.z))+.03;
 motor.grounded=true;
 for(const dest of points.slice(1)){
  const d=dest.clone().sub(pos).setY(0),steps=Math.ceil(d.length()/.12);
  d.multiplyScalar(60/steps);
  for(let i=0;i<steps;i++)motor.move(pos,d.clone(),1.8,1/60);
  assert.ok(motor.grounded&&Math.hypot(pos.x-dest.x,pos.z-dest.z)<.35,
   s.id+' blocked at '+s.local(pos.x,pos.z)+' y='+pos.y+' going to '+s.local(dest.x,dest.z))
 }
}

for(const s of u.prisons){
 const {at}=s;
 for(const x of [0,-23])test(s.id+' walk from street through gate '+x,()=>{
  const hall=x?[at(-22,26),at(-22,-12),at(-10,-12)]:[at(0,-12)];
  walk(s,[s.approach,at(0,36),at(x,36),at(x,27),...hall])
 });
 test(s.id+' AI routes into the open hall and sniper platforms',async()=>{
  // Crop the production grid around a single street. Preserve metre alignment.
  const area=navBounds.clone();
  for(const a of ['x','z']){
   area.min[a]=Math.max(area.min[a],Math.floor(Math.min(s[a]-48,s.approach[a]-15)));
   area.max[a]=Math.min(area.max[a],Math.ceil(Math.max(s[a]+48,s.approach[a]+15)))
  }
  const nav=new Nav(ph);
  await nav.build(area,{where:navWhere,skip:navSkip});
  assert.ok(!nav.nodes.some(n=>s.inside(n.x,n.z,-.1)&&n.y<s.y-1),s.id+' phantom lower floor');
  const paths=new Paths(nav,[...navAreas,s.approach]);
  for(const guard of prisonDetail(s,1.5)){
   for(const p of [guard.pos,...guard.patrol]){
    const q=paths.snap(p);
    assert.ok(q&&q.distanceTo(p)<1.3,guard.id+' cannot stand at '+p.toArray());
    if(guard.type!=='sniper')assert.ok(nav.path(s.approach,p),guard.id+' disconnected')
   }
  }
  for(const {x,z} of CELLS)assert.ok(nav.path(at(0,-12),at(x,z)),s.id+' cannot reach cell '+x+','+z)
 })
}
