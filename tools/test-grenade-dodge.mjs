// Place a live player grenade at the feet of a combat rifleman on an open lane.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?legacy=1&mission=rustaveli&hold=1&sim=1',tag:'grenade-dodge',args:['--mute-audio','--ww-hidden']});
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
  // Start at rest on the actual floor. The nav node need not be level
  // with the spot between it and the player (steps, street furniture).
  const before=runner.pos.clone();
  let at;
  for(const d of [.07,.04,.1,.02]){
   const q=before.clone().lerp(P.pos,d);
   const floor=g.physics.groundAt(q.x,q.z,before.y+.8);
   if(!floor||Math.abs(floor.point.y-before.y)>.5)continue;
   const pos=floor.point.addScaledVector(floor.normal,.055);
   if(A.los(runner.eye,pos)&&!A.apart(runner.pos,pos)){at=pos;break}
  }
  if(!at)throw Error('no visible floor');
  const grenade=g.weapons.ball.throw('grenade',at,new g.THREE.Vector3(),null);
  grenade.rest=1;
  g.step(.24);
  const initial=runner.role;
  g.step(.56);
  const role=runner.role,goal=runner.goal.distanceTo(grenade.p);
  const status={floor:at.toArray(),feet:before.toArray(),state:runner.state,
   seen:runner.noticedGrenade===grenade,clear:A.los(runner.eye,grenade.p),
   attempted:runner.grenadeCooldown>A.t,live:A.ctx.weapons.ball.live.includes(grenade)};
  g.step(.75);
  return {initial,role,goal,status,elapsed:grenade.t,travel:runner.pos.distanceTo(before),errors:g.errors}
 });
 console.log(result);
 assert.deepEqual(result.errors,[]);assert.equal(result.initial,'hold');
 assert.equal(result.role,'retreat');assert.ok(result.travel>1&&result.goal>4)
}finally{await close()}
