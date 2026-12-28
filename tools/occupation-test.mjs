import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {installOccupation,districtAt} from '../src/city/occupation.js';
const gate=new Vector3(-300,10,-349);
function fixture(influence=0,vanish=false){
 const calls=[],g={ui:{},state:'playing',mission:{id:'stairs'},bus:new Bus(),
  player:{alive:true,pos:gate.clone(),eye(){return this.pos.clone().setY(11.6)}},
  vehicles:{mine:null},world:{groundAt:()=>10},physics:{lineOfSight:()=>true},
  ai:{enemies:[],respondToReport(report,index,n){calls.push([report.clone(),index,n]);return 2}},
  city:{progression:{influence:{rustaveli:influence},has:key=>key==='vanish'&&vanish}}};
 g.bus.onError=e=>{throw Error(e)};
 const desk=installOccupation(g);
 const advance=(s)=>{for(let i=0;i<Math.round(s*10);i++)desk.update(.1)};
 const emit=(event,d={})=>g.bus.emit(event,{by:'player',pos:gate,...d});
 return {g,desk,advance,emit,calls}
}
test('only observed offences count; crossing districts does not clear an alert',()=>{
 const {desk,advance,emit,g,calls}=fixture();
 emit('shot');emit('enemy:killed',{stealth:true});emit('city:convoyHit',{by:'enemy'});
 assert.equal(desk.heat,0);
 emit('city:convoyHit');emit('city:convoyDown');advance(.4);
 assert.equal(desk.heat,3);assert.equal(calls.length,1);
 g.player.pos.set(-13,0,15);advance(1);
 assert.equal(desk.wanted,true);
 assert.deepEqual(calls[0][0],gate);
 advance(22);assert.equal(desk.heat,0)
});
test('cooldown limits automatic fire and backup even in lockdown',()=>{
 const {desk,advance,emit,calls}=fixture();
 for(let i=0;i<15;i++)emit('city:convoyHit');
 assert.equal(desk.heat,2);
 for(let i=0;i<24;i++){advance(2);emit('city:convoyHit')}
 assert.equal(desk.heat,5);assert.equal(calls.length,2);
 advance(60);assert.equal(desk.wanted,false)
});
test('plate recognition checks the actual car and respects disabled cameras',()=>{
 const {desk,advance,emit,g}=fixture();
 g.vehicles.mine={id:'car1'};
 emit('city:convoyHit');g.vehicles.mine={id:'car2'};
 advance(30);assert.equal(desk.wanted,false);
 const saved=desk.snapshot();assert.equal(saved.tracked,'car1');
 desk.restore(saved);g.vehicles.mine={id:'car1'};advance(.3);
 assert.equal(desk.wanted,true);
 emit('city:cameraOff');advance(30);assert.equal(desk.wanted,false)
});
test('concealment and neighbourhood support shorten searches',()=>{
 const base=fixture(),supported=fixture(100),talent=fixture(0,true);
 for(const {desk,g,advance,emit} of [base,supported,talent]){
  g.player.hidden=true;emit('alarm:triggered');advance(14);
  assert.equal(desk.snapshot().pressure.rustaveli,1);
  assert.equal(districtAt(g.player.pos),'rustaveli')
 }
 assert.equal(base.desk.wanted,true);assert.equal(supported.desk.wanted,false);
 assert.equal(talent.desk.wanted,false)
});
test('speed camera response is not doubled, and a secured garrison stops reporting',()=>{
 const {desk,g,advance,emit,calls}=fixture();
 emit('city:patrol');emit('city:convoyHit');advance(.3);
 assert.equal(calls.length,0);
 g.mission.id='baths';emit('ai:sighting',{target:[-30,24,5]});emit('outpost:cleared');
 assert.equal(desk.wanted,false)
});

test('civilian wrecks require a working camera or an escort with line of sight',()=>{
 const {desk,g,emit}=fixture();
 g.physics.lineOfSight=()=>false;
 emit('city:trafficWreck');assert.equal(desk.heat,0);
 g.physics.lineOfSight=()=>true;
 emit('city:cameraOff');emit('city:trafficWreck');assert.equal(desk.heat,0);
 g.city.life={traffic:[{i:0,wreck:false,mesh:{position:gate}}]};
 emit('city:trafficWreck');assert.equal(desk.heat,3)
});

test('real AI only places reserves in concealed approaches after Stairs and caps reinforcements',async()=>{
 const {create}=await import('../src/ai/index.js');
 const {g}=fixture();
 g.world.MAP={city:true};g.story={roaming:false};g.difficulty={enemyHealth:1};
 g.actors={spawn:()=>({root:{position:new Vector3(),rotation:{y:0}}})};
 const ai=create(g);
 ai.debug.running=true;ai.debug.paths={snap:v=>v.clone(),cancel(){}};
 assert.equal(ai.respondToReport(gate,0,5),0);
 g.story.roaming=true;
 assert.equal(ai.respondToReport(gate,0,5),0);
 g.physics.lineOfSight=()=>false;
 assert.equal(ai.respondToReport(gate,0,5),2);
 assert.deepEqual(ai.enemies.map(e=>e.type),['rifleman','heavy']);
 assert.ok(ai.enemies.every(e=>e.reinf&&e.state==='search'&&e.pos.distanceTo(gate)>24));
 assert.equal(ai.respondToReport(gate,1,5),0);
 for(const e of ai.enemies)e.alive=false;
 assert.equal(ai.respondToReport(gate,3,5),0)
});

function street(){
 const f=fixture(),{g}=f,alarms=[];
 g.weapons={holstered:false,aiming:false};g.player.mode='walk';
 const pos=gate.clone();pos.z+=12;
 const car={i:0,mesh:{position:pos},dir:new Vector3(0,0,-1)};
 g.city.life={traffic:[car]};
 g.bus.on('city:brandish',e=>alarms.push(e));
 return {...f,car,alarms}
}
test('convoy gives time to holster, then radios and escalates if the gun is aimed',()=>{
 const {g,desk,advance,alarms}=street();
 advance(1.9);assert.equal(desk.wanted,false);
 g.weapons.holstered=true;advance(3);assert.equal(alarms.length,0);
 g.weapons.holstered=false;advance(2.5);
 assert.equal(desk.heat,2);assert.equal(alarms.length,1);
 assert.equal(alarms[0].observer,'boulevard-apc');
 g.weapons.aiming=true;advance(.4);
 assert.equal(alarms.length,2);assert.equal(alarms[1].aimed,true);
 assert.ok(desk.heat>=3)
});
test('walls, distance, rear arc, normal driving and wrecked vehicles prevent detection',()=>{
 const {g,car,advance,alarms}=street();
 g.weapons.aiming=true;
 g.physics.lineOfSight=()=>false;advance(4);g.physics.lineOfSight=()=>true;
 car.mesh.position.z+=60;advance(4);car.mesh.position.z-=60;
 car.dir.z=1;advance(4);car.dir.z=-1;
 g.vehicles.mine={id:'taxi'};advance(4);g.vehicles.mine=null;
 car.wreck=true;advance(4);car.wreck=false;
 car.i=2;advance(4);car.i=1;
 assert.equal(alarms.length,0);
 advance(.4);assert.equal(alarms[0].observer,'boulevard-truck')
});
test('neutral street posts check facing and visibility before reacting to aim',()=>{
 const {g,car,advance,alarms,desk}=street();
 car.wreck=true;
 const e={streetPost:true,id:'post-1',pos:car.mesh.position,alive:true,yaw:Math.PI};
 g.ai.enemies=[e];g.weapons.aiming=true;advance(4);
 e.yaw=0;g.player.hidden=true;advance(4);
 g.player.hidden=false;g.player.binoculars=true;advance(4);
 g.player.binoculars=false;e.pos.y+=15;advance(4);
 assert.equal(alarms.length,0);
 e.pos.y-=15;advance(.4);
 assert.equal(alarms[0].observer,'post-1');assert.equal(desk.heat,3)
});

test('the watch warning is visible only during the challenge and clears on holstering',()=>{
 let panel;
 const ui={append(el){panel=el},classList:{contains:()=>false}};
 globalThis.document={getElementById:id=>id==='ui'?ui:null,createElement:()=>({style:{}})};
 try{
  const {g,advance}=street();
  advance(1.35);
  assert.equal(panel.id,'city-watch');assert.equal(panel.hidden,false);
  assert.match(panel.textContent,/Holster/);
  g.weapons.holstered=true;advance(.4);assert.equal(panel.hidden,true);
  g.weapons.holstered=false;advance(2.65);
  assert.equal(panel.hidden,false);assert.match(panel.textContent,/Search/);
  g.bus.emit('state',{state:'paused'});assert.equal(panel.hidden,true)
 }finally{delete globalThis.document}
});
