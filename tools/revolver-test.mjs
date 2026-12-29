import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Bus} from '../src/core/bus.js';
import {create} from '../src/weapons/index.js';
import {createMarket} from '../src/city/shop-market.js';
import {installSmokeBolt} from '../src/city/smoke-bolt.js';
import {ledger,threshold} from '../src/city/progression.js';

function fixture(t){
 const previous=globalThis.document;
 const paint={save(){},restore(){},translate(){},rotate(){},scale(){},clearRect(){},fillRect(){},fillText(){},createRadialGradient(){return {addColorStop(){}}}};
 globalThis.document={getElementById:()=>null,createElement:()=>({getContext:()=>paint})};
 const edge=new Set(),camera=new THREE.PerspectiveCamera(),scene=new THREE.Scene(),bus=new Bus();
 scene.environment=new THREE.Texture();
 const g={THREE,camera,scene,bus,time:1,world:{markers:{}},city:{progression:ledger()},state:'playing',
  stats:{},ui:{isReal:true},renderer:{info:{render:{frame:1}}},input:{pressed:k=>edge.has(k),down:()=>false},
  physics:{raycast:()=>null,shot:()=>null},ai:{raycast:()=>null,enemies:[]},
  player:{alive:true,mode:'walk',health:100,maxHealth:100,grounded:true,yaw:0,pitch:0,pos:new THREE.Vector3(),vel:new THREE.Vector3()}};
 let w;
 t.after(()=>{globalThis.document=previous});w=g.weapons=create(g)
 function run(t,key){
  if(key)for(const k of [key].flat())edge.add(k);
  for(let i=0;i<Math.ceil(t*60);i++){
   g.time+=1/60;g.renderer.info.render.frame++;w.lateUpdate(1/60,1/60);edge.clear()
  }
 }
 w.reset();run(.8);
 return {g,w,run}
}

test('a purchased sidearm shares key one, loads individual rounds and survives a checkpoint',t=>{
 const {g,w,run}=fixture(t),account=g.city.progression,m=createMarket(g),arms={id:'arms'};
 const buy=()=>m.trade(arms,'revolver');
 assert.equal(w.owns('revolver'),false);
 account.credit(1000);
 assert.equal(buy(),false);
 account.award('mission:stairs',{xp:threshold(5)});
 const price=()=>m.offers(arms).find(q=>q.key==='revolver').price;
 assert.equal(price(),720);
 account.award('baths:rescue:c0');
 assert.equal(price(),630);
 const before=account.cash;
 assert.equal(buy(),true);assert.equal(buy(),false);
 assert.equal(account.cash,before-630);
 run(.8);
 const ammo=()=>[w.current.id,w.current.mag,w.current.reserve];
 assert.deepEqual(ammo(),['revolver',6,12]);
 for(let i=0;i<6;i++)run(.48,'fire');
 assert.deepEqual(ammo(),['revolver',0,12]);
 run(.69,'reload');assert.equal(w.current.mag,0);
 run(.16);assert.deepEqual(ammo(),['revolver',1,11]);
 run(.53,'fire');assert.deepEqual(ammo(),['revolver',0,11]);
 run(4.1,'reload');assert.deepEqual(ammo(),['revolver',6,5]);
 const save=w.snapshot();
 run(.9,'slot1');assert.equal(w.current.id,'pistol');
 run(.9,'slot1');assert.equal(w.current.id,'revolver');
 w.reset();w.restore(save);run(1);
 assert.deepEqual(ammo(),['revolver',6,5]);
 w.give('smg');run(.9);
 for(const id of ['revolver','pistol','smg']){run(.9,'slot1');assert.equal(w.current.id,id)}
 w.reset();w.restore({found:[],current:'pistol'});run(1);
 assert.equal(w.owns('revolver'),false)
});

test('one smoke head, one real bolt, no lethal callback or generic restock',t=>{
 const {g,w,run}=fixture(t),c=g.city,account=c.progression,m=createMarket(g),arms={id:'arms'};
 const screens=[],heard=[];
 g.world.uptown={survey:true};g.story={roaming:true};c.steam={screen:p=>screens.push(p)};
 g.bus.on('noise',e=>{if(e.kind==='metal')heard.push(e.radius)});
 const s=c.smokeBolt=installSmokeBolt(g);
 const buy=()=>m.trade(arms,'smokeBolt');
 account.credit(1000);
 assert.equal(buy(),false);
 account.award('mission:stairs',{xp:threshold(6)});
 const old=account.cash;
 assert.equal(buy(),true);assert.equal(buy(),false);assert.equal(account.cash,old-110);
 w.select('crossbow');run(.8);
 run(.2,['smokeBolt','fire']);
 assert.ok(s.armed&&s.stocked&&w.current.mag===1);
 const save=s.snapshot();
 run(.1,'smokeBolt');assert.ok(!s.armed&&s.stocked);
 s.restore(save);g.bus.emit('reset');g.bus.emit('weapon:switch',{id:'smg'});s.update();assert.ok(s.armed);
 w.select('pistol');run(.8);assert.ok(!s.armed&&s.stocked);
 w.select('crossbow');run(.8);c.chapters={running:true};run(.1,'smokeBolt');assert.ok(!s.armed);
 c.chapters.running=false;run(.1,'smokeBolt');assert.ok(s.armed);
 g.physics.shot=()=>assert.fail('destructive shot called');
 g.physics.raycast=()=>({distance:.49});
 g.ai.raycast=()=>({distance:.31});
 g.story.raycastCivilian=o=>o.lengthSq()>.015?{distance:.19}:null;
 g.story.hurtCivilian=()=>assert.fail('civilian hurt');
 run(.25,'fire');
 assert.ok(!s.armed&&!s.stocked);assert.equal(w.current.mag,0);
 assert.deepEqual(heard,[16]);assert.equal(screens.length,1);
 assert.ok(Math.abs(screens[0].distanceTo(g.camera.position)-.42)<.01);
 g.ai.raycast=g.physics.raycast=g.story.raycastCivilian=()=>null;
 let hits=0;g.physics.shot=()=>{hits++;return null};
 run(3);w.take('crossbow',20);assert.ok(!s.stocked);
 run(.2,'fire');assert.ok(hits>0);assert.equal(screens.length,1);
 g.world.uptown=null;const compact=installSmokeBolt(g);compact.restore(save);
 assert.deepEqual(compact.snapshot(),{stocked:true,armed:false});
});
