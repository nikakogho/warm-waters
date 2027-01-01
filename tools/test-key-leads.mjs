// node tools/gpu.mjs tools/test-key-leads.mjs
// Staged completion receipts. All navigation uses the live game controls.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const dir='shots/key-discovery';
mkdirSync(dir,{recursive:true});
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'key-leads',args:['--ww-hidden','--mute-audio','--force-device-scale-factor=1']});
try{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:220000});
 const step=(t=.2)=>p.evaluate(t=>window.__game.step(t,1/30),t);
 const key=async k=>{await p.keyboard.press(k);await step()};
 const shot=async id=>{
  await p.waitForTimeout(270);
  const data=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).toPNG().toString('base64'));
  writeFileSync(dir+'/'+id+'.png',Buffer.from(data,'base64'))
 };
 await step(.4);
 await p.evaluate(()=>{
  const g=window.__game;
  for(const id of ['roof','scout','power','radios','out'])g.story.advance(id);
  g.city.chapters.restore({done:['winter','cups','vera','rustaveli']})
 });
 await step();
 const pane=p.locator('.campaign-map.on .street-index:not([hidden])');
 const click=async q=>{await q.click({timeout:4500});await step()};
 const jobs=async()=>{
  await key('KeyM');
  await click(pane.locator('.map-filter'));
  await click(pane.locator('.map-categories button').filter({hasText:'Story & jobs'}))
 };
 const select=async text=>click(pane.locator('.map-row').filter({hasText:text}).first());
 const pause=async(name,pattern)=>{
  await key('Escape');await shot(name);
  assert.match(await p.locator('.orders:visible').innerText({timeout:4500}),pattern);
  await key('Escape')
 };
 await pause('before-pause',/The Second Key after One More Turn/);
 await jobs();await select('The Second Key');await shot('before-map');
 assert.ok(await pane.locator('.map-pin').isDisabled());
 await key('Enter');assert.equal(await p.evaluate(()=>!!window.__game.city.pin),false);
 await key('KeyM');
 await p.evaluate(()=>window.__game.city.chapters.restore({done:['winter','cups','vera','rustaveli','mast']}));
 await step();await jobs();await select('In Person');await shot('follow-up-locked');
 assert.ok(await pane.locator('.map-pin').isDisabled());
 await select('The Second Key');await click(pane.locator('.map-pin'));await shot('desk');
 assert.equal(await p.evaluate(()=>window.__game.city.pin?.secondKey),'read');
 await key('KeyM');
 await p.evaluate(()=>window.__game.city.secondKey.restore({read:true,outcome:'hearing',after:9}));
 await step();assert.equal(await p.evaluate(()=>!!window.__game.city.pin),false);
 await pause('after-pause',/In Person/);
 await jobs();await select('In Person');await key('Enter');await shot('follow-up');
 assert.equal(await p.evaluate(()=>window.__game.city.pin?.secondKey),'contract');
 await key('Backspace');await key('KeyM');
 assert.equal(await p.evaluate(()=>!!window.__game.city.pin),false);
 assert.deepEqual(errors,[]);assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
 console.log('PASS · Pause, locked preview, desk pin, follow-up contract and dismissal',dir)
}finally{await close()}
