// node --no-warnings tools/inspector-sweep.mjs [--horn|--rock]
// Stage passing traffic just before each brake point, then let its real
// driver brake and the sentry walk to the window and back.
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
import {hear} from '../src/ai/perception.js';
import {move} from '../src/ai/move.js';
import {thinkCalm} from '../src/ai/calm.js';
import {worldExtent} from '../src/world/index.js';
import map from '../src/world/maps/city.js';
import {surveyPosts} from '../src/city/survey-posts.js';
import {installSurveyLife,boulevardCircuit} from '../src/city/survey-life.js';
import {installRoadInspections} from '../src/city/road-inspections.js';
import {installSeizures} from '../src/city/seizures.js';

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
 difficulty:{enemyHealth:1},player:{pos,alive:true,mode:'drive',eye:()=>pos.clone().setY(pos.y+1.6)},
 actors:{spawn(){const root=new T.Group();return {root,rig:{},play(clip){this.clip=clip},setMove(){},hand:(left,out)=>out.copy(root.position).add(offset)}}},
 ui:{toast(){}},vehicles:{cars:[],raycast:()=>null},weapons:{fx:{},enemyFire(){}},city:{posts,forts:{sites:u.forts,offline:()=>false}}};
const offset=new T.Vector3(-.32,.86,0);
const life=g.city.life=installSurveyLife(g),ai=g.ai=create(g),A=ai.debug;

const dt=1/30,main=boulevardCircuit(g.world);
g.mission={id:'stairs'};g.story={roaming:true};
g.city.occupation={wanted:false};
g.city.territories={liberated:()=>false,status:()=>({state:'occupied'})};
g.city.resistance={jammed:()=>false,report:()=>({intel:1,tools:0})};
const inspections=installRoadInspections(g),seizures=g.city.seizures=installSeizures(g);
g.bus.onError=e=>{throw e};
A.running=true;
const horn=process.argv.includes('--horn'),rock=process.argv.includes('--rock');
if(rock)g.player.mode='walk';
let total=0,rescued=0;
g.bus.on('city:parcelRescued',()=>rescued++);
for(const q of posts.approaches){
 const {navBounds,navWhere,navSkip}=worldExtent(map,u,true);
 for(const k of ['x','z']){
  navBounds.min[k]=Math.floor(q[k])-28;navBounds.max[k]=navBounds.min[k]+56
 }
 const nav=new Nav(ph);await nav.build(navBounds,{where:navWhere,skip:navSkip});
 A.paths=new Paths(nav);
 for(const a of life.traffic.slice(2)){
  const road=a.road||main;
  for(const dir of [-1,1]){
   let best=1e4,s=null;
   for(const [i,v] of road.pts.entries()){
    if(Math.abs(v.x-q.x)>12||Math.abs(v.z-q.z)>12)continue;
    const d=road.pts[(i+1)%road.pts.length].clone().sub(v).normalize();
    if((q.dx*d.x+q.dz*d.z)*dir<.92||Math.abs((v.x-q.x)*q.dz-(v.z-q.z)*q.dx)>8)continue;
    const y=Math.abs((q.x-v.x)*q.dx+(q.z-v.z)*q.dz);
    if(y<best){s=i*road.step;best=y}
   }
   if(s===null||best>1.2)continue;
   const snap=life.snapshot(),v=snap.traffic.find(c=>c.id===a.id);
   v.s=(s-10+road.length)%road.length;v.speed=10.5;v.stop=0;life.restore(snap);
   const [name,x,z,yaw]=posts.stations.find(([name])=>name===q.post+(dir<0?'-foot':''));
   A.enemies.length=A.alive=0;
   const e=ai.placePost({id:'post-'+name,type:'rifleman',pos:new T.Vector3(x,u.ground(x,z),z),yaw});
   pos.copy(e.home).addScaledVector(a.dir,-8);
   inspections.restore(null);seizures.restore(null);
   let start=0,ready=0,gap=1e6,max=0,carry=0;
   for(let i=1;i<900;i++){
    const before=e.pos.clone();A.frame++;A.t+=dt;
    if(i%5===0)thinkCalm(A,e,dt*5);
    move(A,e,dt);A.paths.update(3);
    life.update(dt);inspections.update(dt);seizures.update(dt);
    max=Math.max(max,before.distanceTo(e.pos));
    if(e.duty&&!start)start=i;
    if(e.actor.rig.parcelGrip)carry++;
    if(inspections.active){
     assert.equal(inspections.active.car,a.id);
     const local=a.mesh.worldToLocal(e.pos.clone());
     gap=Math.min(gap,-local.x-a.width);
     if(e.actor.clip==='talk'&&!ready)ready=i;
     // Emit the sound nine metres behind the guard after enough time to hear the check.
     // The actual AI must become suspicious before the driver can leave.
     if((horn||rock)&&ready&&i-ready===70){
      const where=e.pos.clone().addScaledVector(a.dir,-9);
      hear(A,where,horn?31:17,horn?'horn':'rock');
      if(horn)g.bus.emit('noise',{kind:'horn',pos:where,radius:31});
      else g.bus.emit('impact',{by:'rock',point:where})
     }
     if(ready){
      assert.ok(Math.abs(local.z-.18)<.5&&Math.abs(local.x+a.width+.78)<.5);
      assert.ok(Math.sin(e.yaw)*a.dir.z-Math.cos(e.yaw)*a.dir.x<-.85,'wrong facing')
     }
    }
    if(rescued>total||ready&&!e.duty&&e.state==='post')break
   }
   const seconds=(ready-start)*dt;
   console.log(name,a.id,seconds.toFixed(2),'s to window, clearance',gap.toFixed(2),'m, carrying',(carry*dt).toFixed(2),'s');
   assert.ok(ready&&seconds>0&&seconds<6&&gap>.35&&max<.23&&!e.duty);
   if(horn||rock){assert.equal(carry,0);assert.equal(rescued,total+1)}
   else assert.ok(e.pos.distanceTo(e.home)<.4&&carry>20&&seizures.snapshot().item?.phase==='post');
   total++
  }
 }
}
assert.ok(total>=14);console.log(total,'verified')
