import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
globalThis.location={search:'?city=1'};
const {makeSurvey,roadHeight}=await import('../src/city/ribbon.js');const {layout}=await import('../src/city/survey.js');
const {gardenPlan,dressStreet,GARDENS}=await import('../src/city/street-dressing.js');const {avenueWear}=await import('../src/city/road-surface.js');
const {fortSites}=await import('../src/city/fort-sites.js');const {Batch,Colliders}=await import('../src/world/batch.js');
const {buildings}=await import('../src/world/frontage-data.js');const {inside}=await import('../src/world/geo.js');
const {L}=await import('../src/world/textures.js');
const geo=makeSurvey(JSON.parse(fs.readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
const u=Object.assign({},geo,layout(geo.roads),{ground:roadHeight});u.forts=fortSites(u);const plan=gardenPlan(u);
test('every garden has trees and somewhere to sit, all behind the pavement and clear of houses',()=>{
 console.log(Object.fromEntries(Object.entries(plan).map(([k,v])=>[k,v.length])));
 for(const {id,box:[a,b,c,d]} of GARDENS){const own=q=>q.x>=a&&q.x<=b&&q.z>=c&&q.z<=d;console.log(id,Object.entries(plan).map(([k,v])=>k+' '+v.filter(own).length).join(', '));assert.ok(plan.trees.filter(own).length>=3,id+' trees');assert.ok(plan.benches.filter(own).length>=1,id+' bench')}
 for(const [k,list] of Object.entries(plan))for(const q of list){assert.ok(geo.distance(q.x,q.z)>15.5,k);assert.ok(!buildings.some(b=>inside(b[3],q.x,q.z)),k)}
 for(const q of plan.trees)assert.ok(geo.distance(q.x,q.z)>17.5)
});
test('the gardens stay small in memory and one can walk into each',()=>{
 const B=new Batch(),C=new Colliders(),put=[];dressStreet({scan:{put:(...a)=>put.push(a)}},B,C,u);
 let bytes=0;for(const b of B.b.values())bytes+=b.v*31;console.log({bytes,instances:put.length});assert.ok(bytes<180e3);
 for(const a of put)assert.ok(a.slice(1,6).every(Number.isFinite));
 for(const [i,q] of plan.hedges.entries())for(const o of plan.hedges.slice(i+1))assert.ok(Math.hypot(q.x-o.x,q.z-o.z)>2.4)
});
test('road repairs face up, lie on the asphalt and are not two alike in a row',()=>{
 const B=new Batch();avenueWear(B,geo.roads,roadHeight,geo.distance);let bytes=0,n=0;
 for(const b of B.b.values()){bytes+=b.v*31;for(let i=0;i<b.v;i++){n++;assert.ok(b.n[i*3+1]>100,'a repair faces down');const x=b.p[i*3],z=b.p[i*3+2];assert.ok(geo.distance(x,z)<9.8);assert.ok(b.p[i*3+1]-roadHeight(x,z)>.01)}}
 console.log({bytes,quads:n/4});assert.ok(n>400&&bytes<40e3)
});

test('garden foliage wraps both faces and ends of the original waist-high solids',()=>{
 const B=new Batch(),C=new Colliders(),solids=[],sprays=[];
 const card=B.card.bind(B),box=C.box.bind(C);
 B.card=(a,b,c,d,layer,...args)=>{
  if(layer===L.shrubLeaf){
   assert.equal(B.kind,'cutout');assert.equal(B.lod,1);
   sprays.push([(a[0]+b[0])/2,(a[2]+b[2])/2,(c[1]+d[1])/2])
  }
  card(a,b,c,d,layer,...args)
 };
 C.box=(surface,...args)=>{
  if(surface==='grass')solids.push(args);
  box(surface,...args)
 };
 dressStreet({},B,C,u);
 assert.equal(solids.length,plan.hedges.length);
 assert.equal(sprays.length,solids.length*10);
 for(const [i,[x,y,z,w,h,d,yaw]] of solids.entries()){
  const q=plan.hedges[i];
  assert.deepEqual([x,z,w,d,yaw],[q.x,q.z,2.44,.62,q.yaw]);
  const tips=sprays.slice(i*10,i*10+10);
  for(const side of [-1,1]){
   assert.ok(tips.some(([a])=>a*side>1));
   assert.ok(tips.filter(([,b])=>b*side>.2).length>=3)
  }
  assert.ok(tips.every(([,,top])=>top>h-.07&&top<h+.34))
 }
});
