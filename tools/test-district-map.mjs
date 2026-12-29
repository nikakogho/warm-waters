import {open} from './lib/open.mjs';
import {writeFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const survey=!process.argv.includes('--compact'),mode=survey?'survey':'compact';
const {p,app,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1'+(survey?'&survey=1':''),tag:'sector-map',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:220000});
 const stats=await p.evaluate(()=>{
  const g=window.__game;
  g.step(.6);
  // Separate test profile with made-up chapter receipts for all three states.
  for(const id of ['mission:baths','generator','mission:winter','relay:0','relay:1'])g.city.progression.award(id,{});
  if(g.city.war?.active){g.city.war.win('liberty');g.city.war.take('vera-supply')}
  g.step(.6);
  return {zone:document.querySelector('.zone-readout')?.textContent,streets:g.streetIndex().map(q=>q.label),errors:g.errors}
 });
 console.log(stats);
 assert.match(stats.zone,/AbanotubaniLIBERATED/);
 assert.deepEqual(stats.errors,[]);
 async function capture(id){
  await p.evaluate(()=>window.__game.step(.2));await p.waitForTimeout(400);
  const image=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return Promise.race([wc.capturePage(undefined,{stayHidden:true,stayAwake:true}).then(img=>img.isEmpty()?null:img.resize({width:1440}).toJPEG(93).toString('base64')),new Promise(r=>setTimeout(()=>r(null),5000))])
  });
  assert.ok(image);mkdirSync('shots/milestones',{recursive:true});
  writeFileSync('shots/milestones/district-'+mode+'-'+id+'.jpg',Buffer.from(image,'base64'))
 }
 await capture('hud');
 const states=await p.evaluate(()=>{
  const g=window.__game;g.input.tap('map');g.step(.3);
  return [...document.querySelectorAll('.sector-row b')].map(el=>el.textContent)
 });
 assert.equal(states.length,6);assert.equal(new Set(states).size,3);
 await capture('roads');
 for(let i=0;i<4;i++)await p.keyboard.press('ArrowRight');
 await capture('reports');
 assert.equal(await p.locator('.sector-row.chosen span').innerText(),'Rustaveli');
 await p.keyboard.press('ArrowDown');
 if(survey){
  const n=await p.evaluate(()=>window.__game.streetIndex().findIndex(s=>s.kind==='Side street'));
  assert.ok(n>1);
  for(let j=0;j<n;j++)await p.keyboard.press('ArrowDown');
  await p.keyboard.press('Enter');await p.keyboard.press('k');
  await capture('lane');
  const pin=await p.evaluate(()=>{const c=window.__game.city;return {n:c.footpath?.length,label:c.pin?.label}});
  console.log(pin);assert.ok(pin.n>5);assert.equal(pin.label,stats.streets[n])
 }
 assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
 console.log('PASS',mode)
}finally{await close()}
