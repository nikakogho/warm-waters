// node tools/gpu.mjs tools/test-burst-pressure.mjs
// Stage a firing lane and a rifleman already in combat. Player input, gun
// spread, obstruction checks, squad logic and the actor's crouch remain live.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?legacy=1&mission=rustaveli&hold=1',tag:'pressure',args:['--mute-audio','--ww-hidden']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:190000});
 const result=await p.evaluate(async()=>{
  const g=window.__game,{input:I,weapons:W,player:P}=g,A=g.ai.debug;
  const step=t=>g.step(t,1/60);
  g.startMission('rebel',{skipIntro:true});g.hold=true;step(.2);
  W.select('ak');step(1);I.set('aim',true);step(.55);
  const e=A.enemies.find(q=>q.type==='rifleman'&&q.alive&&!q.script);
  const start=P.eye(),v=start.clone();
  let point,angle;
  for(let i=0;i<24;i++){
   const a=i*Math.PI/12;
   const q=g.nav.nearest(v.copy(P.pos).add(new g.THREE.Vector3(10*Math.sin(a),0,10*Math.cos(a))));
   if(!q||Math.abs(q.y-P.pos.y)>1.5)continue;
   v.set(q.x,q.y+1.5,q.z);
   if(!A.los(start,v))continue;
   const clear=v.clone().sub(start).multiplyScalar(1.2).add(start);
   if(!A.los(start,clear))continue;
   point=v.clone().setY(q.y);angle=Math.atan2(start.x-q.x,start.z-q.z);break
  }
  if(!point)throw Error('no firing lane');
  e.pos.copy(point);e.gy=point.y;e.yaw=angle+Math.PI;
  e.eye.copy(point);e.eye.y+=1.64;e.mem.pos.copy(P.pos);e.mem.t=A.t;
  // The alarm has sounded already, so he can neither be caught mid-shout
  // nor immediately peel away to the nearest alarm box.
  // Exclude the independent decision to surrender when alone under aim.
  e.surrender=0;A.raised=true;A.engage(e,{quiet:true});A.report(e);Object.assign(e,{role:'hold',wait:3,spotCd:4,react:1,token:2});
  const aim=point.clone().sub(start);
  aim.x+=.76*Math.cos(angle);aim.z-=.76*Math.sin(angle);aim.y+=1.4;
  P.yaw=Math.atan2(-aim.x,-aim.z);P.pitch=Math.atan2(aim.y,Math.hypot(aim.x,aim.z));step(.1);
  const before={hp:e.health,mag:W.current.mag,alert:g.ai.alert,token:e.token};
  I.set('fire',true);step(.05);
  const one={phase:e.phase,miss:e.missAt,dir:W.lastShot?.dir?.toArray(),range:W.lastShot?.distance};
  step(.1);I.set('fire',false);
  const two={phase:e.phase,token:e.token,canShoot:e.canShoot,mag:W.current.mag,hp:e.health};
  step(.29);
  const low={eye:e.eye.y-e.pos.y,crouch:e.actor.rig.crouchW};
  step(.48);
  const after={state:e.state,phase:e.phase,eye:e.eye.y-e.pos.y,canShoot:e.canShoot,role:e.role,token:e.token};
  return {before,one,two,low,after,errors:g.errors}
 });
 console.log(result);
 const {before,one,two,low,after,errors}=result;
 assert.deepEqual(errors,[]);
 assert.equal(before.alert,'combat');assert.ok(before.token>0);
 assert.ok(Number.isFinite(one.miss)&&one.phase!=='duck');
 assert.equal(before.mag-two.mag,2);assert.equal(before.hp,two.hp);
 assert.equal(two.phase,'duck');assert.equal(two.token,0);assert.equal(two.canShoot,false);
 assert.ok(low.eye<1.2&&low.crouch>.7);
 assert.ok(after.phase!=='duck'&&after.eye>1.5&&after.canShoot)
}finally{await close()}
