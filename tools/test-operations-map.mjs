import {open} from './lib/open.mjs';
import {writeFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const {p,app,close}=await open({page:'?city=1&mission=stairs&auto=1&hold=1&survey=1',tag:'operations-map',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:220000});
 const stats=await p.evaluate(async()=>{
  const g=window.__game;g.step(.5);
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  const {fortSites}=await import('/src/city/fort-sites.js');
  const labels=['Detention centre','Supply depot','Radio station','Barracks','Fuel yard'];
  const actual=g.city.forts?.sites;
  // Stage three ownership states and a temporary incident at a fort.
  const sites=(actual||fortSites(g.world.uptown)).map(({x,z,label,id,district},i)=>({
   x,z,id,district,label:label||labels[i],sabotaged:i===1,captured:i===3
  }));
  g.city.forts={...g.city.forts,sites};
  const {x,z,district}=sites[0];
  g.city.resistance={...g.city.resistance,report:()=>({crews:1,tools:2,intel:3,jammed:true}),locations:[{x,z,district,id:'jam-'+district,label:sites[0].label,summary:'Local crews have cut the relay. Move while the line is down.'}],jammed:()=>false};
  g.input.tap('map');g.step(.25);
  return {actual:!!actual,sites,errors:g.errors}
 });
 console.log(stats);assert.equal(stats.sites.length,5);assert.deepEqual(stats.errors,[]);
 async function capture(id){
  await p.evaluate(()=>window.__game.step(.2));await p.waitForTimeout(400);
  const image=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return Promise.race([wc.capturePage(undefined,{stayHidden:true,stayAwake:true}).then(img=>img.isEmpty()?null:img.resize({width:1440}).toJPEG(93).toString('base64')),new Promise(r=>setTimeout(()=>r(null),5000))])
  });
  assert.ok(image);mkdirSync('shots/milestones',{recursive:true});
  writeFileSync('shots/milestones/operations-'+id+'.jpg',Buffer.from(image,'base64'))
 }
 await p.keyboard.press('o');
 await capture('live');
 assert.equal(await p.locator('.field-brief b').textContent(),'Live report');
 await p.keyboard.press('Enter');
 const pin=()=>p.evaluate(()=>{const {pin,footpath}=window.__game.city;return {pin,n:footpath?.length}});
 const first=await pin();console.log(first);assert.ok(first.pin.incident.startsWith('jam-'));assert.ok(first.n>4);
 await p.keyboard.press('ArrowDown');await p.keyboard.press('ArrowDown');
 assert.equal(await p.locator('.field-brief b').textContent(),'Disabled');
 await p.keyboard.press('Enter');
 const second=await pin();assert.equal(second.pin.label,stats.sites[1].label);assert.equal(second.pin.incident,undefined);
 await p.keyboard.press('k');await capture('zoom');
 await p.keyboard.press('o');
 assert.match(await p.locator('.street-index:not(.map-note) strong').textContent(),/Street index/);
 await p.keyboard.press('ArrowRight');
 await capture('crews');
 assert.match(await p.locator('.crew-report').textContent(),/Enemy radio jammed/);
 assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
 console.log('PASS')
}finally{await close()}
