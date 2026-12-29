// One staged muzzle flash at an actual occupied city post, ordinary game AI.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1&sim=1',tag:'reply',args:['--mute-audio','--ww-hidden']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:180000});
 const result=await p.evaluate(()=>{
  const g=window.__game,A=g.ai.debug;
  g.setState('playing');
  if(!g.weapons.holstered)g.input.tap('holster');
  g.step(1.5);
  const posts=A.enemies.filter(e=>e.streetPost&&e.alive&&e.state==='post'&&e.eye.distanceTo(g.player.pos)>45&&!e.chat);
  for(const e of posts)for(const offset of [.7,-.7,0]){
   const a=e.yaw+offset;
   const pos=e.eye.clone().add(new g.THREE.Vector3(-10*Math.sin(a),-.2,-10*Math.cos(a)));
   if(A.apart(e.eye,pos)||!A.los(e.eye,pos)||!A.los(e.actor.muzzle(),pos))continue;
   const replies=[],t=A.t;
   g.bus.on('resistance:reply',s=>replies.push({delay:A.t-t,error:s.target.distanceTo(pos),distance:s.pos.distanceTo(pos)}));
   const before=[g.ai.alert,A.squad.known],yaw=e.yaw;
   g.bus.emit('resistance:shot',{pos,target:e.eye.clone()});
   g.step(.9);const turn=Math.abs(e.yaw-yaw);g.step(2.1);
   return {post:e.id,before,after:[g.ai.alert,A.squad.known],turn,replies,errors:g.errors}
  }
  throw Error('no firing lane for '+posts.length+' posts')
 });
 console.log(result);
 assert.deepEqual(result.errors,[]);assert.deepEqual(result.before,['calm',false]);
 assert.deepEqual(result.after,result.before);assert.equal(result.replies.length,1);
 const [{delay,error}]=result.replies;
 assert.ok(delay>=1.14&&delay<2.76&&error===0)
}finally{await close()}
