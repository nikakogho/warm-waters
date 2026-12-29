import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3 as V} from 'three';
import {queueBurst,reactToBurst} from '../src/ai/burst-pressure.js';
import {askToken} from '../src/ai/fire.js';
import {assign,thinkCombat} from '../src/ai/combat.js';

function lane(){
 const rifle=x=>({pos:new V(x,0,-20),eye:new V(x,1.64,-20),state:'combat',alive:true,
  type:'rifleman',phase:'',role:'hold',canShoot:true,token:0,tokenCd:0,burst:4,
  health:100,maxHealth:100,goal:new V(),mem:{pos:new V(),t:0},reload:0,st:1,
  sees:1,spotCd:0,flankCd:2,pt2:0,wait:0});
 const weapons={def:k=>({auto:k==='ak'||k==='smg'})};
 const e=rifle(.68),mate=rifle(-3);
 const A={t:1,ctx:{weapons,world:{}},level:'combat',apart:()=>false,los:()=>true,
  enemies:[e,mate],D:{tokens:1,flankers:1},paths:{cancel(){},ok:()=>true,request(){}},
  squad:{pos:new V(),t:0},combatT:1,bark(){},flankSign:1};
 function round(dt=.1,{by='player',weapon='ak',distance=40,enemy,stale}={}){
  A.t+=dt;
  const pos=new V(0,1.4,0),dir=new V(0,0,-1);
  queueBurst(A,{pos,dir,by,weapon});
  if(!stale)weapons.lastShot={dir:dir.clone(),distance,enemy};
  if(A.incoming)reactToBurst(A)
 }
 return {A,e,mate,round}
}

test('burst releases the only fire slot, then holding soldier breaks out without stunlock',()=>{
 const {A,e,mate,round}=lane();
 assert.ok(askToken(A,e));assert.equal(askToken(A,mate),false);
 round();assert.ok(e.token>0&&e.canShoot);
 round();assert.equal(e.phase,'duck');assert.equal(e.burst,0);
 assert.ok(!e.canShoot&&e.crouch&&askToken(A,mate));
 const until=e.duckUntil;
 for(let i=0;i<5;i++){round();thinkCombat(A,e,.1)}
 assert.equal(e.duckUntil,until);assert.equal(e.phase,'duck');
 round();thinkCombat(A,e,.1);
 assert.ok(!e.crouch&&e.canShoot&&e.waiting);
 assert.ok(e.goal.distanceTo(e.pos)>1.9);
 for(let i=0;i<50;i++)round();
 assert.equal(e.phase,'');assert.ok(e.canShoot);
 assert.equal(askToken(A,e),false);
 round(.5);assert.equal(e.phase,'');
 round();assert.equal(e.phase,'duck')
});
test('a corner peek uses existing cover and leaves the normal squad flank limit intact',()=>{
 const {A,e,mate,round}=lane();
 e.phase='peek';e.spot={hide:new V(2,0,-20),low:false};
 round();round(.07,{weapon:'smg'});
 assert.deepEqual(e.path,[e.spot.hide]);
 A.combatT=6;A.squad.t=A.t;mate.pos.z=-12;mate.flankCd=0;
 assign(A);assert.equal(e.phase,'duck');
 A.t+=.7;thinkCombat(A,e,.1);assign(A);
 assert.equal(e.role,'flank');
 assert.equal(A.enemies.filter(q=>q.role==='flank').length,1);
});
test('only one eligible rifleman reacts to a pass, only with closely spaced rounds',()=>{
 const {e,mate,round}=lane();mate.pos.x=.96;
 round();round(.5);assert.equal(e.phase,'');
 round();assert.equal(e.phase,'duck');assert.equal(mate.missAt,undefined);
});
test('walls, sectors, hits, synthetic fire, stealth and busy/specialist roles are excluded',()=>{
 for(const change of [
  ({A})=>A.los=()=>false,({A})=>A.apart=()=>true,({A})=>A.level='suspicious',
  ({e})=>e.role='flank',({e})=>e.type='heavy',({e})=>e.type='sniper',({e})=>e.type='officer',
  ({e})=>e.state='alarm',({e})=>e.held=true,({e})=>e.busyT=1,({e})=>e.script=()=>true,
  ({e})=>e.pos.x=1.2,({e})=>e.pos.z=2,({e})=>e.pos.z=-5,({e})=>e.pos.z=-57,
  (f,s)=>s.distance=19.9,(f,s)=>s.enemy=f.e,(f,s)=>s.by='enemy',(f,s)=>s.weapon='shotgun',
  (f,s)=>s.stale=true
 ]){
  const f=lane(),s={};change(f,s);f.round(.1,s);f.round(.1,s);
  assert.equal(f.e.missAt,undefined,String(change));assert.equal(f.e.phase,'')
 }
});

test('a synthetic shot cannot reuse the previous real ray or a different direction',()=>{
 const {e,A,round}=lane();
 round();const first=e.missAt;
 round(.1,{stale:true});
 assert.equal(e.missAt,first);
 queueBurst(A,{by:'player',pos:new V(),dir:new V(0,0,-1),weapon:'ak'});
 A.ctx.weapons.lastShot={dir:new V(0,1,0),distance:40};
 reactToBurst(A);
 assert.equal(e.missAt,first);
 assert.equal(e.phase,'')
});
