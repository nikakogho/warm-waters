import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Grenades} from '../src/ai/grenades.js';
import {createInteract} from '../src/player/interact.js';
import {createLoot} from '../src/player/loot.js';
import {createBallistics} from '../src/weapons/ballistics.js';
import {create as createWeapons} from '../src/weapons/index.js';
import {installFortLiberation} from '../src/city/fort-liberation.js';
import {createPassengers} from '../src/vehicles/passenger.js';
import {freshGun} from '../src/vehicles/mounted.js';

function makeBus(){
 const h=new Map();
 return {
  on(e,f){if(!h.has(e))h.set(e,[]);h.get(e).push(f)},
  emit(e,d){for(const f of h.get(e)||[])f(d)}
 }
}

function makeFakeActor(pos=new THREE.Vector3()){
 const root=new THREE.Group();
 root.position.copy(pos);
 const rig={
  t:0,scale:1,weaponVis:true,mode:'stand',aimOn:false,target:null,clip:null,
  P:new Float32Array(64),
  resetStride(){},
  setMode(m){this.mode=m},
  update(){},
  solve(){},
  ik(){},
  palette(){}
 };
 const actor={
  root,rig,scale:1,dead:false,gone:false,disposed:false,weaponVisible:true,aimTarget:null,lastAnim:null,
  play(a){this.lastAnim=a},
  aimAt(t){this.aimTarget=t?t.clone():null},
  setWeaponVisible(v){this.weaponVisible=!!v;this.rig.weaponVis=!!v},
  dispose(){this.disposed=true;this.gone=true;root.removeFromParent()}
 };
 return actor
}

test('1A. Live enemy grenade throw-back via interact [E] flips ownership and preserves fuse',()=>{
 const bus=makeBus();
 const scene=new THREE.Scene();
 const thrown=[];
 const returnedEvents=[];
 bus.on('grenade:returned',e=>returnedEvents.push(e));

 const ctx={
  THREE,bus,scene,
  settings:{},
  input:{
   _p:{},_d:{},usingTouch:false,
   pressed(k){const v=!!this._p[k];this._p[k]=false;return v},
   down(k){return !!this._d[k]}
  },
  camera:{getWorldDirection(out){return out.set(0,0,-1)}},
  physics:{shot:()=>null,lineOfSight:()=>true},
  audio:{play(){},playAt(){}},
  world:{markers:{},play:{}},
  ui:{lastPrompt:null,prompt(t){this.lastPrompt=t}},
  weapons:{
   explode(){},
   ball:{throw(kind,o,v,m,opts){const rec={kind,o:o.clone(),v:v.clone(),opts};thrown.push(rec);return rec}}
  }
 };
 const A={ctx,t:0,D:{grenades:2,grenadeCooldown:10,enemyDamage:1},level:'combat',squad:{known:false,pos:new THREE.Vector3(),t:0},enemies:[],P:{grapple:false},ownBlast:false,los:()=>true,bark(){}};
 const gren=new Grenades(A);
 gren.reset();
 const mesh=new THREE.Mesh(gren.geo,gren.mat);
 scene.add(mesh);
 const liveNade={pos:new THREE.Vector3(0,0.2,-1.4),vel:new THREE.Vector3(),fuse:1.65,mesh,rest:true};
 gren.live.push(liveNade);

 ctx.ai={
  grenades:gren.live,
  nearestGrenade:(p,r)=>gren.nearest(p,r),
  returnGrenade:(g,o,v)=>gren.throwBack(g,o,v)
 };
 const P={
  pos:new THREE.Vector3(0,0,0),vel:new THREE.Vector3(),yaw:0,pitch:0,
  mode:'walk',alive:true,grounded:true,handsBusy:false,carrying:false,blocked:false,
  interactProgress:0,promptText:null,medkits:0,maxMedkits:3,rocks:0
 };
 const interact=createInteract(ctx,P,{climbTarget:null,zipTarget:null,ledge:null},{target:null});
 interact.reset();

 // First frame: shows throw-back prompt
 interact.update(0.016);
 assert.equal(P.promptText,'[E] Throw back grenade');
 assert.equal(gren.live.length,1);

 // Press [E]: returns grenade with preserved fuse and flips to player ballistics
 ctx.input._p.interact=true;
 interact.update(0.016);
 assert.equal(gren.live.length,0,'enemy grenade removed from enemy live list');
 assert.equal(thrown.length,1,'player grenade spawned via ball.throw');
 assert.equal(thrown[0].opts.returned,true);
 assert.ok(Math.abs(thrown[0].opts.fuse-1.65)<0.05,'remaining fuse preserved');
 assert.equal(returnedEvents.length,1);
 assert.equal(P.promptText,null);
});

test('1B. Optional grenade cooking shortens thrown fuse and overcook detonates in hand',()=>{
 const prevDoc=globalThis.document;
 const noop=()=>{};
 const fakeCtx=new Proxy({createRadialGradient:()=>({addColorStop:noop}),createLinearGradient:()=>({addColorStop:noop}),getImageData:()=>({data:new Uint8ClampedArray(16)})},{get:(t,p)=>p in t?t[p]:noop});
 const fakeEl=()=>({width:64,height:64,style:{},classList:{add:noop,remove:noop,toggle:noop},getContext:()=>fakeCtx,append:noop,appendChild:noop,remove:noop,querySelector:()=>fakeEl(),querySelectorAll:()=>[fakeEl(),fakeEl()]});
 globalThis.document={createElement:fakeEl,getElementById:()=>null,body:fakeEl()};
 try{
 const bus=makeBus();
 const scene=new THREE.Scene();
 scene.environment=new THREE.DataTexture(new Uint8Array(4),1,1);
 const cam=new THREE.PerspectiveCamera();
 cam.position.set(0,1.6,0);
 cam.updateMatrixWorld();
 const explosions=[];
 const input={
  _p:{},_d:{},wheel:0,
  pressed(k){const v=!!this._p[k];this._p[k]=false;return v},
  down(k){return !!this._d[k]}
 };
 const ctx={
  THREE,bus,scene,camera:cam,input,time:0,state:'playing',stats:{},
  renderer:{info:{render:{frame:1}}},
  physics:{raycast:()=>null,shot:()=>null,lineOfSight:()=>true},
  audio:{play(){},playAt(){}},
  ui:{toasts:[],prompts:[],toast(t){this.toasts.push(t)},prompt(t){this.prompts.push(t)}},
  world:{markers:{}},
  ai:{raycast:()=>null,enemies:[],explosion(p,r,d){explosions.push({p,r,d})}},
  player:{pos:new THREE.Vector3(0,0,0),vel:new THREE.Vector3(),eye:()=>new THREE.Vector3(0,1.6,0),yaw:0,pitch:0,alive:true,grounded:true,crouched:false,handsBusy:false,damage(){}}
 };
 const W=createWeapons(ctx);
 ctx.weapons=W;
 W.init();W.reset();
 // Finish 2-frame prewarm
 W.lateUpdate(0.016,0.016);
 ctx.renderer.info.render.frame=2;
 W.lateUpdate(0.016,0.016);
 ctx.renderer.info.render.frame=3;

 // Hold [G] to start grenade throw
 input._p.grenade=true;input._d.grenade=true;
 W.lateUpdate(0.12,0.12);
 assert.equal(W.throwing,true);
 assert.equal(W.cooking,null);

 // Tap [RMB] ('aim') to pull pin and cook for 1.2s
 input._p.aim=true;
 W.lateUpdate(0.1,0.1);
 assert.ok(W.cooking?.active,'cooking started');
 for(let i=0;i<11;i++)W.lateUpdate(0.1,0.1);
 assert.ok(W.cooking.fuse<2.0&&W.cooking.fuse>1.6,'fuse ticked down during cook');

 // Cancel [R] must be ignored once pin is pulled
 input._p.reload=true;
 W.lateUpdate(0.05,0.05);
 assert.ok(W.cooking?.active,'cannot cancel cooked grenade');

 // Release [G] and complete swing + hand recovery
 input._d.grenade=false;
 for(let i=0;i<16;i++)W.lateUpdate(0.04,0.04);
 assert.ok(W.lastThrown,'grenade thrown');
 assert.equal(W.throwing,false,'first throw animation finished');
 assert.ok(W.lastThrown.fuse<2.0,'thrown grenade carries cooked shorter fuse');

 // Second grenade: overcook in hand -> explodes
 const beforeStock=W.throwables.grenade;
 input._p.grenade=true;input._d.grenade=true;
 W.lateUpdate(0.15,0.15);
 input._p.aim=true;
 W.lateUpdate(0.1,0.1);
 for(let i=0;i<40;i++)W.lateUpdate(0.1,0.1);
 assert.equal(W.throwables.grenade,beforeStock-1,'overcooked grenade consumed');
 assert.ok(explosions.length>=1,'overcooked grenade detonated');
 }finally{if(prevDoc===undefined)delete globalThis.document;else globalThis.document=prevDoc}
});

test('1C. Retrievable crossbow bolts from stuck world surfaces and killed enemy bodies',()=>{
 const bus=makeBus();
 const scene=new THREE.Scene();
 scene.environment=new THREE.DataTexture(new Uint8Array(4),1,1);
 const cam=new THREE.PerspectiveCamera();
 const pickups=[];
 bus.on('pickup',p=>pickups.push(p));

 let boltsReserve=2,boltsMax=8;
 const weaponsStub={
  owns:id=>id==='crossbow'||id==='ak',
  room:id=>id==='crossbow'?Math.max(0,boltsMax-boltsReserve):0,
  take:(id,n)=>{if(id==='crossbow'){const g=Math.min(n,boltsMax-boltsReserve);boltsReserve+=g;return g}return 0},
  give(){},select(){}
 };
 const P={
  pos:new THREE.Vector3(0,0,0),alive:true,carrying:false,
  addInteractable(){return()=>{}}
 };
 const ctx={
  THREE,bus,scene,camera:cam,stats:{},
  physics:{
   shot:()=>({point:new THREE.Vector3(0,1,-2),normal:new THREE.Vector3(0,0,1),surface:'wood',distance:2}),
   raycast:()=>null,lineOfSight:()=>true
  },
  audio:{play(){},playAt(){}},
  ui:{toasts:[],toast(t){this.toasts.push(t)}},
  world:{markers:{}},
  ai:{raycast:()=>null,enemies:[],damage(){}},
  weapons:weaponsStub,
  player:P
 };
 const vm={M:{metal:new THREE.MeshBasicMaterial(),dark:new THREE.MeshBasicMaterial(),wood:new THREE.MeshBasicMaterial(),brass:new THREE.MeshBasicMaterial(),grip:new THREE.MeshBasicMaterial(),sight:new THREE.MeshBasicMaterial(),steel:new THREE.MeshBasicMaterial(),glass:new THREE.MeshBasicMaterial(),cloth:new THREE.MeshBasicMaterial(),olive:new THREE.MeshBasicMaterial(),flesh:new THREE.MeshBasicMaterial()}};
 const fx={impact(){},puffs(){},flesh(){},tracer(){},explosion(){},splash(){},flame(){},smoke(){},decal(){},setFire(){},trail(){},worldFlash(){},light(){},muzzle(){}};
 const ball=createBallistics(ctx,vm,fx);

 // Fire bolt into wooden wall
 ball.bolt({id:'crossbow',projectile:60,straight:15,dmg:100},new THREE.Vector3(0,1,0),new THREE.Vector3(0,0,-1),new THREE.Vector3(0,1,0),false);
 ball.update(0.1);
 assert.equal(ball.stuck.length,1,'bolt stuck in wood');

 // Walk over stuck bolt after 0.3s
 P.pos.set(0,0,-1.8);
 ball.update(0.35);
 assert.equal(ball.stuck.length,0,'stuck bolt reclaimed');
 assert.equal(boltsReserve,3,'crossbow reserve incremented by 1');
 assert.ok(pickups.some(p=>p.kind==='bolt_reclaim'&&p.got.crossbow===1));

 // Corpse boltLoot recovery (even on disarmed enemy!)
 const loot=createLoot(ctx,P);
 const rag={done:true,held:false,n:16,p:new Float32Array(64)};
 rag.p[0]=0;rag.p[1]=0;rag.p[2]=-1.8;
 const enemy={id:'e1',type:'rifleman',disarmed:true,boltLoot:2,actor:{rag,gone:false,setWeaponVisible(){},rig:{palette(){}},pal:{dirty:false}}};
 bus.emit('enemy:killed',{enemy});
 loot.update(1.2);
 assert.equal(boltsReserve,5,'2 bolts reclaimed from bolt-killed disarmed enemy');
 assert.equal(loot.items.length,0,'bolt-only loot cleaned up');
});

test('4. Recruitable liberated-fort rebel copilot: horn/E recruit, calm discipline, saloon lean-out, scout LMG & [C] yield',()=>{
 const bus=makeBus();
 const scene=new THREE.Scene();
 const fortCaptured=new Set(['fort-1']);
 const damageLog=[];
 const toasts=[];

 const h={
  id:'fort-1',district:'vera',x:0,z:0,yaw:0,
  at:(lx,lz)=>new THREE.Vector3(lx,0,lz)
 };
 const P={
  pos:new THREE.Vector3(0,0,0),mode:'walk',grounded:true,handsBusy:false,carrying:false,alive:true,health:100,
  addInteractable(){return()=>{}}
 };

 // Build 2 test vehicles: a regular saloon and an armed green scout jeep
 function makeCar(id,paint,pos,withMount=false){
  const root=new THREE.Group();root.position.copy(pos);
  const mountObj=withMount?new THREE.Group():null;
  if(mountObj){mountObj.position.set(0,1.13,0.72);root.add(mountObj)}
  return {
   id,wreck:false,burning:false,
   m:{paint},
   body:{pos:pos.clone(),vel:new THREE.Vector3(),speed:0,fwd:0,down:false,U:new THREE.Vector3(0,1,0),R:new THREE.Vector3(1,0,0),B:new THREE.Vector3(0,0,1),w:new THREE.Vector3(),kit:{extents:[0.9,2.0]}},
   view:{root,mount:mountObj,recoil:0},
   mount:withMount?freshGun():null
  }
 }
 const saloon=makeCar('saloon-1','white',new THREE.Vector3(3,0,2),false);
 const scout=makeCar('scout-1','green',new THREE.Vector3(3,0,2),true);

 const ctx={
  THREE,bus,scene,time:10,
  mission:{id:'stairs'},
  story:{roaming:true},
  world:{uptown:{forts:[h]}},
  player:P,
  physics:{lineOfSight:()=>true,groundAt:(x,z)=>({point:new THREE.Vector3(x,0,z)})},
  audio:{play(){},playAt(){}},
  ui:{toast(t){toasts.push(t)}},
  weapons:{fx:{tracer(){},worldFlash(){}}},
  actors:{spawn:()=>makeFakeActor(),list:[]},
  city:{forts:fortCaptured,occupation:{wanted:false},life:{alerted:false}},
  ai:{
   alert:'calm',enemies:[],
   rebelHit:(e,dmg)=>{damageLog.push({e,dmg,via:'rebelHit'});return false},
   damage:(e,info)=>{damageLog.push({e,dmg:info.amount,weapon:info.weapon,via:'damage'})}
  }
 };

 const vehicles={cars:[saloon,scout],mine:null,driver:{gunOut:false,post:false},inside:()=>false};
 const passSys=createPassengers(ctx,vehicles);
 Object.assign(vehicles,passSys);
 ctx.vehicles=vehicles;

 const fl=installFortLiberation(ctx);
 bus.emit('reset');
 // Spawn fort rebels (2 defenders)
 fl.update(0.1);
 assert.equal(fl.posts[0].rebels.length,2,'2 fort defenders spawned');

 // Honk [H] in the saloon -> recruits 1 rebel into passenger seat without cloning replacement
 vehicles.mine=saloon;
 bus.emit('vehicle:horn',{id:saloon.id,pos:saloon.body.pos.clone()});
 assert.equal(fl.copilot.active,true,'copilot recruited via horn');
 assert.equal(fl.copilot.current.state,'riding');
 assert.equal(fl.posts[0].rebels.length,1,'1 defender remains at fort');
 fl.update(0.1);
 assert.equal(fl.posts[0].rebels.length,1,'no instant clone spawned while copilot is out');

 // Drive 200 m away (> STREAM_OUT 105 m): fort rebels despawn, copilot survives!
 P.pos.set(220,0,0);
 saloon.body.pos.set(220,0,0);
 saloon.view.root.position.set(220,0,0);
 fl.update(0.1);
 assert.equal(fl.posts[0].rebels.length,0,'fort defenders streamed out past 105 m');
 assert.equal(fl.copilot.active,true,'recruited copilot survives STREAM_OUT');

 // Story passenger guard: canBoard rejects a second passenger ('taken')
 assert.equal(vehicles.canBoard(saloon,makeFakeActor(),{far:true}),'taken');

 // Civilian-blend discipline: calm enemy nearby -> copilot stays holstered & does NOT shoot
 const enemy={id:'patrol-1',alive:true,state:'patrol',pos:new THREE.Vector3(232,0,0),yielded:false,held:false,asleep:false};
 ctx.ai.enemies.push(enemy);
 vehicles.update(0.05);
 fl.update(0.1);
 const passSaloon=vehicles.passenger(saloon);
 assert.equal(passSaloon.pose.shoot,0,'stays calm and holstered during peaceful cruise');
 assert.equal(damageLog.length,0,'never breaks cover against calm patrol');

 // Combat starts! Saloon copilot leans out and fires AK bursts
 enemy.state='combat';ctx.ai.alert='combat';
 for(let i=0;i<15;i++){vehicles.update(0.05);fl.update(0.1)}
 assert.ok(passSaloon.pose.shoot>0.5,'leans out in saloon during combat');
 assert.ok(damageLog.some(d=>d.weapon==='ak'&&d.via==='damage'),'damaged hostile enemy from passenger seat');

 // Alight from saloon -> enters 'follow' mode, then dismiss & re-recruit into armed green scout jeep!
 fl.copilot.dismiss('test',{silent:true});
 assert.equal(fl.copilot.active,false);

 P.pos.set(0,0,0);
 scout.body.pos.set(3,0,2);scout.view.root.position.set(3,0,2);
 fl.update(0.1);
 assert.equal(fl.posts[0].rebels.length,2,'fort garrison restored after dismissal');

 vehicles.mine=scout;
 enemy.pos.set(3,0,-22);
 bus.emit('vehicle:horn',{id:scout.id,pos:scout.body.pos.clone()});
 assert.equal(fl.copilot.current.state,'riding');
 const beltBefore=scout.mount.belt;
 for(let i=0;i<12;i++){vehicles.update(0.05);fl.update(0.1)}
 const passScout=vehicles.passenger(scout);
 assert.equal(passScout.pose.turret,true,'rebel climbed onto roll-bar LMG in combat');
 assert.ok(scout.mount.belt<beltBefore,'rebel fired mounted LMG belt rounds');
 assert.ok(damageLog.some(d=>d.weapon==='lmg'),'dealt heavy mounted LMG damage');

 // Player presses [C] to take the gun -> rebel immediately yields turret back to passenger seat!
 vehicles.driver.post=true;
 bus.emit('vehicle:seat',{id:scout.id,gun:true});
 assert.equal(passScout.pose.turret,false,'rebel yielded turret immediately on [C]');
 fl.update(0.1);
 assert.equal(fl.copilot.current.onGun,false,'stays off turret while player mans gun');
});
