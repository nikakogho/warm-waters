// node tools/gpu.mjs tools/test-replay-summit.mjs [rustaveli|mast]
// Launch each real city replay in the same disposable profile. Leave input,
// AI, collision, chapter activation and storage live. Skip rendering only.
import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
import {replayRoute} from '../src/core/replay-route.js';

const wanted=process.argv.slice(2),ids=wanted.length?wanted:['rustaveli','mast'];
for(const id of ids)assert(['rustaveli','mast'].includes(id));
const {p,close}=await open({tag:'replay-summit',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>location.pathname.endsWith('index.html'));
 const home=p.url(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 const sentinels={'ww.city.v1':JSON.stringify({mission:'baths',survey:true,time:123}),
  'warm-water-city-last-checkpoint':'baths','warm-water-city-checkpoint:stairs':'saved-story',
  'warm-water-trip-checkpoint:rustaveli':'earlier-dispatch','warm-water-trip-checkpoint:mast':'earlier-tower',
  'warm-water-last-checkpoint':'vera','warm-water-checkpoint:stairs':'prior-replay'};
 await p.evaluate(data=>{for(const [k,v] of Object.entries(data))localStorage.setItem(k,v)},sentinels);
 for(const id of ids){
  const url=replayRoute(home,id,'rebel');
  url.searchParams.set('hold','1');url.searchParams.set('sim','1');
  await p.goto(url.href);
  await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:240000});
  const result=await p.evaluate(async id=>{
   const g=window.__game;
   if(g.errors.length)throw Error(g.errors.join());
   const {replayKey,replaySave}=await import('/src/core/replay-storage.js');
   const {city:c,player:P,world:w,input:I}=g,ch=c.chapters;
   const verify=(ok,text)=>{if(!ok)throw Error(text+' '+JSON.stringify({id,state:g.state,mission:g.mission.id,
    replay:g.replayId,position:P.pos.toArray(),prompt:P.promptText,target:ch.target(),errors:g.errors}))};
   g.step(.8);
   verify(g.state==='playing'&&g.mission.id==='stairs'&&g.replayId===id&&w.MAP.city&&w.uptown.survey,'Wrong host');
   verify(g.difficultyId==='rebel'&&g.ai.isReal&&!P.godMode&&P.alive&&P.grounded&&g.weapons.holstered,'Invalid spawn');
   verify(g.story.roaming&&ch.nextId===id&&!ch.running,'Missing approach');
   const start=P.pos.toArray(),prompt=P.promptText,done=ch.snapshot().done;
   verify(c.war.force(id)===1&&c.war.progress(id).lockedForce===1&&!prompt?.includes('× guards'),'Replay guard multiplier');
   const events=[];
   for(const key of ['funicular:board','funicular:arrive'])g.bus.on(key,e=>events.push([key,e.station]));
   I.set('interact',true);g.step(1.5);I.clear();g.step(2);
   if(id==='mast'){
    verify(c.funicular.active&&!ch.running,'Boarding skipped or refused');
    I.tap('jump');g.step(.9);
    verify(!c.funicular.active&&P.pos.y>300&&P.grounded&&ch.mast.running,'Summit arrival failed');
    verify(/stairs/.test(ch.target().label),'Missing tower route');
   }else{
    verify(ch.avenue.running&&ch.avenue.snapshot().bits===0,'Dispatch did not start cleanly');
    verify(/carbon copy/.test(ch.target().label),'Missing dispatch route');
   }
   verify(window.__game===g&&ch.running&&ch.nextId===id,'Unexpected map transition');
   verify(!g.ai.enemies.some(e=>(e.mastGuard||e.dispatchGuard)&&e.id.endsWith('-b')),'Unexpected companion guard');
   g.setState('paused');
   window.dispatchEvent(new Event('pagehide'));
   const key=replayKey('ww.city.v1'),saved=JSON.parse(localStorage.getItem(key));
   verify(replaySave(id)?.mission===id&&saved?.chapters?.[id==='mast'?'mast':'avenue']?.running,'Missing local replay checkpoint');
   verify(saved.war?.locks?.[id]===1,'Replay guard lock changed on save');
   return {start,prompt,events,target:ch.target(),key,value:localStorage.getItem(key),done,after:saved.chapters.done,errors:g.errors}
  },id);
  const {key,value,...summary}=result;
  console.log(id,summary,key);
  assert.deepEqual(result.errors,[]);
  assert.deepEqual(result.after,result.done);
  if(id==='mast')assert.deepEqual(result.events,[['funicular:board',0],['funicular:arrive',1]]);
  assert.deepEqual(await p.evaluate(data=>Object.entries(data).filter(([k,v])=>localStorage.getItem(k)!==v).map(([k])=>k),sentinels),[]);
  // A real unload can refresh the timestamp once more. Remember the final
  // checkpoint only after returning to the title.
  await p.goto(home);
  sentinels[key]=await p.evaluate(k=>localStorage.getItem(k),key);
  assert(sentinels[key])
 }
 assert.deepEqual(errors,[]);
}finally{await close()}
