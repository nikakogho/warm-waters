import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {installOccupation,districtAt} from '../src/city/occupation.js';
import {installPosts} from '../src/city/posts.js';
import {surveyPosts} from '../src/city/survey-posts.js';
import {create} from '../src/ai/index.js';
import {makeSurvey} from '../src/city/ribbon.js';

const survey=makeSurvey(JSON.parse(fs.readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
function fixture(real=false){
 const bus=new Bus(),player={alive:true,pos:new Vector3(),eye(){return this.pos.clone().setY(11.6)},tagged:[]};
 const g={bus,player,state:'playing',stats:{},mission:{id:'stairs'},story:{roaming:true},
  difficulty:{enemyHealth:1,detection:1,comms:.5},
  world:{MAP:{city:true},groundAt:()=>10,markers:{alarms:[]},uptown:real?{survey:true,roads:survey.roads}:{}},
  actors:{spawn:()=>({root:{position:new Vector3(),rotation:{y:0}}})},
  physics:{lineOfSight:()=>true},vehicles:{mine:null},city:{weather:{hour:12},progression:{rep:0}}};
 bus.onError=e=>{throw Error(e)};
 const ai=g.ai=create(g);
 ai.debug.running=true;ai.debug.paths={snap:v=>v.clone(),cancel(){},request(e,p,t,done){done([t.clone()])}};
 const desk=g.city.occupation=installOccupation(g),posts=g.city.posts=installPosts(g);
 bus.emit('reset');posts.update(.1);
 const events=[];bus.on('city:inspection',e=>events.push(e.stage));
 const lane=posts.approaches?.[0]||{x:-300,z:-353,dx:0,dz:-1};
 const car=g.vehicles.mine={id:'east-transport',body:{vel:new Vector3(),pos:player.pos,speed:0}};
 const step=(d,speed,seconds=.2)=>{
  const {x,z,dx,dz}=lane;
  player.pos.set(x-dx*d,10.7,z-dz*d);
  car.body.speed=Math.abs(speed);car.body.vel.set(dx*speed,0,dz*speed);
  for(let n=0;n<Math.round(seconds*10);n++)desk.update(.1)
 };
 return {g,desk,ai,posts,step,car,events}
}
test('all survey routes and their opposite shifts stay on the sidewalk',()=>{
 const {stations,approaches}=surveyPosts(survey.roads);
 assert.equal(stations.length,10);assert.equal(approaches.length,5);
 for(const [name,x,z,yaw,u,v] of stations)for(let i=0;i<=72;i++){
  const d=survey.distance(x+(u-x)*i/72,z+(v-z)*i/72);
  assert.ok(d>=10.8&&d<12,name+' off sidewalk '+d)
 }
 assert.equal(districtAt({x:-1872,z:-2208},true),'vera');
 assert.equal(districtAt({x:-1563,z:-815},true),'mast');
 assert.equal(districtAt({x:-1614,z:-1670},true),'rustaveli');
 assert.equal(districtAt({x:-800,z:-585},true),'liberty')
});
test('night watch trades places by walking, no changes during a search',()=>{
 const {g,posts,ai}=fixture(true);
 const roster=ai.enemies.map(e=>[e.id,e.pos.clone(),e.route.length]);
 g.city.weather.hour=22;posts.update(1);
 assert.equal(ai.enemies.length,10);
 for(const [i,e] of ai.enemies.entries()){
  const [id,pos,steps]=roster[i];
  assert.equal(e.id,id);assert.ok(e.pos.equals(pos));assert.equal(e.route.length,2-steps);
  assert.equal(e.state,'return');assert.ok(e.path.length);
 }
 g.bus.emit('alarm:triggered',{pos:new Vector3()});
 g.city.weather.hour=12;posts.update(1);
 assert.ok(ai.enemies.every(e=>e.nightWatch))
});
for(const real of [true,false]){
 test((real?'survey':'compact')+' inspection, compliance, reputation and saved pass',()=>{
  const {g,desk,step,events}=fixture(real);
  step(27,5);step(12,0,2);assert.equal(desk.inspection.active,true);
  step(12,0,1.2);assert.deepEqual(events,['ordered','cleared']);
  const state=desk.snapshot();desk.restore(state);
  step(26,5);assert.ok(!desk.inspection.active);assert.equal(desk.heat,0);
  desk.restore({});g.city.progression.rep=25;
  step(27,5);step(12,0,1.8);assert.equal(events.at(-1),'cleared')
 });
 test((real?'survey':'compact')+' plate report and investigation if driver passes an order',()=>{
  const {ai,desk,step,events,car}=fixture(real);
  step(29,7);step(12,7,2);step(-7,7);
  assert.equal(events.at(-1),'refused');assert.equal(desk.heat,2);
  assert.equal(desk.snapshot().tracked,car.id);
  assert.ok(ai.enemies.some(e=>e.state==='search'))
 })
}
test('public cars, blocked sight and turning back do not initiate a chase',()=>{
 const {g,car,step,events,desk}=fixture();
 car.id='market-bus';step(27,5);step(-7,5);
 assert.equal(events.length,0);
 car.id='east-transport';g.physics.lineOfSight=()=>false;step(25,6);
 assert.equal(events.length,0);
 g.physics.lineOfSight=()=>true;step(24,3);step(37,-4);
 assert.deepEqual(events,['ordered','withdrawn']);assert.equal(desk.heat,0)
});
