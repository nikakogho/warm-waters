import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {create as createWeapons} from '../src/weapons/index.js';
import {look} from '../src/ai/perception.js';
import {damageEngine} from '../src/city/convoy-disable.js';
import {baseDefense} from '../src/city/base-defense.js';
import {installTowerSearchlights} from '../src/city/tower-searchlights.js';
import {installBusStops} from '../src/city/bus-stops.js';
import {createSmoke} from '../src/weapons/smoke.js';

function makeBus(){
 const h=new Map();
 return {
  on(e,f){if(!h.has(e))h.set(e,[]);h.get(e).push(f)},
  emit(e,d){for(const f of h.get(e)||[])f(d)}
 }
}

function withFakeDom(fn){
 const prevDoc=globalThis.document;
 const noop=()=>{};
 const fakeCtx=new Proxy({createRadialGradient:()=>({addColorStop:noop}),createLinearGradient:()=>({addColorStop:noop}),getImageData:()=>({data:new Uint8ClampedArray(16)})},{get:(t,p)=>p in t?t[p]:noop});
 const fakeEl=()=>({width:64,height:64,style:{},classList:{add:noop,remove:noop,toggle:noop},getContext:()=>fakeCtx,append:noop,appendChild:noop,remove:noop,querySelector:()=>fakeEl(),querySelectorAll:()=>[fakeEl(),fakeEl()]});
 globalThis.document={createElement:fakeEl,getElementById:()=>null,body:fakeEl()};
 try{return fn()}finally{if(prevDoc===undefined)delete globalThis.document;else globalThis.document=prevDoc}
}

test('2 & Bonus A. Throwable Smoke Canister 3-way cycle, universal LOS concealment, convoy plume & [I] suppressor toggle',()=>{
 withFakeDom(()=>{
  const bus=makeBus();
  const scene=new THREE.Scene();
  scene.environment=new THREE.DataTexture(new Uint8Array(4),1,1);
  const cam=new THREE.PerspectiveCamera();
  cam.position.set(0,1.6,0);cam.updateMatrixWorld();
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
   ai:{raycast:()=>null,enemies:[],explosion(){}},
   player:{pos:new THREE.Vector3(0,0,0),vel:new THREE.Vector3(),eye:()=>new THREE.Vector3(0,1.6,0),yaw:0,pitch:0,alive:true,grounded:true,crouched:false,handsBusy:false,damage(){}}
  };
  const W=createWeapons(ctx);
  ctx.weapons=W;
  W.init();W.reset();
  // Finish prewarm
  W.lateUpdate(0.016,0.016);
  ctx.renderer.info.render.frame=2;
  W.lateUpdate(0.016,0.016);
  ctx.renderer.info.render.frame=3;

  // Smoke starts stocked and cycles 3 ways while holding [G]
  assert.equal(W.throwables.smoke,2,'starts with 2 smoke canisters');
  input._p.grenade=true;input._d.grenade=true;
  W.lateUpdate(0.1,0.1);
  assert.equal(W.throwable,'grenade');
  input._p.nextWeapon=true;W.lateUpdate(0.05,0.05);
  assert.equal(W.throwable,'molotov');
  input._p.nextWeapon=true;W.lateUpdate(0.05,0.05);
  assert.equal(W.throwable,'smoke','cycled cleanly to 3rd throwable smoke');

  // Throw smoke canister and let fuse deploy cloud
  input._d.grenade=false;
  for(let i=0;i<16;i++)W.lateUpdate(0.04,0.04);
  assert.equal(W.throwables.smoke,1,'consumed 1 smoke canister');
  for(let i=0;i<22;i++)W.lateUpdate(0.1,0.1);
  assert.equal(W.smoke.clouds.length,1,'smoke cloud deployed');

  // Universal perception.js LOS check (even with ctx.city undefined — campaign/replay parity!)
  const cloudPos=W.smoke.clouds[0].pos.clone();
  const A={
   ctx,t:5,D:{detection:1},bodies:[],
   los:()=>true,report(){},bodyFound(){},
   P:{active:true,pos:cloudPos.clone().add(new THREE.Vector3(0,0,-8)),eye:cloudPos.clone().add(new THREE.Vector3(0,1.6,-8)),chest:cloudPos.clone().add(new THREE.Vector3(0,1.1,-8)),vel:new THREE.Vector3(),speed:0,vis:1,lit:1,noise:0,hidden:false,carry:false}
  };
  const guard={
   id:'g1',type:'rifleman',state:'post',alive:true,asleep:false,awareness:0,sees:0,rate:0,calmT:0,lastSeen:-99,
   pos:cloudPos.clone().add(new THREE.Vector3(0,0,8)),
   eye:cloudPos.clone().add(new THREE.Vector3(0,1.6,8)),
   yaw:0,mem:{pos:new THREE.Vector3(),vel:new THREE.Vector3(),t:-99,known:false},wary:false,busy:false,bodyT:0
  };
  look(A,guard,0.2);
  assert.equal(guard.sees,0,'smoke canister blocks enemy sightline across campaign/replay/city');

  // Disabled military convoy engine also emits a real LOS-blocking smoke plume
  const truck={id:'convoy-1',i:1,engineMax:85,engineHp:20,mesh:{position:new THREE.Vector3(40,0,40)},dir:new THREE.Vector3(0,0,1)};
  damageEngine(ctx,truck,30,truck.mesh.position,'player');
  assert.ok(W.smoke.clouds.some(c=>c.id==='convoy:convoy-1'),'disabled convoy deploys LOS smoke plume');

  // Bonus A: Field Suppressor Screw/Unscrew Toggle ([I]) on AK + snapshot/restore
  W.select('ak');
  for(let i=0;i<20;i++)W.lateUpdate(0.05,0.05);
  assert.equal(W.attach('ak','suppressor'),true);
  assert.equal(W.def('ak').suppressed,true);
  assert.equal(W.def('ak').dmg,31);
  assert.equal(W.def('ak').loud,15);

  input._p.suppressor=true;
  W.lateUpdate(0.05,0.05);
  assert.equal(W.has('ak','suppressor'),false,'unscrewed in field');
  assert.equal(W.ownsAttach('ak','suppressor'),true,'ownership preserved while detached');
  assert.equal(!!W.def('ak').suppressed,false);
  assert.equal(W.def('ak').dmg,34);
  assert.equal(W.def('ak').loud,70);

  // Snapshot & restore preserves detached suppressor ownership
  const snap=W.snapshot();
  W.reset();
  W.restore(snap);
  assert.equal(W.has('ak','suppressor'),false);
  assert.equal(W.ownsAttach('ak','suppressor'),true);
  assert.equal(W.toggleSuppressor('ak'),'on');
  assert.equal(W.has('ak','suppressor'),true,'re-fitted cleanly in field');
  assert.equal(W.def('ak').loud,15);
 });
});

test('3. Hijackable Enemy Base Tripod HMGs work after gunner neutralized or power cut, fire belt rounds and dismount cleanly',()=>{
 const bus=makeBus();
 const scene=new THREE.Scene();
 const shotsFired=[];
 const input={
  _p:{},_d:{},
  pressed(k){const v=!!this._p[k];this._p[k]=false;return v},
  down(k){return !!this._d[k]}
 };
 const site={
  id:'vera-base',district:'vera',y:0,gunner:'gunner-1',
  at:(lx,lz,ly=0)=>new THREE.Vector3(lx,ly,lz),
  local:(x,z)=>[x,z],
  inside:()=>true,
  powerOff(){}
 };
 const gunner={id:'gunner-1',alive:true,baseMount:true,yielded:false,disarmed:false,held:false,asleep:false,eye:new THREE.Vector3(-27,1.6,33),actor:{rig:{},setWeaponVisible(){}}};
 const interactables=[];
 const P={
  pos:new THREE.Vector3(-27,0,33),vel:new THREE.Vector3(),yaw:0,pitch:0,
  mode:'walk',alive:true,grounded:true,handsBusy:false,carrying:false,cam:null,
  eye:()=>new THREE.Vector3(-27,1.6,33),addRecoil(){},
  addInteractable(o){interactables.push(o);return()=>{const i=interactables.indexOf(o);if(i>=0)interactables.splice(i,1)}}
 };
 const g={
  bus,scene,input,state:'playing',stats:{},player:P,
  city:{},
  audio:{playAt(){}},
  ui:{toast(){}},
  physics:{lineOfSight:()=>true},
  ai:{enemies:[gunner]},
  weapons:{
   lastShot:null,
   setHidden(){},
   fx:{muzzle(){},light(){}},
   ball:{fire(def,o,d,m){shotsFired.push({def,o,d,m})}}
  }
 };
 const bd=baseDefense(g,[site],{placed:new Map([['gunner-1',gunner]]),alerted:()=>false},()=>false,()=>false);
 bd.update(0.05,true);

 assert.equal(interactables.find(i=>i.id==='base-hmg-vera-base'),undefined,'no hijack prompt while live enemy gunner is on it');

 // Neutralize enemy gunner AND cut drive power — player can still manually man and fire!
 gunner.alive=false;
 const row=bd.rows.get(site);
 row.cut=true;
 bd.update(0.05,true);
 const manOffer=interactables.find(i=>i.id==='base-hmg-vera-base');
 assert.ok(manOffer&&manOffer.enabled(),'hijackable once gunner is neutralized (even with drive cut)');

 // Enter turret and fire
 manOffer.onUse();
 assert.equal(P.mode,'turret');
 assert.ok(bd.manned,'turret manned');
 const beltBefore=row.mount.belt;
 input._d.fire=true;
 for(let i=0;i<6;i++)bd.update(0.06,true);
 assert.ok(shotsFired.length>=2,'fired real LMG rounds from hijacked base tripod');
 assert.ok(row.mount.belt<beltBefore,'consumed finite HMG belt');
 assert.ok(P.cam,'first-person turret camera active');

 // Press [E] to dismount cleanly
 input._d.fire=false;
 for(let i=0;i<4;i++)bd.update(0.1,true);
 input._p.interact=true;
 bd.update(0.05,true);
 assert.equal(P.mode,'walk','cleanly dismounted back to walk mode');
 assert.equal(bd.manned,null);
 assert.equal(P.cam,null);
});

test('5. Shootable Night Watchtower Sweeping Volumetric Searchlights: 24 towers, stealth P.lit, smoke mask, shatter & blackouts',()=>{
 const bus=makeBus();
 const scene=new THREE.Scene();
 const smoke=createSmoke({scene,bus},{smoke(){}});
 const mkSite=(id,ox,oz)=>({
  id,district:'vera',
  at:(lx,lz,ly=0)=>new THREE.Vector3(ox+lx,ly,oz+lz)
 });
 const prisons=[0,1,2,3,4,5].map(i=>mkSite('p'+i,i*200,0));
 const bases=[0,1,2,3,4,5].map(i=>mkSite('b'+i,i*200,300));
 let blackout=false;
 const g={
  bus,scene,
  mission:{id:'stairs'},
  story:{roaming:true},
  world:{uptown:{prisons,bases}},
  player:{pos:new THREE.Vector3(0,0,0)},
  physics:{lineOfSight:()=>true,raycast:()=>null},
  audio:{playAt(){}},
  ui:{toast(){}},
  ai:{alert:'calm',noise(){}},
  weapons:{smoke,fx:{puffs(){},impact(){}},lastShot:{distance:120}},
  city:{
   weather:{daylight:0.15},
   subsurfaceHijack:{blackoutActive:()=>blackout},
   prisons:{sites:prisons.map(p=>({id:p.id,captured:false,fuseCut:false,blackout:false}))},
   bases:{sites:bases.map(b=>({id:b.id,captured:false,powerOff:false}))},
   requestSave(){}
  }
 };
 const ts=installTowerSearchlights(g);
 assert.equal(ts.towers.length,24,'6 prisons x 2 + 6 bases x 2 = 24 watchtowers');
 ts.update(0.1);

 // Standing inside tower 0's active night beam raises lightAt to 1
 const t0=ts.towers[0];
 const inBeam=t0.o.clone().addScaledVector(t0.d,18);
 inBeam.y=Math.max(0,inBeam.y-1.0);
 assert.equal(ts.lightAt(inBeam),1,'sweeping night searchlight exposes player in cone');

 // Deploying a Smoke Canister at player position masks them from the searchlight!
 smoke.deploy(inBeam,{radius:6.2,dur:14,dense:true});
 smoke.update(1.0);
 assert.equal(ts.lightAt(inBeam),-1,'smoke canister conceals player inside searchlight beam');
 smoke.reset();
 assert.equal(ts.lightAt(inBeam),1,'exposed again once smoke clears');

 // District blackout turns off the searchlight
 blackout=true;
 assert.equal(ts.lightAt(inBeam),-1,'blackout kills searchlight exposure');
 blackout=false;
 assert.equal(ts.lightAt(inBeam),1);

 // Shooting the watchtower lens shatters it & persists across snapshot/restore
 const dir=t0.o.clone().sub(new THREE.Vector3(0,1.6,0)).normalize();
 bus.emit('shot',{by:'player',pos:new THREE.Vector3(0,1.6,0),dir});
 assert.equal(ts.broken.has(t0.id),true,'player shot shattered watchtower searchlight');
 assert.equal(ts.lightAt(inBeam),-1,'shattered searchlight no longer illuminates');
 const snap=ts.snapshot();
 ts.restore({v:1,broken:[]});
 assert.equal(ts.broken.has(t0.id),false);
 ts.restore(snap);
 assert.equal(ts.broken.has(t0.id),true,'shattered lens persists across save/restore');
});

test('Bonus B. Tbilisi Kerbside Bus-Stop Shelters place 5 pavement shelters clearing parked cars with night canopy light',()=>{
 withFakeDom(()=>{
  const scene=new THREE.Scene();
  const road=[[0,0],[0,-100],[0,-200],[0,-300],[0,-400],[0,-500]];
  const stops=[
   {label:'Betlemi',x:0,z:-40},
   {label:'Freedom Square',x:0,z:-140},
   {label:'Rustaveli Metro',x:0,z:-240},
   {label:'Vera Park',x:0,z:-340},
   {label:'Lower funicular',x:0,z:-440}
  ];
  // Park a car on +1 side of Freedom Square so shelter chooses the clear -1 kerb!
  const parked=[{x:13.6,z:-140}];
  const g={
   scene,
   world:{uptown:{survey:true,stops,roads:[road],parked,ground:()=>0}},
   city:{weather:{daylight:0.2}}
  };
  const bs=installBusStops(g);
  assert.equal(bs.shelters.length,5,'all 5 transit stops receive shelters');
  for(const s of bs.shelters){
   assert.ok(Math.abs(s.pos.x)>13,'offset cleanly onto kerbside pavement away from road centerline');
  }
  const fs=bs.shelters.find(s=>s.label==='Freedom Square');
  assert.ok(Math.hypot(fs.pos.x-13.6,fs.pos.z+140)>10,'avoided parked car by choosing clear kerb');
  bs.update();
  assert.ok(fs.mesh.userData.strip.material.emissiveIntensity>1,'night canopy LED strip illuminates at night');
 });
});
