// A freed district, loaded from the save of test-district-play.mjs: the reserve teams still standing there leave, out of sight.
// node tools/gpu.mjs tools/test-reserves-leave.mjs      needs shots/district-play/save-freed.json
import {open} from './lib/open.mjs';import fs from 'node:fs';import assert from 'node:assert/strict';
const s=JSON.parse(fs.readFileSync('shots/district-play/save-freed.json','utf8'));
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1&diff=rebel',tag:'reserves',args:['--ww-hidden','--mute-audio']});
const ready=()=>p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:120000});
try{
 await ready();await p.evaluate(s=>{__game.city.reloading=true;localStorage.clear();for(const k in s)localStorage.setItem(k,s[k])},s);await p.reload();await ready();
 const r=await p.evaluate(async()=>{const g=__game,P=g.player,V=g.THREE.Vector3;g.render=()=>{};
  const men=()=>g.ai.enemies.filter(e=>/^watch-/.test(e.id)&&e.alive).map(e=>[e.id,...e.pos.toArray().map(Math.round),e.state,g.physics.lineOfSight(P.eye(),e.eye)]);
  const o={free:g.city.war.free('liberty'),errors:g.errors};g.step(.1);o.at=P.pos.toArray().map(Math.round);o.start=men();
  // in plain view first: nobody may vanish before his eyes
  const e=g.ai.enemies.find(e=>e.id==='watch-0-0');let seen=null;
  if(e)for(let a=0;a<6.28&&!seen;a+=.4){const x=e.pos.x+Math.cos(a)*32,z=e.pos.z+Math.sin(a)*32;P.teleport(new V(x,g.world.groundAt(x,z)+.1,z));P.yaw=Math.atan2(P.pos.x-e.pos.x,P.pos.z-e.pos.z);g.step(.05);if(g.physics.lineOfSight(P.eye(),e.eye))seen=true}
  o.inView=seen;if(seen){g.step(1.5);o.whileSeen=men()}
  P.yaw+=Math.PI;const t=g.time;while(men().length&&g.time-t<60)g.step(1);o.turnedAway=+(g.time-t).toFixed(1);o.end=men();
  o.others=g.ai.enemies.filter(e=>e.alive).length;return o});
 console.log(JSON.stringify(r,null,1));assert.ok(r.free);assert.deepEqual(r.errors,[]);assert.ok(r.start.length);assert.equal(r.end.length,0);if(r.inView)assert.ok(r.whileSeen.length);console.log('RESERVES LEAVE OK')
}finally{await close()}
