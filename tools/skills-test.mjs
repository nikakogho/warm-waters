import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {ledger} from '../src/city/progression.js';
import {createMarket} from '../src/city/shop-market.js';
import {installSkills} from '../src/city/skills.js';

function fixture(){
 const a=ledger(),events=[],shots=[],enemies=[],people=[],sites=[];
 const p={pos:new Vector3(),mode:'walk',grounded:true,alive:true,medkits:3,maxMedkits:3,tag:e=>{e.tagged=true}};
 let press,room=0;
 const w={current:{id:'ak'},owns:id=>id==='ak',has:()=>true,room:()=>room,take:(id,n)=>{const k=Math.min(n,room);shots.push([id,k]);room-=k;return k}};
 const g={state:'playing',player:p,weapons:w,world:{groundAt:()=>0,uptown:{survey:true}},input:{pressed:id=>press===id},physics:{lineOfSight:()=>true},
  ui:{toast(){}},bus:{emit:(k,v)=>events.push([k,v])},ai:{enemies},city:{progression:a,forts:{sites},residents:{people}}};
 const s=g.city.skills=installSkills(g);
 const act=id=>{press=id;s.update(.016);press=null};
 const learn=(...ids)=>{a.award('test',{xp:5000,cash:200});for(const id of ids)assert.ok(a.learn(id))};
 return {act,a,g,p,s,w,events,shots,people,sites,enemies,learn,space:n=>room=n}
}

test('Ghost spends once, plants a persistent local decoy, and broadcasts at its own position',()=>{
 const {act,a,p,s,events,learn}=fixture();
 act('lure');assert.equal(a.cash,125);learn('soft','roll');
 p.grounded=false;act('lure');assert.equal(a.cash,325);
 p.grounded=true;act('lure');assert.equal(a.cash,305);
 const save=s.snapshot();s.restore(save);
 p.pos.x=50;act('lure');s.update(1.7);s.update(1.7);act('lure');
 const noises=events.filter(([k])=>k==='noise');
 assert.equal(noises.length,3);assert.ok(noises.every(([,v])=>v.pos.x===0&&v.radius===31));
 assert.equal(s.snapshot().decoy,null);assert.equal(a.cash,305);
 s.restore({...save,decoy:{...save.decoy,survey:false}});assert.equal(s.snapshot().decoy,null)
});

test('Workshop price, partial reserve use, no duplication and valid gun limits',()=>{
 const {g,s,a,p,act,learn,shots,space}=fixture(),m=createMarket(g),shop={id:'arms'};
 assert.equal(m.trade(shop,'pouch'),false);learn('medic','brace');
 assert.ok(m.trade(shop,'pouch'));assert.equal(a.cash,250);assert.ok(!m.trade(shop,'pouch'));
 space(5);act('reserveKit');assert.deepEqual(shots,[['ak',5]]);
 const save=s.snapshot();assert.deepEqual(save.pouch,{id:'ak',rounds:25,kit:true});
 s.restore(save);space(100);p.medkits=2;act('reserveKit');assert.equal(p.medkits,3);
 assert.deepEqual(shots[1],['ak',25]);assert.equal(s.packed,false);act('reserveKit');assert.equal(shots.length,2);
 s.restore({pouch:{id:'launcher',rounds:1e6},signal:1e6});assert.equal(s.packed,false);assert.equal(s.snapshot().signal,90)
});

test('Street watch depends on live witnesses, line of sight, the wallet and surviving hostiles',()=>{
 const {g,a,p,s,act,learn,people,sites,enemies}=fixture();
 learn('bargain','runner');
 for(let i=0;i<5;i++)enemies.push({alive:true,eye:new Vector3(i,1,0)});
 enemies[0].yielded=true;enemies[1].alive=false;
 const q={actor:{},fear:1,pos:p.pos.clone()};people.push(q);act('lookout');assert.equal(a.cash,325);
 q.fear=0;g.physics.lineOfSight=()=>false;act('lookout');assert.equal(a.cash,325);
 g.physics.lineOfSight=()=>true;act('lookout');assert.equal(a.cash,275);
 assert.deepEqual(enemies.map(e=>!!e.tagged),[false,false,true,true,true]);
 q.actor=null;sites.push({x:5,z:0,captured:true});
 enemies[0].yielded=false;s.restore(s.snapshot());act('lookout');assert.equal(a.cash,275);
 s.update(91);act('lookout');assert.equal(a.cash,225);assert.ok(enemies[0].tagged);
 s.update(91);act('lookout');assert.equal(a.cash,225)
});

test('Daylight walkers can spot guards while present and calm',()=>{
 const {g,learn,act,a,enemies}=fixture();learn('bargain','runner');
 const walker={actors:[{root:{visible:false,position:new Vector3()}}]};
 g.city.life={walkers:[walker]};enemies.push({alive:true,eye:new Vector3(1,1,0)});
 act('lookout');assert.equal(a.cash,325);
 walker.actors[0].root.visible=true;walker.fear=5;act('lookout');assert.equal(a.cash,325);
 walker.fear=0;act('lookout');assert.ok(enemies[0].tagged);assert.equal(a.cash,275)
});

test('car remote can fire a planted tin without consuming another, and the listener hears before impact',()=>{
 const {act,a,g,p,s,events,learn}=fixture();
 learn('soft','roll');g.vehicles={mine:{id:'square-taxi'}};
 p.mode='drive';p.grounded=false;act('lure');assert.equal(s.snapshot().decoy,null);
 p.mode='walk';p.grounded=true;act('lure');const paid=a.cash;
 p.mode='drive';p.grounded=false;p.pos.z=95;
 act('lure');assert.ok(s.snapshot().decoy);assert.ok(!s.canDivert(p.pos));
 p.pos.z=25;assert.ok(s.canDivert(p.pos));
 g.vehicles.driver={post:true};act('lure');assert.ok(s.snapshot().decoy);
 g.vehicles.driver.post=false;act('lure');act('lure');s.update(1.7);s.update(1.7);
 assert.equal(s.snapshot().decoy,null);assert.equal(a.cash,paid);
 assert.deepEqual(events.filter(([k])=>k==='noise'||k==='impact').map(([k])=>k),['noise','impact','noise','impact','noise','impact'])
});
