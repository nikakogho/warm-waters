// A staged pair at the start of Last Dispatch. Use the real perception,
// role, firing and path updates after selecting two open firing lanes.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?legacy=1&mission=rustaveli&hold=1&sim=1',tag:'pair',args:['--mute-audio','--ww-hidden']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:180000});
 const result=await p.evaluate(async()=>{
  const g=window.__game,{player:P}=g,A=g.ai.debug;
  const {assign}=await import('/src/ai/combat.js');
  g.startMission('rebel',{skipIntro:true});g.step(1.3);
  const [runner,cover]=A.enemies.filter(e=>e.type==='rifleman'&&e.alive&&!e.script);
  const start=P.eye();
  A.raised=true;
  for(const [e,d] of [[runner,13],[cover,19]]){
   let place;
   for(let i=0;i<36;i++){
    const angle=(i+4)*Math.PI/18;
    const q=g.nav.nearest(P.pos.clone().add(new g.THREE.Vector3(d*Math.sin(angle),0,d*Math.cos(angle))));
    if(!q||Math.abs(q.y-P.pos.y)>2)continue;
    const point=new g.THREE.Vector3(q.x,q.y,q.z);
    if(A.los(start,point.clone().setY(q.y+1.6))){place=point;break}
   }
   if(!place)throw Error('missing lane');
   e.pos.copy(place);e.gy=place.y;e.yaw=Math.atan2(place.x-start.x,place.z-start.z);
   e.eye.copy(place);e.eye.y+=1.64;e.mem.pos.copy(P.pos);e.mem.t=A.t;
   A.engage(e,{quiet:true});A.report(e);
   Object.assign(e,{role:'hold',surrender:0,wait:3,spotCd:4,react:.2,flankCd:3});
  }
  g.step(.25);
  const seen=cover.sees;
  A.combatT=5;runner.flankCd=cover.flankCd=0;
  runner.reload=0;runner.burst=0;runner.sees=0;
  const before=runner.pos.clone();
  assign(A);
  const paired=[runner.role,cover.role,cover.coverUntil>A.t,runner.canShoot];
  g.step(1);
  return {seen,paired,travel:runner.pos.distanceTo(before),shots:cover.shots,errors:g.errors}
 });
 console.log(result);
 assert.deepEqual(result.errors,[]);assert.ok(result.seen>0);
 assert.deepEqual(result.paired,['flank','hold',true,false]);
 assert.ok(result.travel>.3&&result.shots>0);
}finally{await close()}
