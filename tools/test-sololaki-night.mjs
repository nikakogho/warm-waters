// Finish the Baths at noon, meet the courier, and look at Sololaki: night on arrival, held until the mission is done.
// node --no-warnings tools/gpu.mjs tools/test-sololaki-night.mjs      pictures: shots/sololaki-night/
import {open} from './lib/open.mjs';import fs from 'node:fs';import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'sololaki-night',args:['--ww-hidden','--mute-audio']});let failed=false;
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:240000});fs.mkdirSync('shots/sololaki-night',{recursive:true});
 const pic=async n=>{await p.evaluate(()=>{for(let i=0;i<4;i++)__game.step(1/30,1/30)});await p.screenshot({path:`shots/sololaki-night/${n}.png`})};
 const a=await p.evaluate(()=>{const g=__game,s=g.story,P=g.player;P.godMode=true;for(let i=0;i<6;i++)g.step(.03,.03);
  for(let i=0;i<12&&!s.roaming;i++){for(const e of g.ai.enemies)if(!e.streetPost&&e.alive)g.ai.kill(e,{by:'player',weapon:'takedown',stealth:true});s.advance(s.phase);g.step(.2,1/30)}
  const w=g.city.weather;w.advance((12-w.hour+24)%24);const m=g.city.meetup;P.teleport(new g.THREE.Vector3(m.x,g.world.groundAt(m.x,m.z)+.05,m.z));g.step(1.5,1/30);
  return {roaming:s.roaming,phase:s.phase,hour:w.hour,mission:g.mission.id,alert:g.ai.alert}});console.log(JSON.stringify(a));await pic('meeting-noon');
 const b=await p.evaluate(()=>{const g=__game;g.ai.reset?.();const ok=g.city.beginStairs();return {ok,mission:g.mission.id,hour:+g.city.weather.hour.toFixed(2),day:g.city.weather.daylight,roaming:g.story.roaming}});console.log(JSON.stringify(b));
 await pic('fade');await p.evaluate(()=>__game.step(3,1/30));await pic('arrival');
 const c=await p.evaluate(()=>{const g=__game,w=g.city.weather,real=g.render;g.render=()=>{};w.advance((4.4-w.hour+24)%24);g.step(90,1/15);const held=w.hour;const l=g.world.layoutOf?.('stairs');g.render=real;return {held:+held.toFixed(2),day:w.daylight,saved:g.city.save(),why:[g.ai.alert,g.player.mode,g.player.grounded,g.player.health,g.ai.enemies.filter(e=>e.alive&&!/^(post|patrol|return)$/.test(e.state)).length,g.state]}});console.log(JSON.stringify(c));
 const d=await p.evaluate(()=>{const g=__game,w=g.city.weather,real=g.render;g.render=()=>{};for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);g.step(120,1/15);g.render=real;return {roaming:g.story.roaming,hour:+w.hour.toFixed(2),errors:g.errors}});console.log(JSON.stringify(d));
 assert.ok(b.ok&&b.mission==='stairs'&&b.hour>21.5&&b.day<.02);assert.ok(Math.abs(c.held-4.6)<.02&&c.day<.02);assert.ok(d.roaming&&d.hour>5.2);assert.deepEqual(d.errors,[]);console.log('ok')
}catch(e){failed=true;console.error(e)}finally{await close();process.exitCode=failed?1:0}
