import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Bus} from '../src/core/bus.js';
import {create} from '../src/story/index.js';
import {missionOf} from '../src/missions/index.js';

function setup(city=true){
 const pos=new THREE.Vector3(),markers={enemySpawns:[],goals:{out:pos},cages:[]};
 const g={THREE,bus:new Bus(),state:'playing',setState(s){this.state=s},mission:missionOf('baths'),difficultyId:'rebel',stats:{},
  world:{MAP:{city},map:'abanotubani',markers,bounds:new THREE.Box3(new THREE.Vector3(-1,-1,-1),new THREE.Vector3(1,1,1)),raiseFlag(v){this.flag=v}},
  player:{pos,health:66,maxHealth:100,medkits:1,rocks:2,pitch:0,yaw:0,teleport(p){pos.copy(p)},_:{traps:{snapshot:()=>({mines:1})}}},
  weapons:{current:{id:'carbine'},slots:[{id:'carbine',mag:4,reserve:11}],throwables:{grenade:1},owns(id){return this.slots.some(s=>s.id===id)},give(id){this.slots.push({id})},select(id){this.current={id}}},
  ui:{},ai:{enemies:[]},reset(){this.story.reset()},city:{wins:0,complete(){this.wins++}}};
 g.story=create(g);g.reset();g.story.update(.01);
 return g
}
function flag(g){
 g.bus.emit('outpost:cleared');assert.equal(g.story.canRaiseFlag,true);
 g.bus.emit('interact',{kind:'flag'})
}
function lateRescues(){
 const g=setup(),lines=[],events=[];
 g.world.markers.cages=Object.entries(g.mission.captives).map(([id,who])=>({id,who,pos:new THREE.Vector3()}));
 g.actors={spawn:()=>({root:new THREE.Group()})};
 g.reset();g.story.update(.01);flag(g);
 g.bus.on('dialogue',e=>lines.push([e.id,e.channel,e.speaker,e.text]));
 g.bus.on('captive:freed',e=>events.push(e.id));
 const open=id=>g.bus.emit('interact',{kind:'cage',id});
 const wait=()=>{for(let i=0;i<175;i++)g.story.update(.2)};
 return {g,lines,events,open,wait}
}
test('Late releases play all three original exchanges once without reopening the score',()=>{
 const {g,lines,events,open,wait}=lateRescues(),expected=[];
 const rank=g.stats.rank,objectives=structuredClone(g.story.objectives);
 for(const [id,who] of Object.entries(g.mission.captives)){
  open(id);g.story.update(.1);open(id);wait();open(id);wait();
  const cue=who+'Free';
  for(const [speaker,text] of g.mission.radio[cue].v[0])expected.push([cue,'talk',speaker,text]);
  assert.deepEqual(lines,expected);
  assert.equal(g.story.talking,false)
 }
 assert.deepEqual(events,['c0','c1','c2']);
 assert.equal(lines.length,10);
 assert.equal(g.stats.rank,rank);assert.equal(g.city.wins,1);
 assert.deepEqual(g.story.objectives,objectives)
});
test('Restoring midway through a reunion never repeats it or blocks the next rescue',()=>{
 const {g,lines,events,open,wait}=lateRescues(),cp=g.story.checkpoint;
 open('c0');g.story.update(.1);assert.equal(lines.length,1);
 assert.ok(cp.resume(cp.snapshot()));open('c0');wait();
 assert.equal(lines.length,1);assert.equal(g.story.talking,false);
 open('c2');wait();assert.deepEqual(events,['c0','c2']);
 assert.deepEqual(lines.map(q=>q[0]),['otarFree','zairaFree','zairaFree','zairaFree'])
});
test('Rapid Last Call rescues queue end to end before Nanuli can remind Tako of Betlemi',()=>{
 const {g,lines,open,wait}=lateRescues();
 g.player.alive=true;g.ai.alert='calm';g.city.meetup={x:-464,z:-131.5};
 for(const id of ['c1','c2','c0']){open(id);g.story.update(.1)}
 wait();wait();
 assert.deepEqual(lines.map(q=>q[0]),[
  'lukaFree','lukaFree','lukaFree','lukaFree','zairaFree','zairaFree','zairaFree',
  'otarFree','otarFree','otarFree','toBetlemi'
 ])
});
test('Campaign win survives a restore without replaying finale or re-enabling the flag',()=>{
 const g=setup(),cp=g.story.checkpoint;
 assert.equal(cp.key,'warm-water-city-checkpoint:baths');
 assert.ok(cp.valid(cp.snapshot()));
 flag(g);assert.equal(g.city.wins,1);assert.equal(g.world.flag,1);assert.ok(g.story.roaming);
 const s=cp.snapshot();g.weapons.slots.length=0;g.world.flag=0;
 assert.ok(cp.resume(s));assert.ok(g.story.roaming);assert.equal(g.world.flag,1);
 assert.deepEqual(g.weapons.slots,s.weapons.slots);
 g.bus.emit('interact',{kind:'flag'});g.story.update(1);
 assert.equal(g.story.canRaiseFlag,false);assert.equal(g.city.wins,1);
 assert.equal(g.state,'playing');assert.equal(g.story.objectives.filter(x=>x.state==='active').length,0);
 g.story.hurtCivilian();assert.equal(g.state,'dead')
});
test('Same instance can begin and finish The Stairs, carrying inventory from the baths',()=>{
 const g=setup();flag(g);
 const cp=g.story.checkpoint,s=cp.snapshot();
 g.mission=missionOf('stairs');g.reset();g.story.update(.01);
 g.weapons.slots.length=0;g.player.health=100;cp.restoreGear(s);
 assert.equal(g.player.health,66);assert.equal(g.player.mines,1);
 assert.deepEqual(g.weapons.slots,s.weapons.slots);
 assert.equal(g.story.roaming,false);assert.equal(g.story.phase,'roof');
 for(const phase of ['roof','scout','power'])assert.ok(g.story.advance(phase));
 assert.equal(g.story.phase,'out');g.story.update(.6);
 assert.equal(g.city.wins,2);assert.equal(g.state,'playing');
 assert.ok(g.story.roaming);assert.ok(cp.valid(cp.snapshot()));
});
for(const mission of ['baths','stairs']){
 test(mission+' replay wins on joined city geometry without liberating the campaign',()=>{
  const g=setup();
  g.replayId=mission;g.mission=missionOf(mission);g.reset();g.story.update(.01);
  if(mission==='baths')flag(g);
  else{
   for(const phase of ['roof','scout','power'])assert.ok(g.story.advance(phase));
   g.story.update(.6)
  }
  assert.equal(g.city.wins,0);
  assert.equal(g.story.roaming,false);
  assert.equal(g.state,g.story.data.outro.length?'outro':'complete');
  assert.ok(g.stats.rank)
 })
}
test('A live operation can enter roaming without starting or scoring a second Stairs chapter',()=>{
 const g=setup();g.replayId='cups';
 assert.throws(()=>g.story.enterRoaming());
 g.mission=missionOf('stairs');g.reset();g.story.enterRoaming();g.story.update(.01);
 assert.equal(g.city.wins,0);
 assert.equal(g.story.roaming,true);
 assert.equal(g.story.phase,'out');
 assert.deepEqual(g.story.objectives,[]);
 assert.equal(g.stats.rank,undefined);
 const cp=g.story.checkpoint,s=cp.snapshot();
 assert.ok(cp.valid(s));assert.ok(cp.resume(s));
 assert.equal(g.story.roaming,true);
 assert.equal(g.city.wins,0)
});
test('Standalone remains a different checkpoint and plays its outro',()=>{
 const g=setup(false);flag(g);
 assert.equal(g.story.checkpoint.key,'warm-water-checkpoint:baths');
 assert.equal(g.city.wins,0);assert.equal(g.state,'outro')
});

test('a successful cut followed by the other wire sounding names the live alarm and cancels stale advice',()=>{
 for(const [cut,live] of [['alarmNorth','alarmSouth'],['alarmSouth','alarmNorth']]){
  const g=setup(),heard=[];
  g.world.markers.alarms=[{id:cut,pos:new THREE.Vector3()},{id:live,pos:new THREE.Vector3()}];
  g.bus.on('dialogue',e=>heard.push(e));
  g.bus.emit('alarm:disabled',{id:cut});
  g.bus.emit('alarm:triggered',{id:live});
  for(let i=0;i<40;i++)g.story.update(.1);
  assert.ok(heard.some(e=>e.id===live&&!e.text.includes('minute')),JSON.stringify(heard));
  assert.ok(!heard.some(e=>e.id==='alarmCutFirst'))
 }
});
test('after the flag the real story says the way to Betlemi once, a save remembers it, and The Stairs never hears it',()=>{
 const g=setup(),heard=[],cp=g.story.checkpoint;g.bus.on('dialogue',e=>heard.push(e.text));
 const run=s=>{for(let k=0;k<s*10;k++)g.story.update(.1,.1)},told=()=>heard.filter(t=>/Betlemi, Tako/.test(t)).length;
 g.player.alive=true;g.ai.alert='calm';g.city.meetup={x:-464,z:-131.5};
 run(1);flag(g);assert.ok(g.story.roaming);run(30);assert.equal(told(),0);
 run(60);assert.equal(told(),1);run(200);assert.equal(told(),1);
 assert.ok(cp.resume(cp.snapshot()));g.player.alive=true;run(200);assert.equal(told(),1,'not again after a load');
 g.mission=missionOf('stairs');g.reset();for(const phase of ['roof','scout','power']){g.story.update(.1,.1);g.story.advance(phase)}run(120);assert.equal(told(),1)
});

test('Orders distinguish skipped and partial scouting from a completed count',()=>{
 for(const tags of [0,1,3]){
  const g=setup();
  g.ai.enemies=[1,2,3].map(id=>({alive:true,id,pos:new THREE.Vector3()}));
  g.reset();g.story.update(.01);
  for(const enemy of g.ai.enemies.slice(0,tags))g.bus.emit('enemy:tagged',{enemy});
  g.player.pos.x=39;g.story.update(.51);
  const s=g.story.objectives.find(o=>o.id==='scout');
  assert.equal(s.state,'done');
  assert.equal(s.text,tags===0?'Scouting skipped':tags===1?'Scouting ended (1 of 3 tagged)':'Scout the quarter and tag soldiers (3/3)');
  assert.equal(g.story.phase,'descend')
 }
});

test('Nanuli responds to a premature flag attempt once and the flag stays usable',()=>{
 const g=setup(),heard=[];
 g.bus.on('dialogue',e=>heard.push(e.id));
 for(let i=0;i<80;i++)g.story.update(.1);
 g.bus.emit('flag:early');g.bus.emit('flag:early');
 for(let i=0;i<70;i++)g.story.update(.1);
 assert.equal(heard.filter(x=>x==='flagEarly').length,1,JSON.stringify(heard));
 assert.equal(g.city.wins,0);
 flag(g);assert.equal(g.city.wins,1)
});

test('Controller and story agree when defenders return and the square is cleared again',async()=>{
 const {createInteract}=await import('../src/player/interact.js');
 const g=setup(),P=g.player;
 let pressed=false;
 g.input={pressed:()=>pressed,down:()=>pressed};
 g.physics={lineOfSight:()=>true};
 g.world.markers.flag={pos:new THREE.Vector3(0,0,-2)};
 P.alive=true;P.mode='walk';
 const i=createInteract(g,P,{},{});
 i.reset();
 g.bus.emit('outpost:cleared');
 pressed=true;
 for(let j=0;j<179;j++)i.update(1/60);
 assert.ok(P.interactProgress>.99);
 g.bus.emit('reinforcements',{count:1});
 i.update(.03);
 assert.equal(g.story.phase,'clear');
 assert.equal(g.world.flag,0);
 assert.equal(g.city.wins,0);
 assert.equal(P.lastInteract,null);
 pressed=false;i.update(.1);
 g.bus.emit('outpost:cleared');
 pressed=true;
 for(let j=0;j<185;j++)i.update(1/60);
 assert.equal(g.world.flag,1);assert.equal(g.city.wins,1);
 assert.ok(g.story.roaming);
 assert.ok(!P.promptText)
});
test('a soldier says Nice evening in the evening only',async()=>{
 const {timely}=await import('../src/story/lines.js'),{textOf}=await import('../src/missions/index.js');
 const all=textOf(missionOf('baths')).barks.lookAway,evening=l=>/evening/i.test(l);
 assert.ok(all.some(evening));
 for(const hour of [undefined,0,8.5,16.9,23])assert.deepEqual(timely(all,hour),all.filter(l=>!evening(l)),String(hour));
 for(const hour of [17,20,22.9])assert.deepEqual(timely(all,hour),all)
});

test('The entire Kruchin greeting waits for evening without consuming it earlier',()=>{
 function listen(hour,allowed=['hush']){
  const g=setup(),lines=[];
  g.city.weather={hour};
  g.ai.enemies=['a','b'].map((id,i)=>({id,alive:true,state:'post',pos:new THREE.Vector3(i+1,0,0)}));
  // Leave a single conversation unheard to exercise the real selector deterministically.
  const snapshot=g.story.snapshot();
  snapshot.heard=g.mission.talk.filter(t=>!allowed.includes(t.id)).map(t=>t.id);
  g.story.restore(snapshot);
  g.bus.on('dialogue',e=>{if(e.channel==='overheard')lines.push(e.text)});
  const run=()=>{for(let i=0;i<400;i++)g.story.update(.1)};
  run();
  return {g,lines,run}
 }
 const expected=missionOf('baths').talk.find(t=>t.id==='hush').l.map(([,text])=>text);
 for(const hour of [undefined,8,16.99,23]){
  const {g,lines,run}=listen(hour);
  assert.deepEqual(lines,[],String(hour));
  assert.ok(!g.story.snapshot().heard.includes('hush'));
  g.city.weather.hour=17;run();assert.deepEqual(lines,expected)
 }
 assert.deepEqual(listen(22.99).lines,expected);
 const other=listen(10,['hush','soup']);
 assert.deepEqual(other.lines,missionOf('baths').talk.find(t=>t.id==='soup').l.map(([,text])=>text))
});
