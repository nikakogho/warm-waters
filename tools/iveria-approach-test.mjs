import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3,Scene,MeshBasicMaterial} from 'three';
import {Motor} from '../src/player/motor.js';
import {Physics} from '../src/core/physics.js';
import {Paths} from '../src/ai/paths.js';
import {Nav} from '../src/core/nav.js';

globalThis.location={search:'?mission=stairs&city=1&survey=1&cityMast=0'};
const {worldExtent}=await import('../src/world/index.js');
const {MAP}=await import('../src/world/maps/index.js');
const {inside}=await import('../src/world/geo.js');
const {shells}=await import('../src/world/skyblocks-data.js');
const {buildGeo}=await import('../src/world/geo.js');
const {Batch,Colliders}=await import('../src/world/batch.js');
const {buildSurvey}=await import('../src/city/survey.js');
const {districtAt}=await import('../src/city/occupation.js');
const G=buildGeo(JSON.parse(readFileSync(new URL('../src/world/geo-data.json',import.meta.url))));
const B=new Batch(),C=new Colliders(),m=new MeshBasicMaterial(),scene=new Scene();
const fetch=globalThis.fetch;
let u;
try{
 globalThis.fetch=async url=>new Response(readFileSync(url));
 u=await buildSurvey({heightAt:G.heightAt},B,C,{opaque:m,cutout:m,farWall:m},scene)
}finally{globalThis.fetch=fetch}
const ph=new Physics();
ph.build([...u.colliders,...C.build()]);
const s=u.iveria,{at}=s;
test('survey tower stands inside the real hotel footprint and outside the mission guesthouse',()=>{
 const row=shells.find(([id])=>id===1299930496),ring=[];
 for(let j=4;j<row.length;j+=2)ring.push([(row[2]+row[j])/10,(row[3]+row[j+1])/10]);
 for(let x=-22;x<=22;x+=.5)for(let z=-12;z<=12;z+=.5){
  const p=at(x,z);
  assert.ok(inside(ring,p.x,p.z),'outside hotel survey at '+[x,z])
 }
 assert.equal(districtAt(s,true),s.district);
 assert.ok(!u.hotel.inside(s.x,s.z,55));
 const [x,z]=s.local(s.approach.x,s.approach.z);
 assert.ok(Math.abs(x)<.001&&z>140&&z<165);
 assert.ok(s.inside(s.entry.x,s.entry.z,1));
 assert.ok(!u.prisonAccess.inside(s.x,s.z)&&!u.baseAccess.inside(s.x,s.z))
});
test('walk from avenue across the cut, through the lobby, and back to the street',()=>{
 const motor=new Motor(ph),p=s.approach.clone();
 p.y=u.ground(p.x,p.z)+.03;
 motor.grounded=true;
 for(const dest of [at(0,14),at(0,-6),at(0,14),s.approach]){
  const d=dest.clone().sub(p).setY(0),steps=Math.ceil(d.length()/.12);
  d.multiplyScalar(60/steps);
  for(let i=0;i<steps;i++)motor.move(p,d.clone(),1.78,1/60);
  assert.ok(motor.grounded&&p.distanceTo(dest)<.33,'stopped at '+s.local(p.x,p.z)+' y='+p.y+' going to '+s.local(dest.x,dest.z))
 }
});
test('driveway and four parking bays have physical support, headroom and room to turn',()=>{
 const end=s.local(s.approach.x,s.approach.z)[1];
 function clear(x,z){
  const p=at(x,z);
  p.y=u.ground(p.x,p.z);
  const hit=ph.raycast(p.clone().setY(p.y+.35),new Vector3(0,-1,0),.6);
  assert.ok(hit&&Math.abs(hit.point.y-p.y)<.02,'missing pavement '+[x,z]);
  const q=ph.depenetrate(p.clone().setY(p.y+.02),.46,2.3);
  assert.ok(!q.wall&&!q.ceil,'blocked lane '+[x,z])
 }
 for(let z=22;z<end;z+=.5)for(let x=-3;x<=3;x+=.5)clear(x,z);
 for(let z=21;z<=25;z++)for(let x=-19;x<=19;x++)clear(x,z);
 const occupied=new Map([[0,'parked-iveria-executive'],[3,'parked-iveria-suv']]);
 for(const [i,bay] of s.parking.entries()){
  const [a,b]=s.local(bay.x,bay.z),id=occupied.get(i),key='metal#door-'+id;
  if(id){
   const car=u.parked.find(q=>q.id===id);
   assert.ok(car&&bay.distanceTo(car)<.01&&ph.parts.get(key)?.on,id+' missing');
   // The parked shell faces +Z. Walk up its left side from the court
   // before checking the empty stall with only that car removed.
   const motor=new Motor(ph),p=at(a-1.6,24,.02);
   motor.grounded=true;
   const velocity=at(a-1.6,b,.02).sub(p);
   for(let j=0;j<60;j++)motor.move(p,velocity.clone(),1.78,1/60);
   const handle=new Vector3(car.x+1.15*Math.cos(car.yaw),car.y,car.z-1.15*Math.sin(car.yaw));
   assert.ok(motor.grounded&&p.distanceTo(handle)<.55,id+' driver door obstructed');
   ph.setPart(key,false)
  }
  try{
   for(let x=-1;x<=1;x++)for(let z=-2;z<=2;z++)clear(a+x,b+z)
  }finally{if(id)ph.setPart(key,true)}
 }
});
test('the lift, lobby, upper floor and roof remain separate nav levels',async()=>{
 const {navBounds,navWhere,navSkip}=worldExtent(MAP,u,true);
 for(const h of [0,64,72])for(const x of [-22,22])for(const z of [-12,12]){
  const p=at(x,z,h);
  assert.ok(navBounds.containsPoint(p)&&navWhere(p.x,p.z))
 }
 const nav=new Nav(ph);
 for(const a of ['x','z']){
  navBounds.min[a]=Math.floor(Math.min(s[a]-44,s.approach[a]-10));
  navBounds.max[a]=Math.ceil(Math.max(s[a]+44,s.approach[a]+10))
 }
 await nav.build(navBounds,{where:navWhere,skip:navSkip});
 verifyFloors(nav)
});
function verifyFloors(nav){
 const paths=new Paths(nav,worldExtent(MAP,u,true).navAreas);
 assert.ok(nav.path(s.approach,at(0,-6)));
 for(const h of [64,72]){
  const a=at(0,-6,h),b=at(0,6,h);
  assert.ok(nav.path(a,b),'no walkway at '+h);
  assert.ok(paths.snap(a)?.distanceTo(a)<1.2,'AI anchor missing at '+h);
  assert.ok(Math.abs(nav.nearest(a).y-a.y)<.02);
  assert.equal(nav.path(s.approach,a),null)
 }
}
test('shipped hotel graph has an avenue entrance and separate lift stops',
 {skip:process.env.WW_DESCENT_NAV!=='1'},async()=>{
 const {surveyGrid}=await import('./lib/survey-grid.mjs');
 const {restoreNav}=await import('../src/core/nav-bake.js');
 const file=name=>new URL('../assets/baked/'+name,import.meta.url);
 const nav=new Nav(ph);
 surveyGrid(nav,u);
 const key=JSON.parse(readFileSync(file('nav-index.json'))).survey;
 restoreNav(nav,readFileSync(file(key+'.bin')).subarray(32));
 verifyFloors(nav)
});
test('legal hotel and guesthouse saves remain in place, buried saves reach the canopy',()=>{
 for(const p of [s.approach,s.entry,u.hotel.phone,at(0,0),at(1,2,64),at(0,-9,72)]){
  const q=p.toArray();
  assert.equal(u.resumePosition(q,u.layoutVersion),q)
 }
 assert.deepEqual(u.resumePosition(at(0,0,-6).toArray(),14),at(0,14,.04).toArray())
});
test('both backdrop layers and tree crowns leave the driveway and tower clear',async()=>{
 const {createBackdrop}=await import('../src/cine/backdrop.js');
 const bg=new Scene();
 const doc=globalThis.document;
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){},strokeRect(){},beginPath(){},arc(){},fill(){}})})};
 try{
  createBackdrop({world:{uptown:u,MAP:{city:true}},mission:{id:'baths'}},bg,330,[-190,0])
 }finally{globalThis.document=doc}
 const layers=new Set();
 bg.traverse(mesh=>{
  if(!mesh.geometry)return;
  const name=mesh.name.split(' ')[0];
  if(!['skyblocks','survey-canopy','far-city'].includes(name))return;
  layers.add(name);
  const p=mesh.geometry.attributes.position;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i);
   if(Math.abs(x-s.x)>160||Math.abs(z-s.z)>160)continue;
   if(u.iveriaAccess.inside(x,z))assert.fail(name+' intrusion at '+s.local(x,z))
  }
 });
 assert.equal(layers.size,3);
 for(let x=-26;x<=26;x++)for(let z=-26;z<=26;z++){
  const p=s.at(x,z),y=u.ridge.height(p.x,p.z);
  assert.ok(y<s.y-.1&&y>s.y-18,'cut hillside at '+[x,z])
 }
});

test('scout suspension and hull clear the avenue seam and forecourt in both lanes',async()=>{
 const {Body}=await import('../src/vehicles/body.js');
 const {CAR}=await import('../src/vehicles/tune.js');
 const end=s.local(s.approach.x,s.approach.z)[1];
 for(const dir of [1,-1]){
  const car=new Body(ph),p=at(dir*1.7,dir===1?end:22);
  p.y=u.ground(p.x,p.z)+CAR.ride;
  car.place(p,s.yaw+(dir===1?0:Math.PI));
  const target=dir===1?24:end;
  for(let i=0;i<3200;i++){
   const [x,z]=s.local(car.pos.x,car.pos.z);
   if(dir*(z-target)<=0)break;
   const error=s.yaw+(dir===1?0:Math.PI)-car.yaw;
   car.in.steer=2*Math.sin(error)+dir*.17*(x-dir*1.7);
   car.in.throttle=car.speed<9?.68:0;
   car.step();
   assert.ok(!car.hitV&&car.grounded>=2,'lost contact at '+[x,z])
  }
  const [x,z]=s.local(car.pos.x,car.pos.z);
  assert.ok(Math.abs(z-target)<.2&&Math.abs(x-1.7*dir)<.5,'scout ended at '+[x,z])
 }
});
