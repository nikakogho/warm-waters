import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group,Scene,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {installSurveyLife} from '../src/city/survey-life.js';
import {layout} from '../src/city/survey.js';
import {surveyPosts} from '../src/city/survey-posts.js';
import {fortSites} from '../src/city/fort-sites.js';
import {parcelTransit} from '../src/city/parcel-transit.js';

const u=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
Object.assign(u,layout(u.roads),{ground:roadHeight});
const posts=surveyPosts(u.roads),world={uptown:u,groundAt:roadHeight};
function fixture(){
 const pos=new Vector3(-405,10,-180);
 const g={world,scene:new Scene(),bus:new Bus(),state:'playing',time:0,vehicles:{cars:[],raycast:()=>null},
  actors:{spawn:()=>({root:new Group(),setMove(){}})},player:{pos,mode:'walk',eye:()=>pos.clone()},
  physics:{lineOfSight:()=>true},weapons:{fx:{},enemyFire(){}}};
 const life=installSurveyLife(g),forts={sites:fortSites(u),offline:()=>false};
 g.city={life,posts,forts};
 const route=parcelTransit(g),{truck}=route;
 function start(s,speed=10.5){
  const snap=life.snapshot();
  const v=snap.traffic.find(c=>c.id===truck.id);
  Object.assign(v,{s,speed,stop:0});
  life.restore(snap)
 }
 function step(dt){g.time+=dt;life.update(dt)}
 return {life,route,truck,forts,start,step}
}

test('all five approaches have a grounded shoulder pickup on both passes; only direct forts take deliveries',()=>{
 const {route,truck,forts}=fixture();
 const road=truck.road;
 function verify(site){
  const {pos,x,y,z,s}=site;
  assert.ok(u.distance(x,z)>10&&u.distance(x,z)<12);
  assert.equal(y,roadHeight(x,z));
  const i=Math.round(s/road.step),cab=road.pts[i],next=road.pts[i+1];
  const rear=cab.clone().addScaledVector(next.clone().sub(cab).normalize(),-3.44);
  assert.ok(Math.abs(rear.distanceTo(pos)-5.7)<.15);
  for(const [,,a,b] of u.parking)assert.ok(Math.hypot(a-x,b-z)>15)
 }
 for(const {post} of posts.approaches){
  truck.s=0;
  const first=route.pickup(post);
  verify(first);truck.s=first.s+18;
  const second=route.pickup(post);
  verify(second);
  assert.ok(second.s>first.s);
  for(const site of [first,second]){
   const nearest=Math.min(...posts.stations.map(([,x,z])=>Math.hypot(site.x-x,site.z-z)));
   assert.ok(nearest>2&&nearest<4)
  }
 }
 truck.s=0;
 for(const fort of forts.sites){
  for(const f of forts.sites)f.captured=f!==fort;
  const site=route.drop({x:0,z:0});
  if(['prison','barracks'].includes(fort.id)){assert.equal(site,null);continue}
  verify(site);
  assert.equal(site.id,fort.id);
  assert.equal(route.drop({x:0,z:0},fort.district),null)
 }
 assert.equal(route.pickup('missing'),null)
});

test('the real carrier brakes safely, stops within loading reach, releases and continues',()=>{
 const {route,truck,forts,start,step}=fixture();
 const stops=posts.approaches.map(q=>route.pickup(q.post));
 for(const fort of forts.sites){
  for(const f of forts.sites)f.captured=f!==fort;
  const site=route.drop({x:0,z:0});
  if(site)stops.push(site)
 }
 for(const f of forts.sites)f.captured=false;
 for(const [index,site] of stops.entries()){
  route.hold(null,22);
  start(site.s-23.1-index*.13);
  const dt=1/30;
  let dwell=0;
  for(let j=0;j<24/dt;j++){
   step(dt);
   if(!route.hold(site,dt))continue;
   assert.ok(truck.speed<.2&&Math.abs(truck.s-site.s)<.8);
   dwell+=dt
  }
  const max=posts.approaches.some(q=>q.post===site.id)?13:18;
  assert.ok(dwell>max-2&&dwell<=max,site.id+' dwell '+dwell);
  assert.ok(truck.s>site.s+5,site.id)
 }
});

test('a failed handoff cannot pin the driver, erase a combat stop or preempt replacements',()=>{
 const {route,truck,life,start,step}=fixture();
 const site=JSON.parse(JSON.stringify(route.pickup('parliament')));
 start(site.s,0);
 const dt=1/30;
 assert.ok(route.hold(site,dt));
 assert.ok(truck.stop>0&&truck.stop<.2);
 assert.equal(route.hold(null,dt),false);
 for(let i=0;i<100;i++){
  step(dt);assert.equal(route.hold(site,dt),false)
 }
 assert.ok(truck.s>site.s+5);
 route.hold(null,25);
 start(site.s,0);
 truck.stop=6;
 assert.ok(route.hold(site,dt));
 assert.equal(truck.stop,6);
 const t=life.transport;
 assert.ok(t.dispatch(site,[{id:'post-parliament',type:'heavy'}]));
 const ticket=t.snapshot();
 truck.stop=0;
 assert.equal(route.hold(site,dt),false);
 assert.equal(truck.stop,0);
 assert.deepEqual(t.snapshot(),ticket);
 t.cancel();route.hold(null,25);
 truck.driverOut=true;
 assert.equal(route.hold(site,dt),false);
 truck.driverOut=false;truck.wreck=true;
 assert.equal(route.hold(site,dt),false);
 assert.equal(truck.stop,0)
});
