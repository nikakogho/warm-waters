import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Group} from 'three';
import {create} from '../src/ai/index.js';
import {Bus} from '../src/core/bus.js';
import {prisonWithdrawal} from '../src/city/prison-withdrawal.js';

test('surviving prison guards withdraw on the walkable ramp in staggered files without interrupting combat',()=>{
 const s={x:0,z:0,at:(x,z)=>new Vector3(x,10,z),approach:new Vector3(0,1,86)};
 const g={bus:new Bus(),city:{occupation:{}},world:{MAP:{city:true},groundAt:(x,z)=>10-(z-38)*.2},
  difficulty:{enemyHealth:1},actors:{spawn:()=>({root:new Group(),play(){}})}};
 const ai=g.ai=create(g),A=ai.debug,leave=prisonWithdrawal(g);
 A.running=true;A.t=10;
 A.paths={snap:v=>v.clone(),cancel(){},request(e,p,q,done){done([q.clone()])}};
 const spawn=(id,type='rifleman')=>ai.placePost({id,type,pos:s.at(2,10),yaw:0,patrol:[]});
 const a=spawn('gate'),b=spawn('hall'),c=spawn('tower','sniper');
 for(const flag of ['held','yielded','chat','aid','sees','disarmed']){
  a[flag]=true;leave(s,a);assert.equal(a.state,'post');a[flag]=false
 }
 a.state='combat';leave(s,a);assert.equal(a.state,'combat');a.state='post';
 g.city.occupation.wanted=true;leave(s,a);assert.equal(a.state,'post');g.city.occupation.wanted=false;
 ai.alert='search';leave(s,a);assert.equal(a.state,'post');ai.alert='calm';
 leave(s,c);assert.equal(c.state,'post');
 a.tagged=true;
 leave(s,a);assert.equal(a.state,'return');assert.equal(a.path[0].z,70);assert.ok(a.tagged);
 assert.ok(a.route.every(q=>q.z>54&&q.z<86&&Math.abs(q.x)<2&&q.y===g.world.groundAt(q.x,q.z)));
 leave(s,b);assert.equal(b.state,'post');
 A.t+=3.1;leave(s,b);assert.equal(b.state,'return');
 assert.notEqual(a.route[0].x,b.route[0].x);
 A.t+=5;a.state='post';leave(s,a);assert.equal(a.state,'post');
 assert.equal(ai.enemies.length,3)
});

test('a completed rescue triggers withdrawal only during active roaming, with the heavy guarding the hall during a diversion',async()=>{
 const {prisonGuards}=await import('../src/city/prison-guards.js');
 const s={id:'stairs',district:'stairs',x:0,y:10,z:0,at:(x,z,h=0)=>new Vector3(x,10+h,z),approach:new Vector3(0,1,86)};
 const g={bus:new Bus(),city:{armyDay:{unseen:()=>false}},world:{MAP:{city:true},groundAt:(x,z)=>10-(z-38)*.2},
  player:{pos:s.at(0,10)},difficulty:{enemyHealth:1},actors:{spawn:()=>({root:new Group(),play(){}})}};
 const ai=g.ai=create(g),A=ai.debug;
 A.running=true;A.t=10;
 A.paths={snap:v=>v.clone(),cancel(){},request(e,p,q,done){done([q.clone()])}};
 const guards=prisonGuards(g,[s],q=>q.complete,()=>assert.fail('Unexpected alarm'));
 guards.update(.1);
 const hall=guards.man('prison-stairs-hall').enemy;
 assert.equal(hall.type,'heavy');
 guards.challenge(s,hall.pos.clone(),3);
 assert.equal(ai.enemies.filter(e=>e.state==='search').length,3);
 assert.equal(hall.state,'patrol');
 s.complete=true;guards.update(1,false);
 assert.ok(!ai.enemies.some(e=>e.state==='return'));
 ai.alert='combat';guards.update(1,true);
 assert.ok(!ai.enemies.some(e=>e.state==='return'));
 ai.alert='calm';guards.update(1,true);
 assert.equal(ai.enemies.filter(e=>e.state==='return').length,1)
});
