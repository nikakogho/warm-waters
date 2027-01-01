import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {installOccupation,districtAt} from '../src/city/occupation.js';
const gate=new Vector3(-300,10,-349);
function fixture(influence=0,vanish=false){
 const calls=[],g={ui:{},state:'playing',mission:{id:'stairs'},bus:new Bus(),
  player:{alive:true,pos:gate.clone(),eye(){return this.pos.clone().setY(11.6)}},
  vehicles:{mine:null},world:{groundAt:()=>10},physics:{lineOfSight:()=>true},
  ai:{enemies:[],respondToReport(report,index,n){calls.push([report.clone(),index,n]);return 2}},
  city:{progression:{influence:{rustaveli:influence},has:key=>key==='vanish'&&vanish}}};
 g.bus.onError=e=>{throw Error(e)};
 const desk=installOccupation(g);
 const advance=(s)=>{for(let i=0;i<Math.round(s*10);i++)desk.update(.1)};
 const emit=(event,d={})=>g.bus.emit(event,{by:'player',pos:gate,...d});
 return {g,desk,advance,emit,calls}
}
test('only observed offences count; crossing districts does not clear an alert',()=>{
 const {desk,advance,emit,g,calls}=fixture();
 emit('shot');emit('enemy:killed',{stealth:true});emit('city:convoyHit',{by:'enemy'});
 assert.equal(desk.heat,0);
 emit('city:convoyHit');emit('city:convoyDown');advance(.4);
 assert.equal(desk.heat,3);assert.equal(calls.length,1);
 g.player.pos.set(-13,0,15);advance(1);
 assert.equal(desk.wanted,true);
 assert.deepEqual(calls[0][0],gate);
 advance(22);assert.equal(desk.heat,0)
});
test('cooldown limits automatic fire and backup even in lockdown',()=>{
 const {desk,advance,emit,calls}=fixture();
 for(let i=0;i<15;i++)emit('city:convoyHit');
 assert.equal(desk.heat,2);
 for(let i=0;i<24;i++){advance(2);emit('city:convoyHit')}
 assert.equal(desk.heat,5);assert.equal(calls.length,2);
 advance(60);assert.equal(desk.wanted,false)
});
test('plate recognition checks the actual car and respects disabled cameras',()=>{
 const {desk,advance,emit,g}=fixture();
 g.vehicles.mine={id:'car1'};
 emit('city:convoyHit');g.vehicles.mine={id:'car2'};
 advance(30);assert.equal(desk.wanted,false);
 const saved=desk.snapshot();assert.equal(saved.tracked,'car1');
 desk.restore(saved);g.vehicles.mine={id:'car1'};advance(.3);
 assert.equal(desk.wanted,true);
 emit('city:cameraOff');advance(30);assert.equal(desk.wanted,false)
});
test('concealment and neighbourhood support shorten searches',()=>{
 const base=fixture(),supported=fixture(100),talent=fixture(0,true);
 for(const {desk,g,advance,emit} of [base,supported,talent]){
  g.player.hidden=true;emit('alarm:triggered');advance(14);
  assert.equal(desk.snapshot().pressure.rustaveli,1);
  assert.equal(districtAt(g.player.pos),'rustaveli')
 }
 assert.equal(base.desk.wanted,true);assert.equal(supported.desk.wanted,false);
 assert.equal(talent.desk.wanted,false)
});
test('speed camera response is not doubled, and a secured garrison stops reporting',()=>{
 const {desk,g,advance,emit,calls}=fixture();
 emit('city:patrol');emit('city:convoyHit');advance(.3);
 assert.equal(calls.length,0);
 g.mission.id='baths';emit('ai:sighting',{target:[-30,24,5]});emit('outpost:cleared');
 assert.equal(desk.wanted,false)
});

test('civilian wrecks require a working camera or an escort with line of sight',()=>{
 const {desk,g,emit}=fixture();
 g.physics.lineOfSight=()=>false;
 emit('city:trafficWreck');assert.equal(desk.heat,0);
 g.physics.lineOfSight=()=>true;
 emit('city:cameraOff');emit('city:trafficWreck');assert.equal(desk.heat,0);
 g.city.life={traffic:[{i:0,wreck:false,mesh:{position:gate}}]};
 emit('city:trafficWreck');assert.equal(desk.heat,3)
});

test('real AI only places reserves in concealed approaches after Stairs and caps reinforcements',async()=>{
 const {create}=await import('../src/ai/index.js');
 const {g}=fixture();
 g.world.MAP={city:true};g.story={roaming:false};g.difficulty={enemyHealth:1};
 g.actors={spawn:()=>({root:{position:new Vector3(),rotation:{y:0}}})};
 const ai=create(g);
 ai.debug.running=true;ai.debug.paths={snap:v=>v.clone(),cancel(){}};
 assert.equal(ai.respondToReport(gate,0,5),0);
 g.story.roaming=true;
 assert.equal(ai.respondToReport(gate,0,5),0);
 g.physics.lineOfSight=()=>false;
 assert.equal(ai.respondToReport(gate,0,5),2);
 assert.deepEqual(ai.enemies.map(e=>e.type),['rifleman','heavy']);
 assert.ok(ai.enemies.every(e=>e.reinf&&e.state==='search'&&e.pos.distanceTo(gate)>24));
 assert.equal(ai.respondToReport(gate,1,5),0);
 for(const e of ai.enemies)e.alive=false;
 assert.equal(ai.respondToReport(gate,3,5),0)
});

function street(){
 const f=fixture(),{g}=f,alarms=[];
 g.weapons={holstered:false,aiming:false};g.player.mode='walk';
 const pos=gate.clone();pos.z+=12;
 const car={i:0,mesh:{position:pos},dir:new Vector3(0,0,-1)};
 g.city.life={traffic:[car]};
 g.bus.on('city:brandish',e=>alarms.push(e));
 return {...f,car,alarms}
}
test('convoy gives time to holster, then radios and escalates if the gun is aimed',()=>{
 const {g,desk,advance,alarms}=street();
 advance(1.9);assert.equal(desk.wanted,false);
 g.weapons.holstered=true;advance(3);assert.equal(alarms.length,0);
 g.weapons.holstered=false;advance(2.5);
 assert.equal(desk.heat,2);assert.equal(alarms.length,1);
 assert.equal(alarms[0].observer,'boulevard-apc');
 g.weapons.aiming=true;advance(.4);
 assert.equal(alarms.length,2);assert.equal(alarms[1].aimed,true);
 assert.ok(desk.heat>=3)
});
test('walls, distance, rear arc, normal driving and wrecked vehicles prevent detection',()=>{
 const {g,car,advance,alarms}=street();
 g.weapons.aiming=true;
 g.physics.lineOfSight=()=>false;advance(4);g.physics.lineOfSight=()=>true;
 car.mesh.position.z+=60;advance(4);car.mesh.position.z-=60;
 car.dir.z=1;advance(4);car.dir.z=-1;
 g.vehicles.mine={id:'taxi'};advance(4);g.vehicles.mine=null;
 car.wreck=true;advance(4);car.wreck=false;
 car.i=2;advance(4);car.i=1;
 assert.equal(alarms.length,0);
 advance(.4);assert.equal(alarms[0].observer,'boulevard-truck')
});
test('neutral street posts check facing and visibility before reacting to aim',()=>{
 const {g,car,advance,alarms,desk}=street();
 car.wreck=true;
 const e={streetPost:true,id:'post-1',pos:car.mesh.position,alive:true,yaw:Math.PI};
 g.ai.enemies=[e];g.weapons.aiming=true;advance(4);
 e.yaw=0;g.player.hidden=true;advance(4);
 g.player.hidden=false;g.player.binoculars=true;advance(4);
 g.player.binoculars=false;e.pos.y+=15;advance(4);
 assert.equal(alarms.length,0);
 e.pos.y-=15;advance(.4);
 assert.equal(alarms[0].observer,'post-1');assert.equal(desk.heat,3)
});

test('the watch warning is visible only during the challenge and clears on holstering',()=>{
 let panel;
 const ui={append(el){panel=el},classList:{contains:()=>false}};
 globalThis.document={getElementById:id=>id==='ui'?ui:null,createElement:()=>({style:{}})};
 try{
  const {g,advance}=street();
  advance(1.35);
  assert.equal(panel.id,'city-watch');assert.equal(panel.hidden,false);
  assert.match(panel.textContent,/Holster/);
  g.weapons.holstered=true;advance(.4);assert.equal(panel.hidden,true);
  g.weapons.holstered=false;advance(2.65);
  assert.equal(panel.hidden,false);assert.match(panel.textContent,/Search/);
  g.bus.emit('state',{state:'paused'});assert.equal(panel.hidden,true)
 }finally{delete globalThis.document}
});

function pursued(state='occupied'){
 const f=fixture(),{g}=f;
 g.story={roaming:true};
 g.city.territories={status:()=>({state}),liberated:()=>state==='liberated'};
 g.ai.enemies=[{alive:true,sees:1,state:'combat',mem:{known:true,pos:gate}}];
 return f
}
test('occupied free roam confirms a sighting, rotates reserves and loses sight without erasing heat',()=>{
 const {g,advance,emit,calls,desk}=pursued();
 const observer=g.ai.enemies[0];observer.sees=0;
 advance(50);assert.equal(desk.heat,0);
 emit('ai:sighting',{target:gate.toArray()});observer.sees=1;
 advance(2);assert.equal(calls.length,0);
 advance(1);assert.equal(calls.length,1);
 advance(78);assert.deepEqual(calls.map(q=>q[1]),[0,1,2,3]);
 assert.equal(desk.snapshot().dispatch,3);
 observer.sees=0;g.player.hidden=true;
 advance(5);assert.ok(desk.wanted);
 advance(60);assert.equal(desk.wanted,false);assert.equal(calls.length,4)
});
test('district boundary cuts off rotating reserves until a new report, active missions and contested areas stay limited',()=>{
 for(const which of ['border','contested','mission','liberated']){
  const {g,advance,emit,calls}=pursued(which==='border'||which==='mission'?'occupied':which);
  if(which==='mission')g.story.roaming=false;
  emit('ai:sighting',{target:gate.toArray()});
  advance(5);
  if(which==='border')g.player.pos.set(-300,0,-500);
  advance(120);
  assert.equal(calls.length,which==='mission'||which==='contested'?2:1,which)
 }
});
test('reserves rotate into six slots only after hidden deployment is possible and never recycle captives or carried bodies',async()=>{
 const {create}=await import('../src/ai/index.js');
 const {g}=pursued();let disposed=0,retired=0;
 g.world.MAP={city:true};g.difficulty={enemyHealth:1};
 g.actors={spawn:()=>({root:{position:new Vector3(),rotation:{y:0}},dispose(){disposed++}})};
 g.bus.on('city:reserveRetired',()=>retired++);
 const ai=create(g),A=ai.debug;A.running=true;A.paths={snap:v=>v.clone(),cancel(){}};
 g.physics.lineOfSight=()=>false;
 for(let n=0;n<3;n++){
  assert.equal(ai.respondToReport(gate,n,5,true),2);
  for(const e of ai.enemies)if(e.alive){
   e.alive=false;e.state='dead';e.pos.z+=170;A.alive--;
   A.bodies.push({enemy:e,pos:e.pos,carried:false})
  }
 }
 ai.enemies[0].yielded=true;A.bodies[1].carried=true;
 const ids=ai.enemies.map(e=>e.id);
 g.physics.lineOfSight=()=>true;
 assert.equal(ai.respondToReport(gate,3,5,true),0);assert.equal(disposed,0);
 g.physics.lineOfSight=()=>false;
 assert.equal(ai.respondToReport(gate,3,5,true),2);
 assert.equal(A.alive,2);assert.equal(retired,2);assert.equal(disposed,2);assert.equal(A.bodies.length,4);
 assert.equal(ai.enemies[0].yielded,true);assert.equal(A.bodies[1].carried,true);
 assert.deepEqual(ai.enemies.map(e=>e.id).sort(),ids)
});

test('retiring a reserve removes only that body and its pickup prompts',async()=>{
 const {createLoot}=await import('../src/player/loot.js'),{createCarry}=await import('../src/player/carry.js');
 const {g}=fixture();g.THREE={Vector3};let removed=0;
 g.player.addInteractable=()=>()=>removed++;
 const loot=createLoot(g,g.player),carry=createCarry(g,g.player);
 const e={id:'watch-0-0',actor:{rag:{}},type:'rifleman',pos:gate.clone()};
 for(const enemy of [e,{...e,id:'other'}])g.bus.emit('enemy:killed',{enemy});
 assert.equal(loot.items.length,2);assert.equal(carry.items.length,2);
 loot.items[0].off=()=>removed++;
 g.bus.emit('city:reserveRetired',{enemy:e});
 assert.equal(removed,2);
 for(const list of [loot.items,carry.items])assert.deepEqual(list.map(i=>i.enemy.id),['other'])
});

test('Summit sentries need a working alarm even under sustained fire or visible open carry',()=>{
 const {desk,g,emit,advance,calls}=fixture();
 g.weapons={holstered:false,aiming:true};
 g.player.mode='walk';
 const e={id:'mast-ticket',alive:true,mastGuard:true,streetPost:true,state:'combat',sees:1,yaw:0,
  pos:gate.clone().add(new Vector3(0,0,8)),mem:{known:true,pos:gate}};
 g.ai.enemies.push(e);
 for(let i=0;i<5;i++){
  emit('ai:sighting',{enemyId:e.id,target:gate.toArray()});
  emit('shot');advance(1)
 }
 assert.equal(desk.wanted,false);assert.equal(calls.length,0);
 emit('city:fortAlarm',{district:'mast',pos:e.pos});advance(.4);
 assert.equal(desk.wanted,true);assert.equal(calls.length,1);
 assert.deepEqual(calls[0][0],e.pos);
 const street=fixture();
 street.emit('ai:sighting',{enemyId:'patrol',target:gate.toArray()});
 assert.equal(street.desk.wanted,true)
});

import {crossesCloud} from '../src/city/pressure-bleed.js';
test('a screen breaks identification, while a real hit still reports the struck vehicle',()=>{
 const {g,car,desk,advance,alarms,emit}=street(),cloud=gate.clone();
 cloud.z+=6;
 g.city.steam={blocks:(a,b)=>crossesCloud(a,b,cloud,1)};
 g.weapons.aiming=true;
 advance(3);assert.equal(alarms.length,0);assert.equal(desk.heat,0);
 g.vehicles.mine={id:'van'};
 emit('city:convoyHit',{pos:car.mesh.position,id:'boulevard-apc'});
 assert.ok(desk.heat>0);assert.equal(desk.snapshot().tracked,'');
 g.vehicles.mine=null;cloud.x+=9;
 advance(.45);assert.equal(alarms[0].observer,'boulevard-apc')
});

test('only a witness with sight reports a military takeover and records the actual plate',()=>{
 const {g,car,emit,desk}=street();car.id='boulevard-apc';
 const taken={id:'taken-apc'};
 const take=()=>emit('vehicle:seized',{id:taken.id,from:car.id,car:taken});
 take();assert.equal(desk.wanted,false);
 const guard={streetPost:true,alive:true,id:'post-q',pos:car.mesh.position.clone(),yaw:0};
 g.ai.enemies.push(guard);g.physics.lineOfSight=()=>false;
 take();assert.equal(desk.wanted,false);
 g.physics.lineOfSight=()=>true;guard.yaw=Math.PI;
 take();assert.equal(desk.wanted,false);
 guard.yaw=0;emit('vehicle:seized',{id:'scout'});assert.equal(desk.wanted,false);
 guard.yielded=true;
 take();assert.equal(desk.wanted,false);
 guard.yielded=false;take();assert.equal(desk.heat,3);
 assert.equal(desk.snapshot().tracked,'taken-apc')
});
test('a captured escort cannot witness an armed passerby or a wreck, and its truck cannot unload',()=>{
 const {g,car,advance,desk,emit}=street();
 car.captured=true;g.weapons.aiming=true;emit('city:cameraOff');emit('city:trafficWreck');
 advance(2);assert.equal(desk.wanted,false);
 const truck={id:'boulevard-truck',i:1,speed:0,mesh:{position:gate.clone()}};
 g.city.life.traffic.push(truck);g.story={roaming:true};g.city.life.markSent=()=>{};
 let count=0;g.ai.unloadTransport=()=>++count;
 g.weapons.holstered=true;
 emit('city:convoyHit',{id:truck.id});truck.captured=true;advance(2);assert.equal(count,0);
 truck.captured=false;emit('city:convoyHit',{id:truck.id});advance(2);assert.equal(count,1)
});
test('a truck driver watches from the cab, not from behind the front seats',()=>{
 const {g,car,advance,alarms}=street();
 car.i=1;car.mesh.position.copy(gate).z+=1;
 car.crew={cabEye(i,out){
  if(i)return false;
  out.copy(car.mesh.position).add(new Vector3(-.51,2.411,-1.56));return true
 }};
 g.weapons.aiming=true;g.player.pos.x+=2;
 advance(2.5);assert.equal(alarms.length,0);
 g.player.pos.z-=4;advance(.6);
 assert.equal(alarms[0]?.observer,'boulevard-truck')
});
test('an inspector resolving a surrender cannot report his own caller until interrupted, other guards still see',()=>{
 for(const other of [true,false]){
  const {g,car,advance,alarms}=street();
  car.wreck=true;g.ai.debug={t:2};
  const e={streetPost:true,id:'roadblock-boulevard-truck',pos:car.mesh.position,alive:true,yaw:0,challengedUntil:2.08};
  g.ai.enemies=[e];g.weapons.aiming=true;
  if(other)g.ai.enemies.push({...e,id:'post-camera',challengedUntil:0});
  advance(.4);assert.equal(alarms.length,other?1:0);
  if(other)assert.equal(alarms[0].observer,'post-camera');
  else{g.ai.debug.t=2.1;advance(.4);assert.equal(alarms[0].observer,e.id)}
 }
});

test('stealing orders requires a living witness with a clear view of the handoff',()=>{
 const {desk,g}=fixture();
 const e={id:'watch',streetPost:true,alive:true,pos:gate.clone().add(new Vector3(0,0,12)),yaw:Math.PI};
 g.ai.enemies.push(e);
 assert.equal(desk.witnessTheft(gate),'');
 e.yaw=0;g.physics.lineOfSight=()=>false;
 assert.equal(desk.witnessTheft(gate),'');
 g.physics.lineOfSight=()=>true;e.yielded=true;
 assert.equal(desk.witnessTheft(gate),'');
 assert.equal(desk.wanted,false);
 e.yielded=false;
 assert.equal(desk.witnessTheft(gate),'watch');
 assert.equal(desk.wanted,true);
});
test('scouting only reports tagged guards facing the desk and cannot raise heat',()=>{
 const {desk,g}=fixture();
 const guard={id:'watch',streetPost:true,alive:true,pos:gate.clone().add(new Vector3(0,0,10)),yaw:0};
 g.ai.enemies.push(guard);
 assert.equal(desk.taggedWatch(gate),'');
 guard.tagged=true;assert.equal(desk.taggedWatch(gate),'watch');
 guard.yaw=Math.PI;assert.equal(desk.taggedWatch(gate),'');
 guard.yaw=0;g.city.steam={blocks:()=>true};assert.equal(desk.taggedWatch(gate),'');
 assert.equal(desk.wanted,false)
});

test('A visible captured tank prompts an immediate report despite the stowed rifle',()=>{
 const {g,advance,alarms}=street();
 g.weapons.holstered=true;g.weapons.hidden=true;
 g.player.tankSeat=true;g.player.mode='drive';
 g.physics.lineOfSight=()=>false;advance(3);assert.equal(alarms.length,0);
 g.physics.lineOfSight=()=>true;advance(.6);
 assert.equal(alarms.length,1);assert.equal(alarms[0].aimed,true)
});
test('a reserve team leaves only when calm, whole and nobody\'s prisoner, and leaves no body',async()=>{
 const {create}=await import('../src/ai/index.js');
 const {g}=pursued();let gone=0,retired=0;
 g.world.MAP={city:true};g.difficulty={enemyHealth:1};
 g.actors={spawn:()=>({root:{position:new Vector3(),rotation:{y:0}},dispose(){gone++}})};
 g.bus.on('city:reserveRetired',()=>retired++);
 const ai=create(g),A=ai.debug;A.running=true;A.paths={snap:v=>v.clone(),cancel(){}};
 g.physics.lineOfSight=()=>false;
 assert.equal(ai.respondToReport(gate,0,5,true),2);
 const [a,b]=ai.enemies,alive=A.alive;
 assert.equal(ai.withdrawReserve(a),false,'still searching');
 for(const e of [a,b]){e.state='return';e.awareness=0;e.chat=null}
 for(const k of ['tagged','held','yielded','streetPost','script']){a[k]=true;assert.equal(ai.withdrawReserve(a),false,k);a[k]=false}
 a.id='north1';assert.equal(ai.withdrawReserve(a),false,'a man of a mission');a.id='watch-0-0';
 ai.alert='combat';assert.equal(ai.withdrawReserve(a),false);ai.alert='calm';
 assert.equal(ai.withdrawReserve(a),true);assert.deepEqual(ai.enemies,[b]);assert.equal(A.alive,alive-1);assert.equal(A.bodies.length,0);
 assert.deepEqual([gone,retired],[1,1])
});
test('the box that rang is remembered until the next start',async()=>{
 const {create}=await import('../src/ai/index.js');
 const {g}=pursued();g.world.MAP={city:true};g.difficulty={enemyHealth:1};
 const ai=create(g),A=ai.debug;A.bark=()=>{};
 assert.equal(ai.alarmRang,null);
 A.raise({id:'bell',pos:gate.clone()},null);
 assert.equal(ai.alarmRaised,true);assert.equal(ai.alarmRang,'bell');
 A.raise({id:'other',pos:gate.clone()},null);assert.equal(ai.alarmRang,'bell')
});
test('the watch badge goes when the search ends',()=>{
 const root={classList:{contains:()=>false},append(e){this.panel=e}},old=globalThis.document;
 globalThis.document={getElementById:()=>root,createElement:()=>({style:{}})};
 try{
  const {desk,advance,emit}=fixture();
  emit('city:convoyHit');advance(.4);assert.ok(desk.heat>0);assert.equal(root.panel.hidden,false);
  advance(40);assert.equal(desk.heat,0);assert.equal(root.panel.hidden,true)
 }finally{globalThis.document=old}
});
test('the badge does not say Hidden while soldiers are fighting him',()=>{
 const root={classList:{contains:()=>false},append(e){this.panel=e}},old=globalThis.document;
 globalThis.document={getElementById:()=>root,createElement:()=>({style:{}})};
 try{
  const {g,advance,emit}=fixture();
  emit('city:convoyHit');g.player.hidden=true;g.ai.alert='combat';advance(4);
  assert.match(root.panel.textContent,/Break contact$/);
  g.ai.alert='suspicious';advance(.2);assert.match(root.panel.textContent,/Hidden$/)
 }finally{globalThis.document=old}
});

function driving(){
 const f=fixture(),{g}=f;
 g.player.mode='drive';g.player.visibility=0;
 g.vehicles.mine={id:'cab',body:{pos:gate.clone()}};
 const e={id:'post-test',streetPost:true,alive:true,pos:gate.clone().setZ(gate.z+24),yaw:0};
 g.ai.enemies.push(e);
 const victim={...e,id:'casualty',pos:gate.clone()};
 const ram={weapon:'vehicle',enemy:victim,amount:60,point:gate.clone().setY(10.9)};
 return {...f,e,ram,fire:(opts={})=>f.emit('shot',{pos:g.player.eye(),suppressed:true,...opts})}
}

test('a witnessed drive-by enters combat even at night, without inventing a firing solution',async()=>{
 const {create}=await import('../src/ai/index.js');
 for(const visibility of [0,1]){
  const {g,e,desk,fire}=driving();
  g.player.visibility=visibility;
  g.world.MAP={city:true};g.difficulty={enemyHealth:1};
  g.actors={spawn:()=>({root:{position:new Vector3(),rotation:{y:0}}})};
  const ai=create(g);ai.debug.running=true;ai.debug.paths={snap:v=>v.clone(),cancel(){}};
  ai.debug.bark=()=>{};
  Object.assign(g.ai,{enemies:ai.enemies,witnessVehicle:ai.witnessVehicle});
  const witness=ai.placePost({...e,type:'rifleman',patrol:[]});
  assert.ok(!desk.wanted);
  fire();assert.equal(witness.state,'combat');assert.ok(witness.mem.known);
  assert.equal(witness.sees,0);
  assert.deepEqual(witness.mem.pos,gate);
  assert.equal(desk.trackedPlate,'cab');
  for(let i=0;i<10;i++)fire();
  assert.equal(desk.heat,3);
  g.player.pos.x+=5;g.physics.lineOfSight=()=>false;fire();
  assert.deepEqual(witness.mem.pos,gate)
 }
});

test('driving, aiming, unrelated shots, occluded and unwitnessed impacts do not identify the car',()=>{
 const {g,desk,e,ram,fire,advance,emit}=driving();
 g.weapons={holstered:false,aiming:true};advance(2.5);
 fire({by:'enemy'});fire({mounted:'other'});fire({pos:gate.clone().setX(-500)});
 emit('enemy:hit',{...ram,by:'enemy'});emit('enemy:hit',{...ram,amount:0});
 g.physics.lineOfSight=(a,b)=>b!==ram.point;
 emit('enemy:hit',ram);
 g.physics.lineOfSight=()=>true;
 g.city.steam={blocks:()=>true};fire();emit('enemy:hit',ram);g.city.steam=null;
 e.yaw=Math.PI;fire();emit('enemy:hit',ram);
 e.yaw=0;e.asleep=true;fire();e.asleep=false;
 g.ai.enemies=[ram.enemy];emit('enemy:hit',{...ram,killed:true});emit('enemy:killed',ram);
 g.vehicles.mine=null;g.ai.enemies=[e];fire();emit('enemy:hit',ram);
 assert.equal(desk.heat,0);assert.equal(desk.trackedPlate,'')
});

test('a visible ram counts once, including a fatal strike, with no need for a prior sighting',()=>{
 for(const killed of [false,true]){
  const {g,desk,ram,emit}=driving();
  emit('enemy:hit',{...ram,killed});if(killed)emit('enemy:killed',ram);
  assert.equal(desk.heat,3);assert.equal(desk.trackedPlate,'cab');
  desk.restore(null);assert.equal(desk.heat,0);
  emit('enemy:hit',ram);assert.equal(desk.heat,3)
 }
});

test('a crew can identify mounted fire, but an abandoned hull cannot report it',()=>{
 const {g,e,desk,fire}=driving();
 g.ai.enemies=[];
 const truck={i:1,mesh:{position:e.pos},dir:new Vector3(0,0,-1),crew:{empty:true}};
 g.city.life={traffic:[truck]};
 fire({mounted:'cab'});assert.equal(desk.heat,0);
 truck.crew.empty=false;fire({mounted:'cab'});assert.equal(desk.trackedPlate,'cab');
 desk.restore(null);g.vehicles.mine=null;g.player.tankSeat=true;
 fire({pos:gate.clone().setZ(gate.z+6)});assert.equal(desk.heat,3);assert.equal(desk.trackedPlate,'')
});

test('bystander contact needs speed, a matching driven hull and an actual witness',()=>{
 const {g,desk,emit,ram,e}=driving();
 const car=g.vehicles.mine,point=ram.point;
 const impact=d=>emit('city:pedestrianImpact',{car,point,...d});
 car.body.speed=5;impact();
 car.body.speed=12;impact({car:{...car}});impact({by:'enemy'});
 g.player.mode='walk';impact();g.player.mode='drive';
 g.physics.lineOfSight=(a,b)=>b!==point;
 impact();g.physics.lineOfSight=()=>true;
 e.yaw=Math.PI;impact();e.yaw=0;
 emit('vehicle:horn',{car});
 assert.equal(desk.heat,0);
 impact();assert.equal(desk.heat,3);assert.equal(desk.trackedPlate,'cab')
});

test('a local witness engages without bypassing the compound alarm or swallowing ordinary sightings',async()=>{
 const {create}=await import('../src/ai/index.js');
 for(const kind of ['garrison','fort','hotel','mast']){
  const {g,e,desk,fire,advance,emit}=driving();
  g.world.MAP={city:true};g.difficulty={enemyHealth:1};
  g.actors={spawn:()=>({root:{position:new Vector3(),rotation:{y:0}}})};
  const ai=create(g);ai.debug.running=true;ai.debug.paths={snap:v=>v.clone(),cancel(){}};
  ai.debug.bark=()=>{};
  Object.assign(g.ai,{enemies:ai.enemies,witnessVehicle:ai.witnessVehicle});
  const guard=ai.placePost({...e,id:kind+'-1',type:'rifleman',patrol:[]});
  if(kind==='garrison')guard.streetPost=false;else guard[kind+'Guard']=true;
  const calls=[];g.bus.on('ai:sighting',s=>calls.push(s));
  g.physics.lineOfSight=()=>false;fire();assert.equal(calls.length,0);
  g.physics.lineOfSight=()=>true;fire();fire();
  assert.equal(guard.state,'combat');assert.equal(calls.length,1);
  assert.equal(calls[0].enemyId,guard.id);assert.equal(calls[0].source,'vehicle-local');
  guard.sees=1;advance(3);assert.equal(desk.heat,0);assert.equal(desk.trackedPlate,'');
  if(kind==='garrison'||kind==='hotel'){
   emit('ai:sighting',{enemyId:guard.id,source:'sight',target:gate.toArray()});
  }else emit('city:fortAlarm');
  assert.ok(desk.heat>0)
 }
});

test('an unmanned APC hatch loses its wide arc, and an absent driver cannot substitute',()=>{
 const {g,e,desk,fire,emit}=driving();g.ai.enemies=[];
 const a={id:'carrier',i:0,mesh:{position:e.pos},dir:new Vector3(1,0,0),gunnerOut:true,
  crew:{cabEye:(i,out)=>i===0&&out.copy(e.pos).setY(11.6)}};
 g.city.life={traffic:[a]};
 fire();assert.equal(desk.heat,0);
 a.dir.set(0,0,-1);a.driverOut=true;fire();assert.equal(desk.heat,0);
 emit('city:convoyHit',{id:'carrier',pos:e.pos});assert.equal(desk.heat,0);
 a.driverOut=false;e.pos.z+=10;fire();assert.equal(desk.heat,0);
 e.pos.z-=10;fire();assert.equal(desk.trackedPlate,'cab');
 desk.restore(null);a.dir.set(1,0,0);emit('city:cameraOff');
 emit('city:trafficWreck');assert.equal(desk.heat,0);
 emit('city:convoyHit',{id:'carrier',pos:e.pos});assert.equal(desk.trackedPlate,'');
 desk.restore(null);a.gunnerOut=false;fire();assert.equal(desk.trackedPlate,'cab')
});

test('a base or prison alarm brings one patrol from the street, after the time of a call',()=>{
 const street=gate.clone().setZ(gate.z+20),keep=()=>false;
 const make=(over={})=>{const f=fixture();f.g.story={roaming:true};f.g.city.territories={status:()=>({state:over.free?'liberated':'occupied'}),liberated:()=>!!over.free};
  f.g.city.resistance={jammed:()=>!!over.jammed};f.g.city.forts={offline:()=>!!over.radio};
  f.outside=[];f.g.ai.respondToReport=(at,i,n,p,o)=>{if(!o)return 0;f.outside.push(at.clone());return 2};return f};
 const f=make();f.emit('city:fortAlarm',{street,keep});f.advance(7);assert.equal(f.outside.length,0);f.advance(2);
 assert.equal(f.outside.length,1);assert.deepEqual(f.outside[0],street);f.advance(40);assert.equal(f.outside.length,1);
 const late=make({radio:true});late.emit('city:fortAlarm',{street,keep});late.advance(16);assert.equal(late.outside.length,0);late.advance(3);assert.equal(late.outside.length,1);
 for(const o of [{jammed:true},{free:true}]){const q=make(o);q.emit('city:fortAlarm',{street,keep});q.advance(40);assert.equal(q.outside.length,0,JSON.stringify(o))}
 const fort=make();fort.emit('city:fortAlarm');fort.advance(40);assert.equal(fort.outside.length,0,'forts keep their own rules')
});
test('the patrol from outside is placed in the street even while the garrison searches, and stays out of the yard',async()=>{
 const {create}=await import('../src/ai/index.js'),{g}=fixture();
 g.world.MAP={city:true};g.story={roaming:true};g.difficulty={enemyHealth:1};g.physics.lineOfSight=()=>false;
 g.actors={spawn:()=>({root:{position:new Vector3(),rotation:{y:0}}})};
 const ai=create(g);ai.debug.running=true;ai.debug.paths={snap:v=>v.clone(),cancel(){}};
 const own={id:'base-x',type:'rifleman',alive:true,state:'search',pos:gate.clone(),health:90};ai.enemies.push(own);
 assert.equal(ai.respondToReport(gate,0,3),0);
 const keep=(x,z)=>z<gate.z;assert.equal(ai.respondToReport(gate,0,3,false,{keep}),2);
 const pair=ai.enemies.filter(e=>e!==own);assert.equal(pair.length,2);assert.equal(own.state,'search');
 for(const e of pair){assert.ok(!keep(e.pos.x,e.pos.z));assert.ok(e.cordon.at.equals(gate)&&e.cordon.keep===keep)}
});
