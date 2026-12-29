import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const full=process.argv.includes('--full');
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
 assert.equal(await p.evaluate(()=>!!window.__game.city),true);
 await click('Resume');
 await p.waitForFunction(()=>!!localStorage.getItem('ww.city.v1'),null,{timeout:20000});
 await p.evaluate(()=>window.__game.setState('paused'));
 await click('Save campaign');
 const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('ww.city.v1')));
 assert.equal(!!saved.survey,full);assert.equal(saved.mission,'baths');assert.equal(saved.difficulty,'rebel');
 await click('Quit to menu');await p.locator('button.armed').click();
 await ready('menu');
 await click('Continue campaign');
 await ready('paused');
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
}catch(e){
 console.log(await p.evaluate(()=>({url:location.href,state:window.__game?.state,errors:window.__game?.errors,screen:document.body.innerText.slice(0,180)})));throw e
}finally{await close()}
