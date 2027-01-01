import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Scene,MeshBasicMaterial} from 'three';
import {Batch,Colliders} from '../src/world/batch.js';
import {Physics} from '../src/core/physics.js';
import {buildAnnex} from '../src/city/site-architecture.js';
import {buildStation} from '../src/city/base-infiltration.js';
import {buildPrisonPuzzles} from '../src/city/prison-infiltration.js';

for(const kind of ['base','prison'])test(kind+' workshops preserve shaft dismounts, alternate entries and reachable working surfaces',()=>{
 const lab=kind==='base',shapes=new Set();
 for(const district of ['baths','stairs','liberty','rustaveli','vera','mast']){
  const b=new Batch(),c=new Colliders(),ph=new Physics();
  const yaw=-.73,s=Math.sin(yaw),a=Math.cos(yaw);
  const t={district,id:district,x:96,y:41,z:-307,yaw,
   at:(x,z,y=0)=>new Vector3(96+x*a+z*s,41+y,-307+z*a-x*s)};
  b.at(t.x,0,t.z,yaw,()=>{
   buildAnnex(b,c,t,kind);
   b.with(1,()=>(lab?buildStation:buildPrisonPuzzles)(b,t))
  });
  const solids=Object.values(c.s);
  shapes.add(JSON.stringify(solids));
  const resident=[...b.b].filter(([k])=>k.split('|')[1]==='0').reduce((n,[,v])=>n+v.v/2-v.q,0);
  // Batch.tris overcounts triangles after B.at transforms the repeated
  // triangle corner twice. Check the actual index count sent to the GPU.
  const meshes=b.build(new Scene(),{opaque:new MeshBasicMaterial()});
  const submitted=meshes.reduce((n,m)=>n+m.geometry.index.count/3,0);
  assert.ok(resident<=450&&submitted<=1750&&solids.reduce((n,v)=>n+v.length/9,0)<=320);
  ph.build(c.build());
  const route=(...pts)=>{
   for(let i=1;i<pts.length;i++){
    const p=t.at(...pts[i-1],.025),q=t.at(...pts[i],.025);
    for(let j=0;j<=45;j++){
     const hit=ph.depenetrate(p.clone().lerp(q,j/45),.38,1.88);
     assert.ok(!hit.wall&&!hit.ceil,district+' segment '+pts[i])
    }
   }
  };
  const check=(x,z,target)=>{
   const eye=t.at(x,z,1.55);
   assert.ok(eye.distanceTo(target)<1.7&&ph.lineOfSight(eye,target),district)
  };
  if(lab){
   route([-47,-26.6],[-47,-34.5]);
   route([-40,-18],[-47,-18],[-47,-23]);
   route([-40,-31],[-44,-31]);
   check(-47,-34.5,t.station)
  }else{
   route([-27,-18.5],[-27,-15.8],[-24.7,-15.8],[-24.7,-4.52],[-27,-4.52]);
   for(const z of [-12,district==='baths'?-8.5:-6])route([-22,z],[-24.7,z]);
   check(-27,-18.5,t.station);check(-27,-4.52,t.stationB)
  }
 }
 assert.equal(shapes.size,6)
});
