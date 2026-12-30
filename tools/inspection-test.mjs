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

function transport(){
 const f=fixture(),{g,ai,desk}=f;
 const loc=new Vector3(-300,10,-383);
 const truck={mesh:{position:loc},i:1,dir:new Vector3(0,0,-1),stop:6,speed:0,half:3.5};
 const escort={mesh:{position:new Vector3(-300,10,-408)},i:0,half:3.5};
 const life=g.city.life={traffic:[escort,truck],sent:false,markSent(){this.sent=true}};
 g.vehicles.mine=null;
 g.player.pos.set(-294,10,-394);
 const at=g.player.pos.clone();
 const orders=[];
 g.bus.on('city:unloaded',r=>orders.push(r));
 const hit=()=>g.bus.emit('city:convoyHit',{pos:loc.clone(),by:'player'});
 const tick=n=>{for(let i=0;i<n;i++)desk.update(.1)};
 const group=()=>ai.enemies.filter(e=>e.id.startsWith('watch-'));
 return {...f,at,tick,group,life,truck,orders,hit}
}
test('transport crew dismounts once, tracks the original report and lands outside the hull',async()=>{
 const {dismount}=await import('../src/ai/transport-response.js');
 const {g,at,tick,hit,group,life,orders,desk,truck}=transport();
 hit();tick(10);assert.equal(group().length,0);
 g.player.pos.z+=24;tick(8);
 assert.equal(group().length,2);assert.equal(orders.length,1);
 assert.deepEqual(orders[0].target,at);assert.equal(life.sent,true);
 for(const e of group()){
  assert.ok(e.egress&&e.pos.y>10.8&&e.reinf);
  for(let i=0;i<45&&e.egress;i++)dismount(e,1/60);
  assert.ok(!e.egress&&e.state==='search');
  assert.equal(e.pos.y,10);assert.ok(e.pos.z>truck.mesh.position.z+4)
 }
 hit();tick(20);assert.equal(orders.length,1);assert.equal(desk.snapshot().dispatch,1)
});
test('crew will not deploy during story, from a moving or destroyed truck, or into another vehicle',()=>{
 for(const condition of ['story','mobile','destroyed','occupied','spent']){
  const {g,tick,hit,group,life,orders,truck}=transport();
  if(condition==='story')g.story.roaming=false;
  if(condition==='mobile')truck.speed=5;
  if(condition==='destroyed')truck.wreck=true;
  if(condition==='occupied')g.vehicles.cars=[{body:{pos:new Vector3(-300,10,-379)}}];
  if(condition==='spent')life.sent=true;
  hit();tick(60);assert.equal(group().length,0,condition);assert.equal(orders.length,0,condition)
 }
});

test('far patrol steps sparsely while tagged and active guards still update each frame',async()=>{
 const {streetStep}=await import('../src/ai/street-step.js');
 const {ai}=fixture(true),e=ai.enemies[0],p=e.pos.clone();
 p.z+=530;
 let steps=0,time=0;
 for(let i=0;i<600;i++){
  const dt=streetStep(e,p,1/60);time+=dt;if(dt>0)steps++
 }
 assert.ok(steps>=74&&steps<=81&&time>9.8&&time<=10.01);
 assert.equal(e.actor.root.visible,false);
 p.z-=30;assert.equal(streetStep(e,p,1/60),0);
 p.z-=30;assert.equal(streetStep(e,p,1/60),1/60);assert.equal(e.actor.root.visible,true);
 p.z+=500;streetStep(e,p,1/60);
 e.tagged=true;assert.equal(streetStep(e,p,1/60),1/60);assert.equal(e.actor.root.visible,true);
 e.tagged=false;streetStep(e,p,1/60);
 e.state='search';assert.equal(streetStep(e,p,1/60),1/60);assert.equal(e.actor.root.visible,true)
});

test('Only a rolling accepted manifest marks the clearance, and the pass is live during delivery',()=>{
 for(const forged of [false,true]){
  const {g,step,desk,car}=fixture(true),inspection=g.city.occupation.inspection;
  const reports=[];
  g.bus.on('city:inspection',ev=>reports.push([ev,inspection.hasPass(ev.post,ev.car)]));
  let key=false;
  g.input={down:id=>id==='order'&&key};g.player.mode='drive';g.weapons={hidden:true};
  g.bus.emit('city:guestbook',{ghost:true});
  step(27,3);key=true;step(13,forged?3:0,forged?.6:3.2);
  assert.deepEqual(reports.map(([ev,valid])=>[ev.stage,valid]),[['ordered',false],['cleared',true]]);
  const [[order],[receipt]]=reports,{post}=receipt;
  assert.ok(!('manifest' in order));
  assert.equal('manifest' in receipt,forged);
  if(forged)assert.equal(receipt.manifest,true);
  assert.equal(desk.papers.snapshot(),forged?'spent':'ready');
  assert.ok(!inspection.hasPass(post,'taxi')&&!inspection.hasPass('other',car.id));
  const saved=inspection.snapshot();
  inspection.restore(saved);assert.ok(inspection.hasPass(post,car.id));
  assert.deepEqual(inspection.snapshot(),saved);
  inspection.update(121,null,true);assert.ok(!inspection.hasPass(post,car.id))
 }
});

for(const id of ['patrol-ride-apc','patrol-ride-shuttle']){
 test(id+' needs a military manifest, but leaves no plate or order in a save',()=>{
  const {g,desk,step,events,car}=fixture(true);
  car.id=id;g.city.progression.rep=100;
  step(27,5);step(12,0,5);
  assert.equal(desk.inspection.active,true);assert.match(desk.inspection.message,/Manifest/);
  g.vehicles.mine=null;step(12,0,2);
  assert.deepEqual(desk.snapshot().orders,[]);
  g.vehicles.mine=car;step(12,0,2);step(-8,5,2);
  assert.equal(events.at(-1),'refused');assert.equal(desk.trackedPlate,id);
  assert.equal(desk.snapshot().tracked,'');assert.equal(desk.snapshot().plateTime,0);
  assert.equal(desk.snapshot().plateWatch,undefined)
 })
}
for(const kind of ['truck','apc']){
 test('a captured '+kind+' can withdraw but cannot wait out an army checkpoint',()=>{
  const {g,desk,step,events,car}=fixture(true);
  car.id='seized-boulevard-'+kind;g.city.progression.rep=100;
  step(27,5);step(12,0,5);
  assert.deepEqual(events,['ordered']);assert.match(desk.inspection.message,/Manifest/);
  step(38,-3);assert.deepEqual(events,['ordered','withdrawn']);assert.equal(desk.heat,0);
  step(27,5);step(-8,5,2);
  assert.equal(events.at(-1),'refused');assert.equal(desk.snapshot().tracked,car.id)
 });
}
for(const reload of [false,true]){
 test('an ordered carrier still owes papers after dismount, reload='+reload,()=>{
  const {g,desk,step,events,car}=fixture(true);
  car.id='seized-boulevard-apc';
  step(27,5);step(9,0);
  g.vehicles.mine=null;step(9,0,4);
  assert.ok(!desk.inspection.active);
  if(reload)desk.restore(desk.snapshot());
  g.vehicles.mine=car;step(9,0,4);
  assert.match(desk.inspection.message,/Manifest/);
  step(-7,7);
  assert.deepEqual(events,['ordered','cancelled','ordered','refused']);
  assert.equal(desk.snapshot().tracked,car.id)
 })
}
test('a new arrival beside the line and an unstaffed return owe no retrospective order',()=>{
 const {g,desk,step,events,car,ai}=fixture(true);
 step(9,4);assert.deepEqual(events,[]);
 step(28,3);g.vehicles.mine=null;step(9,0);
 for(const e of ai.enemies)e.disarmed=true;
 g.vehicles.mine=car;step(9,4);step(-7,5,2);
 assert.deepEqual(events,['ordered','cancelled']);assert.equal(desk.heat,0)
});
