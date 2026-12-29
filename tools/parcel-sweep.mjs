// node --no-warnings tools/parcel-sweep.mjs [post=parliament] [--foot]
// Stage the supply truck before each brake point, then let its real
// traffic controller, the sentry and the confiscation system handle the bag.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as T from 'three';
import {rng} from '../src/world/geo.js';
import {Physics} from '../src/core/physics.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {Nav} from '../src/core/nav.js';
import {Paths} from '../src/ai/paths.js';
import {Bus} from '../src/core/bus.js';
import {create} from '../src/ai/index.js';
import {move} from '../src/ai/move.js';
import {thinkCalm} from '../src/ai/calm.js';
import {worldExtent} from '../src/world/index.js';
import map from '../src/world/maps/city.js';
import {surveyPosts} from '../src/city/survey-posts.js';
import {installSurveyLife} from '../src/city/survey-life.js';
import {installSeizures} from '../src/city/seizures.js';
import {postDistrict} from '../src/city/territories.js';

Math.random=rng(41);
const material=new T.MeshBasicMaterial(),C=new Colliders(),ph=new Physics(),scene=new T.Scene();
const mats={opaque:material,cutout:material,farWall:material};
globalThis.fetch=async url=>new Response(await fs.readFile(url));
const {buildSurvey}=await import('../src/city/survey.js');
const u=await buildSurvey({heightAt:()=>8.52},new Batch(),C,mats,scene);
ph.build(C.build());
const posts=surveyPosts(u.roads);
const pos=new T.Vector3(-10,0,15);
const g={state:'playing',bus:new Bus(),physics:ph,world:{uptown:u,groundAt:u.ground,MAP:{city:true}},scene,
 difficulty:{enemyHealth:1},player:{pos,mode:'walk',eye:()=>pos.clone().setY(1.6)},
 actors:{spawn(){const root=new T.Group();return {root,rig:{},setMove(){},hand:(left,out)=>out.copy(root.position).add(offset)}}},
 ui:{toast:console.log},vehicles:{cars:[],raycast:()=>null},weapons:{fx:{},enemyFire(){}},city:{posts,forts:{sites:u.forts,offline:()=>false}}};
const offset=new T.Vector3(-.32,.86,0);
const life=g.city.life=installSurveyLife(g),ai=g.ai=create(g),A=ai.debug;
const truck=life.transport.truck,dt=1/30;
const seizures=installSeizures(g);
g.bus.onError=e=>{throw e};
A.running=true;
async function sweep(loading){
 const site=seizures.snapshot().item.site;
 const {navBounds,navWhere,navSkip}=worldExtent(map,u,true);
 // A local tile built with the same metre grid and static collision.
 for(const k of ['x','z']){
  navBounds.min[k]=Math.floor(site[k])-50;navBounds.max[k]=navBounds.min[k]+100
 }
 const nav=new Nav(ph);await nav.build(navBounds,{where:navWhere,skip:navSkip});
 A.paths=new Paths(nav);A.enemies.length=0;A.alive=0;
 if(loading){
  for(const [name,x,z,yaw] of posts.stations){
   if(![site.id,site.id+'-foot'].includes(name))continue;
   ai.placePost({id:'post-'+name,type:'rifleman',pos:new T.Vector3(x,u.ground(x,z),z),yaw})
  }
 }else{
  const yard=u.forts.find(h=>h.id===site.id);
  for(const [i,q] of yard.guards.entries()){
   const e=ai.placePost({id:'fort-'+site.id+'-'+i,pos:q,type:!i&&site.id!=='radio'?'heavy':'rifleman'});e.fortGuard=site.id
  }
 }
 const snap=life.snapshot(),v=snap.traffic.find(a=>a.id==='boulevard-truck');
 v.s=site.s-23;v.speed=10.5;v.stop=0;life.restore(snap);
 let carrier,hand=0,max=0,start=0,min=1e6;
 for(let i=0;i<1200;i++){
  A.frame++;A.t+=dt;
  for(const e of ai.enemies){
   const before=e.pos.clone();
   if(i%5===0)thinkCalm(A,e,dt*5);
   move(A,e,dt);
   if(e.duty){
    carrier=e;start||=i;max=Math.max(max,before.distanceTo(e.pos));
    const world=truck.mesh.worldToLocal(e.pos.clone());
    const gap=Math.max(Math.abs(world.x)-truck.width,Math.abs(world.z)-truck.half);
    min=Math.min(min,gap)
   }
  }
  A.paths.update(4);life.update(dt);seizures.update(dt);
  const {item}=seizures.snapshot();
  if(item.phase==='loose'){hand++;assert.ok(carrier&&carrier.pos.distanceTo(item.site)<.2)}
  if(item.phase===(loading?'truck':'yard')){
   console.log(site.id,carrier.id,{seconds:(i-start)*dt,carry:hand*dt,maxStep:max,minGap:min});
   // 2.25 m/s plus at most .14 m capsule correction on wall contact.
   assert.ok(max<.23&&hand>10&&!carrier.duty&&min>.23);
   if(!loading)assert.ok(u.forts.find(q=>q.id===site.id).inside(item.site.x,item.site.z));
   return
  }
 }
 assert.fail('No delivery at '+site.id+' by '+carrier?.id+' phase '+seizures.snapshot().item.phase)
}
const post=process.argv[2]||'parliament';
const name=post+(process.argv.includes('--foot')?'-foot':'');
const [,x,z]=posts.stations.find(q=>q[0]===name);
const observer='post-'+name;
ai.enemies.push({id:observer,home:new T.Vector3(x,u.ground(x,z),z)});
g.bus.emit('city:parcelSeized',{witnessed:true,post,district:postDistrict(post),observer});
await sweep(true);
// Let the truck clear the crossing and release the stop reservation.
for(let i=0;i<690;i++){life.update(dt);seizures.update(dt)}
await sweep(false);
