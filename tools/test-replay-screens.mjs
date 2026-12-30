// node tools/gpu.mjs tools/test-replay-screens.mjs [--sim]
// Disposable desktop profile. Actual menu buttons, saves and navigation.
// For speed only, stage completion via the real finishReplay endpoint.
import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
const {p,close}=await open({tag:'replay-ui',args:['--ww-hidden','--mute-audio']});
const sim=process.argv.includes('--sim'),errors=[];
const sentinel=JSON.stringify({mission:'baths',difficulty:'story',survey:false,marker:'keep'});
p.on('pageerror',e=>errors.push(e.message));
const ready=async id=>{
 await p.waitForFunction(id=>window.__game?.errors?.length||window.__game?.ready&&(id?window.__game.replayId===id:window.__game.titleOnly),id,{timeout:360000});
 assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
 assert.deepEqual(errors,[]);
 if(!id&&sim)await p.evaluate(()=>history.replaceState(history.state,'','?hold=1&sim=1'));
 if(id)assert.equal(await p.evaluate(()=>window.__game.simOnly),sim);
};
const button=text=>p.locator('.screens button:visible').filter({hasText:text}).first();
const click=text=>button(text).click({timeout:20000});
const navigate=async text=>{
 await Promise.all([p.waitForEvent('domcontentloaded',{timeout:360000}),button(text).click({timeout:20000,noWaitAfter:true})]);
 console.log('Navigation',p.url())
};
const profile=async()=>assert.deepEqual(await p.evaluate(()=>['ww.city.v1','warm-water-checkpoint:baths','warm-water-last-checkpoint'].map(k=>localStorage.getItem(k))),[sentinel,'legacy-marker','baths']);
const state=async()=>p.evaluate(()=>{
 const g=window.__game;
 g.hold=true;
 return {id:g.replayId,map:g.mission.id,full:g.world.uptown?.survey,next:g.city.chapters.nextId,hp:g.player.health}
});
const save=async hp=>p.evaluate(hp=>{
 const g=window.__game;
 if(g.state==='paused')g.setState('playing');
 g.player.health=hp;g.step(.7,1/60);
 const did=g.city.save();
 g.setState('paused');
 return did
},hp);
try{
 await ready(null);
 const map=()=>p.locator('[name=set-replay-map]:checked').inputValue();
 const choose=async()=>{await click('Start the mission');await click('Two Cups')};
 await choose();assert.equal(await map(),'true');
 await p.keyboard.press('Escape');
 await p.evaluate(s=>{
  localStorage.setItem('ww.city.v1',s);
  localStorage.setItem('warm-water-checkpoint:baths','legacy-marker');
  localStorage.setItem('warm-water-last-checkpoint','baths')
 },sentinel);
 await p.evaluate(()=>window.__game.ui.show('menu'));
 await choose();assert.equal(await map(),'false');
 await p.locator('.row.pick label').filter({hasText:'Full-scale'}).click();
 assert.equal(await map(),'true');
 await navigate('Rebel');await ready('cups');
 const first=await state();console.log('Hosted',first);
 assert.deepEqual(first,{id:'cups',map:'stairs',full:true,next:'cups',hp:100});
 await profile();
 // A held launch normally skips the gesture screen. Restore just that screen
 // to exercise its real action, then advance the director in fixed steps.
 if(sim)await p.evaluate(()=>{
  const g=window.__game;
  g.city.replayOpening=true;g.setState('paused')
 });
 await click('Begin mission');
 const opening=await p.evaluate(()=>{
  const g=window.__game,start=g.state;
  g.step(.85);g.input.tap('skip');g.step(.55);
  return [start,g.state,g.ui.screen]
 });
 console.log('Opening',opening);assert.deepEqual(opening,['intro','playing',null]);
 assert.ok(await save(75),'Cannot save at the Cups entrance');
 assert.doesNotMatch(await p.locator('[data-name=pause]').innerText(),/Save campaign|Reload campaign|Across the city/);
 await click('Restart the mission');await navigate('Restart?');await ready('cups');
 assert.deepEqual(await state(),first,'Restart kept the previous replay');
 assert.ok(await save(50));await profile();
 await click('Quit to menu');await navigate('Quit? Press again');await ready(null);
 await profile();
 assert.match(await button('Continue mission').textContent(),/Two Cups/);
 await navigate('Continue mission');await ready('cups');
 assert.deepEqual(await state(),{...first,hp:50},'Continue did not restore this hosted checkpoint');
 const closing=await p.evaluate(()=>{
  const g=window.__game;
  if(g.state==='paused')g.setState('playing');
  g.city.finishReplay('cups');
  const start=g.state;
  if(start==='outro'){g.step(.8);g.input.tap('skip');g.step(.65)}
  return [start,g.state,g.ui.screen]
 });
 console.log('Closing',closing);assert.deepEqual(closing.slice(1),['complete','complete']);
 assert.equal(await button('Next mission').count(),1);
 await click('Play again');assert.equal(await map(),'true');
 await p.keyboard.press('Escape');
 await navigate('Next mission');await ready('vera');
 const next=await state();assert.equal(next.next,'vera');assert.equal(next.full,true);
 await profile();console.log('Replay controls and profile isolation passed',next)
}finally{await close()}
