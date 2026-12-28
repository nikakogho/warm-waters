// Gameplay control for the Baths route. Same reset seed and delay for both
// postures. Matching initial conditions cannot force divergent RNG paths to agree.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?mission=baths&hold=1',tag:'route',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{polling:150,timeout:180000});
 const rows=await p.evaluate(async()=>{
  const g=window.__game,{attempt}=await import('/src/player/tests/ghost.js');
  const original=Math.random,draw=g.render,rows=[];
  g.hold=true;g.render=()=>{};
  try{
   for(const [seed,delay] of [[31,0],[52,5],[73,15],[94,30]])for(const standing of [false,true]){
    let state=seed;
    Math.random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
    g.input.clear();g.player.godMode=false;g.startMission('rebel',{skipIntro:true});g.step(.1);
    const result=attempt(g,{standing,delay});
    const log=g.journal.recent().at(-1);
    const first=log.events.find(x=>x.type==='ai:sighting');
    rows.push({seed,delay,posture:standing?'standing':'crouched',unseen:result.startsWith('ok'),sentry:first?.enemyId,at:first?.t,hp:g.player.health,alarms:g.stats.alarms,
     reason:result.startsWith('ok')?'rescued + cut':result.split(' at ')[0]});
   }
  }finally{Math.random=original;g.render=draw}
  if(g.errors.length)throw Error(g.errors.join('\n'));
  return rows
 });
 console.table(rows);
 assert.ok(rows.some(r=>r.unseen&&r.posture==='crouched'),'could not reproduce an undetected rescue');
 assert.ok(rows.some(r=>r.sentry&&r.posture==='standing'),'standing control was never seen');
}finally{await close()}
