import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Bus} from '../src/core/bus.js';
import {create} from '../src/ai/index.js';
import {move} from '../src/ai/move.js';
import {thinkCalm} from '../src/ai/calm.js';
import {hear} from '../src/ai/perception.js';
import {startInvestigation} from '../src/city/roadblock-investigator.js';

function setup(){
 const a={id:'boulevard-truck',mesh:new T.Group(),width:1.45,half:3.5,dir:new T.Vector3(0,0,1),speed:0};
 const b={body:{pos:new T.Vector3(1.6,0,6.95),B:new T.Vector3(1,0,0)}};
 const g={bus:new Bus(),difficulty:{enemyHealth:1},world:{groundAt:()=>0,MAP:{city:true}},
  player:{pos:new T.Vector3(9,0,11)},physics:{raycast:()=>null,depenetrate(){}},
  actors:{spawn:()=>({root:new T.Group()})},city:{life:{traffic:[a]}},vehicles:{cars:[b]}};
 const ai=g.ai=create(g),A=ai.debug;
 A.running=true;A.paths={snap:v=>v.clone(),ok:()=>true,clear2:()=>true,cancel(){}};
 const begin=(saved=null)=>startInvestigation(g,a,b,1,saved);
 function run(job,t,blocked=true){
  const e=job.enemy,dt=1/30;
  for(let i=0;i<Math.round(t/dt);i++){
   A.t+=dt;A.frame++;
   if(e.state==='post'&&i%5===0)thinkCalm(A,e,dt*5);
   const before=e.pos.clone();
   move(A,e,dt);
   assert.ok(e.pos.distanceTo(before)<.09);
   assert.ok(e.pos.x< -1.85);
   const result=job.update(dt,blocked);
   if(result!=='away')return result
  }
  return 'away'
 }
 return {g,a,b,A,ai,begin,run}
}
test('One wounded seat steps out, looks at the boot and returns on foot, even if tagged',()=>{
 const {ai,begin,run}=setup(),job=begin(),e=job.enemy;
 assert.equal(e.id,'roadblock-boulevard-truck');assert.equal(e.health,50);
 assert.ok(!begin());assert.equal(ai.enemies.length,1);
 assert.equal(run(job,4),'away');assert.ok(e.pos.z>5.5);
 const at=e.pos.clone();run(job,3);assert.ok(e.pos.distanceTo(at)<.1);
 e.tagged=true;assert.equal(run(job,8),'returned');assert.ok(e.pos.distanceTo(e.home)<.4);
 assert.equal(ai.enemies.length,0)
});
test('An obstruction clearing early calls the investigator back, without a second guard',()=>{
 const {begin,run}=setup(),job=begin();
 run(job,1);assert.equal(run(job,3,false),'returned')
});
test('No dismount in traffic, with an obstructed door, or without a reachable route',()=>{
 for(const obstruct of [s=>s.a.speed=2,s=>s.ai.alert='combat',s=>s.A.paths.ok=()=>false,
  s=>s.g.player.pos.set(-2.45,0,1.56),s=>s.b.body.pos.set(-2.45,0,1.56)]){
  const s=setup();obstruct(s);assert.ok(!s.begin());assert.equal(s.ai.enemies.length,0)
 }
});
test('Hearing and combat interrupt the job, surrender takes that seat out of play',()=>{
 const {begin,run,A,ai}=setup(),job=begin(),e=job.enemy;
 run(job,1);A.apart=()=>false;A.los=()=>true;A.bark=()=>{};
 hear(A,new T.Vector3(-4,0,6),17,'rock');thinkCalm(A,e,.1);
 assert.equal(e.state,'suspicious');assert.equal(job.update(2,false),'away');
 e.state='combat';ai.alert='combat';assert.equal(job.update(60,false),'away');assert.equal(ai.enemies.length,1);
 e.yielded=true;assert.equal(job.update(.1,false),'gone');assert.equal(ai.enemies.length,1)
});
test('Restore keeps injury and timer. Capturing the truck leaves the man on the road',()=>{
 const s=setup(),job=s.begin();s.run(job,5);job.enemy.health=22;
 const copy=job.snapshot();assert.ok(copy.remaining<6);assert.ok(job.dismiss());
 const fresh=s.begin(copy);assert.equal(fresh.enemy.health,22);assert.equal(fresh.snapshot().remaining,copy.remaining);
 s.a.captured=true;fresh.release();assert.ok(!fresh.enemy.duty);
 assert.deepEqual(fresh.enemy.home,fresh.enemy.pos);
 const survivor=fresh.snapshot();assert.ok(fresh.dismiss());
 s.a.wreck=true;
 const ashore=s.begin(survivor);assert.ok(!ashore.enemy.duty);
 assert.equal(ashore.update(20,false),'away');assert.equal(ashore.enemy.health,22)
});

// Optional CPU sweep with the production survey and the same bend as test-roadblock.mjs.
// node tools/roadblock-investigator-test.mjs --survey
if(process.argv.includes('--survey'))test('Rustaveli passenger door and inspection strip use real walkable cells',async()=>{
 const fs=await import('node:fs/promises');
 const {Physics}=await import('../src/core/physics.js');
 const {Batch,Colliders}=await import('../src/world/batch.js');
 const {Nav}=await import('../src/core/nav.js');
 const {Paths}=await import('../src/ai/paths.js');
 const {worldExtent}=await import('../src/world/index.js');
 const {default:map}=await import('../src/world/maps/city.js');
 const {along}=await import('../src/city/survey-sites.js');
 globalThis.fetch=async url=>new Response(await fs.readFile(url));
 const {buildSurvey}=await import('../src/city/survey.js');
 const material=new T.MeshBasicMaterial(),C=new Colliders(),ph=new Physics();
 const u=await buildSurvey({heightAt:()=>8.52},new Batch(),C,{opaque:material,cutout:material,farWall:material},new T.Scene());
 ph.build(C.build());
 const point=(m,r)=>{
  const [x,z]=along(u.roads[0],m,r);
  return new T.Vector3(x,u.ground(x,z),z)
 };
 const {navBounds,navWhere,navSkip}=worldExtent(map,u,true),center=point(1660,5.4);
 for(const k of ['x','z']){
  navBounds.min[k]=Math.floor(center[k])-28;navBounds.max[k]=navBounds.min[k]+56
 }
 const nav=new Nav(ph);await nav.build(navBounds,{where:navWhere,skip:navSkip});
 const {g,a,b,A,begin}=setup();
 A.paths=new Paths(nav);g.physics=ph;g.world.groundAt=u.ground;
 a.mesh.position.copy(point(1654.3,5.4));a.dir.subVectors(center,a.mesh.position).normalize();
 b.body.pos.copy(point(1660,4.3));b.body.B.subVectors(b.body.pos,center).normalize();b.body.kit={extents:[1,2.6]};
 const job=begin();assert.ok(job);
 const e=job.enemy,from=e.pos.distanceTo(b.body.pos);
 let result,near=from;
 for(let i=0;i<540;i++){
  A.frame++;A.t+=1/30;
  if(i%5===0)thinkCalm(A,e,1/6);
  move(A,e,1/30);near=Math.min(near,e.pos.distanceTo(b.body.pos));
  result=job.update(1/30,true);
  if(result!=='away')break
 }
 assert.ok(from-near>1.2);assert.equal(result,'returned')
});
