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
  console.log(pin);assert.ok(pin.n>5);assert.equal(pin.label,stats.streets[n]);

  // Stage free roam in this same profile and renderer. Use the actual map
  // keyboard listener from here onward. Liberty was won above, so inspect
  // occupied Rustaveli rather than depending on where a live report appears.
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
  await p.waitForFunction(()=>innerWidth===1280&&innerHeight===720,null,{timeout:8000});
  const story=await p.evaluate(()=>{
   const g=window.__game;
   g.startMission(g.difficultyId,{mission:'stairs',skipIntro:true});g.step(.5);
   for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
   g.step(.5);
   return g.streetIndex().find(q=>q.kind==='Story')?.label
  });
  assert.ok(story,'No story destination in staged free roam');
  const clips=[];
  async function checkView(id){
   await capture('720-'+id);
   const issues=await p.evaluate(()=>{
    const issues=[];
    for(const panel of document.querySelectorAll('.campaign-map.on :is(.district-list,.street-index)')){
     if(!panel.getClientRects().length)continue;
     const box=panel.getBoundingClientRect();
     if(box.left< -1||box.right>innerWidth+1||box.top< -1||box.bottom>innerHeight+1||
        panel.scrollWidth>panel.clientWidth+1||panel.scrollHeight>panel.clientHeight+1){
      issues.push({panel:panel.className,box:box.toJSON(),scroll:[panel.scrollWidth,panel.scrollHeight]})
     }
    }
    return issues
   });
   if(issues.length)clips.push({id,issues})
  }
  await p.keyboard.press('KeyM');await p.evaluate(()=>window.__game.step(.2));
  for(let i=0;i<4;i++)await p.keyboard.press('ArrowRight');
  assert.equal(await p.locator('.sector-row.chosen span').innerText(),'Rustaveli');
  const guide=await p.locator('.control-guide').innerText();
  assert.match(guide,/O\s+Local operations/);assert.match(guide,/S\s+Pin next story/);
  await checkView('district');
  await p.keyboard.press('KeyO');
  const pane=p.locator('.street-index:not(.map-note)');
  assert.match(await pane.locator('strong').innerText(),/^Operations\s+\d+\s*\/\s*\d+$/i);
  const chosen=await pane.locator('.chosen span').innerText();
  const eligible=await p.evaluate(()=>{
   const g=window.__game,w=g.city.war;
   return g.streetIndex().filter(q=>q.district==='rustaveli'&&q.site&&!w.done(q.site)&&
    ['base','outpost'].includes(w.get(q.site)?.kind)).map(q=>q.label)
  });
  assert.ok(eligible.includes(chosen),'Expected a required Rustaveli operation, got '+chosen);
  await checkView('operations');
  const route=()=>p.evaluate(()=>{const c=window.__game.city;return {label:c.pin?.label,length:c.footpath?.length}});
  await p.keyboard.press('Enter');
  const detour=await route();assert.equal(detour.label,chosen);assert.ok(detour.length>1);
  await p.keyboard.press('KeyS');
  const main=await route();assert.equal(main.label,story);assert.ok(main.length>1);
  assert.match(await pane.locator('strong').innerText(),/^Street index\s+\d+\s*\/\s*\d+$/i);
  assert.equal(await pane.locator('.chosen span').innerText(),story);
  await checkView('story');
  console.log({detour,main,clips});
  assert.deepEqual(clips,[],'Map clipping at 1280×720 · '+JSON.stringify(clips))
 }
 assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
 console.log('PASS',mode)
}finally{await close()}
