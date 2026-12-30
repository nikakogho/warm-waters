import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const full=process.argv.includes('--full');
const started=performance.now();
const {app,p,close}=await open({tag:'city-menu',args:['--mute-audio','--ww-hidden']});
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,240))});
p.on('framenavigated',f=>console.log('URL',f.url()));
const click=text=>p.locator('button:visible').filter({hasText:text}).first().click({timeout:60000});
const ready=async state=>{
 await p.waitForFunction(s=>window.__game?.errors?.length||window.__game?.ready&&window.__game.state===s,state,{timeout:180000,polling:100});
 assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
 console.log('Ready',state)
};
try{
 await ready('menu');
 console.log('Desktop to interactive menu',Math.round(performance.now()-started),'ms');
 const title=await p.evaluate(async()=>{
  const g=window.__game;
  const bg=new Image();bg.src='assets/cine/title.jpg';await bg.decode();
  return {title:g.titleOnly,world:g.world.map,width:bg.naturalWidth,renderer:!!g.renderer,
   heavy:performance.getEntriesByType('resource').filter(e=>/\/(materials|baked|rocketbox|models)\//.test(e.name)).map(e=>e.name)}
 });
 console.log(title);
 assert.ok(title.title&&!title.renderer&&title.width>=1280);assert.deepEqual(title.heavy,[]);
 await p.waitForFunction(()=>!!window.__game.audio,null,{timeout:10000});
 await p.keyboard.press('ArrowDown');
 assert.match(await p.evaluate(()=>document.activeElement.innerText),/Start the mission/);
 await p.keyboard.press('Enter');await p.locator('[data-name=missions]').waitFor();
 await p.keyboard.press('Escape');
 await click('Controls');assert.match(await p.locator('.controls').innerText(),/F8/);
 await p.keyboard.press('Escape');
 await click('Credits');
 assert.ok(await p.locator('.credits li').count()>0);
 await p.keyboard.press('Escape');
 await click('Settings');
 await p.locator('#set-fov').press('ArrowRight');
 assert.equal(await p.evaluate(()=>window.__game.settings.fov),76);
 await p.keyboard.press('Escape');
 await p.waitForTimeout(500);
 const audio=await p.evaluate(()=>({debug:window.__game.audio.debug,error:window.__game.audio.err?.message}));
 console.log('Title audio',audio);assert.ok(!audio.error);
 if(process.argv.includes('--replay')){
  await click('Start the mission');await click('Warm Water');await click('Rebel');
  await ready('paused');
  assert.equal(await p.evaluate(()=>window.__game.replayId),'baths');
  await click('Begin mission');await ready('intro');
  const saved=await p.evaluate(()=>{
   const g=window.__game;
   g.hold=true;g.startMission('rebel',{skipIntro:true});g.step(.1);
   // Standalone missions only permit checkpoints after the opening tag objective.
   if(!g.story.advance('scout'))throw Error('Expected the Baths scouting objective');
   return g.story.checkpoint.save('title replay smoke')
  });
  assert.ok(saved);
  await p.goto('app://game/index.html');await ready('menu');
  await click('Continue mission');await ready('paused');
  const resumed=await p.evaluate(()=>{
   const g=window.__game;
   return {mission:g.mission.id,memory:g.story.checkpoint.memory?.why,note:sessionStorage.getItem('warm-water-launch')}
  });
  assert.deepEqual(resumed,{mission:'baths',memory:'title replay smoke',note:null});
  assert.deepEqual(errors,[]);console.log('Mission launch and resume passed')
 }else if(process.argv.includes('--title-only')){
  assert.deepEqual(errors,[]);
  console.log('Title smoke passed')
 }else{
 await click('New campaign');
 await click('Compact city');
 await p.keyboard.press('Escape');
 await p.locator('[data-name=layout]').waitFor();
 await p.waitForTimeout(550);
 mkdirSync('shots/milestones',{recursive:true});
 const screenshot=await app.evaluate(async({BrowserWindow})=>
  (await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:960}).toJPEG(90).toString('base64'));
 writeFileSync('shots/milestones/layout.jpg',Buffer.from(screenshot,'base64'));
 await click(full?'Full-scale streets':'Compact city');
 await click('Rebel');
 await ready('paused');
 assert.equal(await p.evaluate(()=>window.__game.settings.fov),76);
 assert.equal(await p.evaluate(()=>!!window.__game.city),true);
 assert.equal(await p.locator('[aria-label="Campaign opening"]').count(),1);
 await p.waitForTimeout(550);
 assert.ok(await p.evaluate(()=>{
  const brief=document.querySelector('.campaign-brief').getBoundingClientRect();
  const nav=document.querySelector('[aria-label="Campaign opening"]').getBoundingClientRect();
  return brief.bottom<=nav.top+1&&nav.height>0&&nav.bottom<=innerHeight+1
 }),'Opening buttons must sit below the briefing');
 const opening=await app.evaluate(async({BrowserWindow})=>
  (await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:960}).toJPEG(90).toString('base64'));
 writeFileSync('shots/milestones/opening.jpg',Buffer.from(opening,'base64'));
 await click('Begin story');
 await ready('intro');
 await p.waitForFunction(()=>window.__game.time>1.2);
 await p.keyboard.press('Enter');
 await ready('playing');
 await p.waitForFunction(()=>!!localStorage.getItem('ww.city.v1'),null,{timeout:20000});
 await p.evaluate(()=>window.__game.setState('paused'));
 await click('Save campaign');
 const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('ww.city.v1')));
 assert.equal(!!saved.survey,full);assert.equal(saved.mission,'baths');assert.equal(saved.difficulty,'rebel');
 await click('Quit to menu');await p.locator('button.armed').click();
 await ready('menu');
 await click('Continue campaign');
 await ready('paused');
 assert.equal(await p.locator('[aria-label="Campaign opening"]').count(),0);
 const r=await p.evaluate(()=>{
  const g=window.__game;
  return {errors:g.errors,mission:g.mission.id,phase:g.story.phase,pos:g.player.pos.toArray(),cars:g.vehicles.cars.length,held:!!g.story.checkpoint.memory}
 });
 console.log(r);
 assert.equal(r.held,true);if(full)assert.ok(r.cars>=8);else assert.equal(r.cars,7);
 assert.equal(await p.evaluate(()=>!!window.__game.world.uptown.survey),full);
 assert.deepEqual(r.errors,[]);assert.deepEqual(errors,[]);
 assert.equal(r.phase,saved.checkpoint.story.phase);
 assert.deepEqual(r.pos,saved.checkpoint.player.pos)
 }
}catch(e){
 console.log(await p.evaluate(()=>({url:location.href,state:window.__game?.state,errors:window.__game?.errors,screen:document.body.innerText.slice(0,180)})));throw e
}finally{await close()}
