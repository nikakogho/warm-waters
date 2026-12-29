import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3 as V} from 'three';
import {installForts} from '../src/city/forts.js';

function trial(next=false,barracks=false){
 const rows=[],events={},calls=[],paid=[],radio=[];
 const at=(x,z,h=0)=>new V(x,5+h,z);
 const fort={id:'depot',district:'liberty',x:0,z:0,at,inside:(x,z)=>Math.abs(x)<20&&Math.abs(z)<12,
  flag:at(0,0,1),alarm:at(5,0,1),console:at(-5,0,1),guards:[-4,-2,0,2,4].map(x=>at(x,5)),patrol:[at(4,1),at(-4,1)],
  liberate(on){this.taken=on},sabotage(on){this.off=on},mute(on){this.muted=on}};
 if(barracks){
  fort.id='barracks';fort.district='vera';fort.safe=at(-7,-3.92,1);fort.yaw=0;
  fort.guards.push(at(-16.3,-4.2),at(12.6,2.35),at(-3.25,1.2))
 }
 const layout=[fort];
 if(next)layout.push({...fort,id:'prison',district:'stairs',yaw:0,phone:at(-14,7.24,.87)});
 const g={world:{uptown:{forts:layout}},ai:{
  enemies:[],alert:'calm',placePost(s){const e={id:s.id,type:s.type,pos:s.pos.clone(),health:100,maxHealth:100,alive:true};this.enemies.push(e);return e},
  withdrawPost(e){this.enemies.splice(this.enemies.indexOf(e),1)},challengePost(){}},
  city:{progression:{award:(...a)=>paid.push(a)},occupation:{},resistance:{jammed:()=>false}},
  player:{mode:'walk',grounded:true,pos:at(0,0),makeNoise(){},addInteractable:i=>rows.push(i),eye:()=>at(0,0,1.5)},
  mission:{id:'stairs'},story:{roaming:true},ui:{toast(){}},physics:{lineOfSight:()=>false},
  bus:{on:(name,fn)=>{events[name]=fn},emit(name,d){calls.push(name);events[name]?.(d);if(name==='city:fortAlarm')radio.push(d)}}};
 const a=installForts(g);
 const start=()=>{g.bus.emit('reset');a.update(1)};
 const use=key=>{const row=rows.find(i=>i.id.endsWith(key));if(!row.enabled())return false;row.onUse();return true};
 return {a,g,start,use,fort,calls,paid,radio}
}
test('No combat before roaming, no underground trespass, no guard farming after a compact visit',()=>{
 const {a,g,start}=trial();
 g.story.roaming=false;start();assert.equal(g.ai.enemies.length,0);
 g.story.roaming=true;g.player.pos.set(900,0,0);a.update(1);assert.equal(g.ai.enemies.length,0);
 g.player.pos.set(0,5,0);a.update(1);assert.equal(g.ai.enemies.length,5);
 assert.equal(a.restricted('depot',g.player.pos),true);assert.equal(a.restricted('depot',new V(2,-14,0)),false);
 const [a1,a2,a3]=g.ai.enemies;a1.alive=false;a2.alive=false;a2.yielded=true;a3.health=40;
 const compact=installForts({world:{}});compact.restore(JSON.parse(JSON.stringify(a.snapshot())));
 const b=trial();b.a.restore(compact.snapshot());b.start();assert.equal(b.g.ai.enemies.length,3);
 assert.equal(b.g.ai.enemies[0].health,40);assert.equal(b.a.health(a1.id),0);assert.equal(b.a.health(a2.id),-1);
 b.g.player.pos.set(600,0,0);b.a.update(1);assert.equal(b.g.ai.enemies.length,0);
 b.a.casualty(a1.id,90);b.g.player.pos.set(0,5,0);b.a.update(1);assert.equal(b.g.ai.enemies.length,4);
 assert.equal(b.g.ai.enemies[0].health,90)
});
test('Street passers-by can keep walking, visible weapons expose the player near an occupied site',()=>{
 const {a,g,start}=trial();start();
 const q=new V(2,5,23);g.weapons={holstered:true};
 assert.ok(!a.restricted('depot',q));g.weapons.holstered=false;assert.ok(a.restricted('depot',q));
 assert.ok(!a.restricted('depot',q.clone().setY(-15)));assert.ok(!a.restricted('depot',q.clone().setZ(50)));
 g.player.binoculars=true;assert.ok(!a.restricted('depot',q));
 g.city.pin={label:'Supply depot',x:0,z:0};a.update(.6);assert.equal(g.city.pin,null);
 g.city.pin={label:'Fuel yard',x:0,z:0};a.update(.6);assert.equal(g.city.pin.label,'Fuel yard')
});
test('Sabotage survives retreat, capture requires loss of contact and guards, pays once',()=>{
 const {a,g,start,use,fort,calls,paid}=trial();start();
 assert.ok(!use('flag'));assert.ok(use('console'));assert.ok(a.offline('depot')&&!a.has('depot'));assert.ok(!use('flag'));
 for(const e of g.ai.enemies){e.alive=false;g.bus.emit('enemy:killed',{enemy:e})}
 g.city.occupation.wanted=true;use('flag');assert.equal(paid.length,0);
 g.city.occupation.wanted=false;use('flag');use('flag');assert.equal(paid.length,1);
 assert.equal(paid[0][0],'fort:depot');assert.equal(paid[0][1].xp,450);assert.ok(fort.taken&&fort.off&&fort.muted);
 assert.equal(calls.filter(k=>k==='city:fortCaptured').length,1);
 const b=trial();b.a.restore(a.snapshot());b.start();assert.equal(b.g.ai.enemies.length,0);assert.ok(b.a.has('depot'));assert.ok(!b.use('flag'))
});
test('Cut, strike, surrender and resistance jamming interrupt a call without alerting the story',()=>{
 for(const mode of ['cut','hit','surrender','jam','none']){
  const {a,g,start,use,fort,calls,radio}=trial();start();
  const e=g.ai.enemies[0];g.bus.emit('ai:sighting',{enemyId:e.id});a.update(1);
  assert.equal(radio.length,0);
  if(mode==='cut')use('alarm');
  if(mode==='hit')g.bus.emit('impact',{point:fort.alarm,surface:'metal'});
  if(mode==='surrender')e.alive=false;
  if(mode==='jam')g.city.resistance.jammed=()=>true;
  a.update(3);
  assert.equal(radio.length,mode==='none'?1:0);assert.ok(!calls.includes('alarm:triggered'));
  assert.equal(a.sites[0].quiet,false)
 }
});

function wireDetail(){
 const {a,g,start,use,fort,calls}=trial();
 // Stand just outside the box, within reach of the alarm.
 fort.at=(x,z)=>new V(5,5,1);
 start();g.player.pos.copy(fort.alarm);assert.ok(use('alarm'));
 const s=a.assignments[0];
 g.ai.enemies.shift();
 g.ai.deployPost=q=>Object.assign(g.ai.placePost(q),{home:q.pos.clone(),state:'return'});
 g.ai.rotatePost=e=>{e.state='return';return true};
 const worker=a.unload(s,{});a.casualty(s.id,100);
 const advance=()=>{for(let i=0;i<20;i++)a.update(.5)};
 return {worker,advance,s,g,a,fort,calls}
}
test('a wire repair needs a living replacement at the panel and an unjammed channel',()=>{
 const {worker,advance,s,g,a,fort,calls}=wireDetail();
 advance();assert.ok(fort.muted);
 worker.state='post';g.city.resistance.jammed=()=>true;
 advance();assert.ok(fort.muted);assert.ok(a.snapshot().depot.fix);
 g.city.resistance.jammed=()=>false;advance();
 assert.equal(fort.muted,false);assert.ok(worker.home.equals(s.pos));
 assert.equal(calls.filter(x=>x==='city:alarmRestored').length,1)
});
test('a shot through a cut alarm prevents field repair, even on reload',()=>{
 const {worker,advance,s,g,a,fort}=wireDetail();
 g.bus.emit('impact',{surface:'metal',point:fort.alarm,by:'player'});
 worker.state='post';advance();
 assert.ok(fort.muted&&worker.home.equals(s.pos));
 const b=trial();b.a.restore(a.snapshot());
 assert.equal(b.a.snapshot().depot.broken,true);assert.equal(b.a.snapshot().depot.fix,undefined)
});
test('a half-finished alarm job survives a checkpoint and combat pauses the clock',()=>{
 const {worker,g,a}=wireDetail();worker.state='post';
 for(let i=0;i<9;i++)a.update(.5);
 const progress=a.snapshot().depot.fix.left;
 assert.ok(progress>3&&progress<5);
 g.ai.alert='combat';a.update(.5);
 assert.equal(a.snapshot().depot.fix.left,progress);
 const b=trial();b.fort.at=()=>new V(5,5,1);
 b.a.restore(JSON.parse(JSON.stringify(a.snapshot())));b.start();
 const e=b.g.ai.enemies.find(q=>q.id===worker.id);
 assert.ok(e.pos.distanceTo(b.fort.alarm)<2);
 b.g.ai.rotatePost=()=>true;e.home=e.pos.clone();e.state='post';
 for(let i=0;i<10;i++)b.a.update(.5);
 assert.equal(b.fort.muted,false);assert.ok(e.home.equals(b.a.assignments[0].pos))
});
test('losing the repair detail leaves the cut wire alone',()=>{
 for(const lost of ['dead','yielded']){
  const {worker,advance,fort,a}=wireDetail();worker.state='post';
  if(lost==='dead')worker.alive=false;else worker.yielded=true;
  advance();assert.equal(fort.muted,true);assert.equal(a.snapshot().depot.fix,undefined)
 }
});

test('a captured yard funds exactly one convincing order on another local line',()=>{
 const {a,g,start,use,paid}=trial(true);start();
 const [depot,prison]=a.sites;
 g.player.pos.set(-14,5,8);
 assert.equal(a.codes,0);assert.equal(use('phone'),false);
 // Seizing or breaking a control alone cannot manufacture a valid code.
 use('console');assert.ok(depot.sabotaged);assert.equal(a.codes,0);
 for(const e of g.ai.enemies.filter(e=>e.id.startsWith('fort-depot'))){
  e.alive=false;e.yielded=true;g.bus.emit('enemy:surrender',{enemy:e})
 }
 use('flag');assert.equal(a.codes,1);assert.equal(paid.length,1);
 assert.ok(depot.captured&&!prison.captured);
 const guards=g.ai.enemies.filter(e=>e.alive);
 for(const e of guards)Object.assign(e,{state:'post',streetPost:true,awareness:0});
 g.player.pos.z=6;assert.equal(use('phone'),false); // no use through concrete
 g.player.pos.z=8;
 g.city.occupation.wanted=true;use('phone');assert.equal(a.codes,1);
 g.city.occupation.wanted=false;g.ai.alert='combat';use('phone');assert.equal(a.codes,1);
 g.ai.alert='calm';guards.forEach(e=>e.held=true);use('phone');assert.equal(a.codes,1);
 guards.forEach(e=>e.held=false);
 assert.ok(use('phone'));assert.ok(!use('phone'));assert.equal(a.codes,0);
 assert.equal(guards.filter(e=>e.duty).length,2);assert.ok(prison.musterUsed);
 assert.equal(prison.remaining,5);assert.ok(!prison.sabotaged&&!prison.muted&&prison.quiet);
 const saved=JSON.parse(JSON.stringify(a.snapshot()));
 const compact=installForts({world:{}});compact.restore(saved);
 const b=trial(true);b.a.restore(compact.snapshot());b.start();b.g.player.pos.set(-14,5,8);
 assert.equal(b.a.codes,0);assert.ok(!b.use('phone'));
 assert.equal(b.g.ai.enemies.filter(e=>e.duty).length,0);assert.equal(paid.length,1);
 // Legacy save has a captured yard and no spend receipt.
 delete saved.prison.musterUsed;
 const old=trial(true);old.a.restore(saved);assert.equal(old.a.codes,1)
});

test('Garrison adds two posts and an extra heavy without changing any legacy casualty',()=>{
 const {a,start,g}=trial(false,true);
 a.restore({barracks:{guards:[{hp:0},{hp:-1},{hp:30},{hp:0},{}]}});
 start();
 assert.equal(a.sites[0].total,8);assert.equal(a.sites[0].remaining,5);
 assert.equal(g.ai.enemies.length,5);assert.equal(a.assignments.filter(e=>e.type==='heavy').length,2);
 assert.equal(a.assignments.filter(e=>e.patrol.length).length,2);
 assert.equal(a.assignments[6].id,'fort-barracks-6');
 const old=trial(false,true);old.a.restore({barracks:{captured:true}});old.start();
 assert.ok(old.a.has('barracks'));assert.equal(old.g.ai.enemies.length,0);
 assert.equal(old.a.sites[0].remaining,0)
});
test('Rear code safe rejects the wrong side, spends no papers, grants one persistent reward and leaves the yard intact',()=>{
 const {a,start,g,use,paid}=trial(false,true);start();
 g.player.pos.set(-7,5,-3.2);assert.equal(use('safe'),false);
 g.player.pos.set(-7,5,-4.6);assert.equal(use('safe'),true);assert.equal(use('safe'),false);
 assert.equal(paid.length,1);assert.equal(paid[0][1].xp,220);assert.ok(a.armorCodes);
 assert.equal(a.sites[0].remaining,8);assert.equal(a.sites[0].sabotaged,false);
 const b=trial(false,true);b.a.restore(JSON.parse(JSON.stringify(a.snapshot())));b.start();
 b.g.player.pos.set(-7,5,-4.6);assert.equal(b.use('safe'),false);assert.ok(b.a.armorCodes)
});
test('Sightings lose the stealth bonus. An operational tank still guards an empty yard',()=>{
 const {a,start,g,use,paid}=trial(false,true);start();
 g.city.tank={active:true};g.bus.emit('ai:sighting',{enemyId:'fort-barracks-6'});a.update(4);
 assert.equal(a.sites[0].alarmRaised,true);
 g.player.pos.set(-7,5,-4.6);assert.ok(use('safe'));assert.equal(paid[0][1].xp,110);
 for(const e of g.ai.enemies){e.alive=false;g.bus.emit('enemy:killed',{enemy:e})}
 use('console');assert.equal(use('flag'),false);assert.match(a.target().label,/rear interlock/);
 g.city.tank.active=false;assert.equal(use('flag'),true);assert.equal(a.has('barracks'),true)
});

test('A second garrison eyewitness can restart a cut-off call from scratch, but cannot report for others',()=>{
 for(const mode of ['clear','hidden','held','down','asleep','other','wire','jam','depot']){
  const {a,g,start,use,radio}=trial(false,mode!=='depot');start();
  const [first,second]=g.ai.enemies;
  second.sees=mode==='hidden'?0:.4;second.held=mode==='held';second.asleep=mode==='asleep';
  if(mode==='other')second.id='fort-radio-0';
  if(mode==='down')second.alive=false;
  g.bus.emit('ai:sighting',{enemyId:first.id});
  g.bus.emit('ai:sighting',{enemyId:second.id});
  a.update(3.3);first.alive=false;a.update(.25);
  if(mode==='wire')use('alarm');
  if(mode==='jam')g.city.resistance.jammed=()=>true;
  a.update(3.3);assert.equal(radio.length,0,mode);
  a.update(.25);assert.equal(radio.length,mode==='clear'?1:0,mode)
 }
});

test('Tank codes point at the moving rear keypad on approach, then return to the original objective',()=>{
 const {a,g,start,use}=trial(false,true);start();
 const rear=new V(2,5.75,10.45);g.city.tank={active:true,interlock:rear};
 g.player.pos.set(1,5,12);assert.match(a.target().label,/Burn/);
 g.player.pos.set(-7,5,-4.6);assert.ok(use('safe'));assert.match(a.target().label,/Burn/);
 g.player.pos.set(4,5,12);assert.match(a.target().label,/Optional.*interlock/);
 assert.equal(a.target().x,2);rear.x=8;assert.equal(a.target().x,8);
 g.city.tank.active=false;assert.match(a.target().label,/Burn/);
 g.city.tank.active=true;use('console');
 for(const e of g.ai.enemies){e.alive=false;g.bus.emit('enemy:killed',{enemy:e})}
 g.player.pos.set(-12,5,-3);assert.equal(a.target().x,8);assert.equal(a.target().z,10.45);
 assert.doesNotMatch(a.target().label,/Optional/);
 g.city.tank.active=false;assert.match(a.target().label,/Raise/)
});
test('the knife wrecks the box for good, shows it, and a save keeps it that way',()=>{
 const {a,g,start,fort,calls}=trial(),looks=[],hits=[];
 fort.smash=on=>looks.push(on);start();
 g.physics.lineOfSight=()=>true;
 g.weapons={ball:{slashed:(point,dir)=>{hits.push(dir);g.bus.emit('impact',{point,surface:'metal'})}}};
 const swing=z=>{const s={from:fort.alarm.clone().add(new V(0,.2,z)),dir:new V(0,0,-1),hit:false};g.bus.emit('player:strike',s);return s.hit};
 assert.ok(!swing(3));assert.ok(!swing(-1));assert.equal(hits.length,0);
 assert.ok(swing(1.2));assert.ok(fort.muted);assert.equal(looks.at(-1),true);
 assert.ok(!swing(1.2),'nothing left to hit');assert.ok(!calls.includes('alarm:triggered'));
 const b=trial(),again=[];b.fort.smash=on=>again.push(on);b.a.restore(JSON.parse(JSON.stringify(a.snapshot())));
 assert.equal(again.at(-1),true)
});
