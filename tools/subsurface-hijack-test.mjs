import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {Bus} from '../src/core/bus.js';
import {Physics} from '../src/core/physics.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {createInteract} from '../src/player/interact.js';
import {ledger} from '../src/city/progression.js';
import {buildRelay} from '../src/city/subsurface-relay.js';
import {buildClinic} from '../src/city/subsurface-clinic.js';
import {installRelay} from '../src/city/relay.js';
import {installClinic} from '../src/city/clinic.js';
import {installWar} from '../src/city/war.js';
import {PLACES} from '../src/city/war-plan.js';
import {installForts} from '../src/city/forts.js';
import {baseDefense} from '../src/city/base-defense.js';
import {baseDetail} from '../src/city/base-guards.js';
import {bathsBase} from '../src/city/base-sites.js';
import {switchboard} from '../src/city/grid.js';
import {postDistrict} from '../src/city/territories.js';
import {berth,rerouteTo,updateReroute} from '../src/city/army-traffic.js';
import {installSubsurfaceHijack,BLACKOUT_DURATION,BLACKOUT_COOLDOWN,REROUTE_WINDOW,REROUTE_COOLDOWN} from '../src/city/subsurface-hijack.js';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {layout} from '../src/city/survey.js';
import {fortSites} from '../src/city/fort-sites.js';
import {armySites} from '../src/city/army-sites.js';
import {BUSY} from '../src/city/parked-cars.js';
import {installLife} from '../src/city/life.js';
import {boulevardCircuit} from '../src/city/survey-life.js';

function buildSites(){
 const c=new Colliders();
 const relay=buildRelay(new Batch(),c);
 const {clinic,mouth:clinicMouth}=buildClinic(new Batch(),c,{ground:()=>36},{run(){},apron:()=>34.2,gate:()=>({}),legs:[]});
 const physics=new Physics();
 physics.build(c.build());
 const mouths=[
  {id:'relay-rustaveli',district:'rustaveli',pos:new THREE.Vector3(-909,21,-822)},
  clinicMouth
 ];
 return {relay,clinic,mouths,physics}
}
const S=buildSites();

function makeLoop(cx,cz,r=30,n=40){
 const pts=[];
 for(let i=0;i<n;i++){
  const a=i/n*Math.PI*2;
  const v=new THREE.Vector3(cx+Math.cos(a)*r,20,cz+Math.sin(a)*r);
  v.v=10.5;
  pts.push(v)
 }
 const step=Math.hypot(pts[1].x-pts[0].x,pts[1].z-pts[0].z);
 return {pts,step,length:step*n}
}

function makeVehicle(id,road,s=0,opts={}){
 const i=Math.floor(s/road.step)%road.pts.length;
 const p=road.pts[i],q=road.pts[(i+1)%road.pts.length];
 const dir=q.clone().sub(p).normalize();
 return {
  id,road,s,shift:0,speed:10,health:100,max:100,
  away:false,wreck:false,captured:false,driverOut:false,prisoners:0,
  held:false,berth:null,fire:0,dir,
  mesh:{position:p.clone(),visible:true},
  ...opts
 }
}

function setup({saved,withSites=false,traffic=[]}={}){
 const bus=new Bus(),toasts=[],sounds=[],saves=[];
 const uptown={survey:true,subsurface:{relay:S.relay,clinic:S.clinic,mouths:S.mouths},war:PLACES};
 const city={
  progression:ledger(),
  life:{traffic,alerted:false},
  occupation:{wanted:false},
  chapters:{running:false,inside:false},
  requestSave:()=>saves.push(1)
 };
 const p={
  pos:S.relay.at(0,0),grounded:true,mode:'walk',alive:true,yaw:0,pitch:0,
  medkits:1,maxMedkits:3,carrying:false,eye:()=>p.pos.clone().setY(p.pos.y+1.6)
 };
 let down=false;
 const g={
  THREE,bus,physics:S.physics,world:{uptown,markers:{}},
  mission:{id:'stairs'},story:{roaming:true},player:p,
  input:{pressed:()=>false,down:()=>down},
  city,state:'playing',settings:{},
  ai:{enemies:[],alert:'calm',debug:{t:1,search:{center:S.relay.at(0,0),done:[]},paths:{cancel(){}},enter(){},bark(){}},placePost:()=>null},
  audio:{play:k=>sounds.push(k),playAt:k=>sounds.push(k)},
  ui:{toast:(t,m)=>toasts.push({t,m}),subtitle(){}}
 };
 city.war=installWar(g);
 const interact=createInteract(g,p,{},{});
 if(withSites){
  city.relay=installRelay(g);
  city.clinic=installClinic(g);
 }
 const hijack=city.subsurfaceHijack=installSubsurfaceHijack(g);
 if(saved)hijack.restore(saved);
 interact.reset();
 bus.emit('reset');

 const stands={
  relayBreaker:[S.relay.at(11,10.6),S.relay.breaker],
  relayBoard:[S.relay.at(1.55,0),S.relay.board],
  clinicPhone:[S.clinic.at(-16.6,0),S.clinic.phone],
  clinicLedger:[S.clinic.at(4.5,-10.95),S.clinic.ledger]
 };
 function aim(key){
  const [q,target]=stands[key];
  p.pos.copy(q);
  p.yaw=Math.atan2(q.x-target.x,q.z-target.z);
  interact.update(.13);
  return interact.current
 }
 function hold(key,duration){
  const cur=aim(key);
  assert.ok(cur,'expected interactable at '+key);
  assert.ok(!cur.deny,'unexpected deny: '+cur.deny);
  down=true;interact.update(duration??cur.hold+.02);down=false;interact.update(.12);
  return cur
 }
 return {g,city,bus,p,interact,hijack,toasts,sounds,saves,aim,hold}
}

test('District trunk blackout: 1.6 s hold, 90 s duration, 120 s cooldown after expiry, both sites',()=>{
 const {g,hijack,toasts,sounds,saves,aim,hold}=setup();

 // Partial hold does not trigger blackout
 const bCur=aim('relayBreaker');
 assert.equal(bCur.id,'hijack-relay6-blackout');
 assert.equal(bCur.hold,1.6);
 hold('relayBreaker',1.4);
 assert.equal(hijack.blackoutActive('rustaveli'),false);
 assert.equal(hijack.blackoutActive('liberty'),false);

 // Full hold activates Relay No. 6 trunk blackout for rustaveli & liberty
 hold('relayBreaker');
 assert.equal(hijack.blackoutActive('rustaveli'),true);
 assert.equal(hijack.blackoutActive('liberty'),true);
 assert.equal(hijack.blackoutActive('vera'),false);
 assert.equal(hijack.blackoutActive('mast'),false);
 assert.equal(hijack.state.blackout.left,BLACKOUT_DURATION);
 assert.equal(hijack.state.blackout.cooldown,0);
 assert.deepEqual(hijack.state.blackout.districts,['rustaveli','liberty']);
 assert.ok(sounds.includes('pickup'));
 assert.ok(toasts.some(x=>/blackout/i.test(x.t)));
 assert.equal(saves.length,1);

 // Active blackout denies re-triggering at both consoles
 assert.match(aim('relayBreaker').deny,/active/i);
 assert.match(aim('clinicPhone').deny,/active/i);

 // Still active at 89 s, expires at 90 s and starts 120 s cooldown
 hijack.update(89);
 assert.equal(hijack.blackoutActive('rustaveli'),true);
 assert.equal(hijack.state.blackout.left,1);
 hijack.update(1);
 assert.equal(hijack.blackoutActive('rustaveli'),false);
 assert.equal(hijack.blackoutActive('liberty'),false);
 assert.deepEqual(hijack.state.blackout.districts,[]);
 assert.equal(hijack.state.blackout.left,0);
 assert.equal(hijack.state.blackout.cooldown,BLACKOUT_COOLDOWN);

 // Enforces 120 s cooldown at both consoles
 assert.match(aim('relayBreaker').deny,/resetting/i);
 assert.match(aim('clinicPhone').deny,/resetting/i);
 assert.equal(hijack.triggerBlackout('clinic'),false);

 hijack.update(119);
 assert.equal(hijack.state.blackout.cooldown,1);
 assert.equal(hijack.triggerBlackout('clinic'),false);

 hijack.update(1);
 assert.equal(hijack.state.blackout.cooldown,0);

 // West Clinic console activates blackout for vera & rustaveli
 const cCur=aim('clinicPhone');
 assert.equal(cCur.id,'hijack-clinic-blackout');
 assert.equal(cCur.deny,null);
 hold('clinicPhone');
 assert.equal(hijack.blackoutActive('vera'),true);
 assert.equal(hijack.blackoutActive('rustaveli'),true);
 assert.equal(hijack.blackoutActive('liberty'),false);

 // Roam / chapter / on-foot gates
 g.city.chapters.running=true;
 assert.equal(aim('clinicPhone'),null);
 g.city.chapters.running=false;
 g.story.roaming=false;
 assert.equal(aim('clinicPhone'),null);
 g.story.roaming=true;
 g.mission.id='baths';
 assert.equal(aim('clinicPhone'),null);
 g.mission.id='stairs';
 g.player.mode='drive';
 assert.equal(aim('clinicPhone'),null);
});

test('Blackout hooks: base-defense tripod MG + powerOff, fort alarms, war towers, and grid street lamps',()=>{
 const {g,city,hijack}=setup();

 // 1. War tower suppression
 assert.equal(city.war.works('tower','rustaveli'),true);
 assert.equal(city.war.works('tower','liberty'),true);
 assert.equal(city.war.works('tower','vera'),true);
 assert.equal(city.war.works('supply','rustaveli'),true);

 // 2. Base defense in rustaveli (affected) and vera (unaffected)
 const makeBase=(id,district)=>{
  const s=bathsBase();
  s.id=id;s.district=district;
  const m=baseDetail(s).find(q=>q.mount);
  s.gunner=m.id;
  s.powerOff=v=>{s.dark=v};
  const e={...m,alive:true,baseMount:true,eye:s.at(-27,33,1.65),state:'combat',sees:1,tagged:true};
  return {s,e}
 };
 const rBase=makeBase('rustaveli','rustaveli'),vBase=makeBase('vera','vera');
 const bp={mode:'walk',alive:true,pos:rBase.s.at(0,48),grounded:true,eye:()=>bp.pos.clone().setY(rBase.s.y+1.65),
  addInteractable(i){baseActions.set(i.id,i);return ()=>baseActions.delete(i.id)}};
 const baseActions=new Map(),shots=[];
 const bg={scene:new THREE.Scene(),player:bp,city:{subsurfaceHijack:hijack,requestSave(){}},bus:new Bus(),
  ai:{enemies:[rBase.e,vBase.e]},ui:{toast(){}},
  weapons:{enemyFire:(a,b,o)=>shots.push(o)},physics:{lineOfSight:()=>true}};
 const placed=new Map([[rBase.e.id,rBase.e],[vBase.e.id,vBase.e]]);
 const defense=baseDefense(bg,[rBase.s,vBase.s],{placed,alerted:()=>true},()=>false,()=>false);
 const stepDefense=(n=1)=>{for(let i=0;i<n;i++)defense.update(1/60,true)};

 // Before blackout: rustaveli tripod fires normally
 const rShots=()=>shots.filter(q=>q.enemy===rBase.e).length;
 const vShots=()=>shots.filter(q=>q.enemy===vBase.e).length;
 stepDefense(80);
 assert.ok(rShots()>0,'tripod should fire before blackout');
 assert.equal(defense.muted(rBase.s),false);
 assert.ok(!rBase.s.dark);

 // 3. Forts alarm in rustaveli
 const fortReports=[];
 const fBus=new Bus();
 fBus.on('city:fortAlarm',e=>fortReports.push(e));
 const fortGuard={id:'fort-radio-0',alive:true,held:false,yielded:false,asleep:false,sees:1,health:100,maxHealth:100,pos:new THREE.Vector3(0,0,0),actor:{}};
 const fLayout=[{id:'radio',district:'rustaveli',x:0,z:0,yaw:0,
  flag:new THREE.Vector3(0,0,0),alarm:new THREE.Vector3(1,0,0),console:new THREE.Vector3(2,0,0),
  guards:[new THREE.Vector3(0,0,0)],at:(x,z)=>new THREE.Vector3(x,0,z),inside:()=>true,
  mute(){},sabotage(){},liberate(){}}];
 const fGame={world:{uptown:{forts:fLayout}},player:{pos:new THREE.Vector3(0,0,0),mode:'walk',grounded:true,addInteractable(){},makeNoise(){},eye:()=>new THREE.Vector3(0,1.6,0)},
  ai:{enemies:[fortGuard],alert:'calm',challengePost(){},placePost:()=>fortGuard,withdrawPost(){}},
  bus:fBus,mission:{id:'stairs'},story:{roaming:true},
  city:{subsurfaceHijack:hijack,progression:ledger(),requestSave(){}},
  ui:{toast(){}},physics:{lineOfSight:()=>true}};
 const forts=installForts(fGame);

 // 4. Grid street lamps (square=liberty, camera=rustaveli, park=vera)
 const lLib={},lRus={},lVer={};
 const gRows=[
  {id:'square',x:0,z:0,group:[lLib],until:0,ready:0},
  {id:'camera',x:300,z:0,group:[lRus],until:0,ready:0},
  {id:'park',x:600,z:0,group:[lVer],until:0,ready:0}
 ];
 const sw=switchboard(gRows,r=>hijack.blackoutActive(postDistrict(r.id)));
 sw.refresh(10);
 assert.ok(!lLib.off&&!lRus.off&&!lVer.off);

 // --- TRIGGER RELAY BLACKOUT (rustaveli + liberty) ---
 assert.equal(hijack.triggerBlackout('relay6'),true);

 // War towers suppressed in affected districts only
 assert.equal(city.war.works('tower','rustaveli'),false);
 assert.equal(city.war.works('tower','liberty'),false);
 assert.equal(city.war.works('tower','vera'),true);
 assert.equal(city.war.works('supply','rustaveli'),true);

 // Base defense muted & powerOff engaged in rustaveli, unaffected in vera
 const beforeR=rShots(),beforeV=vShots();
 stepDefense(90);
 assert.equal(rShots(),beforeR,'rustaveli tripod must not fire during blackout');
 assert.ok(vShots()>beforeV,'unaffected vera tripod must keep firing during rustaveli/liberty blackout');
 assert.equal(defense.muted(rBase.s),true);
 assert.equal(rBase.s.dark,true);
 assert.equal(defense.muted(vBase.s),false);
 assert.ok(!vBase.s.dark);

 // Fort alarm suppressed during blackout
 fBus.emit('ai:sighting',{enemyId:'fort-radio-0'});
 forts.update(4);
 assert.equal(fortReports.length,0,'fort alarm must be suppressed during blackout');

 // Street grid dims affected districts only, without polluting snapshot
 sw.refresh(10);
 assert.ok(lLib.off&&lRus.off&&!lVer.off);
 assert.equal(sw.darkAt({x:0,z:0},10),true);
 assert.equal(sw.darkAt({x:300,z:0},10),true);
 assert.equal(sw.darkAt({x:600,z:0},10),false);
 assert.ok(sw.snapshot().every(r=>r.until===0&&r.ready===0));

 // --- EXPIRE BLACKOUT (90 s) ---
 hijack.update(BLACKOUT_DURATION);
 assert.equal(city.war.works('tower','rustaveli'),true);
 assert.equal(city.war.works('tower','liberty'),true);

 // Base defense restores power and resumes firing
 stepDefense(85);
 assert.equal(defense.muted(rBase.s),false);
 assert.equal(rBase.s.dark,false);
 assert.ok(rShots()>beforeR,'tripod should resume firing after blackout expires');

 // Fort alarm works again after blackout
 fBus.emit('ai:sighting',{enemyId:'fort-radio-0'});
 forts.update(4);
 assert.equal(fortReports.length,1);

 // Grid lamps restore cleanly
 sw.refresh(10);
 assert.ok(!lLib.off&&!lRus.off&&!lVer.off);

 // Permanent player cut stays off after a subsequent blackout expires
 bp.pos.copy(rBase.s.at(-13,46.4));
 const lever=baseActions.get('base-power-rustaveli');
 assert.ok(lever&&lever.enabled());
 lever.onUse();
 stepDefense(2);
 assert.equal(rBase.s.dark,true);
 assert.equal(defense.muted(rBase.s),true);
 hijack.update(BLACKOUT_COOLDOWN);
 assert.equal(hijack.triggerBlackout('relay6'),true);
 stepDefense(2);
 hijack.update(BLACKOUT_DURATION);
 stepDefense(2);
 assert.equal(rBase.s.dark,true,'permanent player cut must remain off after blackout expiry');
 assert.equal(defense.muted(rBase.s),true);
});

test('Convoy signal reroute: decode/ledger gates, coexistence with relay/clinic, berth hook, target countdown, cancellation & cooldown',()=>{
 const rusLoop=makeLoop(-909,-822,12,48);
 const veraLoop=makeLoop(-1689,-1776,12,48);
 const farLoop=makeLoop(500,500,20,32);
 const civ=makeVehicle('town-a',rusLoop,0,{i:3,army:undefined});
 const wrecked=makeVehicle('patrol-wreck',rusLoop,5,{i:4,army:'truck',wreck:true});
 const captured=makeVehicle('patrol-cap',rusLoop,5,{i:5,army:'truck',captured:true});
 const distant=makeVehicle('patrol-far',farLoop,0,{i:6,army:'truck'});
 const rusTruck=makeVehicle('patrol-supply-0',rusLoop,0,{i:7,army:'truck'});
 const veraApc=makeVehicle('patrol-vera-0',veraLoop,0,{i:8,army:'apc'});

 const traffic=[civ,wrecked,captured,distant,rusTruck,veraApc];
 const {g,city,hijack,aim,hold}=setup({traffic});

 // Denied before Relay decode and Clinic ledger photo
 const rDenied=aim('relayBoard');
 assert.equal(rDenied.id,'hijack-relay6-reroute');
 assert.equal(rDenied.deny,'Decode the switchboard first');
 assert.equal(hijack.triggerReroute('relay6'),false);

 const cDenied=aim('clinicLedger');
 assert.equal(cDenied.id,'hijack-clinic-reroute');
 assert.equal(cDenied.deny,'Photograph the ledger first');
 assert.equal(hijack.triggerReroute('clinic'),false);

 // Unlock Relay No. 6 decode receipt
 city.progression.award('relay6:decoded',{xp:150});
 const rReady=aim('relayBoard');
 assert.equal(rReady.deny,null);
 assert.equal(rReady.hold,1.5);

 // Hold E (1.5 s) -> pulls nearest eligible military vehicle on Rustaveli avenue (rusTruck)
 hold('relayBoard');
 assert.ok(rusTruck.berth?.reroute,'expected rusTruck to receive reroute berth');
 assert.equal(civ.berth,null);
 assert.equal(wrecked.berth,null);
 assert.equal(captured.berth,null);
 assert.equal(distant.berth,null);
 assert.equal(hijack.state.reroute.active,true);
 assert.equal(hijack.state.reroute.vehicleId,'patrol-supply-0');

 // Compass target while incoming
 let t=hijack.target();
 assert.ok(t);
 assert.match(t.label,/Rerouted truck.*tunnel mouth 45 s/);
 assert.equal(t.x,rusTruck.mesh.position.x);
 assert.equal(t.z,rusTruck.mesh.position.z);

 // Simulate driving to berth using real army-traffic berth()
 for(let step=0;step<400&&!rusTruck.held;step++){
  const shift=berth(rusTruck,traffic);
  const limit=Math.min(10.5,rusTruck.berth?.limit??10.5);
  rusTruck.speed=limit;
  rusTruck.shift=shift;
  rusTruck.s=(rusTruck.s+rusTruck.speed*.1)%rusLoop.length;
  const idx=Math.floor(rusTruck.s/rusLoop.step)%rusLoop.pts.length;
  rusTruck.mesh.position.copy(rusLoop.pts[idx]);
 }
 assert.equal(rusTruck.held,true,'vehicle should kerb-berth at tunnel mouth');
 assert.equal(rusTruck.berth.limit,0);
 assert.ok(rusTruck.shift<-2,'vehicle should pull over toward kerb');

 // Berthed countdown updates compass target
 hijack.update(7);
 t=hijack.target();
 assert.equal(t.label,'Rerouted truck · tunnel mouth 38 s');
 assert.match(aim('relayBoard').deny,/active/i);

 // Expire remaining 38 s -> vehicle released, target clears, 180 s cooldown starts
 hijack.update(38);
 assert.equal(hijack.target(),null);
 assert.equal(rusTruck.berth.go,true);
 assert.equal(rusTruck.berth.reroute,undefined);
 assert.equal(hijack.state.reroute.active,false);
 assert.equal(hijack.state.reroute.cooldown,REROUTE_COOLDOWN);
 assert.match(aim('relayBoard').deny,/resetting/i);

 // Cooldown blocks both consoles until 180 s elapses
 city.progression.award('clinic:ledger',{xp:150});
 assert.match(aim('clinicLedger').deny,/resetting/i);
 hijack.update(179);
 assert.equal(hijack.triggerReroute('clinic'),false);
 hijack.update(1);
 assert.equal(hijack.state.reroute.cooldown,0);

 // Clinic reroute pulls veraApc -> test wreck/damage cancellation
 hold('clinicLedger');
 assert.ok(veraApc.berth?.reroute);
 assert.match(hijack.target().label,/Rerouted carrier/);
 veraApc.health=60; // damaged!
 hijack.update(.1);
 assert.equal(hijack.target(),null,'damage must cancel reroute');
 assert.equal(veraApc.berth.go,true);
 assert.equal(hijack.state.reroute.cooldown,REROUTE_COOLDOWN);

 // Test alert cancellation
 veraApc.berth=null;veraApc.held=false;veraApc.health=100;
 hijack.update(REROUTE_COOLDOWN);
 assert.equal(hijack.triggerReroute('clinic'),true);
 assert.ok(hijack.target());
 g.city.occupation.wanted=true;
 hijack.update(.1);
 assert.equal(hijack.target(),null,'alert/wanted must cancel reroute');
 assert.equal(veraApc.berth.go,true);
 g.city.occupation.wanted=false;

 // Test capture cancellation
 veraApc.berth=null;veraApc.held=false;
 hijack.update(REROUTE_COOLDOWN);
 assert.equal(hijack.triggerReroute('clinic'),true);
 veraApc.captured=true;
 hijack.update(.1);
 assert.equal(hijack.target(),null,'capture must cancel reroute');
});

test('Coexistence with live relay.js and clinic.js interactables',()=>{
 const rusLoop=makeLoop(-909,-822,12,48);
 const truck=makeVehicle('patrol-supply-0',rusLoop,0,{i:7,army:'truck'});
 const {city,aim,hold}=setup({withSites:true,traffic:[truck]});

 // Before relay6 breaker is cut, relay6-breaker takes priority
 assert.equal(aim('relayBreaker').id,'relay6-breaker');
 hold('relayBreaker');
 // Immediately after cutting outgoing line, hijack blackout takes over
 assert.equal(aim('relayBreaker').id,'hijack-relay6-blackout');

 // Before clinic ledger is photographed, clinic-ledger takes priority
 assert.equal(aim('clinicLedger').id,'clinic-ledger');
 hold('clinicLedger');
 // Immediately after photographing ledger, hijack reroute takes over (and is already unlocked!)
 const cur=aim('clinicLedger');
 assert.equal(cur.id,'hijack-clinic-reroute');
 assert.equal(cur.deny,null);
 assert.equal(city.progression.claimed('clinic:ledger'),true);
});

test('berth() handles rerouted approach from more than half a loop behind without latching early',()=>{
 const loop=makeLoop(-909,-822,15,60);
 const v=makeVehicle('patrol-wrap',loop,0,{i:7,army:'truck'});
 // Place vehicle 10 m past the berth point so d = -10 (< -2) initially
 const res=rerouteTo([v],-909,-822,45);
 assert.equal(res,v);
 v.s=(v.berth.s+10)%loop.length;
 const shift=berth(v,[v]);
 assert.equal(shift,0,'must not pull over early when still looping around');
 assert.equal(v.held,false,'must not latch held when behind berth by > 2 m');
 assert.equal(v.berth.limit,Infinity);
 // Standalone updateReroute expires after 45 s berthed
 v.held=true;
 assert.equal(updateReroute(v,20,false),'active');
 assert.equal(v.berth.reroute.left,25);
 assert.equal(updateReroute(v,25,false),'expired');
 assert.equal(v.berth.go,true);
});

test('Persistence (snapshot/restore), Compact archive, Replay isolation, and reset re-binding',()=>{
 const rusLoop=makeLoop(-909,-822,12,48);
 const truck=makeVehicle('patrol-supply-0',rusLoop,0,{i:7,army:'truck'});
 const {city,bus,hijack,aim}=setup({traffic:[truck]});

 // Activate blackout, tick 20 s, also put reroute on cooldown
 assert.equal(hijack.triggerBlackout('relay6'),true);
 hijack.update(20);
 city.progression.award('relay6:decoded',{xp:150});
 assert.equal(hijack.triggerReroute('relay6'),true);
 truck.wreck=true;
 hijack.update(.1);
 hijack.update(30); // blackout left = 39.9, reroute cooldown = 150

 const saved=JSON.parse(JSON.stringify(hijack.snapshot()));
 assert.ok(Math.abs(saved.blackout.left-39.9)<.05);
 assert.deepEqual(saved.blackout.districts,['rustaveli','liberty']);
 assert.ok(Math.abs(saved.reroute.cooldown-150)<.05);

 // Restore into fresh instance + emit reset (campaign load order: restore then reset)
 const b=setup({saved});
 assert.equal(b.hijack.blackoutActive('rustaveli'),true);
 assert.equal(b.hijack.blackoutActive('liberty'),true);
 assert.ok(Math.abs(b.hijack.state.blackout.left-39.9)<.05);
 assert.ok(Math.abs(b.hijack.state.reroute.cooldown-150)<.05);
 // Re-binding on reset preserves restored timers and does not duplicate interactables
 const beforeCount=b.interact.extra.length;
 b.bus.emit('reset');
 assert.equal(b.interact.extra.length,beforeCount);
 assert.equal(b.hijack.blackoutActive('rustaveli'),true);
 assert.match(b.aim('relayBreaker').deny,/active/i);

 // Corrupt / out-of-range restore values are safely clamped
 b.hijack.restore({blackout:{districts:['mars','rustaveli'],left:999,cooldown:999},reroute:{cooldown:-5}});
 assert.deepEqual(b.hijack.state.blackout.districts,['rustaveli']);
 assert.equal(b.hijack.state.blackout.left,BLACKOUT_DURATION);
 assert.equal(b.hijack.state.blackout.cooldown,0);
 assert.equal(b.hijack.state.reroute.cooldown,0);

 // Compact isolation: zero interactables, archives state cleanly
 const compactAdded=[];
 const compact=installSubsurfaceHijack({
  world:{uptown:{survey:false}},city:{},bus:new Bus(),
  player:{addInteractable:x=>compactAdded.push(x)}
 });
 compact.restore(saved);
 assert.equal(compactAdded.length,0);
 assert.equal(compact.blackoutActive('rustaveli'),false);
 assert.equal(compact.target(),null);
 assert.deepEqual(compact.snapshot(),saved);

 // Replay isolation: zero interactables even on Full-scale survey map, archives state cleanly
 const replayAdded=[];
 const replay=installSubsurfaceHijack({
  replayId:'winter',
  world:{uptown:{survey:true,subsurface:{relay:S.relay,clinic:S.clinic,mouths:S.mouths}}},
  city:{},bus:new Bus(),
  player:{addInteractable:x=>replayAdded.push(x)}
 });
 replay.restore(saved);
 assert.equal(replayAdded.length,0);
 assert.equal(replay.blackoutActive('rustaveli'),false);
 assert.equal(replay.target(),null);
 assert.deepEqual(replay.snapshot(),saved);
});

test('campaign.js wires subsurfaceHijack.target() below pins and escorts, and systems.js registers subsurfaceHijack',()=>{
 const campaignSrc=readFileSync(new URL('../src/city/campaign.js',import.meta.url),'utf8');
 const systemsSrc=readFileSync(new URL('../src/city/systems.js',import.meta.url),'utf8');
 const pinIdx=campaignSrc.indexOf('if(g.city.pin)');
 const escortIdx=campaignSrc.indexOf('if(escort?.active');
 const rideIdx=campaignSrc.indexOf('if(ride?.active');
 const hijackIdx=campaignSrc.indexOf('g.city.subsurfaceHijack?.target?.()');
 assert.ok(pinIdx>0&&escortIdx>0&&rideIdx>0&&hijackIdx>0);
 assert.ok(hijackIdx>escortIdx,'must not override extraction escort');
 assert.ok(hijackIdx>rideIdx,'must not override fatherRide escort');
 assert.ok(hijackIdx>pinIdx,'must not override player map pin');
 assert.match(systemsSrc,/\['subsurfaceHijack',installSubsurfaceHijack\]/);
 assert.ok(systemsSrc.indexOf("['relay',installRelay]")<systemsSrc.indexOf("['subsurfaceHijack',installSubsurfaceHijack]"));
 assert.ok(systemsSrc.indexOf("['clinic',installClinic]")<systemsSrc.indexOf("['subsurfaceHijack',installSubsurfaceHijack]"));
});

test('Real survey avenue + installLife: raid.rerouteTo pulls live supply truck to relay-rustaveli tunnel mouth kerb',()=>{
 globalThis.location??={search:'?city=1'};
 const geo=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
 const u=Object.assign({},geo,layout(geo.roads),{ground:roadHeight,survey:true});
 u.forts=fortSites(u);
 u.army=armySites(u,BUSY);
 u.subsurface={relay:S.relay,clinic:S.clinic,mouths:S.mouths};
 const world={uptown:u,groundAt:roadHeight};
 const mouth=S.mouths[0].pos;
 const P={pos:S.relay.at(1.55,0),yaw:0,mode:'walk',alive:true,grounded:true,
  addInteractable(){return ()=>{}},eye(){return this.pos.clone().setY(this.pos.y+1.6)}};
 const g={world,scene:new THREE.Scene(),bus:new Bus(),state:'playing',mission:{id:'stairs'},story:{roaming:true},
  vehicles:{cars:[],raycast:()=>null},player:P,physics:{lineOfSight:()=>false},
  weapons:{fx:{},enemyFire(){}},ai:{alert:'calm',enemies:[]},audio:{play(){}},ui:{toast(){}}};
 g.city={territories:{liberated:d=>d==='baths'||d==='stairs'},progression:ledger()};
 const life=g.city.life=installLife(g,{road:boulevardCircuit(world),walkers:[],crossing:[],crowd(){},offsets:[0,-18,-600,-1200,-1800]});
 const hijack=g.city.subsurfaceHijack=installSubsurfaceHijack(g);
 g.city.progression.award('relay6:decoded',{xp:150});

 // Position the supply truck ~60 m upstream of the relay-rustaveli tunnel mouth on supplyRoad
 const truck=life.traffic[1];
 const road=truck.road;
 let bestIdx=0,bestD=1e9;
 road.pts.forEach((pt,i)=>{const d=Math.hypot(pt.x-mouth.x,pt.z-mouth.z);if(d<bestD){bestD=d;bestIdx=i}});
 truck.s=((bestIdx*road.step-60)%road.length+road.length)%road.length;
 life.traffic[0].s=((bestIdx*road.step-120)%road.length+road.length)%road.length;
 life.update(1/30);

 assert.equal(hijack.triggerReroute('relay6'),true);
 assert.equal(hijack.state.reroute.vehicleId,truck.id);
 assert.ok(truck.berth?.reroute);

 // Advance real life.update + hijack.update until the truck pulls to the kerb and stops
 for(let i=0;i<20*25&&!truck.held;i++){
  life.update(.05);
  hijack.update(.05);
 }
 assert.equal(truck.held,true,'live supply truck should reach kerb berth beside relay-rustaveli mouth');
 const distToMouth=Math.hypot(truck.mesh.position.x-mouth.x,truck.mesh.position.z-mouth.z);
 assert.ok(distToMouth<20,'berthed truck should be near tunnel mouth, got '+distToMouth.toFixed(1)+' m');
 assert.match(hijack.target().label,/Rerouted truck · tunnel mouth/);

 // Advance 45 s berth window -> truck releases and drives on
 for(let i=0;i<20*46;i++){
  life.update(.05);
  hijack.update(.05);
 }
 assert.equal(hijack.target(),null);
 assert.equal(truck.held,false);
 assert.ok(hijack.state.reroute.cooldown>170);
});
