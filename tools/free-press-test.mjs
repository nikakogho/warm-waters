import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {Vector3} from 'three';
import {installPress} from '../src/city/free-press.js';
import {ledger} from '../src/city/progression.js';
import {installResistance} from '../src/city/resistance.js';

function trial(){
 const v=(x,z=0)=>new Vector3(x,10,z);
 const h={stand:v(0),seal:new Vector3(24,11.1,0),district:'rustaveli',
  guards:[v(3),v(12)],patrols:[[v(3),v(18)],[v(12),v(5)]],
  inside:(x,z)=>Math.abs(z)<3.6&&(Math.abs(x)<3.6||Math.abs(x-24)<3.6),
  collect(taken){this.collected=taken},liberate(on){this.open=on},update(){}};
 const rows=new Map(),events=[],keys=new Set(),bus=new EventEmitter();
 const w=ledger(),c={progression:w,life:{walkers:[]},chapters:{},occupation:{}};
 const p={pos:v(24),mode:'walk',alive:true,grounded:true,tagged:[],eye:()=>p.pos,addInteractable:a=>rows.set(a.id,a),_:{interact:{}}};
 const ai={enemies:[],alert:'calm',
  placePost(s){const e={...s,eye:s.pos,health:100,maxHealth:100,alive:true,actor:{}};
   this.enemies.push(e);return e},
  withdrawPost(e){if(e.held||this.alert!=='calm')return false;this.enemies.splice(this.enemies.indexOf(e),1);return true}};
 const g={player:p,world:{uptown:{survey:true,press:h}},city:c,bus,ai,mission:{id:'stairs'},story:{roaming:true},
  physics:{lineOfSight:()=>false},ui:{toast(){}},weapons:{},input:{down:k=>keys.has(k),pressed:k=>keys.has(k)}};
 const crew=c.resistance=installResistance(g),a=c.press=installPress(g);
 bus.on('city:press',e=>events.push(e));bus.emit('reset');
 function tick(...actions){for(const key of actions)keys.add(key);a.update(.5);keys.clear()}
 const seal=rows.get('press-seal'),print=rows.get('press-print'),burn=rows.get('press-burn');
 function take(){seal.onUse();p.pos.copy(h.stand);p._.interact.current=print}
 return {rows,g,p,c,h,a,ai,crew,w,seal,print,burn,take,tick,events,bus}
}
test('both guards patrol and a clean schedule reaches local crews once with no kill requirement',()=>{
 const {a,ai,h,crew,w,take,tick,events,print,burn}=trial();
 tick();assert.equal(ai.enemies.length,2);
 assert.ok(ai.enemies.every(e=>e.pressGuard&&e.patrol.length===2));
 assert.ok(a.restricted(h.seal));assert.ok(!a.restricted(h.stand.clone().setZ(7)));
 take();assert.ok(h.collected&&!a.liberated);assert.ok(print.enabled()&&!burn.enabled());
 print.onUse();burn.onUse();tick('order');
 assert.ok(h.open&&a.done&&a.liberated&&!a.restricted(h.stand));
 assert.equal(a.locations[0].status,'Liberated');assert.equal(a.target(),null);
 assert.equal(events.length,1);assert.equal(events[0].choice,'schedule');
 assert.equal(w.xp,225);assert.equal(w.influence.rustaveli,0);assert.equal(crew.report('rustaveli').intel,2)
});
test('the index requires the active stand offer and a quiet street after a sighting',()=>{
 const {p,c,a,ai,h,crew,w,take,tick,events,print,bus,g}=trial();
 tick();bus.emit('ai:sighting',{enemyId:'press-0'});take();
 ai.alert='combat';print.onUse();tick('order');ai.alert='calm';
 c.occupation.wanted=true;tick('order');c.occupation.wanted=false;
 p._.interact.current=null;tick('order');p._.interact.current=print;
 p.pos.x=3;tick('order');p.pos.copy(h.stand);
 g.weapons.aiming=true;tick('order');g.weapons.aiming=false;
 tick('order','interact');assert.equal(events.length,0);
 tick('order');print.onUse();assert.equal(events.length,1);
 assert.equal(a.choice,'index');assert.equal(w.xp,150);assert.equal(w.influence.rustaveli,12);
 assert.equal(crew.report('rustaveli').intel,0)
});
test('a storage change never redirects a held print command into an index reward',()=>{
 const {a,crew,take,tick,print,burn}=trial();
 tick();take();assert.ok(print.enabled());
 const state=crew.snapshot();
 for(const row of Object.values(state.blocks))row.intel=3;
 crew.restore(state);assert.ok(!print.enabled()&&burn.enabled());
 print.onUse();assert.ok(!a.done);burn.onUse();assert.equal(a.choice,'index')
});
test('standing jobs and chapters suppress the stand and guard spawn',()=>{
 const {g,c,ai,tick,seal,a}=trial();
 for(const [o,k,v] of [[g.mission,'id','baths'],[g.story,'roaming',false],[c.chapters,'running',true],
  [c,'activities',{summary:()=>({id:'edition'})}]]){
  const was=o[k];o[k]=v;tick();seal.onUse();assert.ok(!a.taken&&!seal.enabled());
  assert.equal(ai.enemies.length,0);assert.equal(a.locations.length,0);o[k]=was
 }
});
test('the compact archive preserves the theft, casualties and final choice with or without the receipt',()=>{
 const {ai,a,bus,take,tick}=trial();tick();take();
 const [one,two]=ai.enemies;one.alive=false;bus.emit('enemy:killed',{enemy:one});two.health=31;
 const compact=installPress({world:{}});compact.restore(structuredClone(a.snapshot()));
 const b=trial();b.a.restore(compact.snapshot());b.tick();
 assert.ok(b.h.collected&&!b.a.quiet);assert.equal(b.ai.enemies.length,1);assert.equal(b.ai.enemies[0].health,31);
 b.p.pos.copy(b.h.stand);b.print.onUse();assert.equal(b.w.xp,150);
 compact.restore(structuredClone(b.a.snapshot()));
 const d=trial();d.a.restore(compact.snapshot());d.tick();assert.equal(d.a.choice,'schedule');
 assert.equal(d.ai.enemies.length,0);assert.ok(d.h.open);
 b.a.restore({});assert.ok(b.a.liberated)
});
test('streaming honors visibility, refusal to withdraw, prisoner state and completed tags',()=>{
 const {ai,g,bus,tick,p,take,print}=trial();tick();const [one,two]=ai.enemies;
 one.yielded=true;one.alive=false;bus.emit('enemy:surrender',{enemy:one});
 two.tagged=true;p.tagged.push(two);take();print.onUse();p.pos.x=230;
 g.physics.lineOfSight=()=>true;tick();assert.ok(ai.enemies.includes(two));
 g.physics.lineOfSight=()=>false;two.held=true;tick();assert.ok(two.tagged&&ai.enemies.includes(two));
 two.held=false;tick();assert.ok(!ai.enemies.includes(two));assert.deepEqual(p.tagged,[])
});
test('standing down and conflicting E or Y actions cannot accidentally publish',()=>{
 const {g,p,c,ai,a,tick,take,print}=trial();
 tick();take();
 for(const key of ['carrying','binoculars','handsBusy','blocked']){
  p[key]=true;print.onUse();tick('order');p[key]=false
 }
 c.caches={choosing:true};tick('order');print.onUse();c.caches.choosing=false;
 tick('order','fire');tick('order','aim');
 const guard=ai.enemies[0];guard.pos=p.pos.clone();guard.yielded=guard.tied=true;
 tick('order');guard.tied=false;
 c.roadInspections={active:{parcel:true,observer:guard.id}};tick('order');
 assert.ok(!a.done);c.roadInspections.active=null;
 tick('order');assert.equal(a.choice,'index')
});
test('a search replaces both E and Y offers at the stand until the pursuit clears',()=>{
 const {ai,c,crew,tick,take,print,burn,rows,a}=trial();
 tick();take();const wait=rows.get('press-search');
 for(const full of [false,true]){
  if(full){
   const state=crew.snapshot();
   for(const row of Object.values(state.blocks))row.intel=3;
   crew.restore(state)
  }
  for(const [object,key,value] of [[ai,'alert','suspicious'],[c.life,'alerted',true],[c.occupation,'wanted',true]]){
   const was=object[key];object[key]=value;
   assert.ok(wait.enabled()&&!print.enabled()&&!burn.enabled());
   assert.match(wait.deny,/Lose the search/);assert.match(a.target().label,/Lose the search/);
   print.onUse();burn.onUse();tick('order');assert.ok(!a.done);
   object[key]=was;
   assert.ok(!wait.enabled());assert.equal(print.enabled(),!full);assert.equal(burn.enabled(),full)
  }
 }
});
