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
