import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Group} from 'three';
import {Bus} from '../src/core/bus.js';
import {create} from '../src/ai/index.js';
import {look,hear} from '../src/ai/perception.js';
import {officerCheck} from '../src/city/base-credentials.js';
import {baseGuards} from '../src/city/base-guards.js';

function setup(saved,presence=1){
 const site=(id,x)=>({id,x,y:10,z:0,at:(a,b,y=0)=>new Vector3(x+a,10+y,b),
  inside:(u,v)=>Math.abs(u-x)<56&&Math.abs(v)<56});
 const s=site('stairs',0),far=site('mast',610),calls=[];
 const g={bus:new Bus(),stats:{},world:{MAP:{city:true},uptown:{survey:true}},
  city:{armyDay:{unseen:()=>true}},actors:{spawn:()=>({root:new Group(),play(){},dispose(){}})},
  difficulty:{presence,enemyHealth:1,detection:1},player:{pos:s.at(-7,29),mode:'walk'},physics:{lineOfSight:()=>true}};
 const ai=g.ai=create(g),A=ai.debug;
 A.running=true;A.paths={snap:v=>v.clone(),cancel(){}};A.los=()=>true;A.t=12;
 const guards=baseGuards(g,[s,far],q=>q.done,q=>calls.push(q.id),q=>q.muted);
 g.city.bases={restricted:guards.restricted,permitted:(site,pos)=>site.pass&&(pos.z>27||site.pass>=2)};
 guards.restore(saved);guards.update(0,false);assert.equal(ai.enemies.length,0);
 guards.update(0,true);
 const at=name=>guards.man('base-stairs-'+name).enemy;
 return {s,g,ai,A,guards,at,calls,far}
}
test('base detail streams ordinary street posts, reachable officers, anchored tower and gun crew',()=>{
 const {s,g,ai,guards,at}=setup();
 assert.equal(ai.enemies.length,13);assert.equal(ai.enemies.filter(e=>e.type==='sniper').length,2);
 assert.ok(ai.enemies.every(e=>e.streetPost&&e.baseGuard===s.id));
 assert.deepEqual(s.officers.map(id=>guards.man(id).enemy.clearance),[1,2,3]);
 assert.ok(s.officers.every(id=>guards.man(id).enemy.radioed));
 assert.ok(at('pass').route.every(p=>p.z>56));assert.ok(at('works').route.every(p=>p.z>27));
 assert.equal(at('lab').route.length,4);
 const e=at('gun');assert.ok(e.baseMount&&e.id===s.gunner);
 e.path=[s.at(0,4)];e.pos.x-=.2;guards.update(.1);assert.equal(e.path,null);assert.deepEqual(e.pos,e.home);
 assert.equal(at('rear').pos.y,16);
 g.player.pos.x=530;guards.update(1);
 assert.equal(ai.enemies.length,13);assert.ok(ai.enemies.every(e=>e.baseGuard==='mast'));
 assert.equal(guards.cleared(s),false);assert.equal(setup(null,1.6).ai.enemies.length,14)
});
test('a badge permits only its own layer, neither driving nor carrying a body, combat still requires sight',()=>{
 const {A,s,at,g,guards}=setup(),e=at('works');
 Object.assign(A.P,{active:true,lit:-1,vis:1,hidden:false,carry:false,noise:0});
 function see(z){
  A.P.pos.copy(s.at(10,z));A.P.eye.copy(s.at(10,z,1.6));A.P.chest.copy(s.at(10,z,1.1));
  look(A,e,.1);return e.rate>0
 }
 assert.equal(see(40),true);s.pass=1;assert.equal(see(40),false);
 assert.ok(guards.restricted(s.id,s.at(0,19)));
 g.player.mode='drive';assert.equal(see(40),true);
 g.player.mode='walk';g.player.carrying=true;assert.equal(see(40),true);
 g.player.carrying=false;e.state='combat';assert.ok(see(40));
 A.los=()=>false;assert.equal(see(40),false)
});
test('an intrusion sound investigates locally; evidence is needed to call for help',()=>{
 const {s,g,ai,A,guards,calls,at}=setup(),e=at('works');
 s.pass=1;hear(A,s.at(15,40),12,'step');assert.equal(e.awareness,0);
 A.t++;s.pass=0;hear(A,s.at(15,40),12,'step');assert.ok(e.awareness>0);
 guards.challenge(s,s.at(0,4),3);guards.update(4);
 const responders=ai.enemies.filter(q=>q.state==='search');
 assert.equal(responders.length,3);assert.ok(responders.every(q=>q.type==='rifleman'&&!q.baseMount));
 assert.deepEqual(calls,[]);assert.equal(guards.alerted(s),false);
 const report=()=>g.bus.emit('ai:sighting',{enemyId:e.id});
 report();guards.update(3);s.muted=true;guards.update(1);assert.deepEqual(calls,[]);
 s.muted=false;report();guards.update(4);report();guards.update(4);assert.deepEqual(calls,['stairs'])
});
test('killed officer leaves his badge at the moved body and a surrendered officer stays nonlethal',()=>{
 const {s,g,at,guards}=setup(),a=at('works'),b=at('pass');
 b.alive=false;b.yielded=true;g.bus.emit('enemy:surrender',{enemy:b});
 assert.equal(guards.fatal(s),false);
 a.state='dead';a.alive=false;const body={pos:s.at(10,40),enemy:a};g.ai.bodies.push(body);
 g.bus.emit('enemy:killed',{enemy:a});assert.ok(guards.fatal(s));
 body.pos.copy(s.at(-5,48));assert.deepEqual(guards.man(a.id).at,body.pos);
 const save=JSON.parse(JSON.stringify(guards.snapshot()));
 const r=setup(save);assert.deepEqual(r.guards.man(a.id).at,body.pos);
 assert.equal(r.at('works'),null);assert.equal(r.at('pass'),null);
 save[a.id].at=[Infinity,0,42];
 assert.deepEqual(setup(save).guards.man(a.id).at,a.home)
});
test('the inspector carries no pass and needs one uninterrupted face check to challenge a badge',()=>{
 const {g,s,guards,at,calls}=setup(),e=at('inspector'),warnings=[];
 assert.ok(e.baseInspector&&e.radioed&&!e.clearance&&!s.officers.includes(e.id));
 s.suspect=s.scrutiny=0;s.local=(x,z)=>[x,z];s.state={cards:[false,true,true,true]};
 const p=g.player;p.alive=true;p.eye=()=>p.pos.clone().setY(11.6);
 g.weapons={holstered:true};g.ui={toast:t=>warnings.push(t)};
 function see(d,t){p.pos.copy(e.pos);p.pos.x-=d*Math.sin(e.yaw);p.pos.z-=d*Math.cos(e.yaw);officerCheck(g,s,guards,t)}
 see(-2,3);see(3.61,3);assert.deepEqual(warnings,[]);
 see(3,1.5);assert.match(warnings[0],/Inspector/);assert.equal(s.suspect,0);
 g.physics.lineOfSight=()=>false;see(3,.4);assert.equal(s.scrutiny,0);
 g.physics.lineOfSight=()=>true;see(3.59,1.74);assert.equal(s.suspect,0);
 see(3.61,.1);assert.equal(s.scrutiny,0);see(3.59,1.74);assert.equal(s.suspect,0);
 see(3.59,.02);assert.equal(s.suspect,12);assert.deepEqual(calls,[]);
 assert.equal(g.ai.enemies.filter(q=>q.state==='search').length,1);
 e.alive=false;const next=setup(guards.snapshot());assert.equal(next.at('inspector'),null);
 assert.equal(next.s.officers.length,3)
});
test('a city report calls two mobile guards instead of sending the operator off a working mount',()=>{
 for(const cut of [false,true]){
  const {ai,at}=setup(),gun=at('gun');
  if(cut){gun.baseMount=false;gun.duty=null}
  assert.equal(ai.respondToReport(gun.pos.clone(),0,3),-1);
  const sent=ai.enemies.filter(e=>e.state==='search');
  assert.equal(sent.length,2);assert.equal(sent.includes(gun),cut);
  assert.ok(sent.every(e=>e.type==='rifleman'&&!e.baseMount))
 }
});
