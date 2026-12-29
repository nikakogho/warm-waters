import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {ledger} from '../src/city/progression.js';
import {switchboard,equipped,cabinet,breakerPrompt} from '../src/city/grid.js';
import {installConvoy} from '../src/city/convoy.js';
import {createMarket} from '../src/city/shop-market.js';
test('overlapping power cuts, repair, cooldown and invalid saves',()=>{
 const a=[],b=[],c=[],rows=[{id:'a',group:[a,b]},{id:'b',group:[b,c]}],s=switchboard(rows);
 s.restore([],20);assert.ok(s.cut(rows[0],20));assert.ok(s.cut(rows[1],20.5));
 assert.ok(a.off&&b.off&&c.off);
 const data=s.snapshot();s.restore(data,20.8);
 assert.ok(!a.off&&b.off&&c.off);
 s.refresh(21.25);assert.ok(!a.off&&!b.off&&!c.off);
 assert.equal(s.cut(rows[0],22),false);assert.equal(s.cut(rows[0],23),true);
 s.restore([{id:'a',until:Infinity,ready:1e6}],24);assert.ok(!a.off&&s.cut(rows[0],24))
});
test('garage transaction spends once, persists and confers no XP',()=>{
 const w=ledger(),g={bus:new Bus(),world:{uptown:{survey:true}},city:{progression:w},player:{}},market=createMarket(g),site={id:'car'};
 assert.equal(market.trade(site,'utility'),false);w.credit(200);assert.ok(market.trade(site,'utility'));
 const state=w.snapshot();w.restore(state);assert.ok(equipped(w));assert.equal(w.cash,140);assert.equal(w.xp,0);
 assert.equal(market.trade(site,'utility'),false);assert.equal(w.cash,140)
});
test('only cooled military wrecks yield tools and cash, one search per wreck',()=>{
 const actions=[],bus=new Bus(),w=ledger();
 const g={bus,player:{pos:new Vector3(2,0,0),mode:'walk',grounded:true,addInteractable:o=>actions.push(o)},
  weapons:{fx:{}},city:{progression:w,requestSave(){}},ui:{toast(){}}};
 const cars=[0,1,2].map(i=>({mesh:Object.assign(new Group(),{material:{clone:()=>({color:{setScalar(){}}})}}),dir:new Vector3(0,0,1),width:1.45,i}));
 const convoy=installConvoy(g,cars,()=>{});bus.emit('reset');
 assert.equal(actions.length,2);const a=actions[1];assert.equal(a.enabled(),false);
 convoy.hit(cars[1],250,'player');assert.equal(a.enabled(),false);
 convoy.update(10);assert.ok(a.enabled());a.onUse();assert.ok(equipped(w));
 assert.equal(w.xp,60);assert.equal(w.cash,160);a.onUse();assert.equal(w.cash,160);
 w.restore(w.snapshot());assert.equal(a.enabled(),false)
});

test('breaker face and vents stay inside the metal housing',()=>{
 const m=cabinet();m.geometry.computeBoundingBox();
 const size=m.geometry.boundingBox.getSize(new Vector3());
 assert.ok(size.x<.6&&size.z<.4&&size.y<.8);
 assert.ok(m.geometry.attributes.color.array.every(Number.isFinite))
});

test('darkness follows switched lamps around the post, not the upstream cabinet',()=>{
 const row={id:'park',x:0,z:0,pos:{x:100,z:0},group:[]},s=switchboard([row]);
 s.cut(row,21);
 assert.ok(s.darkAt({x:-100,z:0},21));
 assert.ok(!s.darkAt({x:130,z:0},21));
 assert.ok(!s.darkAt({x:0,z:0},21.75));
 assert.match(breakerPrompt('Vera Park',.16),/Vera Park.*Too bright/);
 assert.doesNotMatch(breakerPrompt('Vera Park',.15),/Too bright/);
});
