// Place a live player grenade at the feet of a combat rifleman on an open lane.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?mission=rustaveli&hold=1&sim=1',tag:'grenade-dodge',args:['--mute-audio','--ww-hidden']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:180000});
 const result=await p.evaluate(async()=>{
  const g=window.__game,{player:P}=g,A=g.ai.debug;
  g.startMission('rebel',{skipIntro:true});g.step(1.3);
  const [runner]=A.enemies.filter(e=>e.type==='rifleman'&&e.alive&&!e.script);
  const start=P.eye();
  A.raised=true;
  {
   const e=runner,d=13;
   let place;
   for(let i=0;i<36;i++){
    const angle=(i+4)*Math.PI/18;
    const q=g.nav.nearest(P.pos.clone().add(new g.THREE.Vector3(d*Math.sin(angle),0,d*Math.cos(angle))));
    if(!q||Math.abs(q.y-P.pos.y)>2)continue;
    const point=new g.THREE.Vector3(q.x,q.y,q.z);
    const behind=point.clone().sub(P.pos).setY(0).normalize().multiplyScalar(6).add(point);
    const exit=A.paths.snap(behind,undefined,1);
    if(exit&&g.nav.walkable(point,exit)&&A.los(start,point.clone().setY(q.y+1.6))){place=point;break}
   }
   if(!place)throw Error('missing lane');
   e.pos.copy(place);e.gy=place.y;e.yaw=Math.atan2(place.x-start.x,place.z-start.z);
   e.eye.copy(place);e.eye.y+=1.64;e.mem.pos.copy(P.pos);e.mem.t=A.t;
   A.engage(e,{quiet:true});A.report(e);
   Object.assign(e,{role:'hold',surrender:0,wait:3,spotCd:4,react:.2,flankCd:3});
  }
  g.step(.25);
  const before=runner.pos.clone(),at=before.clone().lerp(P.pos,.09);
  at.y=before.y+.55;
  const grenade=g.weapons.ball.throw('grenade',at,new g.THREE.Vector3(0,-3,0),null);
  g.step(.24);
  const initial=runner.role;
  g.step(.56);
  const role=runner.role,goal=runner.goal.distanceTo(grenade.p);
  g.step(.75);
  return {initial,role,goal,bounces:grenade.n,travel:runner.pos.distanceTo(before),errors:g.errors}
 });
 console.log(result);
 assert.deepEqual(result.errors,[]);assert.equal(result.initial,'hold');
 assert.equal(result.role,'retreat');assert.ok(result.bounces>0&&result.travel>1&&result.goal>4)
}finally{await close()}
