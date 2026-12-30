// Disposable survey session. Restore a revision-10 checkpoint from the
// reclaimed riverbed and walk the player into the new physical parapet.
import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1&sim=1',tag:'quay',args:['--mute-audio','--ww-hidden']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:360000});
 const result=await p.evaluate(()=>{
  const g=window.__game,P=g.player,u=g.world.uptown,cp=g.story.checkpoint,I=g.input,V=g.THREE.Vector3;
  const step=s=>g.step(s,1/60);
  g.setState('playing');step(.5);
  const save=cp.snapshot('quay'),rows=[];
  save.cityLayout=10;save.player.pos=[70,u.quay.original(70,-175),-175];save.player.yaw=0;
  const ok=cp.resume(save),landing=u.resumePosition(save.player.pos,10);
  const actual=P.pos.toArray(),current=u.resumePosition(landing,11);
  g.setState('playing');
  for(const x of [70,91,105]){
   if(x!==70)P.teleport(new V(...u.resumePosition([x,u.quay.original(x,-174),-174],10)),0);
   step(.4);
   const from=P.pos.clone();
   P.yaw=0;P.pitch=0;I.set('forward',true);
   let wet=false;
   for(let i=0;i<6;i++){step(1);wet||=u.quay.blocked(P.pos.x,P.pos.z)}
   I.clear();step(.3);
   const end=P.pos.clone(),wall=g.physics.raycast(end.clone().add(new V(0,.5,0)),new V(0,0,-1),3);
   I.set('back',true);step(1.5);I.clear();step(.3);
   rows.push({from:from.toArray(),end:end.toArray(),wet,advance:from.z-end.z,wall:wall?.distance,
    away:P.pos.z-end.z,grounded:P.grounded,alive:P.alive,mode:P.mode})
  }
  return {version:u.layoutVersion,ok,actual,landing,current,rows,errors:g.errors}
 });
 console.log(JSON.stringify(result));
 assert.deepEqual(result.errors,[]);assert.equal(result.version,11);assert.ok(result.ok);
 // Player.teleport settles the 5 cm clearance onto the floor.
 assert.equal(result.actual[0],result.landing[0]);assert.equal(result.actual[2],result.landing[2]);
 assert.ok(Math.abs(result.actual[1]-result.landing[1])<=.051);
 assert.deepEqual(result.current,result.landing);
 assert.ok(result.rows.every(r=>!r.wet&&r.alive&&r.grounded&&r.mode==='walk'));
 assert.ok(result.rows.every(r=>r.advance>8&&r.wall<1&&r.away>2))
}finally{await close()}
