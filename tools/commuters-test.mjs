// Node-only static survey integration audit. Dynamic vehicles and mission NPCs
// are separate tests. This builds the actual collider BVH with a flat seam.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Physics} from '../src/core/physics.js';
import {Batch,Colliders} from '../src/world/batch.js';

globalThis.location={search:'?city=1&survey=1'};
const {buildSurvey}=await import('../src/city/survey.js');
async function localSurvey(){
 const material=new T.MeshBasicMaterial(),C=new Colliders(),ph=new Physics(),scene=new T.Scene();
 const mats={opaque:material,cutout:material,farWall:material};
 const fetch=globalThis.fetch;
 let u;
 try{
  globalThis.fetch=async url=>{
   assert.equal(url.protocol,'file:');
   return new Response(await fs.readFile(url))
  };
  u=await buildSurvey({heightAt:()=>8.52},new Batch(),C,mats,scene);
 }finally{globalThis.fetch=fetch}
 ph.build(C.build());
 return {u,ph}
}
import {along} from '../src/city/survey-sites.js';
import test from 'node:test';
import {Bus} from '../src/core/bus.js';
import {bathsWalks,pavementWalks,obstacles,footCrossings} from '../src/city/survey-life.js';
import {joinWalks,shopStops} from '../src/city/errands.js';
import {streetCrowd} from '../src/city/pedestrians.js';

const {u,ph}=await localSurvey(),road=u.roads[0],fixtures=obstacles(u);
function at(s,offset=0){
 const [x,z]=along(road,s,offset);
 return new T.Vector3(x,u.ground(x,z),z)
}
test('Morning walks stay on the pavement and clear of the surveyed collision mesh',()=>{
 for(const w of bathsWalks(u))for(let i=0;i<=Math.ceil(w.span*4);i++){
  const d=Math.min(i*.25,w.span);
  for(const side of w.pair?[-.52,.52]:[0]){
   const x=w.x+d*w.dx+side*w.dz,z=w.z+d*w.dz-side*w.dx;
   const feet=new T.Vector3(x,u.ground(x,z)+.02,z);
   assert.ok(!fixtures.some(q=>Math.hypot(q.x-x,q.z-z)<(q.r??2.7)));
   assert.ok(u.distance(x,z)>10.16&&u.distance(x,z)<11.9,u.distance(x,z));
   const hit=ph.depenetrate(feet,.37,1.85);
   assert.ok(!hit.wall&&!hit.ceil,'blocked at '+feet.toArray())
  }
 }
});

test('06:51 drive sees commuters in front, through the bend and on the prison approach',()=>{
 const walks=pavementWalks(u),cross=footCrossings(u,walks);
 joinWalks(u,walks,cross,fixtures);
 const morning=bathsWalks(u);
 walks.push(...morning);
 shopStops(walks,u.frontage.shops);
 const actors=[],bus=new Bus(),pos=at(10);
 const g={player:{pos,mode:'drive'},world:{groundAt:u.ground},bus,city:{weather:{hour:6.85}},
  vehicles:{cars:[{body:{pos:at(98,8.5),kit:{bike:true},speed:0}}]},
  actors:{spawn(){
   const a={root:new T.Group(),rig:{},play(pose){this.pose=pose},setMove(){}};
   actors.push(a);return a
  }}};
 const tick=streetCrowd(g,[...walks,...cross]);
 let talk=false,flowers=false,bag=false;
 for(let i=0;i<=720;i++){
  const s=10+13.7*i/30;
  pos.copy(at(s));tick(1/30);
  talk||=morning.some(w=>w.actors.some(a=>a.pose==='talk'));
  flowers||=morning.some(w=>w.browsing&&w.shop.trade==='flowers');
  bag||=morning.some(w=>w.actors.some(a=>a.rig.shopping));
  // Sample at the scout and at 100, 150, 200, 225 and 255 metres. A 90° horizontal field of view.
  if(![0,197,307,416,471,536].includes(i))continue;
  const eye=pos.clone();eye.y+=1.65;
  const forward=at(s+3).sub(pos).setY(0).normalize();
  const seen=actors.filter(a=>{
   if(!a.root.visible)return false;
   const target=a.root.position.clone();target.y+=1.36;
   const dir=target.clone().sub(eye);
   return dir.length()<70&&dir.normalize().dot(forward)>Math.SQRT1_2&&ph.lineOfSight(eye,target)
  });

  assert.ok(seen.length,'empty ahead at '+Math.round(s)+' m')
 }
 assert.ok(talk&&flowers&&bag,JSON.stringify({talk,flowers,bag}));
 assert.ok(actors.length<=10)
});
test('Parked bike next to the kerb leaves space for the bakery pair',()=>{
 const w=pavementWalks(u)[1],g={bus:new Bus(),world:{groundAt:u.ground},
  player:{pos:at(98),mode:'walk'},city:{weather:{hour:8}},
  actors:{spawn:()=>({root:new T.Group(),setMove(){}})},
  vehicles:{cars:[{body:{pos:at(98,8.5),speed:0,kit:{bike:true}}}]}};
 assert.ok(w.pair);
 w.phase=4;
 const tick=streetCrowd(g,[w]);
 for(let i=0;i<18*30;i++)tick(1/30);
 assert.ok(w.phase>13&&w.phase<w.span,'turned back at bike')
});
