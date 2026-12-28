import test from 'node:test';
import assert from 'node:assert/strict';
import {ledger,threshold,SKILLS,installProgression} from '../src/city/progression.js';
import {Bus} from '../src/core/bus.js';

test('awards are atomic and idempotent and survive reload',()=>{
 const a=ledger(),b=ledger();
 assert.ok(a.award('mission:baths',{xp:750,cash:210,rep:6,district:'baths',influence:45}));
 b.restore(JSON.parse(JSON.stringify(a.snapshot())));
 assert.equal(b.award('mission:baths',{xp:750,cash:210,rep:6}),false);
 assert.equal(b.level,5);assert.equal(b.points,4);
 assert.equal(b.cash,335);assert.equal(b.influence.baths,45);assert.equal(b.rep,6);
 for(const n of [-1,0,3.5,Infinity,NaN,336])assert.equal(b.spend(n),false);
 assert.ok(b.spend(335));assert.equal(b.cash,0);assert.ok(b.credit(20));assert.equal(b.cash,20)
});
test('skill prerequisites, cap and old save defaults',()=>{
 const a=ledger();a.restore(undefined);assert.equal(a.level,1);assert.equal(a.cash,125);
 assert.ok(!a.learn('soft'));a.award('max',{xp:50000,rep:300});
 assert.equal(a.xp,threshold(30));assert.equal(a.points,29);assert.equal(a.rep,100);
 assert.ok(!a.learn('network'));assert.ok(!a.learn('made-up'));
 for(const s of SKILLS.slice(0,-1))assert.ok(a.learn(s.id));
 assert.equal(a.points,3);assert.ok(!a.learn('network'));
 const v=a.snapshot();a.restore(v);assert.deepEqual(a.snapshot(),v)
});
function game(){
 const list=[{kind:'alarm',hold:1.3},{kind:'cage',hold:2.6}];
 const p={makeNoise:r=>r,damage:x=>x,addRecoil:(x,y)=>[x,y],heal:n=>n,maxMedkits:4,health:25,_:{interact:{list}}};
 const g={player:p,mission:{id:'baths'},bus:new Bus(),stats:{},vehicles:{mine:{},damage:(k,n)=>n}};
 const a=installProgression(g);return {p,list,g,a,emit:g.bus.emit.bind(g.bus)}
}
test('real perk hooks apply once, even across resets',()=>{
 const {p,a,g,list,emit}=game();a.award('max',{xp:30000});
 for(const s of SKILLS.slice(0,-1))assert.ok(a.learn(s.id));
 emit('reset');emit('reset');
 assert.equal(list[0].hold,1);assert.equal(list[1].hold,2);
 assert.equal(p.maxMedkits,6);assert.equal(p.makeNoise(8,'step'),6);
 assert.equal(p.makeNoise(8,'land'),4);assert.equal(p.makeNoise(8,'gun'),8);
 assert.equal(p.damage(100,{type:'fall'}),68);assert.equal(p.damage(100),85);
 assert.deepEqual(p.addRecoil(100,100),[85,85]);p.healing=.9;assert.equal(p.heal(65),80);
 assert.equal(g.vehicles.damage(g.vehicles.mine,100),80);assert.equal(g.vehicles.damage({},100),100);
 a.award('next',{cash:100});assert.equal(a.cash,245)
});
test('no reward for shooting surrendered soldiers, scripted actors or endless waves',()=>{
 const {a,emit}=game();
 const enemy={id:'joe'},by='player';
 emit('enemy:killed',{enemy,by,surrendered:true});
 emit('enemy:killed',{enemy:{id:'extra',reinf:true},by});
 emit('enemy:killed',{enemy:{id:'script',script:true},by});
 emit('city:convoyDown',{id:'truck',by:'enemy'});assert.equal(a.xp,0);
 emit('enemy:tied',{enemy});emit('enemy:tied',{enemy});
 emit('enemy:killed',{enemy,by});assert.equal(a.xp,45);
 emit('city:convoyDown',{id:'truck',by});emit('city:convoyDown',{id:'truck',by});
 assert.equal(a.xp,170);
 emit('city:complete',{mission:'baths'});assert.equal(a.xp,1220)
});

test('resistance pays a one-time grant at each 25 reputation',()=>{
 const a=ledger();
 a.award('one',{rep:24});assert.equal(a.cash,125);
 a.award('two',{rep:1});assert.equal(a.cash,200);
 a.restore(a.snapshot());a.award('two',{rep:1});assert.equal(a.cash,200);
 a.award('three',{rep:100});assert.equal(a.cash,425);
 a.award('four',{rep:30});assert.equal(a.cash,425)
});
