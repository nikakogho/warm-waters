import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {printerWalk} from '../src/city/printer-walk.js';
import {along} from '../src/city/survey-sites.js';
import {printDesk} from '../src/city/print-run.js';
import {pavementWalks,footCrossings,obstacles} from '../src/city/survey-life.js';
import {joinWalks} from '../src/city/errands.js';
import {Motor} from '../src/player/motor.js';

test('Mariam has a clear pavement route and a lazy, disposable offhand prop',async()=>{
 const [{Batch,Colliders},{Physics},{buildSurvey}]=await Promise.all([
  import('../src/world/batch.js'),import('../src/core/physics.js'),import('../src/city/survey.js')
 ]);
 const C=new Colliders(),m=new T.MeshBasicMaterial(),before=globalThis.fetch;
 let city;
 try{
  globalThis.fetch=async url=>new Response(readFileSync(url));
  city=await buildSurvey({heightAt:()=>8.52},new Batch(),C,{opaque:m,cutout:m,farWall:m},new T.Scene())
 }finally{globalThis.fetch=before}
 const physics=new Physics();physics.build(C.build());
 const motor=new Motor(physics),walks=pavementWalks(city),crossings=footCrossings(city,walks);
 joinWalks(city,walks,crossings,obstacles(city));
 const {x,z}=printDesk(city);

 // Both neighbours can be 52 cm off the path. Test the exact closest
 // point on each finite leg, including joined walks and crosswalk ends.
 function clearance(p){
  let min=Infinity;
  for(const w of [...walks,...crossings]){
   let start=0;
   for(const l of w.legs??[w]){
    const a=p.x-l.x,b=p.z-l.z,end=l.end??w.span,t=Math.max(start,Math.min(end,a*l.dx+b*l.dz));
    min=Math.min(min,Math.hypot(a-l.dx*t,b-l.dz*t)-(w.pair?.52:0));
    start=end;
   }
  }
  return min
 }

 let spawned=0,released=0;
 const actors={spawn(type,{variant,id}){
  assert.equal(type,'civilian');assert.equal(variant,4);assert.equal(id,'resident-mariam');
  spawned++;
  return {root:new T.Group(),scale:1,rig:{X:new Float32Array(512),phase:0,gait:1},
   play(){},setWeaponVisible(){},setMove(speed){this.speed=speed},dispose(){released++}}
 }};
 assert.equal(printerWalk({world:{uptown:{}}}),null);
 const route=printerWalk({world:{uptown:city},actors});
 const {start,goal}=route,[sx,sz]=along(city.roads[0],1508,-11.5);
 assert.equal(spawned,0);
 assert.ok(start.distanceTo(goal)>5&&start.distanceTo(goal)<8);
 const gate=city.courtyards.find(c=>c.id==='besiki').points[0];
 const side=goal.clone().sub(start).setY(0).normalize().cross(new T.Vector3(0,1,0));
 for(let i=0;i<=60;i++){
  const p=start.clone().lerp(goal,i/60);
  assert.ok(Math.hypot(x-p.x,z-p.z)>1.5&&clearance(p)>1.5&&p.distanceTo(gate)>1.5);
  assert.ok(Math.hypot(sx-p.x,sz-p.z)>5);
  for(const off of [-.5,0,.5]){
   const q=p.clone().addScaledVector(side,off);
   q.y=city.ground(q.x,q.z);
   assert.ok(Number.isFinite(q.y)&&city.navWhere(q.x,q.z)&&motor.fits(q,1.85))
  }
 }
 const {actor,move,dispose}=route.create(),bundle=actor.root.children[0];
 assert.equal(spawned,1);assert.ok(start.equals(actor.root.position));
 const [rx,rz]=along(city.roads[0],1494);
 assert.ok(Math.abs(actor.root.rotation.y-Math.atan2(start.x-rx,start.z-rz))<.001);
 assert.ok(bundle.geometry.index.count/3<650);
 actor.afterPose(actor,2);assert.ok(bundle.visible&&Number.isFinite(bundle.position.y));
 actor.afterPose(actor,50);assert.ok(!bundle.visible);
 move(goal,1,1.4);assert.ok(goal.equals(actor.root.position));assert.equal(actor.speed,1.4);
 dispose();dispose();assert.equal(released,1);assert.equal(actor.afterPose,null);assert.equal(bundle.parent,null)
});
