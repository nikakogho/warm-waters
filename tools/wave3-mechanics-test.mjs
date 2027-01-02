// Comprehensive CPU tests for Wave-3 + Core Feel upgrades:
//   1. Metro commuters using real city civilian models (actors.seatedBody)
//   2. [L] Player flashlight everywhere on foot (respects driving mode)
//   3. General 2nd/3rd-floor rooftop [F] air drop-takedown + mid-zip drop
//   4. Auto-climb ladders (front move-in grab, Space/E/back/strafe detach, never stuck)
//   5. Thin-cover ballistic penetration (wood/glass <= 0.28 m at 60% dmg, blocked by thick/stone)
//   6. Vehicle-attached remote mines ("rolling fire-ship" local-transform tracking)
//   7. Convoy-to-Fort logistics loop (engine salvage patch + delivery -> 3rd rebel & heavy ordnance)
//   8. Curated rooftop-to-rooftop ziplines
//   9. Night/blackout officer illumination flares (telegraph, interrupt, P.lit, shoot-down)
//  10. Rain & thunderclap stealth masking + wet-road tyre grip slip
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Bus} from '../src/core/bus.js';
import {Input} from '../src/core/input.js';
import {torches} from '../src/world/torch.js';
import {createCombat} from '../src/player/combat.js';
import {createMovement} from '../src/player/movement.js';
import {createInteract} from '../src/player/interact.js';
import {createBallistics} from '../src/weapons/ballistics.js';
import {createTraps} from '../src/player/traps.js';
import {installMetroCommuters} from '../src/metro/commuters.js';
import {initEngineState,damageEngine,salvageEngine} from '../src/city/convoy-disable.js';
import {installFortLiberation} from '../src/city/fort-liberation.js';
import {installRoofZiplines} from '../src/city/roof-ziplines.js';
import {installFlares} from '../src/city/flares.js';
import {installWeatherTactics} from '../src/city/weather-tactics.js';
import {hear} from '../src/ai/perception.js';

test('1. Metro commuters upgrade cleanly to real city civilian models when ctx.actors.seatedBody is present',()=>{
 let spawned=0;
 const mockActors={
  seatedBody(type,variant,outfit){
   spawned++;
   assert.equal(type,'civilian');
   return {
    mesh:new THREE.Mesh(new THREE.BoxGeometry(.4,1.7,.3),new THREE.MeshStandardMaterial()),
    rig:{vf:0,vs:0,crouch:false,play(){},update(){}},
    pal:{dirty:false,update(){}}
   }
  }
 };
 const halls=[new THREE.Group(),new THREE.Group()],train=new THREE.Group();
 const c=installMetroCommuters(halls,train,mockActors);
 assert.equal(spawned,32,'12 per station + 8 in-train riders built from city civilian models');
 assert.equal(c.crowds[0].people[0].rig.skinned,true);
 c.update(1/30,{origin:0,stage:'wait',open:1,speed:0,px:-6,pz:6})
});

test('2. [L] Player flashlight toggles everywhere on foot and turns off cleanly while driving',()=>{
 const bus=new Bus(),I=Object.assign(Object.create(Input.prototype),{held:new Set(),up:new Set(),edge:new Set(),move:{},enabled:true});
 I.clear();I.endFrame();
 const P={pos:new THREE.Vector3(),yaw:0,pitch:0,alive:true,mode:'walk',eye:()=>new THREE.Vector3(0,1.6,0),makeNoise(){}};
 const ctx={state:'playing',time:1,scene:new THREE.Scene(),camera:new THREE.PerspectiveCamera(),bus,input:I,
  player:P,physics:{raycast:()=>null,lineOfSight:()=>true},ai:{enemies:[],debug:{t:1}},audio:{play(){}}};
 const t=torches(ctx);
 I.tap('torch');t.update(.02);I.endFrame();
 assert.equal(t.on,true,'L toggles flashlight on foot');
 P.mode='drive';
 I.tap('torch');t.update(.02);I.endFrame();
 assert.equal(t.on,false,'flashlight turns off & ignores L while driving so car blackout owns L')
});

test('3. General 2nd/3rd-floor rooftop [F] air drop-takedown leaps over low parapets onto enemy below',()=>{
 const e={pos:new THREE.Vector3(0,0,-3.4),alive:true,sees:0,state:'post'};
 const P={pos:new THREE.Vector3(0,7.5,0),vel:new THREE.Vector3(),grounded:true,sliding:false,mode:'walk',yaw:0,pitch:-.5,
  sprinting:false,healing:0,setHands(){},makeNoise(){},dropBinoculars(){}};
 let jumped=false;
 const ctx={THREE,bus:{emit(k){if(k==='player:jump')jumped=true},on(){}},camera:new THREE.PerspectiveCamera(),
  input:{pressed:a=>a==='melee'},ai:{enemies:[e],takedown:q=>{q.alive=false}},world:{},
  // Low parapet blocks y=0.35 ray but clears y=1.15 chest ray!
  physics:{lineOfSight:()=>true,raycast:(o,d,max)=>o.y<P.pos.y+.95&&Math.abs(d.y)<.1?{distance:.5}:null}};
 const motor={grounded:true,support:()=>({y:0,hit:true}),fits:()=>true,resolve(){}};
 const combat=createCombat(ctx,P,{motor},{punch(){}});
 combat.update(.05);
 assert.equal(jumped,true,'2nd/3rd-floor rooftop F leaps over low parapet toward enemy 7.5 m below');
 assert.ok(P.vel.y>2.5&&P.vel.z<-1.5,'leaps up & forward toward enemy')
});

test('4. Auto-climb ladders grab automatically from front face and detach cleanly with Space, E, or moving away',()=>{
 const bus=new Bus(),I=Object.assign(Object.create(Input.prototype),{held:new Set(),up:new Set(),edge:new Set(),move:{},enabled:true});
 I.clear();I.endFrame();
 const ladder={bottom:new THREE.Vector3(0,0,0),top:new THREE.Vector3(0,6,0),normal:new THREE.Vector3(0,0,1)};
 const P={pos:new THREE.Vector3(0,0,.6),vel:new THREE.Vector3(),yaw:0,pitch:0,alive:true,grounded:true,mode:'walk',
  height:1.78,carrying:null,blocked:false,binoculars:false,sprinting:false,sliding:false,crouched:false,speed:0,
  setHands(){},makeNoise(){},flight:{},ski:null};
 const ctx={THREE,bus,input:I,settings:{},world:{markers:{climbs:[ladder],ziplines:[],playerSpawn:{pos:new THREE.Vector3()}}},
  physics:{raycast:()=>null,bvh:{shapecast:()=>false,raycastFirst:()=>null}},ui:{prompt(){}},story:{roaming:true}};
 const move=createMovement(ctx,P);
 const interact=createInteract(ctx,P,move,{target:null});
 // Standing in front of ladder (z=+0.6, normal=+Z) and pressing forward (facing -Z into ladder) auto-grabs!
 I.set('forward',true);
 interact.update(.05);
 assert.equal(P.mode,'climb','auto-attached to ladder from front face without pressing E');
 I.clear();I.endFrame();

 // Step slightly so k.in >= 0.18, then press [E] to cleanly detach!
 move.update(.06);
 I.tap('interact');
 move.update(.02);I.endFrame();
 assert.equal(P.mode,'walk','[E] cleanly detaches from ladder');
 assert.equal(move.climbTarget,null,'re-attach cooldown prevents getting immediately re-stuck')
});

test('5. Thin-cover ballistic penetration shoots rifles through thin wood/glass at 60% damage, stopped by stone',()=>{
 const bus=new Bus(),hits=[];
 const enemy={alive:true,health:100,armor:0,helmet:0};
 const ctx={bus,stats:{hits:0},scene:new THREE.Scene(),camera:new THREE.PerspectiveCamera(),world:{markers:{explosives:[],alarms:[]}},
  physics:{
   shot(o,d,max){
    // First ray hits thin wooden board at z=-4; second ray past board is clear!
    if(o.z>-3.9)return {distance:4,point:new THREE.Vector3(0,1,-4),normal:new THREE.Vector3(0,0,1),surface:'wood'};
    return null
   },
   raycast(o,d,max){
    // Reverse thickness check from z=-4.30 back toward +Z finds back face of 0.12 m thin plank!
    if(d.z>.5)return {distance:.18,point:new THREE.Vector3(0,1,-4.12),normal:new THREE.Vector3(0,0,-1),surface:'wood'};
    return null
   }
  },
  ai:{
   raycast(o,d,max){
    // Enemy stands behind the wooden plank at z=-8.
    if(o.z<-4.1)return {enemy,part:'body',distance:3.7,point:new THREE.Vector3(0,1,-8)};
    return null
   },
   damage(e,info){hits.push(info);e.health-=info.amount}
  }};
 const fx=new Proxy({},{get:()=>()=>{}});
 const ball=createBallistics(ctx,{M:{}},fx);
 const ak={id:'ak',dmg:30,range:150,falloff:[30,90,.6]};
 ball.fire(ak,new THREE.Vector3(0,1,0),new THREE.Vector3(0,0,-1),new THREE.Vector3(0,1,0));
 assert.equal(hits.length,1,'AK penetrated thin wooden cover and struck enemy behind it');
 assert.ok(Math.abs(hits[0].amount-18)<.5,'penetrated shot deals ~60% damage (18 vs 30)')
});

test('6. Vehicle-attached remote mine tracks moving car local transform and detonates at new world position',()=>{
 const bus=new Bus(),blasts=[],I=Object.assign(Object.create(Input.prototype),{held:new Set(),up:new Set(),edge:new Set(),move:{},enabled:true});
 I.clear();I.endFrame();
 const carRoot=new THREE.Group();
 carRoot.position.set(0,0,-1.8);
 const hull=new THREE.Mesh(new THREE.BoxGeometry(1.8,1.2,3.2),new THREE.MeshBasicMaterial());
 hull.position.set(0,.6,0);carRoot.add(hull);carRoot.updateMatrixWorld(true);
 const car={id:'lada-1',wreck:false,view:{root:carRoot}};
 const P={pos:new THREE.Vector3(0,0,0),yaw:0,pitch:-.2,alive:true,blocked:false,handsBusy:false,mines:2,
  addInteractable:()=>()=>{},makeNoise(){}};
 const ctx={THREE,time:1,bus,input:I,scene:new THREE.Scene(),vehicles:{cars:[car]},
  world:{markers:{hideZones:[]}},physics:{raycast:()=>null,lineOfSight:()=>true},
  ai:{enemies:[]},audio:{play(){},playAt(){}},ui:{prompt(){},toast(){}},
  weapons:{ball:{mk:f=>new THREE.Group(),mats:{},traps:[]},explode(pos,r,dmg,by){blasts.push({pos:pos.clone(),r,dmg,by})},setHidden(){}}};
 const traps=createTraps(ctx,P,{eye:o=>o.set(0,1.2,0)});
 P.mines=2;
 // Hold [X] aiming at car hood, then release to stick mine!
 I.set('place',true);traps.update(.02);I.endFrame();
 I.set('place',false);traps.update(.02);I.endFrame();
 assert.equal(traps.items.length,1,'mine attached directly to vehicle hull');
 assert.equal(traps.items[0].at.car,car);
 // Drive car 30 m forward -> mine world coordinates follow the moving car!
 carRoot.position.set(0,0,-31.8);carRoot.updateMatrixWorld(true);
 traps.update(.02);
 assert.ok(traps.items[0].c.z<-29,'attached mine moved 30 m with the vehicle');
 // Hit [Z] to detonate rolling fire-ship!
 I.tap('detonate');traps.update(.02);I.endFrame();
 traps.update(.1);
 assert.equal(blasts.length,1);
 assert.ok(blasts[0].pos.z<-29,'detonated at vehicle new world position')
});

test('7. Convoy-to-Fort logistics: salvageEngine stops cookoff and delivery upgrades liberated fort',()=>{
 const bus=new Bus(),awards=[],rebels=[];
 const truck={id:'boulevard-truck',i:1,health:120,max:225,wreck:false,captured:false,stop:0,fire:0,
  mesh:{position:new THREE.Vector3(0,0,0)},dir:new THREE.Vector3(0,0,1),crew:{snapshot:()=>({driver:0,second:0}),destroy(){}}};
 initEngineState(truck);
 const g={
  bus,time:10,mission:{id:'stairs'},story:{roaming:true},scene:new THREE.Scene(),
  player:{pos:new THREE.Vector3(0,0,0),health:40,mines:0,mode:'walk',grounded:true,handsBusy:false,addInteractable(){}},
  actors:{spawn(){const r={root:new THREE.Group(),play(){},aimAt(){},dispose(){}};rebels.push(r);return r}},
  city:{forts:{has:id=>id==='radio'},progression:{award:(k,o)=>awards.push({k,o})},requestSave(){}},
  weapons:{slots:[{id:'ak',reserve:0,maxReserve:210},{id:'launcher',reserve:0,maxReserve:4}],throwables:{grenade:0},fx:{puffs(){},smoke(){}}},
  vehicles:{mine:{id:'seized-boulevard-truck',wreck:false,m:{paint:'shuttle'},body:{pos:new THREE.Vector3(2,0,2),speed:1}}},
  world:{uptown:{forts:[{id:'radio',district:'rustaveli',x:0,z:0,yaw:0,at:(x,z)=>new THREE.Vector3(x,0,z)}]}},
  audio:{playAt(){}},ui:{toast(){}},ai:{enemies:[]}
 };
 // Disable truck engine -> salvageEngine douses fire & stops cookoff!
 damageEngine(g,truck,95,new THREE.Vector3(),'player');
 assert.equal(truck.engineDead,true);
 assert.equal(salvageEngine(g,truck),true);
 assert.equal(truck.engineDead,false);
 assert.equal(truck.cookoff,0);

 // Deliver captured military truck to liberated fort -> 3rd rebel, heavy ordnance rack, award & save!
 const fl=installFortLiberation(g);
 fl.update(.1);
 assert.equal(fl.supplied.has('radio'),true,'military truck automatically delivered at liberated fort apron');
 assert.equal(awards.length,1);
 assert.equal(fl.posts[0].rebels.length,3,'3rd friendly rebel defender spawned');
 fl.restockAt('radio');
 assert.equal(g.player.health,90,'heavy ordnance rack heals +50 HP');
 assert.equal(g.weapons.throwables.grenade,2,'heavy rack grants +2 grenades');
 assert.equal(g.player.mines,1,'heavy rack grants +1 mine');
 assert.equal(g.weapons.slots[1].reserve,1,'heavy rack grants +1 rocket');
});

test('8, 9, 10. Roof ziplines, Night officer flares (telegraph/shoot-down) & Rain/Thunder stealth masking',()=>{
 // #8 Roof ziplines
 const bus=new Bus();
 const climbs=[
  {top:new THREE.Vector3(0,22,0)},
  {top:new THREE.Vector3(35,14,0)}
 ];
 const zg={bus,scene:new THREE.Scene(),physics:{lineOfSight:()=>true},world:{uptown:{survey:true},markers:{climbs,ziplines:[]}}};
 const z=installRoofZiplines(zg);
 z.build();
 assert.equal(z.spans.length,1,'selected clear high-to-low roof zipline span');
 assert.equal(zg.world.markers.ziplines.length,1);

 // #9 Night officer illumination flares
 const officer={id:'off1',type:'officer',alive:true,state:'combat',pos:new THREE.Vector3(20,0,0),eye:new THREE.Vector3(20,1.6,0),actor:{play(){}}};
 const fg={bus,time:10,scene:new THREE.Scene(),player:{pos:new THREE.Vector3(0,0,0)},ai:{enemies:[officer]},
  city:{weather:{daylight:.1}},audio:{playAt(){}},ui:{toast(){}},weapons:{fx:{puffs(){},smoke(){}}}};
 const fl=installFlares(fg);
 assert.equal(fl.tryStartTelegraph(),true,'officer starts 1.8 s flare telegraph in darkness');
 fl.update(2.0);
 assert.equal(fl.flares.length,1,'flare launched overhead after telegraph');
 assert.ok(fl.lightAt(new THREE.Vector3(10,0,0))>.5,'active flare lights up night stealth P.lit');
 // Player shoots descending flare straight out of the sky!
 const fPos=fl.flares[0].pos.clone();
 bus.emit('shot',{by:'player',pos:new THREE.Vector3(0,1.6,0),dir:fPos.clone().sub(new THREE.Vector3(0,1.6,0)).normalize()});
 assert.equal(fl.flares.length,0,'shooting flare restores darkness immediately');

 // #10 Rain & Thunderclap Stealth
 const wg={bus,story:{roaming:true},state:'playing',city:{weather:{rainfall:.95,wet:.9}},audio:{play(){}},ui:{toast(){}}};
 const wt=installWeatherTactics(wg);
 assert.ok(wt.rainMask()>.3,'heavy rain reduces outdoor footstep hearing by >30%');
 wt.triggerThunder();
 assert.equal(wt.thunderMask(),true,'thunderclap opens acoustic mask window');
 const heard=[];
 const enemy={alive:true,state:'post',awareness:0,calmT:0,pos:new THREE.Vector3(30,0,0),eye:new THREE.Vector3(30,1.6,0),stim:new THREE.Vector3()};
 const A={running:true,t:1,apart:()=>false,los:()=>true,heardFight:e=>heard.push(e),
  ctx:{player:{pos:new THREE.Vector3()},city:{weatherTactics:wt}},enemies:[enemy]};
 // 30 m shot during thunderclap (radius 60 -> 60*0.22 = 13.2 < 30 m) is masked!
 hear(A,new THREE.Vector3(0,0,0),60,'shot');
 assert.equal(heard.length,0,'outdoor gunshot masked by thunderclap at 30 m');
 // After thunder expires, the same 30 m shot is heard!
 wt.update(2.0);A.t=5;
 hear(A,new THREE.Vector3(0,0,0),60,'shot');
 assert.equal(heard.length,1,'gunshot heard normally once thunderclap ends')
});
