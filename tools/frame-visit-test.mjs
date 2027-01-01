import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Bus} from '../src/core/bus.js';
import {frameVisit} from '../src/city/frame-visit.js';
import {frameCars} from '../src/city/frame-cars.js';
import {createMarket} from '../src/city/shop-market.js';
import {destinations} from '../src/ui/directory.js';
import {category,locked} from '../src/ui/map-actions.js';
import {refusal} from '../src/city/passage.js';

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
function makeSite(){
 return {
  gate:{id:'camera',district:'rustaveli'},
  truck:V(0,0,0),yaw:0,
  desk:V(-4,0,6),tail:V(-1,0,4.6),counter:V(-3,0,5.5),wreck:V(-2,0,2),
  deskYaw:0,intro:V(12,0,40),introYaw:0,
  press:V(12,0,-21),audit:V(12,0,-14),pressYaw:0,
  stop:V(-8.6,0,-86),shop:V(-12.7,0,-86),service:V(-12.7,0,-82),shopYaw:0
 };
}

function makeTruck(m){
 const pos=m.pos.clone(),q=new THREE.Quaternion().setFromAxisAngle(V(0,1,0),m.yaw||0);
 return {
  id:m.id,m:{...m},health:320,wreck:false,burning:false,fire:0,running:false,by:'player',
  engine:1,blind:0,spare:1,ram:new Map(),
  body:{
   pos,q,q0:q.clone(),speed:0,dead:false,flips:0,
   wheels:[{air:1,leak:0},{air:1,leak:0},{air:1,leak:0},{air:1,leak:0}],
   kit:{extents:[1.45,3.8]},
   place(p,yaw=0){this.pos.copy(p);this.q.setFromAxisAngle(V(0,1,0),yaw);this.q0.copy(this.q)},
   axes(){}
  },
  view:{root:new THREE.Group(),burn(){},sync(){},windows:{panes:[],mend(){}}}
 };
}

function fixture({survey=true,replayId=null,liberated=false}={}){
 const bus=new Bus(),scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();
 const claimed=new Set(),awards=[],toasts=[],notes=[],subs=[],interactables=[];
 let saves=0,driverResets=0,claimedVehicle=null;
 const cars=[];
 const vehicles={
  cars,mine:null,
  driver:{reset(){driverResets++;vehicles.mine=null}},
  overhaul(){},
  adopt(m){
   let k=cars.find(c=>c.id===m.id);
   if(!k){k=makeTruck(m);cars.push(k)}
   else{Object.assign(k.m,m);k.body.place(m.pos,m.yaw);k.wreck=false;k.health=320;k.body.dead=false}
   return k
  }
 };
 const progression={
  cash:1000,level:10,
  claimed:k=>claimed.has(k),
  has:()=>false,
  award(k,o){if(claimed.has(k))return false;claimed.add(k);awards.push([k,o]);return true},
  spend(n){if(this.cash<n)return false;this.cash-=n;return true}
 };
 const city={
  progression,
  weather:{time:12,daylight:1},
  territories:{liberated:()=>liberated},
  army:{claimVehicle(id){claimedVehicle=id}},
  jobs:{target:()=>null},home:{target:()=>null,snapshot:()=>({})},
  chapters:{},occupation:{},activities:{target:()=>null,snapshot:()=>({})},
  requestSave(){saves++}
 };
 const player={
  pos:V(),alive:true,mode:'walk',grounded:true,handsBusy:false,carrying:false,blocked:false,binoculars:false,
  health:100,maxHealth:100,medkits:0,maxMedkits:3,
  addInteractable(item){interactables.push(item);return ()=>{const i=interactables.indexOf(item);if(i>=0)interactables.splice(i,1)}}
 };
 const world={
  bounds:new THREE.Box3(V(-5000,-100,-5000),V(5000,500,5000)),
  groundAt:()=>0,
  uptown:survey?{survey:true,layoutVersion:11,roads:[[[0,-120],[0,80]]],lanes:[]}:null
 };
 const g={
  bus,scene,camera,vehicles,city,player,world,replayId,state:'playing',
  mission:{id:'stairs'},story:{roaming:true},ai:{alert:'calm',enemies:[]},
  weapons:{holstered:true,current:{id:'pistol'}},canTravel:()=>true,
  ui:{toast:(t)=>toasts.push(t),note:(n)=>notes.push(n),subtitle:(a,b)=>subs.push([a,b])}
 };
 const site=survey?makeSite():null;
 let inspLost=false,inspWorking=true,camEnabled=[];
 const make={
  cars:frameCars,
  inspector:()=>({
   update(){},restore(){},snapshot(){},
   get lost(){return inspLost||liberated},
   get working(){return inspWorking&&!this.lost},
   get waiting(){return false}
  }),
  camera:(g,site,s,cars,inspector,onExpose)=>({
   update(dt,en){camEnabled.push(en)},
   restore(){},
   expose:()=>onExpose()
  }),
  shop:(g,site,s)=>({
   update(){},restore(){},
   get locations(){
    const out=[];
    if(s.delivered)out.push({id:'frame-sew',x:site.service.x,z:site.service.z,district:'rustaveli',label:'Needle Co-op',status:'Open',summary:'Sewing'});
    if(s.published)out.push({id:'frame-audit',x:site.audit.x,z:site.audit.z,district:'rustaveli',label:'Press desk',status:'Gate reports',summary:'Audit'});
    return out
   }
  })
 };
 const visit=city.honestFrame=frameVisit(g,site,make);
 const use=id=>{
  const item=interactables.find(a=>a.id==='frame-'+id);
  assert.ok(item,'missing interactable '+id);
  player.pos.copy(item.pos);
  assert.ok(item.enabled(),'interactable disabled: '+id);
  item.onUse()
 };
 return {g,city,player,vehicles,bus,visit,site,awards,toasts,notes,subs,interactables,use,
  get saves(){return saves},get driverResets(){return driverResets},get claimedVehicle(){return claimedVehicle},
  get camEnabled(){return camEnabled},setLost(v){inspLost=v},setWorking(v){inspWorking=v}}
}

test('Photo then press then truck delivery pays 180 XP once and exposes map categories cleanly',()=>{
 const f=fixture();
 f.visit.update(.05);
 assert.equal(f.claimedVehicle,'army-camera-b');
 assert.equal(f.vehicles.cars.length,1);
 assert.equal(f.vehicles.cars[0].id,'frame-truck');
 // Before starting: truck door is denied, map shows job lead in Story & jobs
 assert.match(f.vehicles.cars[0].m.entry().deny,/clipping/i);
 const before=destinations(f.g,false).filter(q=>q.id==='honest-frame');
 assert.equal(before.length,1);
 assert.equal(category(before[0]),'Story & jobs');
 assert.ok(!locked(before[0]));

 // Start via clipping, expose negative, publish at press -> 180 XP once
 f.use('start');
 assert.equal(f.visit.state.started,true);
 assert.match(f.vehicles.cars[0].m.entry().text,/Lose the photograph/i);
 assert.equal(f.visit.camera.expose(),true);
 assert.equal(f.visit.state.negative,true);
 assert.equal(f.vehicles.cars[0].m.entry(),null); // no warning once negative exists

 // Active pursuit / wanted blocks press publication until calm
 f.city.occupation.wanted=2;
 const printItem=f.interactables.find(a=>a.id==='frame-print');
 f.player.pos.copy(printItem.pos);
 assert.equal(printItem.enabled(),false);
 f.city.occupation.wanted=0;

 f.use('print');
 assert.equal(f.visit.state.published,true);
 assert.deepEqual(f.awards,[['job:honest-frame',{xp:180}]]);

 // Steal truck, drive to Needle Co-op bay, unload on foot -> NO second 180 XP payout
 f.bus.emit('vehicle:enter',{id:'frame-truck'});
 assert.equal(f.visit.state.departed,true);
 f.visit.cars.truck.body.pos.copy(f.site.stop);
 f.use('return');
 assert.equal(f.visit.state.delivered,'truck');
 assert.equal(f.awards.length,1);

 // Map now shows Needle Co-op & Press desk under Shops & leisure, no remaining job leads
 const after=destinations(f.g,false);
 assert.equal(after.filter(q=>q.id==='honest-frame'||q.id==='frame-press').length,0);
 const services=after.filter(q=>q.id==='frame-sew'||q.id==='frame-audit');
 assert.equal(services.length,2);
 for(const s of services)assert.equal(category(s),'Shops & leisure')
});

test('Wreck blocks Giorgi garage rebuild, spawns one salvage roll, enforces travel guard, and survives save/restore',()=>{
 const f=fixture();
 f.visit.update(.05);
 f.use('start');
 const truck=f.visit.cars.truck;

 // Wreck truck -> spill created, departed=true, Giorgi garage refuses rebuild
 truck.wreck=true;truck.health=0;truck.fire=0;
 f.visit.update(.05);
 assert.equal(f.visit.state.departed,true);
 assert.ok(f.visit.cars.spill);
 const market=createMarket(f.g);
 const offers=market.offers({id:'car',x:truck.body.pos.x,z:truck.body.pos.z});
 assert.equal(offers.some(o=>o.key==='rebuild.frame-truck'),false);
 assert.equal(offers.some(o=>o.key==='frame-truck'),false);

 // Pick up roll on foot -> active=true blocks resistance fast travel; entering a car drops it back
 f.use('roll');
 assert.equal(f.visit.state.carrying,true);
 assert.equal(f.visit.active,true);
 f.city.territories.liberated=()=>true;
 assert.equal(refusal(f.g,'vera'),'Deliver the cloth roll first.');
 f.bus.emit('vehicle:enter',{id:'liberty-saloon'});
 assert.equal(f.visit.state.carrying,false);
 assert.equal(f.visit.active,false);

 // Pick up again, snapshot & restore onto a fresh instance -> single truck, wreck + spill + carrying preserved
 f.use('roll');
 const snap=f.visit.snapshot();
 const f2=fixture();
 f2.visit.restore(snap);
 f2.visit.update(.05);
 assert.equal(f2.vehicles.cars.filter(c=>c.id==='frame-truck').length,1);
 assert.equal(f2.visit.cars.truck.wreck,true);
 assert.equal(f2.visit.state.carrying,true);
 assert.ok(f2.visit.cars.spill);
 // Deliver salvaged roll
 f2.use('return');
 assert.equal(f2.visit.state.delivered,'roll');
 assert.equal(f2.visit.state.carrying,false);
 assert.equal(f2.awards.length,1)
});

test('Reset preserves single truck identity, clears stale spill on healthy restore, and liberation stops viewfinder',()=>{
 const f=fixture();
 f.visit.update(.05);
 f.use('start');
 const truck=f.visit.cars.truck;
 f.vehicles.mine=truck;
 truck.wreck=true;truck.health=0;
 f.visit.update(.05);
 assert.ok(f.visit.cars.spill);

 // Simulate reset + restore of a pre-wreck save while sitting in truck
 f.bus.emit('reset');
 f.visit.restore({started:true});
 f.visit.update(.05);
 assert.equal(f.driverResets,1);
 assert.equal(f.vehicles.cars.filter(c=>c.id==='frame-truck').length,1);
 assert.equal(f.visit.cars.truck.wreck,false);
 assert.equal(f.visit.cars.spill,null);

 // Inspector lost / district liberated stops viewfinder and removes photo warning on truck door
 f.camEnabled.length=0;
 f.visit.update(.05);
 assert.equal(f.camEnabled.at(-1),true);
 assert.match(f.visit.cars.truck.m.entry().text,/Lose the photograph/i);
 f.setLost(true);
 f.visit.update(.05);
 assert.equal(f.camEnabled.at(-1),false);
 assert.equal(f.visit.cars.truck.m.entry(),null)
});

test('Compact archives state without pins and replay stays isolated',()=>{
 const f=fixture();
 f.visit.update(.05);
 f.use('start');
 f.visit.camera.expose();
 const saved=f.visit.snapshot();

 const compact=fixture({survey:false});
 assert.deepEqual(compact.visit.locations,[]);
 assert.equal(compact.visit.target(),null);
 compact.visit.restore(saved);
 assert.deepEqual(compact.visit.snapshot(),saved);

 const replay=fixture({survey:true,replayId:'stairs'});
 assert.deepEqual(replay.visit.locations,[]);
 assert.equal(replay.visit.target(),null);
 replay.visit.restore(saved);
 assert.equal(replay.visit.snapshot(),undefined)
});
