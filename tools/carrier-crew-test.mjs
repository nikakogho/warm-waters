import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Scene,Vector3} from 'three';
import {installLife} from '../src/city/life.js';
import {installPosts} from '../src/city/posts.js';
import {create} from '../src/ai/index.js';
import {Bus} from '../src/core/bus.js';

const V=(...v)=>new Vector3(...v);
function game(){
 const bus=new Bus(),eye=V(6.6,1.6,1.12);
 const g={scene:new Scene(),bus,stats:{},state:'playing',mission:{id:'stairs'},story:{roaming:true},
  difficulty:{enemyHealth:1},world:{groundAt:()=>0,MAP:{city:true},uptown:{survey:true},markers:{enemySpawns:[]}},
  actors:{spawn:()=>({root:new Group(),play(){},setMove(){},setWeaponVisible(){}})},
  physics:{lineOfSight:()=>true,raycast:()=>null,depenetrate(){}},vehicles:{cars:[],raycast:()=>null},city:{},
  player:{alive:true,mode:'walk',pos:V(6.6,0,1.12),eye:()=>eye,pitch:Math.atan2(.602,5.95),yaw:Math.PI/2,addInteractable:()=>()=>{}},
  weapons:{current:{mag:1},aiming:true,fx:{},enemyFire(){}},input:{down:()=>false,pressed:()=>false},
  ui:{toast(){},subtitle(){},prompt(){}}};
 const ai=g.ai=create(g),A=ai.debug;
 ai.isReal=true;A.running=true;A.t=5;
 Object.assign(A.P,{active:true,pos:g.player.pos,eye});
 A.paths={snap:v=>v.clone(),cancel(){},ok:()=>true,clear2:()=>true};
 const life=g.city.life=installLife(g),[apc,truck]=life.traffic;
 for(const a of [apc,truck]){
  a.mesh.position.set(0,0,a.i*100);a.mesh.rotation.set(0,0,0);a.mesh.visible=true;
  a.speed=a.stop=0;a.dir.set(0,0,1)
 }
 const van={id:'blocker',body:{pos:V(0,0,6.1),B:V(1,0,0)}};
 g.vehicles.cars=[van];
 function order(){
  for(let j=0;j<14;j++){
   g.input.pressed=k=>j===0&&k==='order';
   A.t+=.05;A.yields.update()
  }
 }
 return {g,bus,apc,truck,life,order,van}
}

test('the actual carrier hatch yields one prisoner with an isolated driver, a safe step and sustained aim',()=>{
 const {g,apc,truck,order,van}=game();
 apc.crew.restore({driver:1,second:0});
 apc.crew.roadblock(5,van);
 truck.mesh.position.z=14;order();assert.equal(g.ai.enemies.length,0);
 truck.mesh.position.z=100;
 g.physics.lineOfSight=()=>false;order();assert.equal(g.ai.enemies.length,0);
 g.physics.lineOfSight=()=>true;
 g.ai.debug.paths.clear2=()=>false;order();assert.equal(g.ai.enemies.length,0);
 g.ai.debug.paths.clear2=()=>true;
 assert.ok(apc.crew.isolated);
 order();assert.equal(g.ai.enemies.length,1);
 const e=g.ai.enemies[0];
 assert.ok(e.yielded&&apc.crew.empty&&apc.crew.driverOutside);
 assert.equal(e.health,e.maxHealth/2);
 assert.equal(e.id,'roadblock-driver-boulevard-apc');
 const next=game();
 next.apc.crew.restore(apc.crew.snapshot());next.apc.crew.roadblock(.1,null);
 assert.equal(next.g.ai.enemies.length,1);
 next.g.ai.tie(next.g.ai.enemies[0]);assert.ok(!next.apc.crew.driverOutside);
 assert.ok(next.apc.crew.empty);
});

test('hull cover blocks hit markers, exposed seats respond and a relief driver can be hit while rising',()=>{
 const {g,bus,apc}=game(),hits=[],roles=[];
 bus.on('weapon:hit',e=>hits.push(e));bus.on('city:crewDown',e=>roles.push(e.role));
 function shot(y){
  bus.emit('shot',{by:'player',weapon:'carbine'});
  const h=g.vehicles.raycast(V(6,y,1.12),V(-1,0,0),9);
  assert.ok(h);bus.emit('impact',h)
 }
 shot(1.25);assert.equal(hits.length,0);
 shot(2.17);assert.deepEqual(roles,['driver']);assert.ok(hits[0].killed);
 apc.crew.update(5.96);shot(2.12);apc.crew.update(1);
 assert.deepEqual(roles,['driver','gunner']);assert.equal(g.stats.hits,2);
 assert.ok(apc.crew.empty&&apc.gunnerOut&&apc.driverOut);
});

test('a lost passenger cannot return or swap places, a wounded survivor persists and unloading remains guarded',()=>{
 const {life}=game(),t=life.transport;
 assert.ok(t.dispatch({x:-308,z:-407},[{id:'one',type:'rifleman'},{id:'two',type:'heavy'}]));
 assert.ok(!t.hitRider('two',42).killed);
 assert.ok(t.hitRider('one',42).killed);
 assert.equal(t.hitRider('one',42),undefined);
 assert.deepEqual(t.manifest,[{id:'two',type:'heavy',side:1,wounds:2}]);
 const u=game().life.transport;
 u.restore(t.snapshot());assert.deepEqual(u.manifest,t.manifest);
 assert.equal(u.release('two'),false);assert.ok(u.hitRider('two',5).killed);
 assert.equal(u.stop,null);assert.deepEqual(u.manifest,[]);
});
test('rear seat fire reaches only the exposed rider, anti-duplicate ticket survives a follow-up blast',()=>{
 const {g,bus,life,truck}=game(),t=life.transport;
 g.world.uptown.survey=false;
 const posts=installPosts(g),losses=[],feedback=[];
 bus.on('city:riderDown',e=>losses.push(e.id));bus.on('weapon:hit',e=>feedback.push(e));
 assert.ok(t.dispatch({x:-308,z:-407},[{id:'one',type:'rifleman'},{id:'two',type:'rifleman'}]));
 truck.mesh.getObjectByName('Rolled rear curtain').scale.y=.065;
 const eye=V(-.52,2.37,94);
 const h=g.vehicles.raycast(eye,V(0,0,1),8);
 assert.ok(h);
 bus.emit('shot',{by:'player',weapon:'carbine'});bus.emit('impact',h);bus.emit('impact',h);
 assert.equal(posts.snapshot().losses,1);assert.deepEqual(losses,['one']);assert.equal(feedback.length,1);
 assert.equal(truck.health,truck.max);
 assert.equal(truck.mesh.getObjectByName('Replacement two').position.x,.52);
 bus.emit('explosion',{by:'player',radius:6,pos:truck.mesh.position.clone()});
 assert.ok(truck.wreck);assert.deepEqual(t.manifest.map(q=>q.id),['two']);
});
