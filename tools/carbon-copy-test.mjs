import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3 as V} from 'three';
import {Bus} from '../src/core/bus.js';
import {installExtraction} from '../src/city/carbon-copy.js';

function fixture(){
 const bus=new Bus(),cast=new Set(),receipts=[],lines=[];
 const body={pos:new V(7,0,1660),speed:0,U:new V(0,1,0),R:new V(1,0,0),B:new V(0,0,1),world:(v,o)=>o.copy(v).add(body.pos)};
 const k={id:'square-taxi',body},p={pos:body.pos.clone(),mode:'drive',alive:true};
 let rider;
 const f={cars:[k],mine:k,inside:()=>false,canBoard:q=>q===k&&!rider?null:'seat',
  board(q,actor,{who}){assert.equal(who,'natia');assert.equal(q,k);rider=actor;return true},
  riding:a=>a===rider?k:null,
  alight(q,opts){
   if(this.blocked&&!opts?.force)return false;
   const actor=rider;rider=null;actor.root.position.copy(q.body.pos).add(new V(1.6,0,0));
   bus.emit('vehicle:alight',{actor,pos:actor.root.position.clone(),why:f.mine?'asked':'left'});return true
  }};
 const c={progression:{claimed:key=>receipts.some(r=>r.key===key),award:(key,reward)=>receipts.push({key,...reward})},
  life:{},occupation:{},smuggling:{phase:'ready'}};
 const g={city:c,player:p,vehicles:f,mission:{id:'stairs'},story:{roaming:true},bus,
  actors:{spawn(){
   const actor={root:{position:new V(),rotation:{}},setMove(){},play(){},setWeaponVisible(){},dispose(){cast.delete(actor)}};
   cast.add(actor);return actor
  }},ai:{alert:'calm'},physics:{lineOfSight:()=>true},nav:{path:(a,b)=>[a,b]},
  ui:{subtitle:(_,t)=>lines.push(t),toast(){}},world:{uptown:{survey:true,roads:[[[0,0],[0,2000]]],
   lanes:[{label:'Griboedov South',points:[[112,1500]]}]},groundAt:()=>0}};
 const r=c.extraction=installExtraction(g);
 const step=(n=1)=>{for(let j=0;j<n;j++)r.update(.1)};
 const horn=()=>bus.emit('vehicle:horn',{id:k.id});
 function pickup(){c.smuggling.phase='delivered';step();horn();step(30);assert.ok(r.aboard&&rider)}
 function drive(x,z){body.pos.set(x,0,z);p.pos.copy(body.pos);step()}
 return {g,c,r,bus,p,k,f,body,lines,receipts,cast,step,horn,pickup,drive}
}

test('A battery rescue or earlier successful delivery unlocks a single courier when no other trip has priority',()=>{
 const {r,c,bus,step,cast,horn}=fixture();
 step();assert.equal(cast.size,0);
 bus.emit('city:parcelRescued',{district:'liberty',reason:'recovered'});step();assert.equal(cast.size,0);
 c.fatherRide={active:true};bus.emit('city:parcelRescued',{district:'rustaveli',reason:'recovered'});
 step();assert.equal(cast.size,0);
 c.fatherRide.active=false;c.prisons={active:true};step();assert.equal(cast.size,0);
 c.prisons.active=false;step();assert.equal(cast.size,1);
 c.occupation.wanted=true;horn();step(40);assert.ok(!r.active);
 c.occupation.wanted=false;horn();step(40);assert.ok(r.aboard&&r.active);
 const old=fixture();old.c.smuggling.phase='delivered';old.r.restore(null);
 assert.equal(old.r.locations.length,1)
});

test('Natia declines temporary patrol rides and ignores their stale waiting records',()=>{
 const {r,c,k,step,horn,pickup}=fixture();
 k.id='patrol-ride-shuttle';k.m={temporary:true,taken:true};
 c.smuggling.phase='delivered';step();horn();step(40);assert.ok(!r.active&&!r.aboard);
 r.restore({ready:true,ride:{id:k.id,at:k.body.pos.toArray()}});step();assert.ok(!r.active);
 k.id='seized-boulevard-truck';delete k.m.temporary;pickup()
});
test('Before the permit, explain the record. Only the right passenger, guard and outcome change the reward',()=>{
 for(const [stage,manifest,bonus] of [['cleared',false,false],['cleared',true,true],['refused',false,false],['lost',false,true]]){
  const {bus,k,r,pickup,lines,c,receipts,drive,f,step}=fixture();pickup();
  assert.match(lines.at(-1),/name/);assert.equal(r.locations.length,2);
  const check={car:k.id,post:'camera',stage,manifest};
  bus.emit('city:inspection',{...check,car:'other'});bus.emit('city:inspection',{...check,post:'park'});
  assert.ok(!r.recorded&&r.scrutiny(k,'camera'));
  bus.emit('city:inspection',check);assert.equal(r.recorded,stage==='cleared'&&!manifest);
  c.occupation.wanted=true;drive(8,1360);assert.ok(!receipts.length&&r.active);
  f.blocked=true;c.occupation.wanted=false;step(4);assert.ok(!receipts.length);
  f.blocked=false;step(40);
  assert.equal(receipts.length,1);assert.equal(receipts[0].xp,bonus?150:100);
  assert.equal(lines.at(-1).includes('from dispatch'),stage==='cleared'&&!manifest);
  assert.equal(r.unlisted,bonus);assert.equal(lines.at(-1).includes('Blue Four'),bonus);
  assert.ok(!r.active&&!r.aboard&&!r.locations.length);drive(8,1660);step(90);assert.equal(receipts.length,1)
 }
});

test('Parked passenger and name record survive a reload, and a wreck cannot deliver her',()=>{
 const {p,f,r,k,bus,pickup,step,cast,receipts,horn}=fixture();pickup();
 bus.emit('city:inspection',{car:k.id,post:'camera',stage:'cleared'});
 f.mine=null;p.mode='walk';f.alight(k);step();
 const saved=r.snapshot();r.restore(saved);bus.emit('reset');step();
 assert.ok(r.active&&!r.aboard&&r.recorded);assert.equal(cast.size,1);
 f.mine=k;p.mode='drive';horn();step(12);assert.ok(r.aboard&&r.recorded);
 k.wreck=true;step();assert.ok(!r.active&&!r.aboard&&!receipts.length);
 p.pos.x+=45;step();assert.equal(cast.size,0);assert.ok(r.recorded)
});

test('A detour pin hands off to the real stop, while stale ride records never duplicate the passenger',()=>{
 const {r,c,pickup,drive,cast,step}=fixture();pickup();c.pin=r.locations.find(q=>q.detour);
 drive(112,1500);assert.equal(c.pin.label,'Natia · South of the van bay');
 const saved=r.snapshot();saved.ride.id='missing';r.restore(saved);step();
 assert.ok(!r.active&&!r.aboard&&!cast.size)
})

test('The dispatch reference requires a clean completed trip, and survives both layout transfers',()=>{
 const {g,r,pickup,drive}=fixture();pickup();assert.ok(!r.unlisted);
 drive(8,1360);const s=r.snapshot();r.restore(s);assert.ok(r.unlisted);
 g.world.uptown.survey=false;
 const compact=installExtraction(g);assert.ok(!compact.unlisted);
 compact.restore(s);assert.ok(compact.unlisted);assert.deepEqual(compact.snapshot(),s);
 compact.restore({...s,recorded:true});assert.ok(!compact.unlisted)
});
test('A reported passenger vehicle forfeits the dispatch reference even when a later search ends',()=>{
 const {r,pickup,c,drive,receipts}=fixture();pickup();
 c.occupation={wanted:true,trackedPlate:'square-taxi'};drive(8,1500);
 c.occupation.wanted=false;drive(8,1360);
 assert.equal(receipts[0].xp,100);assert.ok(!r.unlisted)
})
