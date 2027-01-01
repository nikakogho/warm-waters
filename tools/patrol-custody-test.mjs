import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Group,Mesh,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {create} from '../src/ai/index.js';
import {readHull} from '../src/city/convoy-optics.js';
import {installSeats} from '../src/city/crew-seats.js';
import {installCapture} from '../src/city/capture.js';
import {groupTraffic} from '../src/city/army-traffic.js';
import {patrolCustody} from '../src/city/patrol-custody.js';

const V=(...v)=>new Vector3(...v);
function setup(army='apc',call=false,full=false){
 const bus=new Bus(),van={id:'east-transport',body:{pos:V(0,0,6.1),B:V(1,0,0)}};
 const road={district:'liberty',length:200,step:1,pts:Array.from({length:200},(_,i)=>V(0,0,i))};
 const traffic=[null,null,army,'truck'].map((kind,i)=>{
  const s=[110,130,0,80][i],mesh=new Mesh();
  mesh.position.copy(road.pts[s]);
  return {id:'patrol-'+i,i,army:kind,extra:i>1,mesh,s,road,width:1.45,half:3.5,dir:V(0,0,1),
    speed:0,stop:0,shift:0,fire:0,health:230,max:390}
 });
 const [,,a,b]=traffic,group={army:[army,'truck'],call,members:[a,b],state:'out'};
 const head=army==='apc'?V(.65,2.202,1.12):V(.51,2.411,1.56),eye=V(6.6,1.6,head.z);
 let key=false;
 const g={bus,stats:{},mission:{id:'stairs'},story:{roaming:true},difficulty:{enemyHealth:1},
  world:{groundAt:()=>0,MAP:{city:true},uptown:{survey:true},markers:{enemySpawns:[]}},
  actors:{spawn:()=>({root:new Group(),play(){},setWeaponVisible(){}})},physics:{lineOfSight:()=>true,raycast:()=>null,depenetrate(){}},
  vehicles:{cars:[van],raycast:()=>({point:head,crewSeat:0,convoy:a.id})},city:{life:{traffic}},
  player:{alive:true,mode:'walk',pos:V(6.6,0,head.z),pitch:Math.atan2(head.y-eye.y,eye.x-head.x),yaw:Math.PI/2,addInteractable:()=>()=>{}},
  weapons:{current:{mag:1},aiming:true},input:{down:()=>false,pressed:k=>k==='order'&&key},
  ui:{toast(){},subtitle(){},prompt(){}}};
 const ai=g.ai=create(g),A=ai.debug;
 ai.isReal=true;A.running=true;A.t=5;
 Object.assign(A.P,{active:true,pos:g.player.pos,eye});
 A.paths={snap:v=>v.clone(),cancel(){},ok:()=>true,clear2:()=>true};
 for(const m of group.members)m.crew=installSeats(g,m,new BoxGeometry());
 a.crew.restore({driver:1,second:0});
 g.world.uptown.army={loops:[road]};
 const custody=full?groupTraffic(g,traffic,[group]):patrolCustody(g,[group],[road]);
 if(full)g.city.life.capture=installCapture(g,traffic,null,()=>assert.fail('supply pair changed'),custody);
 function order(){
  key=true;
  for(let j=0;j<14;j++){
   A.t+=.05;A.yields.update();key=false
  }
 }
 const block=(n=5)=>a.crew.roadblock?.(n,van);
 return {g,ai,group,a,b,custody,van,block,order}
}
for(const kind of ['apc','truck'])test(kind+' driver keeps his injury, seat and identity through retirement',()=>{
 const s=setup(kind);
 s.block(4.9);assert.equal(s.a.crew.isolated,false);
 s.block(.2);assert.equal(s.a.crew.isolated,true);s.order();
 const e=s.ai.enemies[0];assert.ok(e?.yielded);assert.equal(e.health,e.maxHealth/2);
 assert.ok(s.a.driverOut&&s.a.crew.empty);
 const r=setup(kind),saved=s.custody.snapshot().reservation;
 r.custody.reset(saved);r.custody.reset(saved);r.block();
 assert.equal(r.ai.enemies.length,1);assert.equal(r.ai.enemies[0].id,e.id);
 assert.equal(r.b.s,80);assert.equal(r.a.health,230);assert.ok(r.a.crew.driverOutside);
 r.ai.tie(r.ai.enemies[0]);
 assert.match(readHull(r.a,r.g.city.life),/Ignition locked/);
 r.custody.retire(r.group);
 const archived=r.custody.snapshot().reservation;
 assert.equal(archived.id,undefined);assert.equal(archived.custody.length,1);
 const t=setup(kind);t.custody.reset(archived);t.custody.update();t.a.crew.restore();t.block();t.custody.update();
 assert.equal(t.ai.enemies.length,1);assert.ok(t.ai.enemies[0].tied);assert.equal(t.a.crew.demand,undefined)
});
test('one reservation, real escort support and road eligibility',()=>{
 const s=setup();s.b.mesh.position.z=23;s.block();
 assert.equal(s.a.crew.driverStatus,'Escort nearby');
 s.b.crew.roadblock(5,s.van);assert.equal(s.b.crew.demand,undefined);s.order();
 assert.equal(s.ai.enemies.length,0);
 const invalid=s.custody.snapshot().reservation;invalid.members[1].s=500;
 const t=setup();t.custody.reset(invalid);assert.equal(t.custody.snapshot(),undefined)
});
test('protected passengers, story beats, moving vehicles and raids never grant a reservation',()=>{
 for(const alter of [s=>s.g.city.chapters={running:true},s=>s.a.prisoners=1,s=>s.a.speed=2,s=>s.g.story.roaming=false,
   s=>s.g.city.armyRaids={scene:{}},s=>s.a.berth={},s=>s.g.replayId='stairs']){
  const s=setup();alter(s);s.block();assert.equal(s.custody.snapshot(),undefined,String(alter))
 }
 const r=setup('truck',true);r.block();assert.equal(r.a.crew.demand,undefined)
});
test('background vehicle inspections cannot cancel a deployment, player inspections can',()=>{
 const s=setup();s.block(4);
 s.g.city.roadInspections={active:{car:'taxi'}};
 s.block(1.1);assert.ok(s.a.crew.isolated);
 s.g.city.occupation={inspection:{active:true}};
 s.block(.1);assert.ok(!s.a.crew.isolated)
});
test('an intact convoy resumes transient scheduling when the obstruction clears',()=>{
 const s=setup();s.a.crew.restore();s.block(1);
 assert.ok(s.custody.snapshot().reservation);
 s.a.crew.roadblock(2.2,null);s.custody.update();
 assert.equal(s.custody.snapshot(),undefined);assert.equal(s.a.crew.demand,undefined);
 s.block(1);assert.equal(s.custody.snapshot().reservation.id,s.a.id)
});

for(const kind of ['apc','truck'])test(kind+' can be taken once after tying the driver, preserves escort and prisoner across load',()=>{
 const {g,a,b,group,block,order,ai,custody}=setup(kind,false,true);
 const capture=g.city.life.capture,paint=kind==='apc'?kind:'shuttle';
 block(5.1);order();
 const e=ai.enemies[0];assert.ok(e?.yielded);
 assert.equal(capture.temporary(a),false);
 ai.tie(e);assert.ok(capture.temporary(a));
 const k={id:'patrol-ride-'+paint,m:{temporary:true,paint},body:{pos:a.mesh.position.clone()}};
 const seen=[];g.bus.on('vehicle:seized',ev=>seen.push(ev));
 g.vehicles.cars.push(k);
 assert.ok(capture.takeTemporary(a,k));assert.ok(!capture.takeTemporary(a,k));
 assert.equal(seen.length,1);assert.equal(seen[0].car,k);assert.equal(seen[0].from,a.id);
 assert.ok(seen[0].pos.equals(k.body.pos));assert.ok(a.away&&!a.mesh.visible&&!b.away);
 assert.equal(group.state,'out');assert.equal(b.mesh.position.z,80);
 assert.equal(b.crew.snapshot().driver,2);
 const saved=custody.snapshot();assert.doesNotMatch(JSON.stringify(saved),/patrol-ride-/);
 assert.equal(saved.reservation.custody[0].id,a.id);
 const r=setup(kind,false,true);r.g.city.territories={liberated:()=>false};
 r.custody.reset(saved);r.custody.update(.1);
 assert.equal(r.ai.enemies.length,1);assert.ok(r.ai.enemies[0].tied);assert.equal(r.ai.enemies[0].id,e.id);
 assert.ok(r.a.away)
});
test('inspections, scripts and unsafe hulls keep the ignition locked',()=>{
 for(const alter of [s=>s.g.city.chapters={inside:true},s=>s.g.city.occupation={inspection:{active:true}},
   s=>s.a.prisoners=1,s=>s.a.speed=-1,s=>s.a.health=80,s=>s.a.detonate=true,s=>s.a.fire=1,
   s=>s.a.away=true,s=>s.g.city.armyRaids={scene:{}},s=>s.a.berth={},s=>s.g.replayId='stairs']){
  const s=setup('apc',false,true);s.a.crew.hit(0,50,'player');
  assert.ok(s.g.city.life.capture.temporary(s.a));alter(s);
  assert.equal(s.g.city.life.capture.temporary(s.a),false,String(alter))
 }
 const r=setup('truck',true,true);r.a.crew.hit(0,50,'player');assert.ok(!r.g.city.life.capture.temporary(r.a))
});
test('partial patrols cannot be persisted over a missing vehicle, existing reservations prevent sibling theft',()=>{
 const s=setup('apc',false,true);s.a.crew.hit(0,50,'player');
 const k={id:'patrol-ride-apc',m:{temporary:true,paint:'apc'}};
 s.g.vehicles.cars.push(k);assert.ok(s.g.city.life.capture.takeTemporary(s.a,k));
 s.g.player.pos.z=77;s.b.crew.roadblock(1,s.van);
 assert.equal(s.custody.snapshot().reservation,undefined);
 const r=setup('apc',false,true);r.b.crew.restore({driver:0,second:0});r.block(1);
 assert.equal(r.custody.snapshot().reservation.id,r.a.id);
 assert.ok(!r.g.city.life.capture.temporary(r.b))
});
test('temporary obstructions keep investigator state without serializing the temporary vehicle',()=>{
 const s=setup('apc',false,true);
 s.a.crew.restore();s.van.id='patrol-ride-apc';s.van.m={temporary:true};
 s.block(5.2);const saved=s.custody.snapshot();
 assert.equal(saved.reservation.members[0].crew.away.blocker,'');
 assert.doesNotMatch(JSON.stringify(saved),/patrol-ride-/)
});

test('a search, tracked plate and nearby armed escort do not lock an abandoned patrol cab',()=>{
 const s=setup('apc',false,true);
 s.a.crew.hit(0,50,'player');
 s.ai.alert='combat';s.g.city.life.alerted=true;
 s.g.city.occupation={wanted:true,heat:3,trackedPlate:'taxi'};s.b.mesh.position.z=25;
 assert.ok(s.g.city.life.capture.temporary(s.a));
 s.a.crew.restore({driver:0,second:1,wait:2});
 assert.ok(!s.g.city.life.capture.temporary(s.a))
});
