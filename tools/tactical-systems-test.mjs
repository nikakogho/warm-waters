// Focused tests for all four tactical sandbox systems:
//   1. Shootable compound floodlights & dynamic night shadows (compound-lights.js)
//   2. Interactive parked car alarms (car-alarms.js)
//   3. Liberated forts transforming into active Resistance Forward Posts (fort-liberation.js)
//   4. Military convoy engine/fuel weak-points & staged crew bail-out (convoy-disable.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {installCompoundLights} from '../src/city/compound-lights.js';
import {installCarAlarms} from '../src/city/car-alarms.js';
import {installFortLiberation} from '../src/city/fort-liberation.js';
import {initEngineState,isEngineWeakpoint,damageEngine,stepDisabledVehicle} from '../src/city/convoy-disable.js';

function makeBus(){
 const map=new Map();
 return {
  on(k,fn){if(!map.has(k))map.set(k,[]);map.get(k).push(fn)},
  emit(k,d){for(const fn of map.get(k)||[])fn(d)}
 }
}

test('1. Shootable compound floodlights cast night stealth pools, shatter with sparks/noise, obey blackouts and persist',()=>{
 const bus=makeBus(),scene=new THREE.Scene(),noises=[],puffs=[],events=[];
 bus.on('city:lightShattered',d=>events.push(d));
 let daylight=.1,blackout=false,fuseCut=false;
 const g={
  bus,scene,mission:{id:'stairs'},story:{roaming:true},
  player:{pos:new THREE.Vector3(0,0,5)},
  world:{uptown:{compoundLights:[
   {id:'fort-radio-light-0',kind:'fort',siteId:'radio',district:'rustaveli',pos:[0,3,0],dir:[0,1],yaw:0},
   {id:'prison-liberty-light-0',kind:'prison',siteId:'liberty',district:'liberty',pos:[50,3,0],dir:[0,1],yaw:0}
  ]}},
  city:{
   weather:{get daylight(){return daylight}},
   subsurfaceHijack:{blackoutActive:d=>blackout&&d==='rustaveli'},
   prisons:{sites:[{id:'liberty',get fuseCut(){return fuseCut}}]},
   requestSave(){}
  },
  ai:{noise:(pos,r,kind)=>noises.push({pos,r,kind})},
  weapons:{fx:{puffs:(p,s)=>puffs.push(s)}},
  audio:{playAt(){}},ui:{toast(){}}
 };
 const cl=installCompoundLights(g);
 cl.update(.2);

 // At night, player in front of the floodlight is illuminated (> 0.6); behind it is not.
 assert.ok(cl.lightAt(new THREE.Vector3(0,0,5))>.65,'illuminated in floodlight cone at night');
 assert.equal(cl.lightAt(new THREE.Vector3(0,0,-6)),-1,'behind wall floodlight is unlit');

 // District blackout kills rustaveli floodlight immediately without breaking it.
 blackout=true;
 assert.equal(cl.lightAt(new THREE.Vector3(0,0,5)),-1,'Relay blackout darkens compound floodlight');
 blackout=false;
 assert.ok(cl.lightAt(new THREE.Vector3(0,0,5))>.65,'returns when blackout ends');

 // Prison fuse cut kills prison floodlights.
 assert.ok(cl.lightAt(new THREE.Vector3(50,0,5))>.65);
 fuseCut=true;
 assert.equal(cl.lightAt(new THREE.Vector3(50,0,5)),-1,'prison fuse cut darkens yard floodlights');
 fuseCut=false;

 // Daytime disables floodlights cleanly.
 daylight=.9;
 assert.equal(cl.lightAt(new THREE.Vector3(0,0,5)),-1,'daytime disables floodlight pool');
 daylight=.1;

 // Shooting the floodlight shatters it with glass+metal sparks, noise and persistence.
 bus.emit('impact',{point:new THREE.Vector3(0,2.85,.2),by:'player'});
 assert.equal(cl.isBroken('fort-radio-light-0'),true);
 assert.equal(cl.lightAt(new THREE.Vector3(0,0,5)),-1,'shot floodlight carves out dark shadow');
 assert.ok(puffs.includes('glass')&&puffs.includes('metal'));
 assert.equal(noises.length,1);assert.equal(noises[0].kind,'glass');
 assert.equal(events.length,1);

 const snap=cl.snapshot();
 cl.restore({v:1,broken:[]});
 assert.equal(cl.isBroken('fort-radio-light-0'),false);
 cl.restore(snap);
 assert.equal(cl.isBroken('fort-radio-light-0'),true);
});

test('2. Interactive parked car alarms trip on shot/melee, pulse noise to draw patrols, and silence on second shot',()=>{
 const bus=makeBus(),scene=new THREE.Scene(),noises=[],sounds=[],evs=[];
 bus.on('city:carAlarm',d=>evs.push(['on',d.id]));
 bus.on('city:carAlarmStopped',d=>evs.push(['off',d.id,d.reason]));
 let taken=false;
 const g={
  bus,scene,time:10,mission:{id:'stairs'},story:{roaming:true},
  player:{pos:new THREE.Vector3(0,0,0),yaw:0},
  world:{uptown:{parked:[{id:'parked-0r100',x:10,y:0,z:0,yaw:0}]}},
  city:{hijack:{isTaken:id=>taken&&id==='parked-0r100'}},
  ai:{noise:(pos,r,kind)=>noises.push({r,kind})},
  weapons:{fx:{puffs(){}}},
  audio:{playAt:(k)=>sounds.push(k)},ui:{toast(){}}
 };
 const alarms=installCarAlarms(g);

 // Bullet hitting the parked car trips the 12 s alarm.
 bus.emit('impact',{point:new THREE.Vector3(10.5,.9,.5),by:'player'});
 assert.deepEqual(alarms.active,['parked-0r100']);
 assert.equal(noises.length,1);assert.equal(noises[0].r,34);assert.equal(noises[0].kind,'alarm');
 assert.ok(sounds.includes('car_alarm'));

 // Updating pulses periodic noise & klaxon to keep pulling nearby patrols.
 alarms.update(2.0);
 assert.ok(noises.length>=2,'pulsed follow-up alarm noise');

 // Shooting the blaring car a second time disables its battery permanently.
 bus.emit('impact',{point:new THREE.Vector3(10.2,.9,1.0),by:'player'});
 assert.deepEqual(alarms.active,[]);
 assert.equal(evs.at(-1)[2],'disabled');
 // Disabled alarm cannot re-trigger.
 bus.emit('impact',{point:new THREE.Vector3(10.2,.9,1.0),by:'player'});
 assert.deepEqual(alarms.active,[]);
});

test('3. Liberated forts display resistance banners, spawn friendly rebels who fire on threats, and provide reusable restock cache',()=>{
 const bus=makeBus(),scene=new THREE.Scene(),hits=[],interactables=[];
 let captured=false;
 const fort={
  id:'radio',district:'rustaveli',x:0,z:0,yaw:0,
  at:(m,n,h=0)=>new THREE.Vector3(m,h,n)
 };
 const enemy={id:'patrol-1',alive:true,state:'combat',pos:new THREE.Vector3(0,0,22),health:100};
 const spawned=[];
 const g={
  bus,scene,time:20,mission:{id:'stairs'},story:{roaming:true},
  player:{pos:new THREE.Vector3(5,0,5),health:60,mode:'walk',grounded:true,handsBusy:false,addInteractable:it=>interactables.push(it)},
  world:{uptown:{forts:[fort]}},
  city:{forts:{has:id=>captured&&id==='radio'}},
  actors:{spawn:(t,o)=>{const a={type:t,opts:o,root:new THREE.Group(),disposed:false,play(){},aimAt(){},dispose(){this.disposed=true}};spawned.push(a);return a}},
  ai:{enemies:[enemy],rebelHit:(e,dmg)=>{hits.push({e,dmg});return true}},
  physics:{lineOfSight:()=>true},
  weapons:{slots:[{id:'ak',reserve:10,maxReserve:210},{id:'pistol',reserve:4,maxReserve:80}],fx:{tracer(){},worldFlash(){}}},
  audio:{playAt(){}},ui:{toast(){}}
 };
 const lib=installFortLiberation(g);
 bus.emit('reset');
 lib.update(.5);
 assert.equal(lib.posts[0].decor.visible,false,'uncaptured fort stays occupation-styled');
 assert.equal(spawned.length,0,'no rebels before liberation');

 // Capture the fort -> banners appear, 2 rebels stream in and open fire on the approaching enemy!
 captured=true;
 bus.emit('city:fortCaptured',{id:'radio'});
 lib.update(.5);
 assert.equal(lib.posts[0].decor.visible,true,'resistance banners & supply cache visible');
 assert.equal(spawned.length,2,'two friendly resistance guards spawned');
 lib.update(1.5);
 assert.ok(hits.length>=1&&hits[0].e===enemy,'friendly fort rebels open covering fire on nearby enemy');

 // Supply cache heals player and tops up ammo, then enters cooldown.
 const cacheIt=interactables.find(i=>i.id==='fort-resupply-radio');
 assert.ok(cacheIt&&cacheIt.enabled()&&!cacheIt.deny);
 cacheIt.onUse();
 assert.equal(g.player.health,95);
 assert.equal(g.weapons.slots[0].reserve,40);
 assert.equal(g.weapons.slots[1].reserve,16);
 assert.ok(cacheIt.enabled()&&cacheIt.deny,'cooldown message shown right after restock');

 // Walking far away (> 105 m) cleanly streams out the rebels.
 g.player.pos.set(150,0,0);
 lib.update(.5);
 assert.ok(spawned.every(a=>a.disposed),'rebels stream out beyond 105 m');
});

test('4. Military convoy engine/fuel weak-points slow, stall, burn and force surviving cab crew to bail out on foot',()=>{
 const bus=makeBus(),bailed=[],disabledEvs=[];
 bus.on('city:convoyDisabled',d=>disabledEvs.push(d));
 const truck={
  id:'boulevard-truck',i:1,width:1.3,half:3.4,health:225,max:225,wreck:false,captured:false,stop:0,fire:0,
  mesh:{position:new THREE.Vector3(0,0,0)},dir:new THREE.Vector3(0,0,1),
  crew:{destroyed:false,snapshot:()=>({driver:60,second:60}),destroy(){this.destroyed=true}}
 };
 initEngineState(truck);
 assert.equal(truck.engineMax,85);

 // Weak-point geometry: truck front hood (+Z) & side fuel tank hit, rear tailgate does not.
 assert.equal(isEngineWeakpoint(truck,new THREE.Vector3(0,1.2,2.4)),true,'truck front engine hood');
 assert.equal(isEngineWeakpoint(truck,new THREE.Vector3(1.0,.8,.2)),true,'truck side fuel tank');
 assert.equal(isEngineWeakpoint(truck,new THREE.Vector3(0,1.2,-2.5)),false,'truck rear bed is not engine');

 const apc={id:'boulevard-apc',i:0};
 assert.equal(isEngineWeakpoint(apc,new THREE.Vector3(0,1.2,-2.2)),true,'APC rear engine deck');
 assert.equal(isEngineWeakpoint(apc,new THREE.Vector3(0,1.2,2.2)),false,'APC front glacis is not engine');

 const g={
  bus,time:12,player:{pos:new THREE.Vector3(0,0,12)},
  ai:{
   deployPost(spec){const e={...spec,mem:{pos:new THREE.Vector3()}};bailed.push(e);return e},
   engage(e){e.engaged=true}
  },
  weapons:{fx:{puffs(){},smoke(){}}},ui:{toast(){}}
 };

 // Stage 1: hitting engine past 50% triggers limp speed without stalling yet.
 damageEngine(g,truck,48,new THREE.Vector3(0,1.2,2.4),'player');
 assert.equal(truck.engineLimp,true);
 assert.equal(truck.engineDead,false);
 assert.equal(bailed.length,0);

 // Stage 2: destroying engine stalls the truck, starts cookoff fire, clears cab figures and bails out 2 live enemies!
 damageEngine(g,truck,45,new THREE.Vector3(0,1.2,2.4),'player');
 assert.equal(truck.engineDead,true);
 assert.ok(truck.stop>=7&&truck.cookoff>0&&truck.fire>0);
 assert.equal(truck.crew.destroyed,true,'seated cab figures cleared cleanly');
 assert.equal(bailed.length,2,'both driver and passenger bailed out on foot');
 assert.ok(bailed.every(e=>e.engaged),'bailed crew immediately engage in combat');
 assert.equal(disabledEvs.length,1);

 // Stage 3: stepping cookoff timer to 0 triggers final cookoff explosion callback.
 let cooked=false;
 stepDisabledVehicle(g,truck,8.0,()=>{cooked=true});
 assert.equal(cooked,true,'burning disabled convoy cooks off after countdown');
});
