import test from 'node:test';
import assert from 'node:assert/strict';
import {Mesh,Scene,Group,Vector3} from 'three';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {readFileSync} from 'node:fs';
import {localCircuit,appendSidecars} from '../src/city/sidecars.js';
import {supplyRoad} from '../src/city/supply-road.js';
import {Bus} from '../src/core/bus.js';
import {installLife} from '../src/city/life.js';
import {boulevardCircuit} from '../src/city/survey-life.js';

const u=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
const roads=u.lanes.map(l=>localCircuit(l,roadHeight));

test('local drivers stay on pavement even at full turning lock and slow for curves',()=>{
 for(const [k,lane] of u.lanes.entries()){
  const {pts,step}=roads[k];
  for(const [i,p] of pts.entries()){
   const q=pts[(i+1)%pts.length],r=pts[(i+2)%pts.length];
   const dir=q.clone().sub(p).normalize();
   assert.ok(dir.angleTo(r.clone().sub(q))<.31,lane.label);
   assert.ok(q.distanceTo(p)>.6,lane.label);
   assert.ok(p.v>0&&p.v<=7.6&&p.v**2<=q.v**2+step*6+.00001,lane.label);
   for(const a of [-1,1])for(const b of [-2.23,2.23]){
    const dist=u.local(p.x+a*dir.z+b*dir.x,p.z-a*dir.x+b*dir.z);
    assert.ok(dist<4.5,lane.label);
   }
  }
 }
});
test('local cars keep clear of occupied crossings and each other',()=>{
 const routes=[supplyRoad({uptown:u,groundAt:roadHeight})];
 for(const road of roads){
  let min=Infinity;
  for(const p of road.pts)for(const r of routes)for(const q of r.pts)min=Math.min(min,q.distanceToSquared(p));
  assert.ok(min>14**2,String(Math.sqrt(min)));
  routes.push(road)
 }
});
test('add one car per grounded lane with shared geometry and stable distinct IDs',()=>{
 const base=Array.from({length:5},()=>({mesh:new Mesh()}));
 const g={world:{uptown:{},groundAt:roadHeight},scene:new Scene()};
 appendSidecars(g,base);assert.equal(base.length,5);
 assert.equal(localCircuit(u.lanes[0],()=>undefined),undefined);
 g.world.uptown=u;appendSidecars(g,base);assert.equal(base.length,5+u.lanes.length);
 assert.equal(new Set(base.slice(5).map(a=>a.id)).size,u.lanes.length);
 for(const [i,lane] of u.lanes.entries()){
  const a=base[i+5];
  assert.equal(a.mesh.geometry,base[2+i%3].mesh.geometry);
  assert.equal(a.id,'local-'+lane.label);
  assert.ok(a.offset>=0&&a.offset<a.road.length)
 }
});

function trafficFixture(){
 const world={uptown:u,groundAt:roadHeight};
 const g={world,scene:new Scene(),bus:new Bus(),state:'playing',vehicles:{cars:[],raycast:()=>null},
  player:{mode:'walk',pos:new Vector3(),eye:()=>new Vector3()},physics:{lineOfSight:()=>true},weapons:{fx:{},enemyFire(){}}};
 const walkers=[];
 const life=installLife(g,{road:boulevardCircuit(world),walkers,crossing:[],crowd(){}});
 const locals=life.traffic.filter(a=>a.lane);
 assert.equal(locals.length,u.lanes.length);
 return {life,locals,walkers}
}
test('locals yield to pedestrians off the marked crossings and restart when clear',()=>{
 const {life,locals,walkers}=trafficFixture();
 for(const a of locals){
  const {pts,step}=a.road;
  const i=pts.findIndex((q,j)=>j>30&&j<pts.length/2-30&&pts.slice(j-25,j+25).every(s=>s.v>7.5));
  assert.ok(i>0);
  a.s=i*step;a.speed=5;
  const root=new Group();
  root.position.copy(pts[i+20]);
  walkers.push({actors:[{root}]})
 }
 for(let i=0;i<120;i++)life.update(1/30);
 for(const [i,a] of locals.entries()){
  const d=walkers[i].actors[0].root.position.distanceTo(a.mesh.position);
  assert.ok(d>3.5&&d<4.3&&a.speed<.1,a.id);
 }
 walkers.length=0;
 for(let i=0;i<60;i++)life.update(1/30);
 for(const a of locals)assert.ok(a.speed>4,a.id)
});
test('each driver completes a circuit and restores individual position and damage',()=>{
 const {life,locals}=trafficFixture(),distance=locals.map(()=>0);
 for(let i=0;i<9000&&locals.some((a,k)=>distance[k]<a.road.length);i++){
  const prev=locals.map(a=>a.s);
  life.update(1/30);
  for(const [k,a] of locals.entries()){
   const delta=(a.s-prev[k]+a.road.length)%a.road.length;
   assert.ok(delta>0&&delta<.26,a.id);
   distance[k]+=delta
  }
 }
 for(const [i,a] of locals.entries())assert.ok(distance[i]>=a.road.length,a.id);
 const snap=life.snapshot();
 for(const [i,a] of locals.entries())snap.traffic.find(q=>q.id===a.id).health=110-i;
 const next=trafficFixture();
 next.life.restore(snap);
 for(const [i,a] of next.locals.entries()){
  assert.equal(a.s,locals[i].s);
  assert.equal(a.health,110-i)
 }
});
