// Focused CPU tests for Wave-2 tactical upgrades:
//   1. Interactive portable compound generators (acoustic cover, quiet sabotage, shoot-to-rupture, persistence)
//   2. Expanded explosive fuel drums across all 5 forts, 6 prisons, and 6 military bases + player double-tap
//   3. Telegraphed & interruptible reinforcement radio callers (beacon, amber highlight, interrupt confirmation)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Bus} from '../src/core/bus.js';
import {createBallistics} from '../src/weapons/ballistics.js';
import {installCompoundGenerators} from '../src/city/compound-generators.js';
import {installFuelDrums} from '../src/city/fuel-drums.js';
import {installRadioCallers} from '../src/city/radio-callers.js';

test('1. Interactive compound generators mask footsteps, sabotage cuts power + lures guards, and bullet rupture explodes & persists',()=>{
 const bus=new Bus(),noises=[],blasts=[],toasts=[],interactables=[];
 const g={
  bus,time:10,scene:new THREE.Scene(),
  mission:{id:'stairs'},story:{roaming:true},
  player:{
   pos:new THREE.Vector3(10,0,0),mode:'walk',grounded:true,handsBusy:false,carrying:false,
   addInteractable(it){interactables.push(it)}
  },
  city:{forts:{has:()=>false},requestSave(){}},
  ai:{noise(pos,r,kind){noises.push({pos,r,kind})}},
  audio:{playAt(){}},
  ui:{toast(msg,kind){toasts.push({msg,kind})}},
  weapons:{
   fx:{puffs(){},smoke(){},flame(){}},
   explode(pos,r,dmg,by){blasts.push({pos,r,dmg,by})}
  },
  world:{uptown:{compoundGenerators:[
   {id:'fort-radio-gen-0',kind:'fort',siteId:'radio',district:'rustaveli',pos:[10,0,0],yaw:0},
   {id:'base-vera-gen-0',kind:'base',siteId:'vera',district:'vera',pos:[60,0,0],yaw:0}
  ]}}
 };
 const gens=installCompoundGenerators(g);
 bus.emit('reset');
 assert.equal(gens.generators.length,2);
 assert.equal(interactables.length,2);

 // Running generator masks footsteps within 9 m, not beyond.
 assert.equal(gens.masks(null,new THREE.Vector3(15,0,0)),true,'5 m from running generator masked');
 assert.equal(gens.masks(null,new THREE.Vector3(24,0,0)),false,'14 m from generator not masked');
 assert.equal(gens.powerOff('fort','radio'),false);

 // Quiet [E] sabotage cuts power for 90 s and emits 22 m machine stall lure noise.
 const ok=gens.sabotage('fort-radio-gen-0');
 assert.equal(ok,true);
 assert.equal(gens.powerOff('fort','radio'),true,'sabotaged generator cuts fort power');
 assert.equal(gens.masks(null,new THREE.Vector3(15,0,0)),false,'stopped generator no longer masks steps');
 assert.equal(noises.at(-1)?.kind,'machine');
 assert.equal(noises.at(-1)?.r,22);

 // After 90 s cooldown expires, sabotaged generator resumes.
 g.time=105;
 assert.equal(gens.powerOff('fort','radio'),false);

 // Shooting generator twice ruptures tank (0.9 s fuse) -> 5.5 m explosion & permanent power loss.
 bus.emit('impact',{point:new THREE.Vector3(10,.5,0),by:'player'});
 assert.equal(blasts.length,0);
 bus.emit('impact',{point:new THREE.Vector3(10,.5,0),by:'player'});
 gens.update(1.0);
 assert.equal(blasts.length,1,'ruptured generator explodes after fuse');
 assert.equal(gens.powerOff('fort','radio'),true,'destroyed generator stays off');

 // Save/restore persists destroyed state.
 const snap=gens.snapshot();
 const gens2=installCompoundGenerators(g);
 gens2.restore(snap);
 assert.equal(gens2.powerOff('fort','radio'),true);
 assert.equal(gens2.powerOff('base','vera'),false);

 // Replay isolation leaves generator list empty.
 const rep=installCompoundGenerators({...g,replayId:'baths'});
 assert.equal(rep.generators.length,0);
});

test('2. Expanded fuel drums populate all 5 forts, 6 prisons & 6 bases and player double-tap accelerates blast',()=>{
 const bus=new Bus(),blasts=[];
 const mkSite=(id,ox)=>({id,at:(x,z)=>new THREE.Vector3(ox+x,0,z)});
 const forts=['depot','fuel','radio','barracks','prison'].map((id,i)=>mkSite(id,i*100));
 const prisons=['baths','stairs','liberty','rustaveli','vera','mast'].map((id,i)=>mkSite(id,600+i*100));
 const bases=['baths','stairs','liberty','rustaveli','vera','mast'].map((id,i)=>mkSite(id,1400+i*100));
 const player={pos:new THREE.Vector3(210,0,0),eye:()=>new THREE.Vector3(210,1.6,0),damage(){}};
 const g={
  scene:new THREE.Scene(),story:{roaming:true},mission:{id:'stairs'},city:{},player,bus,
  camera:{position:player.eye()},
  world:{uptown:{survey:true,forts,prisons,bases},markers:{explosives:[]}},
  physics:{shot:()=>null,raycast:()=>null,lineOfSight:()=>true},
  ai:{debug:{ownBlast:false},raycast:()=>null,explosion:()=>blasts.push(true)}
 };
 const fx=new Proxy({},{get:()=>()=>{}});
 const ball=createBallistics(g,{M:{}},fx);g.weapons={ball,fx};
 const drums=g.city.fuelDrums=installFuelDrums(g,()=>()=>{});
 drums.restore();bus.emit('reset');

 // 5 forts * 2 (10) + 6 prisons * 2 (12) + 6 bases * 4 (24) = 46 drums total!
 assert.equal(g.world.markers.explosives.length,46,'all 17 compounds populated with fuel drums');

 // Player double-tap on a lit drum detonates it on the next 0.1 s tick instead of waiting 1.55 s.
 const radioDrum=g.world.markers.explosives.find(m=>m.id==='drum-radio-0');
 assert.ok(radioDrum);
 radioDrum.arm('player');
 assert.equal(radioDrum.state,'lit');
 radioDrum.arm('player'); // second player hit
 drums.update(.06);
 assert.equal(radioDrum.state,'spent','second player shot triggers immediate detonation');
 assert.equal(blasts.length,1);
});

test('3. Telegraphed radio callers show pulsing amber beacon + highlight and confirm player interruption',()=>{
 const bus=new Bus(),toasts=[],highlights=[],poses=[];
 const enemy={
  id:'fort-radio-2',alive:true,yielded:false,held:false,disarmed:false,tagged:false,
  pos:new THREE.Vector3(5,0,5),eye:new THREE.Vector3(5,1.62,5),
  actor:{
   highlight(c){highlights.push(c)},
   play(name){poses.push(name)}
  }
 };
 const scene=new THREE.Scene();
 const g={
  bus,scene,
  ai:{enemies:[enemy]},
  player:{pos:new THREE.Vector3(0,0,0)},
  audio:{playAt(){}},
  ui:{toast(msg,kind){toasts.push({msg,kind})}}
 };
 const rc=installRadioCallers(g);
 bus.emit('city:radioStart',{enemyId:'fort-radio-2',label:'Signals station',duration:3.5});
 assert.deepEqual(rc.active,['fort-radio-2']);
 assert.equal(highlights.at(-1),0xffb830,'caller highlighted in amber');
 assert.equal(poses.at(-1),'alert');

 // Stepping moves beacon directly above caller's head and makes it visible.
 rc.update(.25);
 const beacon=scene.children.find(c=>c.name==='radio-caller-beacon');
 assert.ok(beacon&&beacon.visible,'amber radio beacon visible above active caller');
 assert.ok(Math.abs(beacon.position.x-5)<.01&&beacon.position.y>2.0);

 // Interrupting the caller removes highlight, hides beacon, and confirms prevented reinforcements.
 bus.emit('city:radioCancel',{enemyId:'fort-radio-2',reason:'interrupted'});
 rc.update(.05);
 assert.deepEqual(rc.active,[]);
 assert.equal(beacon.visible,false);
 assert.equal(highlights.at(-1),false,'amber highlight cleared after cancel');
 assert.ok(toasts.some(t=>/interrupted/i.test(t.msg)&&t.kind==='good'));
});
