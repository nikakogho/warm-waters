import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group,Scene,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {boulevardCircuit,installSurveyLife} from '../src/city/survey-life.js';

import {along} from '../src/city/survey-sites.js';
import {layout} from '../src/city/survey.js';
import {roadTest} from './survey-driver.mjs';
import {Body} from '../src/vehicles/body.js';

const data=JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url)));
const uptown=makeSurvey(data),world={uptown,groundAt:roadHeight};
Object.assign(uptown,layout(uptown.roads));
function fixture(){
 const pos=new Vector3(-405,10,-180),bus=new Bus();
 const g={world,scene:new Scene(),bus,state:'playing',vehicles:{cars:[],raycast:()=>null},
  actors:{spawn(){const a={root:new Group(),setMove(v){this.speed=v}};return a}},
  player:{pos,mode:'walk',eye:()=>pos.clone().add(new Vector3(0,1.6,0))},physics:{lineOfSight:()=>true},weapons:{fx:{},enemyFire(){}}};
 const life=installSurveyLife(g);
 return {life,g,pos,run:s=>{for(let i=0;i<s*30;i++)life.update(1/30)}}
}
// Repeat the live long-trip drive from the first fort, with ordinary
// steering, parked vehicles and delayed departures. Sample every 50m.
for(const delay of [3,17,75])test('Traffic on the Metro approach · '+delay+' s departure delay',()=>{
 const {life,g,pos,run}=fixture();
 const [route]=uptown.roads,[x,z]=along(route,300),[u,v]=along(route,304);
 let from=0;
 for(let j=1;j<route.length;j++){
  const [a,b]=route[j-1],d=from+Math.hypot(route[j][0]-a,route[j][1]-b);
  if(d>300){from=j;break}
  from=d
 }
 const driver=roadTest([[x,z],...route.slice(from)],[],{through:true});
 const b=new Body({surfaces:['stone'],surf:[0],bvh:{
  raycastFirst:r=>{const d=-r.origin.y/r.direction.y;return {distance:d,face:{normal:new Vector3(0,1,0)},faceIndex:0,point:r.at(d,new Vector3())}},
  shapecast(){}
 }});
 const car={body:b};
 g.vehicles.cars=[car,...uptown.parking.slice(1).map(([id,,x,z,x2,z2])=>({id,body:{
  pos:new Vector3(x,roadHeight(x,z),z),B:new Vector3(x2-x,0,z2-z).normalize()
 }}))];
 b.place(new Vector3(x,.62,z),Math.atan2(x-u,z-v));
 run(delay);
 g.player.mode='drive';g.vehicles.mine=car;
 let near=0,next=1400,metro=false;
 g.vehicles.damage=()=>assert.fail('Ram near '+pos.toArray());
 for(let i=0;i<10000;i++){
  const a=driver.action(b);if(!a)break;
  b.in.throttle=a.forward-a.back;b.in.steer=a.left-a.right;
  for(let j=0;j<4;j++)b.step();
  const x=b.pos.x,y=b.pos.y,z=b.pos.z;
  b.pos.y+=roadHeight(x,z);
  pos.copy(b.pos);life.update(1/30);
  assert.ok(Math.hypot(x-b.pos.x,z-b.pos.z)<1e-6,'Side swipe at '+pos.toArray());
  b.pos.y=y;
  if(driver.index+300>=next&&next<=2450){
   if(life.traffic.some(c=>pos.distanceToSquared(c.mesh.position)<100**2))near++;
   if(next>=2100&&pos.distanceTo(life.traffic[3].mesh.position)<100)metro=true;
   next+=50
  }
 }
 assert.equal(next,2500);
 assert.ok(near>=5,near+'/22 samples with a moving vehicle nearby');
 if(delay===3)assert.ok(metro,'Taxi never reached the Metro approach')
});

test('Restoring the taxi projects an old moving fare to the same lane and leaves legacy damage in place',()=>{
 const {life}=fixture(),taxi=life.traffic[3],road=boulevardCircuit(world);
 assert.equal(taxi.road,life.traffic[0].road);
 const snap=life.snapshot(),fare=snap.traffic.find(a=>a.id==='taxi');
 delete snap.taxiRoute;
 fare.s=road.step*300;
 life.restore(snap);
 assert.ok(taxi.mesh.position.distanceTo(road.pts[300])<1);
 const moved=life.snapshot();
 fare.health=0;
 life.restore(snap);
 assert.ok(taxi.wreck&&!taxi.road);
 assert.ok(taxi.mesh.position.distanceTo(road.pts[300])<.001);
 const wreck=life.snapshot();
 life.restore(moved);
 assert.equal(taxi.s,moved.traffic.find(a=>a.id==='taxi').s);
 assert.equal(taxi.road,life.traffic[0].road);
 life.restore(wreck);
 assert.ok(taxi.wreck&&!taxi.road)
});
