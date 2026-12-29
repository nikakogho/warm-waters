import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {installResistance} from '../src/city/resistance.js';
import {installRoadInspections} from '../src/city/road-inspections.js';
import {hear} from '../src/ai/perception.js';
import {thinkCalm,thinkSuspicious,thinkInvestigate} from '../src/ai/calm.js';

function fixture(setup){
 const bus=new Bus(),heard=[],events=[];
 const car={id:'taxi',i:3,speed:10,stop:0,dir:new Vector3(0,0,1),mesh:{position:new Vector3(-5,0,-6)}};
 const military={...car,i:1,id:'shuttle'};
 const guard={id:'post-parliament',alive:true,state:'post',streetPost:true,pos:new Vector3(-11,0,0)};
 const p={pos:new Vector3(-5,0,-12),eye(){return this.pos.clone().add(new Vector3(0,1.6,0))},mode:'walk',alive:true};
 const g={world:{uptown:{survey:true},groundAt:()=>0},vehicles:{cars:[]},state:'playing',bus,mission:{id:'stairs'},story:{roaming:true},
  player:p,ai:{enemies:[guard]},ui:{toast(){}},camera:{getWorldDirection:v=>v.set(0,0,1)},physics:{lineOfSight:()=>true},
  city:{posts:{approaches:[{x:0,z:0,dx:0,dz:1,post:'parliament'}]},life:{traffic:[military,car]},territories:{status:()=>({state:'occupied'})},
   occupation:{wanted:false,inspection:{active:false}}}};
 bus.on('city:roadInspection',e=>events.push(e.stage));
 bus.on('city:papersHeard',e=>heard.push(e.district));
 setup?.(g,guard);
 const a=installRoadInspections(g);
 const run=n=>{for(let i=0;i<n;i++){
  car.stop=Math.max(0,car.stop-.125);a.update(.125);
  if(car.stop>0)car.speed=Math.max(0,car.speed-17*.125)
 }};
 return {a,g,car,military,guard,heard,events,run}
}
test('stopped civilian car supplies at most one lead, expires and retains a cooldown across restore',()=>{
 const {a,car,military,run,events,heard}=fixture();
 run(30);assert.equal(car.speed,0);assert.equal(military.stop,0);
 assert.equal(a.active.car,'taxi');assert.deepEqual(heard,['rustaveli']);
 run(80);assert.equal(a.active,null);assert.equal(car.stop,0);
 assert.deepEqual(heard,['rustaveli']);assert.deepEqual(events,['ordered','checking','cleared']);
 const save=a.snapshot();assert.ok(save.parliament>20);
 const fresh=fixture();fresh.a.restore(save);fresh.run(8);assert.equal(fresh.a.active,null)
});
test('interrupted orders never override unrelated brakes, and no soldier means no checkpoint',()=>{
 for(const cancel of [
  f=>f.guard.state='investigate',f=>f.guard.alive=false,f=>f.guard.held=true,f=>f.car.wreck=true,
  f=>f.g.city.occupation.wanted=true,f=>f.g.city.occupation.inspection.active=true,
  f=>f.g.city.territories.status=()=>({state:'liberated'}),
  f=>f.g.bus.emit('shot',{pos:new Vector3(0,1,2)}),f=>f.g.physics.lineOfSight=()=>false
 ]){
  const f=fixture();f.run(2);assert.ok(f.a.active);f.car.stop=4;
  cancel(f);f.run(4);assert.equal(f.a.active,null);assert.equal(f.car.stop,3.5);
  assert.deepEqual(f.events,['ordered','cancelled']);assert.deepEqual(f.heard,[])
 }
 const f=fixture();f.guard.state='patrol';f.run(8);assert.deepEqual(f.events,[])
});
test('a distant observer needs a sustained, clear binocular fix',()=>{
 const f=fixture(),p=f.g.player;
 // The real player includes binoculars in handsBusy.
 Object.defineProperty(p,'handsBusy',{get:()=>!!p.binoculars||!!p.healing});
 p.pos.z=-82;f.run(20);assert.deepEqual(f.heard,[]);
 p.binoculars=true;f.g.camera.getWorldDirection=v=>v.set(1,0,0);f.run(10);
 assert.deepEqual(f.heard,[]);
 f.g.camera.getWorldDirection=v=>v.set(0,0,1);f.run(4);
 p.pos.z=-140;f.run(3);p.pos.z=-82;f.run(4);
 assert.deepEqual(f.heard,[]);f.run(4);
 assert.deepEqual(f.heard,['rustaveli'])
});
test('other occupied hands still prevent listening to papers at close range',()=>{
 const f=fixture();f.g.player.handsBusy=true;f.run(30);
 assert.deepEqual(f.heard,[]);
 f.g.player.handsBusy=false;f.run(15);assert.deepEqual(f.heard,['rustaveli'])
});
test('wrong direction, an empty site, a blocked observer, and story play yield no traffic stop',()=>{
 for(const change of [f=>f.car.dir.z=-1,f=>f.g.ai.enemies=[],f=>f.g.physics.lineOfSight=()=>false,
  f=>f.g.mission.id='baths',f=>f.g.story.roaming=false,f=>f.car.mesh.position.x=12,
  f=>f.g.city.territories.status=()=>({state:'liberated'})]){
  const f=fixture();change(f);f.run(40);assert.equal(f.car.stop,0);assert.deepEqual(f.events,[])
 }
});

test('a witnessed paper check actually supplies the local courier network',()=>{
 const {g,run}=fixture();
 const r=g.city.resistance=installResistance(g);
 assert.equal(r.report('rustaveli').intel,0);
 run(25);assert.equal(r.report('rustaveli').intel,1);
 run(116);assert.equal(r.report('rustaveli').intel,1)
});
test('a contested district processes cars sooner and a guard returning to patrol releases a driver',()=>{
 const {g,run,guard,a,events}=fixture();
 g.city.territories.status=()=>({state:'contested'});
 run(67);assert.equal(a.active,null);assert.equal(events.at(-1),'cleared');
 assert.ok(a.snapshot().parliament>70);
 a.restore(null);g.city.life.traffic[1].speed=9;run(4);assert.ok(a.active);
 guard.state='patrol';run(1);assert.equal(a.active,null)
});

function parcelFixture({jam=0,tools=0,intel=1,setup}={}){
 const f=fixture(setup),{g,car,guard,run}=f,rescued=[],seized=[];
 const r=g.city.resistance=installResistance(g);
 const s=r.snapshot();Object.assign(s.blocks.rustaveli,{jam,tools,intel});r.restore(s);
 g.bus.on('city:parcelRescued',e=>rescued.push(e.reason));
 g.bus.on('city:parcelSeized',e=>seized.push(e.car));
 car.health=130;run(24);
 function distract(){
  guard.stim=guard.pos.clone();guard.heard='rock';
  g.bus.emit('impact',{point:guard.stim,by:'rock'});
  guard.state='suspicious';run(1)
 }
 function depart(){
  car.mesh.position.z+=10;car.speed=5;run(5)
 }
 return {...f,rescued,seized,distract,depart,tools:()=>r.report('rustaveli').tools}
}
test('couriers require existing local information and a shortage of batteries',()=>{
 for(const config of [{intel:0},{tools:2}]){
  const f=parcelFixture(config);assert.equal(f.a.active.parcel,false);
  f.run(95);assert.deepEqual(f.seized,[])
 }
 const f=parcelFixture();assert.equal(f.a.active.parcel,true);
 f.run(95);f.depart();assert.deepEqual(f.seized,['taxi']);assert.equal(f.tools(),0)
});
test('guard distraction lets a real courier drive away with a single kit',()=>{
 const f=parcelFixture();f.distract();assert.equal(f.a.active,null);
 f.run(15);assert.equal(f.tools(),0);
 f.depart();assert.equal(f.tools(),1);assert.deepEqual(f.rescued,['distraction']);
 f.a.restore(f.a.snapshot());f.depart();assert.equal(f.tools(),1)
});
test('a jam must still be active at clearance',()=>{
 for(const jam of [0,10]){
  const f=parcelFixture({jam:20}),r=f.g.city.resistance,s=r.snapshot();
  s.blocks.rustaveli.jam=jam;r.restore(s);
  f.run(80);f.depart();assert.equal(f.tools(),jam?1:0);
  assert.deepEqual(f.rescued,jam?['jam']:[])
 }
});
test('lost contact, gunfire, a stolen car, damage, a blocked exit and reloading cancel delivery',()=>{
 for(const cancel of [f=>f.car.wreck=true,f=>f.car.health--,f=>f.car.driverOut=true,
  f=>f.g.city.life.traffic.pop(),f=>f.run(74),f=>f.g.city.occupation.wanted=true,
  f=>f.g.bus.emit('explosion',{pos:f.guard.pos}),f=>f.a.restore(f.a.snapshot())]){
  const f=parcelFixture();f.distract();cancel(f);f.depart();assert.equal(f.tools(),0)
 }
 for(const cancel of [f=>f.guard.state='suspicious',f=>f.g.physics.lineOfSight=()=>false,
  f=>f.g.bus.emit('shot',{pos:f.guard.pos}),f=>f.guard.alive=false]){
  const f=parcelFixture();cancel(f);f.run(2);f.depart();assert.equal(f.tools(),0)
 }
});
test('an existing local jam can protect an unwatched delivery without giving away intel',()=>{
 const f=fixture(),r=f.g.city.resistance=installResistance(f.g);
 const s=r.snapshot();Object.assign(s.blocks.rustaveli,{intel:1,jam:30});r.restore(s);
 f.g.player.pos.z=-160;
 const toasts=[];f.g.ui.toast=m=>toasts.push(m);
 f.run(99);f.car.speed=5;f.car.mesh.position.z+=10;f.run(5);
 assert.deepEqual(toasts,[]);assert.deepEqual(f.heard,[]);
 assert.equal(r.report('rustaveli').tools,1);assert.equal(r.report('rustaveli').intel,1)
});
test('a rock near the car or a rock the wrong guard heard does not free the parcel',()=>{
 for(const matched of [false,true]){
  const f=parcelFixture(),{guard,car,g}=f;
  guard.stim=matched?car.mesh.position.clone():guard.pos.clone();
  guard.heard='rock';
  g.bus.emit('impact',{point:matched?guard.stim:guard.pos.clone().addScalar(3),by:'rock'});
  guard.state='suspicious';f.run(2);f.depart();
  assert.equal(f.tools(),0)
 }
});

test('taking the courier car during or after a stop never delivers its batteries',()=>{
 for(const moving of [false,true]){
  const f=parcelFixture();if(moving)f.distract();
  f.g.bus.emit('vehicle:stolen',{id:'street-taxi',driver:true});
  assert.equal(f.a.active,null);f.depart();assert.equal(f.tools(),0)
 }
});

test('A driver can pull the inspector away with the horn only if that guard heard it and the courier gets clear',()=>{
 for(const mode of ['matched','wrong guard','point blank','wreck','different noise']){
  const f=parcelFixture(),{guard,car,g}=f;
  g.player.mode='drive';
  const pos=car.mesh.position.clone();pos.z-=mode==='point blank'?3:14;
  guard.stim=mode==='wrong guard'?guard.pos.clone():pos.clone();
  guard.heard='horn';
  g.bus.emit('noise',{kind:'horn',pos});
  guard.state='suspicious';
  if(mode==='different noise')guard.heard='impact';
  f.run(1);assert.equal(f.tools(),0);
  if(mode==='wreck')car.wreck=true;
  f.depart();assert.equal(f.tools(),mode==='matched'?1:0,mode)
 }
});

test('A passing driver notices a visible stop already underway without free intelligence',()=>{
 const f=fixture(),toasts=[];
 f.g.player.mode='drive';f.g.player.pos.z=-160;f.g.ui.toast=t=>toasts.push(t);
 f.run(22);assert.equal(toasts.length,0);
 f.g.player.pos.z=-30;f.run(12);
 assert.equal(toasts.length,1);assert.match(toasts[0],/Pull over/);assert.deepEqual(f.heard,[])
});


test('The assigned inspector owns his approach until the stop ends or is interrupted',()=>{
 for(const end of ['reset','restore','shot','combat']){
  const f=fixture();f.guard.actor={};
  f.run(18);
  assert.ok(f.a.active);
  assert.equal(typeof f.guard.duty,'function');
  assert.equal(f.guard.turnT,0);
  assert.deepEqual(f.heard,[]); // no papers read until he reaches the window
  if(end==='reset')f.g.bus.emit('reset');
  if(end==='restore')f.a.restore(f.a.snapshot());
  if(end==='shot')f.g.bus.emit('shot',{pos:f.guard.pos});
  if(end==='combat'){f.guard.state='combat';f.run(2)}
  assert.equal(f.guard.duty,null);assert.equal(f.a.active,null)
 }
});

test('Prefer the near-side sentry on the other carriageway',()=>{
 const f=fixture();
 f.car.mesh.position.set(5,0,6);f.car.dir.z=-1;
 const guard={...f.guard,id:'post-parliament-foot',pos:new Vector3(11,0,0)};
 f.g.ai.enemies.push(guard);f.run(12);
 assert.equal(f.a.active.observer,guard.id)
});

test('only Last Dispatch shares its sidewalk with witnessed checks and courier distractions',()=>{
 for(const running of [false,true]){
  const {g,a,run,heard}=fixture();
  g.city.chapters={running:true,avenue:{running}};
  run(22);
  assert.equal(!!a.active.seen,running);
  assert.deepEqual(heard,running?['rustaveli']:[])
 }
});

test('only the car being checked can turn its driver toward the inspector',()=>{
 const {a,car,guard,military,run}=fixture();
 assert.equal(a.examiner(car),null);
 run(25);
 assert.equal(a.examiner(car),guard.pos);
 assert.equal(a.examiner(military),null);
 a.restore(null);
 assert.equal(a.examiner(car),null)
});

test('smoke blinds a distant scope without silencing nearby conversation',()=>{
 const f=fixture(),p=f.g.player;
 p.pos.z=-82;p.binoculars=true;
 f.g.city.steam={blocks:(a,b)=>a.z<-10};
 f.run(20);assert.deepEqual(f.heard,[]);
 p.pos.z=-12;p.binoculars=false;f.run(14);assert.deepEqual(f.heard,['rustaveli'])
});

let noiseTime=100;
function printerFixture({unseen=false,other=false,distance=0}={}){
 let A;
 const f=parcelFixture({setup(g,e){
  g.city.posts.approaches[0].post='camera';
  if(unseen)g.player.pos.z=-150;
  else if(distance)g.player.pos.z=-6-distance;
  g.city.printer={position:new Vector3(-11,1,10),calling:true};
  Object.assign(e,{id:other?'post-camera':'post-camera-foot',type:'rifleman',home:e.pos.clone(),
   route:[],rate:0,awareness:0,eye:e.pos.clone().setY(1.6),goal:new Vector3(),stim:new Vector3()});
  A={ctx:g,t:++noiseTime,running:true,enemies:g.ai.enemies,apart:()=>false,los:()=>true,
   bark(){},enter(e,state){e.state=state},paths:{cancel(){},request(){}}};
  g.bus.on('noise',n=>hear(A,n.pos,n.radius,n.kind))
 }});
 f.guard.actor={};
 const call=(pos=f.g.city.printer.position)=>f.g.bus.emit('noise',{kind:'printer',pos,radius:17});
 return {...f,A,call}
}
test('A witnessed printer call sends the examiner to investigate and return while the driver must escape',()=>{
 const {a,g,guard:e,call,A,run,tools,depart,rescued}=printerFixture();
 assert.equal(a.active.observer,'post-camera-foot');
 call();assert.ok(e.curious);assert.equal(e.state,'post');
 thinkCalm(A,e,.15);run(1);assert.equal(a.active,null);
 thinkSuspicious(A,e,3);assert.equal(e.state,'investigate');
 assert.deepEqual(e.goal,g.city.printer.position);
 run(10);assert.equal(tools(),0);depart();depart();
 assert.deepEqual(rescued,['distraction']);assert.equal(tools(),1);
 e.arrived=true;e.waiting=false;e.lookFor=.05;e.rate=0;
 thinkInvestigate(A,e,.1);assert.equal(e.state,'return');assert.deepEqual(e.goal,e.home)
});
test('No printer rescue from an impostor, a head turn, a distant or unseen call, or a blocked escape',()=>{
 for(const scenario of ['other','unseen','inactive','fake','far','nearer','blocked','no reaction']){
  const f=printerFixture({other:scenario==='other',unseen:scenario==='unseen'});
  const p=f.g.city.printer;
  if(scenario==='inactive')p.calling=false;
  if(scenario==='far')p.position.z=30;
  if(scenario==='nearer')f.A.enemies.push({...f.guard,eye:p.position.clone(),stim:new Vector3()});
  f.call(scenario==='fake'?p.position.clone().setZ(6):p.position);
  if(f.guard.heard==='printer'&&scenario!=='no reaction')thinkCalm(f.A,f.guard,.15);
  f.run(2);
  if(scenario==='blocked')f.run(80);
  f.depart();assert.deepEqual(f.rescued,[],scenario);assert.equal(f.tools(),0)
 }
});

test('A visible printer diversion does not require eavesdropping or grant papers intel',()=>{
 const f=printerFixture({distance:45});
 assert.ok(f.a.active.seen);assert.deepEqual(f.heard,[]);
 f.call();thinkCalm(f.A,f.guard,.15);f.run(1);f.depart();
 assert.deepEqual(f.rescued,['distraction']);assert.deepEqual(f.heard,[])
});
