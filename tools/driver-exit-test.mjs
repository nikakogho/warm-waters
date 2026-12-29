import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Bus} from '../src/core/bus.js';
import {installLife} from '../src/city/life.js';
import {driverExit,aimedAtDriver} from '../src/city/driver-exit.js';

function setup(){
 const g={scene:new T.Scene(),bus:new Bus(),state:'playing',vehicles:{cars:[],raycast:()=>null},
  world:{uptown:{},groundAt:()=>0},player:{pos:new T.Vector3(5,0,1.56),mode:'walk'},
  physics:{lineOfSight:()=>true},weapons:{fx:{},enemyFire(){}},city:{},
  ai:{enemies:[],debug:{paths:{snap:p=>p,ok:()=>true,clear2:()=>true}}}};
 const life=g.city.life=installLife(g);
 const a=life.traffic[1];
 a.mesh.position.set(0,0,0);a.mesh.rotation.set(0,0,0);a.mesh.visible=true;
 return {g,a,life}
}

test('true window and helmet rays, occluding cars, smoke and range',()=>{
 const {g,a,life}=setup(),m=a.mesh;
 m.rotation.set(.1,-1.3,0,'YXZ');
 const aim=(x,y,z,h=2.411)=>{
  const eye=m.localToWorld(new T.Vector3(x,y,z));
  const ray=m.localToWorld(new T.Vector3(.51,h,1.56)).sub(eye).normalize();
  return aimedAtDriver(g,a,eye,ray)
 };
 assert.ok(aim(5.1,1.6,1.56));
 assert.ok(!aim(-5,1.6,1.56)&&!aim(2.9,2.411,1.56)&&!aim(10,1.6,1.56));
 assert.ok(!aim(5,1.6,1.56,2.16)&&!aim(2,1.6,7));
 g.city.steam={blocks:()=>true};assert.ok(!aim(5.1,1.6,1.56));
 delete g.city.steam;g.physics.lineOfSight=()=>false;
 assert.ok(!aim(5.1,1.6,1.56));
 g.physics.lineOfSight=()=>true;
 const other=life.traffic[0].mesh;
 other.position.copy(m.localToWorld(new T.Vector3(3.5,.5,1.56)));
 other.visible=true;other.rotation.copy(m.rotation);
 assert.ok(!aim(7,1.6,1.56))
});

test('door landing rejects walls, displaced snaps, the player, bystanders and traffic',()=>{
 const {g,a,life}=setup(),p=driverExit(g,a);
 assert.ok(p&&p.x>2&&p.z>1);
 g.ai.enemies.push({alive:true,pos:p});assert.equal(driverExit(g,a),null);
 g.ai.enemies.length=0;
 g.vehicles.cars.push({body:{pos:p}});assert.equal(driverExit(g,a),null);
 g.vehicles.cars.length=0;
 life.walkers.push({actors:[{root:{visible:true,position:p}}]});
 assert.equal(driverExit(g,a),null);life.walkers.pop();
 g.player.pos.copy(p);assert.equal(driverExit(g,a),null);g.player.pos.set(5,0,1.56);
 life.traffic[0].mesh.position.copy(p);assert.equal(driverExit(g,a),null);
 life.traffic[0].mesh.position.set(90,0,0);
 g.ai.debug.paths.clear2=()=>false;assert.equal(driverExit(g,a),null);
 g.ai.debug.paths.clear2=()=>true;
 g.ai.debug.paths.snap=()=>new T.Vector3(1.79,0,1.25);assert.equal(driverExit(g,a),null)
});

if(process.argv.includes('--survey'))test('Rustaveli door is on the navigable driver side',async()=>{
 const fs=await import('node:fs/promises');
 const {Physics}=await import('../src/core/physics.js');
 const {Batch,Colliders}=await import('../src/world/batch.js');
 const {Nav}=await import('../src/core/nav.js');
 const {Paths}=await import('../src/ai/paths.js');
 const {worldExtent}=await import('../src/world/index.js');
 const {default:map}=await import('../src/world/maps/city.js');
 const {along}=await import('../src/city/survey-sites.js');
 const original=globalThis.fetch;
 globalThis.fetch=async url=>new Response(await fs.readFile(url));
 const {buildSurvey}=await import('../src/city/survey.js');
 const material=new T.MeshBasicMaterial(),C=new Colliders(),ph=new Physics();
 const u=await buildSurvey({heightAt:()=>8.52},new Batch(),C,{opaque:material,cutout:material,farWall:material},new T.Scene());
 globalThis.fetch=original;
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
 const {g,a}=setup();
 g.ai.debug.paths=new Paths(nav);g.physics=ph;g.world.groundAt=u.ground;
 a.mesh.position.copy(point(1654.3,5.4));a.dir.subVectors(center,a.mesh.position).normalize();
 a.mesh.rotation.y=Math.atan2(a.dir.x,a.dir.z);
 const p=driverExit(g,a);
 assert.ok(p&&a.mesh.worldToLocal(p.clone()).x>1.95)
});
