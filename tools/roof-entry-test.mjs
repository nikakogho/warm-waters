import {Motor} from '../src/player/motor.js';
import * as T from 'three';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
globalThis.location={search:'?city=1&survey=1'};
const {Batch,Colliders}=await import('../src/world/batch.js');
const {Physics}=await import('../src/core/physics.js');
const {buildSurvey}=await import('../src/city/survey.js');
const {roofEntry}=await import('../src/city/roof-entry.js');
test('survey fire escapes have clear climbs and continuous collision beneath both rooftop routes',async()=>{
 const G={heightAt:()=>8.52},B=new Batch(),C=new Colliders(),material=new T.MeshBasicMaterial();
 const mats={opaque:material,cutout:material,farWall:material},fetch=globalThis.fetch;
 let u;
 try{
  globalThis.fetch=async url=>new Response(fs.readFileSync(url));
  u=await buildSurvey(G,B,C,mats,new T.Scene())
 }finally{globalThis.fetch=fetch}
 const physics=new Physics();physics.build(C.build());
 const motor=new Motor(physics);
 const down=new T.Vector3(0,-1,0),up=new T.Vector3(0,1,0);
 const isolated=new Batch();
 roofEntry({},isolated,u);
 assert.ok(isolated.tris()<2400);
 assert.equal(G.climbs.filter(r=>r.roofSite).length,4);

 for(const site of ['prison','barracks']){
  const runs=G.climbs.filter(r=>r.roofSite===site);
  assert.equal(runs.length,2);
  for(const r of runs){
   const y=r.top.y-r.bottom.y;
   assert.ok(y>9&&y<16);
   for(let h=.15;h<y;h+=.25)assert.ok(motor.fits(r.hold.clone().addScaledVector(up,h),1.85),'climb clearance '+site);
   assert.ok(!physics.raycast(r.hold.clone().addScaledVector(up,.15),up,y+2));
   assert.ok(Math.abs(r.hold.distanceTo(r.rungs.first.clone().setY(r.hold.y))-.42)<.001);
   for(const d of [0,.6,1,1.5,2,2.5]){
    const p=r.bottom.clone().addScaledVector(r.normal,d);
    const h=physics.raycast(p.clone().addScaledVector(up,1),down,2);
    assert.ok(h&&Math.abs(h.point.y-u.ground(p.x,p.z))<.02);
    assert.ok(motor.fits(h.point,1.85),'blocked approach '+site+' '+p.toArray())
   }
  }
  const path=[runs[0].top,runs[1].top];
  if(site==='prison')path.splice(1,0,new T.Vector3(-580,path[0].y,-280));
  for(let i=1;i<path.length;i++)for(let j=0;j<=100;j++){
   const p=path[i-1].clone().lerp(path[i],j/100);
   assert.ok(motor.fits(p,1.85),'blocked roof '+site);
   for(const [dx,dz] of [[0,0],[.35,0],[-.35,0],[0,.35],[0,-.35]]){
    const h=physics.raycast(new T.Vector3(p.x+dx,p.y+.4,p.z+dz),down,.6);
    assert.ok(h&&Math.abs(h.point.y-p.y)<.002,site+' at '+p.toArray())
   }
  }
 }
});
