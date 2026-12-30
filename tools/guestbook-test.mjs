import {installGuestbook} from '../src/city/guestbook.js';
import {Vector3} from 'three';
import test from 'node:test';
import assert from 'node:assert/strict';

function trial(s){
 const map={},events=[],controls=[],awards=[],at=(x,z,y=0)=>new Vector3(x,y,z);
 const hotel={district:'rustaveli',at,inside:(x,z)=>Math.abs(x)<12&&Math.abs(z)<7.1,phone:at(9,7.3,1),drop:at(-6,7.3,1),
  records:at(-4,-5.8,1),breaker:at(-11.7,2.2,1),guards:[at(-4,2),at(2,-3),at(4,4),at(9,0),at(7,-4)],
  power(on){this.on=on},collect(taken){this.taken=taken}};
 const p={pos:at(-10,9),grounded:true,mode:'walk',addInteractable:i=>controls.push(i),eye:()=>at(0,0,1.6),makeNoise(){}};
 const g={player:p,city:{occupation:{},progression:{award:(...args)=>awards.push(args)}},world:{uptown:{hotel},lightAt:()=>-1},
  mission:{id:'stairs'},story:{roaming:true},ui:{toast(){},subtitle(){}},physics:{lineOfSight:()=>false},
  ai:{alert:'calm',enemies:[],noise(){this.calls=(this.calls||0)+1},placePost(spec){
   const e={id:spec.id,pos:spec.pos,health:100,maxHealth:100,alive:true};this.enemies.push(e);return e
  },withdrawPost(e){this.enemies.splice(this.enemies.indexOf(e),1)}},
  bus:{on:(k,fn)=>{map[k]=fn},emit:(k,d)=>{if(k==='city:guestbook')events.push(d);map[k]?.(d)}}};
 const j=installGuestbook(g);
 j.restore(s);g.bus.emit('reset');j.update(.5);
 const use=(key,x,z)=>{p.pos.set(x,0,z);const c=controls.find(i=>i.id==='lile-'+key);if(!c.enabled())return false;c.onUse();return true};
 return {g,j,p,hotel,use,events,awards}
}
test('Daylight outside, blackout inside, no pickups through walls, occupancy gates',()=>{
 const {j,g,use}=trial();
 assert.ok(!j.restricted(new Vector3(1,-14,3)));assert.ok(j.restricted(new Vector3(1,0,3)));
 assert.ok(!use('ledger',-4,-7.5));assert.ok(!use('power',-12.1,2));
 g.city.chapters={running:true};assert.ok(!use('power',-10,2));
 g.city.chapters.running=false;assert.ok(use('power',-10,2));
 assert.equal(g.world.lightAt(new Vector3(-10,0,2)),.035);assert.equal(g.world.lightAt(new Vector3(9,1,8)),-1);
 assert.ok(!use('dial',9,8))
});
test('Ghost copy survives reload, compact visit and stalled delivery, pays once',()=>{
 const {j,use}=trial();
 assert.ok(use('ledger',-4,-4.5));
 const compact=installGuestbook({world:{}});compact.restore(JSON.parse(JSON.stringify(j.snapshot())));
 const b=trial(compact.snapshot());assert.ok(b.hotel.taken&&b.j.copied);
 b.g.city.occupation.wanted=true;b.use('box',-6,8);assert.ok(!b.j.done);
 b.g.city.occupation.wanted=false;b.use('box',-6,8);assert.ok(b.j.done);
 assert.equal(b.events.length,1);assert.ok(b.events[0].ghost);
 assert.equal(b.awards[0][1].xp,525);assert.ok(!b.use('call',9,8));
 const c=trial(b.j.snapshot());assert.ok(c.j.done);assert.equal(c.g.ai.enemies.length,0)
});
test('Live phone diversion works once, detection and dead guards reduce pay, surrender never counts as a kill',()=>{
 const {g,j,use}=trial();assert.ok(use('dial',9,8));j.update(.3);assert.equal(g.ai.calls,1);assert.ok(!use('dial',9,8));
 const [a,b,c]=g.ai.enemies;
 g.bus.emit('ai:sighting',{enemyId:a.id});
 b.alive=false;b.yielded=true;g.bus.emit('enemy:surrender',{enemy:b});
 c.alive=false;g.bus.emit('enemy:killed',{enemy:c});
 a.health=23;
 const r=trial(j.snapshot());assert.equal(r.g.ai.enemies.length,3);assert.equal(r.g.ai.enemies[0].health,23);
 assert.ok(!r.j.ghost);assert.ok(r.use('ledger',-4,-4));assert.ok(!r.use('box',-6,8));
 assert.ok(r.use('call',9,8));assert.deepEqual(r.events[0],{district:'rustaveli',seen:true,kills:1,ghost:false});
 assert.equal(r.awards[0][1].xp,260)
});

function stay(saved={done:true}){
 const t=trial(saved),{p,g,hotel}=t;
 hotel.y=0;p.alive=true;p.health=10;p.heal=n=>p.health+=n;
 g.canTravel=()=>true;
 g.city.weather={hour:14,advance(n){this.hour=(this.hour+n)%24}};
 Object.assign(g.city.progression,{cash:60,spend(n){if(n>this.cash)return false;this.cash-=n;return true}});
 return t
}
test('Room 01 keys persist across travel, consumed once and never grant a new register reward',()=>{
 const {use,j,g}=stay({done:true,off:true});
 assert.equal(g.world.lightAt(new Vector3(0,1,3)),-1);
 assert.ok(use('key-20',-3.4,2.4));
 assert.equal(g.city.progression.cash,40);
 assert.ok(!use('key-20',-3.4,2.4));
 assert.equal(j.lodging[0].status,'Key in hand');
 const compact=installGuestbook({world:{}});compact.restore(JSON.parse(JSON.stringify(j.snapshot())));
 const t=stay(compact.snapshot());
 t.g.city.occupation.wanted=true;t.use('rest-6',-4.9,-4.4);
 assert.equal(t.p.health,10);assert.equal(t.g.city.weather.hour,14);
 t.g.city.occupation.wanted=false;t.use('rest-6',-4.9,-4.4);
 assert.equal(t.p.health,60);assert.equal(t.g.city.weather.hour,6);
 assert.ok(!t.use('rest-21',-3,-4.4));assert.equal(t.j.snapshot().roomKey,false);
 assert.equal(t.events.length,0);assert.equal(t.awards.length,0)
});
test('Hotel requires a completed job, quiet arrival and sufficient cash, with a discount for bargain',()=>{
 const old=stay({done:false,roomKey:true});
 assert.equal(old.j.lodging.length,0);assert.ok(!old.j.snapshot().roomKey);
 const {use,g,j}=stay({done:true,seen:true});
 const wallet=g.city.progression;wallet.has=k=>k==='bargain';
 assert.ok(!use('key-20',-3.4,2));assert.ok(!use('key-27',-3.4,8));
 wallet.cash=26;use('key-27',-3.4,2);assert.equal(wallet.cash,26);assert.ok(!j.snapshot().roomKey);
 wallet.cash=27;g.city.activities={snapshot:()=>({remaining:10})};use('key-27',-3.4,2);assert.equal(wallet.cash,27);
 g.city.activities=null;g.ai.alert='combat';use('key-27',-3.4,2);assert.equal(wallet.cash,27);
 g.ai.alert='calm';use('key-27',-3.4,2);assert.equal(wallet.cash,0);
 use('rest-21',-3,-4.4);assert.equal(g.city.weather.hour,21)
});
test('An unseen withdrawal releases tags only when the detail actually goes off duty',()=>{
 const {j,g,p,use}=stay({copied:true});
 p.tagged=[g.ai.enemies[0]];p.tagged[0].tagged=true;
 use('box',-6,8);j.update(.5);assert.equal(j.lodging[0].label,'Hotel Lile · Closed');
 const late=g.ai.enemies[1];late.alive=false;g.bus.emit('enemy:killed',{enemy:late});
 assert.equal(j.ghost,true);assert.equal(stay(j.snapshot()).j.ghost,true);
 p.pos.x=300;g.ai.withdrawPost=()=>false;j.update(.5);assert.ok(p.tagged[0].tagged);
 g.ai.withdrawPost=e=>{g.ai.enemies.splice(g.ai.enemies.indexOf(e),1);return true};j.update(.5);
 assert.equal(p.tagged.length,0);assert.equal(j.lodging[0].label,'Hotel Lile · Reception')
});

test('One abandoned coat, requires key and quiet walk, blown cover survives sleep and reload',()=>{
 const t=stay();t.g.weapons={holstered:true};
 assert.ok(!t.use('coat',-6.7,-5));
 t.use('key-20',-3.4,2);assert.ok(t.use('coat',-6.7,-5));assert.ok(t.j.blends());
 for(const key of ['sprinting','crouched','carrying','binoculars','handsBusy']){
  t.p[key]=true;assert.ok(!t.j.blends());t.p[key]=false
 }
 t.g.weapons.holstered=false;assert.ok(!t.j.blends());t.g.weapons.holstered=true;
 t.use('rest-6',-4.9,-4.4);
 const r=stay(t.j.snapshot());r.g.weapons={holstered:true};assert.ok(r.j.blends());
 r.g.bus.emit('shot',{by:'enemy'});assert.ok(r.j.blends());
 r.g.bus.emit('ai:sighting',{enemyId:'other'});assert.ok(!r.j.blends());
 const s=stay(r.j.snapshot());s.use('key-20',-3.4,2);assert.ok(!s.use('coat',-6.7,-5));
 t.g.bus.emit('shot',{by:'player'});assert.ok(!t.j.blends())
});

test('The phone bluff consumes an eligible coat once without sounding the cover warning',()=>{
 const {g,p,j,use}=stay();
 const hands=[],weapon=[],toasts=[];
 let saves=0,line='';
 p._={hands:{arms:{setCoat:v=>hands.push(v)}}};
 g.weapons={holstered:true,vm:{setCoat:v=>weapon.push(v)}};
 g.ui.subtitle=(who,text)=>{if(who==='Lela')line=text};
 assert.equal(j.spendCoat(),false);
 use('key-20',-3.4,2);use('coat',-6.7,-5);
 assert.match(line,/officers.*blue phone/);
 g.city.requestSave=()=>saves++;
 g.ui.toast=text=>toasts.push(text);
 p.binoculars=true;
 assert.equal(j.spendCoat(),false);
 p.binoculars=false;g.weapons.holstered=false;
 assert.equal(j.spendCoat(),false);
 g.weapons.holstered=true;g.city.occupation.wanted=true;
 assert.equal(j.spendCoat(),false);
 g.city.occupation.wanted=false;
 assert.equal(j.coat,'worn');assert.equal(saves,0);
 assert.equal(j.spendCoat(),true);
 assert.equal(j.coat,'spent');assert.equal(j.spendCoat(),false);
 assert.deepEqual(hands,[true,false]);assert.deepEqual(weapon,hands);
 assert.equal(saves,1);assert.deepEqual(toasts,[]);
 const restored=stay(j.snapshot());
 assert.equal(restored.j.coat,'spent');assert.ok(!restored.use('coat',-6.7,-5))
});

test('A hostile yard stops new room rentals but not arrest-list rescue or paid stays',()=>{
 const fort={id:'test',label:'Tower',x:0,z:0,inside:()=>true};
 const rescue=trial();rescue.g.world.uptown.forts=[fort];
 assert.ok(rescue.use('ledger',-4,-5));assert.ok(rescue.j.copied);
 const {use,g,j}=stay();
 g.world.uptown.forts=[fort];use('key-20',-3.4,2);
 assert.equal(g.city.progression.cash,60);assert.ok(!j.snapshot().roomKey);
 g.city.forts={has:()=>true};use('key-20',-3.4,2);
 assert.equal(g.city.progression.cash,40);assert.ok(j.snapshot().roomKey);
 g.city.forts.has=()=>false;use('rest-6',-4.9,-4.4);
 assert.equal(g.city.weather.hour,6);assert.ok(!j.snapshot().roomKey)
});
