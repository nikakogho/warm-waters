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
const {worldExtent,surveyBoundary,openArmyAlley}=await import('../src/world/index.js');
const {MAP}=await import('../src/world/maps/index.js');
const {buildGeo}=await import('../src/world/geo.js');
const {Batch,Colliders}=await import('../src/world/batch.js');
const {terrain}=await import('../src/world/terrain.js');
const {buildSurvey}=await import('../src/city/survey.js');
const {prisonDetail}=await import('../src/city/prison-guards.js');
const {tunnelPlan}=await import('../src/city/site-tunnels.js');
const {CELLS}=await import('../src/city/prison-hall.js');

const data=JSON.parse(readFileSync(new URL('../src/world/geo-data.json',import.meta.url)));
openArmyAlley(data);
const G=buildGeo(data),B=new Batch(),C=new Colliders(),m=new MeshBasicMaterial(),scene=new Scene();
Object.assign(G,{geo:data,ground:G.heightAt,decks:[]});
const colliders=terrain(G,{terrain:m},scene,B,C,data.water.find(w=>w.area&&w.cls==='river').pts);
const fetch=globalThis.fetch;
let u;
try{
 globalThis.fetch=async url=>new Response(readFileSync(url));
 u=await buildSurvey({heightAt:G.heightAt},B,C,{opaque:m,cutout:m,farWall:m},scene);
}finally{globalThis.fetch=fetch}
// Include old-town walls at the two seams. The survey itself builds only
// the new districts, so omitting these would hide collisions at the mouths.
const {house}=await import('../src/world/buildings.js');
const {edgeHouses}=await import('../src/world/maps/old-town-road.js');
const [x0,x1,z0,z1]=MAP.play;
const play=({c:[x,z]})=>x>=x0&&x<=x1&&z>=z0&&z<=z1;
Object.assign(G,{play,hides:[],climbs:[],panes:[],breakables:[],coverPts:[],navLinks:[],spots:{}});
const mouths=[...u.prisons,...u.bases].filter(s=>['baths','stairs'].includes(s.district));
const nearby=b=>mouths.some(s=>Math.hypot(b.c[0]-s.approach.x,b.c[1]-s.approach.z)<47);
for(const b of G.blds)if(nearby(b)&&play(b))house(G,B,C,b);
for(const b of edgeHouses(G.blds,MAP,play,true).filter(nearby)){
 const ys=b.poly.map(p=>G.heightAt(...p)),top=Math.max(...ys)+3.2*(b.floors||2);
 C.walls('plaster',b.poly,Math.min(...ys)-2,top);
 C.poly('plaster',b.poly,top)
}
surveyBoundary(C,MAP.bounds,u.prisonAccess,u.baseAccess);
const ph=new Physics();
ph.build([...colliders,...u.colliders,...C.build()]);
for(const s of u.prisons)u.prepGates(ph,s);
for(const s of u.bases)u.prepBase(ph,s);
const {baseDetail}=await import('../src/city/base-guards.js');
const {navBounds,bounds,navAreas,navWhere,navSkip}=worldExtent(MAP,u,true);

test('survey bounds include every platform without opening adjacent voids',()=>{
 assert.equal(u.prisons.length,6);
 assert.equal(u.bases.length,6);
 assert.equal(navWhere(-50,195),false);
 for(const s of [...u.prisons,...u.bases]){
  const r=u.prisons.includes(s)?31:55;
  for(const x of [-r,r])for(const z of [-r,r]){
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
    if(u.prisonAccess.inside(x,z))assert.ok(u.prisons.some(s=>Math.hypot(x-s.approach.x,z-s.approach.z)<5),id);
    if(u.baseAccess.inside(x,z))assert.ok(u.bases.some(s=>Math.hypot(x-s.approach.x,z-s.approach.z)<7),id)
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

test('Baths base has a two-way public route through the hillside houses',()=>{
 const s=u.bases.find(t=>t.district==='baths');
 const point=(x,z)=>s.at(0,0).set(x,G.heightAt(x,z),z);
 const pts=[point(105,120),point(103,126),point(100,136),point(95,141),point(91,148),s.approach,s.at(0,61)];
 walk(s,pts);
 walk(s,pts.reverse())
});

// The only playable lower storey is the works gallery. Retain the check
// against stray terrain or slab faces and never let guards walk down a shaft.
function checkLowerFloor(paths,s,base){
 const {path}=tunnelPlan(s,base?'base':'prison');
 let count=0;
 for(const n of paths.nav.nodes){
  if(n.y>=s.y-1||!s.inside(n.x,n.z,-.1))continue;
  const [x,z]=s.local(n.x,n.z);
  const gallery=path.some(([a,b],i)=>{
   if(!i)return false;
   const [c,d]=path[i-1];
   return x>=Math.min(a,c)-1.401&&x<=Math.max(a,c)+1.401&&
    z>=Math.min(b,d)-1.401&&z<=Math.max(b,d)+1.401
  });
  assert.ok(gallery&&Math.abs(n.y-s.y+4.4)<.001,s.id+' phantom lower floor at '+[x,z,n.y-s.y]);
  assert.ok(!paths.use.has(paths.comp[n.id]),s.id+' guard route into underground gallery');
  count++
 }
 assert.ok(count>0,s.id+' missing gallery');
}

for(const s of [...u.prisons,...u.bases]){
 const {at}=s,base=u.bases.includes(s),span=base?82:48;
 if(base){
  test(s.id+' neighbouring roofs do not enclose the yard or apron',()=>{
   for(let x=-54;x<=54;x+=2)for(let z=-54;z<=64;z+=2){
    if(z>56&&(x< -42||x>10))continue;
    const p=at(x,z),q=ph.groundAt(p.x,p.z);
    assert.ok(!q||q.surface!=='plaster'||q.point.y<s.y+8,s.id+' roof over '+x+','+z)
   }
  });
  test(s.id+' closed checkpoints block both entries and the vault',()=>{
   const gates=[[0,54],[-40,54],[0,27],[-34*s.sign,-6],[0,-31]];
   try{
    for(const [i,[x,z]] of gates.entries()){
     const key=i===4?'metal#door-base-vault-'+s.id:'metal#door-base-gate-'+s.id+'-'+i;
     const a=at(x+(i===3?1:0),z+(i===3?0:1),1),b=at(x-(i===3?1:0),z-(i===3?0:1),1);
     assert.ok(ph.lineOfSight(a,b),key+' blocked even when open');
     ph.setPart(key,true);
     assert.equal(ph.lineOfSight(a,b),false,key+' does not shut')
    }
   }finally{u.prepBase(ph,s)}
  });
  test(s.id+' walk through two checkpoints and vault gate',()=>{
   walk(s,[s.approach,at(0,61),at(0,51),at(0,24),at(0,-18),at(0,-35)])
  });
  test(s.id+' walk through staff wicket and side checkpoint',()=>{
   const x=-40*s.sign;
   walk(s,[s.approach,at(0,61),at(-40,61),at(-40,40),at(x,40),at(x,-6),at(-27*s.sign,-6),
    at(-27,-6),at(-27,-32),at(-11,-32),at(-11,-27),at(0,-27),at(0,-35)])
  })
 }else for(const x of [0,-23])test(s.id+' walk from street through gate '+x,()=>{
  const hall=x?[at(-22,26),at(-22,-12),at(-10,-12)]:[at(0,-12)];
  walk(s,[s.approach,at(0,36),at(x,36),at(x,27),...hall])
 });
 test((base?'base ':'prison ')+s.id+' AI routes into the open hall and sniper platforms',async()=>{
  // Crop the production grid around a single street. Preserve metre alignment.
  const area=navBounds.clone();
  for(const a of ['x','z']){
   area.min[a]=Math.max(area.min[a],Math.floor(Math.min(s[a]-span,s.approach[a]-15)));
   area.max[a]=Math.min(area.max[a],Math.ceil(Math.max(s[a]+span,s.approach[a]+15)))
  }
  const nav=new Nav(ph);
  await nav.build(area,{where:navWhere,skip:navSkip});
  const paths=new Paths(nav,[...navAreas,s.approach]);
  checkLowerFloor(paths,s,base);
  for(const guard of (base?baseDetail:prisonDetail)(s,1.5)){
   for(const p of [guard.pos,...guard.patrol]){
    const q=paths.snap(p);
    assert.ok(q&&q.distanceTo(p)<1.3,guard.id+' cannot stand at '+p.toArray());
    if(guard.type!=='sniper')assert.ok(nav.path(s.approach,p),guard.id+' disconnected')
   }
  }
  if(base){
   assert.ok(nav.path(s.approach,at(-14,-36)),s.id+' cannot reach override');
   assert.ok(nav.path(s.approach,at(0,-36)),s.id+' cannot reach prototype')
  }else for(const {x,z} of CELLS)assert.ok(nav.path(at(0,-12),at(x,z)),s.id+' cannot reach cell '+x+','+z)
 })
}

test('all guards can spawn in the shipped Full-scale graph',
 {skip:process.env.WW_DESCENT_NAV!=='1'},async()=>{
 const {surveyGrid}=await import('./lib/survey-grid.mjs');
 const {restoreNav}=await import('../src/core/nav-bake.js');
 const file=name=>new URL('../assets/baked/'+name,import.meta.url);
 const key=JSON.parse(readFileSync(file('nav-index.json'))).survey;
 const nav=new Nav(ph);
 surveyGrid(nav,u);
 restoreNav(nav,readFileSync(file(key+'.bin')).subarray(32));
 // Keep only runtime anchors, with no extra areas from the cropped checks.
 const paths=new Paths(nav,navAreas);
 const street=u.bases.find(t=>t.district==='baths').approach;
 assert.equal(paths.comp[nav.nearest(street,2).id],paths.main,'Baths alley not joined to main streets');
 for(const s of [...u.prisons,...u.bases]){
  checkLowerFloor(paths,s,u.bases.includes(s));
  const guards=u.bases.includes(s)?baseDetail:prisonDetail;
  for(const guard of guards(s,1.5)){
   const p=paths.snap(guard.pos,undefined,2);
   assert.ok(p&&p.distanceTo(guard.pos)<1.3,guard.id+' cannot spawn');
   if(guard.type!=='sniper')assert.ok(nav.path(s.approach,p),guard.id+' cannot return to street')
  }
 }
});
