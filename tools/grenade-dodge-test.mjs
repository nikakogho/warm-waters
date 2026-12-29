import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3 as V} from 'three';
import {thinkCombat} from '../src/ai/combat.js';

function fixture(){
 const grenade={k:'grenade',n:1,p:new V(0,.1,-2),by:'player'};
 const e={type:'rifleman',role:'guard',yaw:0,token:1,burst:3,canShoot:true,
  pos:new V(),eye:new V(0,1.6,0),goal:new V(),mem:{pos:new V(3,0,-18)},pt2:2};
 const ctx={world:{},nav:{walkable:()=>true},weapons:{ball:{live:[grenade]}}};
 const A={ctx,t:1,squad:{t:0},los:()=>true,apart:()=>false,
  paths:{snap:(p,out)=>out.copy(p),cancel(){}}};
 const tick=dt=>{A.t+=dt;thinkCombat(A,e,.11)};
 return {tick,e,A,ctx,grenade}
}

test('wait for a witnessed bounce, hand over fire slot and use the open side',()=>{
 const {tick,e,ctx}=fixture();
 ctx.nav.walkable=(p,q)=>q.x>2;
 tick(.1);tick(.24);assert.equal(e.role,'guard');
 tick(.1);
 assert.equal(e.role,'retreat');assert.equal(e.token,0);assert.equal(e.burst,0);
 assert.ok(!e.canShoot&&e.goal.x>2&&e.goal.z>2);
 assert.deepEqual(e.mem.pos,new V(3,0,-18));
 e.role='guard';tick(.4);tick(.4);assert.equal(e.role,'guard')
});

test('no retreat through a wall, to a different sector, from a flying grenade or by a specialist',()=>{
 for(const change of [
  ({ctx})=>ctx.nav.walkable=()=>false,({A})=>A.apart=()=>true,
  ({A})=>A.los=()=>false,({ctx})=>ctx.city={steam:{blocks:()=>true}},
  ({grenade:g})=>g.n=0,({grenade:g})=>g.k='rocket',({grenade:g})=>g.p.z=4,
  ({grenade:g})=>g.p.y=3,({grenade:g})=>g.p.z=-6,({e})=>e.type='heavy',
  ({e})=>e.script=true,({e})=>e.stagger=.5,({e})=>e.aid=true,
  ({ctx})=>ctx.city={fuelDrums:{dangerAt:p=>p.z>1}}
 ]){
  const f=fixture();change(f);f.tick(.1);f.tick(.4);
  assert.equal(f.e.role,'guard',String(change));assert.equal(f.e.token,1)
 }
});

test('a pinned defender gets no head start and loses sight if the grenade rolls away',()=>{
 const {tick,e,grenade,A}=fixture();
 Object.assign(e,{phase:'duck',duckUntil:1.55,role:'hold'});
 A.paths.ok=()=>false;
 tick(.12);tick(.35);assert.equal(e.phase,'duck');assert.ok(!e.noticedGrenade);
 tick(.16);assert.equal(e.noticedGrenade,grenade);
 grenade.p.z=-8;tick(.35);assert.equal(e.role,'hold');assert.ok(!e.noticedGrenade);
 grenade.p.z=-2;tick(.1);tick(.2);assert.equal(e.role,'hold');
 tick(.1);assert.equal(e.role,'retreat')
});
