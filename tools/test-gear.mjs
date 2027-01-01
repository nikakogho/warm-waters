// Mechanical UI proof. Disposable profile, staged free roam, legacy receipts,
// one captured lab and night. No claim about obtaining any of them in play.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {open} from './lib/open.mjs';

const dir=process.env.WW_PROOF_DIR||'shots/gear';
mkdirSync(dir,{recursive:true});
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'gear',args:['--ww-hidden','--mute-audio']});
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
const ready=()=>p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:230000});
async function key(code,t=.1){
 await p.keyboard.press(code);
 await p.evaluate(t=>window.__game.step(t),t)
}
async function click(prefix){
 await p.evaluate(prefix=>{
  const b=[...document.querySelectorAll('.screen button')].find(b=>b.textContent.startsWith(prefix));
  if(!b)throw Error('Missing '+prefix+' in '+document.querySelector('.screen')?.innerText);
  b.scrollIntoView({block:'nearest'});b.click()
 },prefix)
}
async function shot(name){
 await p.waitForTimeout(650);
 const data=await app.evaluate(async({BrowserWindow})=>{
  const w=BrowserWindow.getAllWindows()[0];
  return (await w.webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).toJPEG(94).toString('base64')
 });
 writeFileSync(dir+'/'+name+'.jpg',Buffer.from(data,'base64'))
}
const optics=()=>p.evaluate(()=>{
 const g=window.__game,lens=document.querySelector('.optic.bino.on .gear-optics:not([hidden])');
 return {thermal:g.city.prototypes.snapshot().thermal,badge:lens?.querySelector('small').textContent,marks:lens?.querySelectorAll('i:not([hidden])').length,cooldown:g.city.decoy.cooldown}
});
try{
 await ready();
 const setup=await p.evaluate(()=>{
  const g=window.__game,c=g.city;
  g.step(.2);
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  g.step(.8);g.story.hush();
  const old=c.bases.snapshot();
  for(const [id,s] of Object.entries(old.sites))Object.assign(s,{extracted:true,captured:id==='baths'});
  c.bases.restore(old);c.prototypes.restore({});
  c.weather.restore({time:23});g.step(.5);
  return {roam:g.story.roaming,count:c.prototypes.snapshot().known.length,state:g.state,errors:g.errors}
 });
 console.log('Staged legacy save',setup);
 assert.deepEqual(setup,{roam:true,count:6,state:'playing',errors:[]});
 await key('p');await shot('pause');await click('Gear');
 for(const size of [[1600,900],[1024,600]]){
  await app.evaluate(({BrowserWindow},size)=>BrowserWindow.getAllWindows()[0].setContentSize(...size),size);
  await shot('gear-'+size[0]);
  const info=await p.evaluate(()=>{
   const pane=document.querySelector('.gear-list'),back=document.querySelector('[data-name=gear] .back');
   return {size:[innerWidth,innerHeight],cards:pane.children.length-1,overflow:pane.scrollWidth-pane.clientWidth,
    scroll:pane.scrollHeight-pane.clientHeight,visible:back.getBoundingClientRect().bottom<=innerHeight+1,text:pane.innerText}
  });
  console.log(info);assert.equal(info.cards,6);assert.ok(info.overflow<=1&&info.visible);
  for(const label of ['J ','B ','O ','E ','G ','T ','Switch off'])assert.ok(info.text.includes(label),label);
  if(info.scroll>0){
   await p.evaluate(()=>{const el=document.querySelector('.gear-list');el.scrollTop=el.scrollHeight});
   await shot('gear-bottom-'+size[0])
  }
 }
 await click('Base & prison dossiers');
 await shot('dossiers');
 const checkDossiers=()=>p.evaluate(()=>{
  const root=document.querySelector('.dossiers');
  return {count:root.querySelectorAll('article').length,
   open:root.querySelectorAll('[aria-expanded=true]').length,
   overflow:root.scrollWidth-root.clientWidth,
   back:document.querySelector('[data-name=dossiers] .back').getBoundingClientRect().bottom<=innerHeight+1}
 });
 assert.deepEqual(await checkDossiers(),{count:12,open:0,overflow:0,back:true});
 await click('Base · Walker Hangar');await click('Prison · Service Sheds');
 await shot('dossiers-mast');
 assert.deepEqual(await checkDossiers(),{count:12,open:2,overflow:0,back:true});
 await key('Escape');await click('Back');await click('Field guide');await click('Base & prison dossiers');
 assert.equal((await checkDossiers()).open,0);
 await click('Prison · Shoe Factory');await shot('dossiers-shoe');
 await click('Back');await click('Back');await click('Gear');
 for(const label of ['Lab','Side bench','Walker']){
  await click('Pin '+label);
  const pin=await p.evaluate(()=>window.__game.city.pin);
  console.log(pin);assert.ok(pin.label.startsWith(label)&&isFinite(pin.x)&&isFinite(pin.z))
 }
 await click('Switch off');assert.equal((await optics()).thermal,false);
 await click('Switch on');assert.equal((await optics()).thermal,true);
 await click('Back');await click('Resume');
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1600,900));
 await key('b',.36);
 const target=await p.evaluate(()=>{
  const g=window.__game,p=g.player,s=g.city.bases.sites.find(s=>s.id==='stairs');
  const log=[];
  // Let guards stream before moving onto the threshold. The game
  // suppresses newly spawned guards within 30 m and in plain view.
  p.teleport(s.at(0,112,.1),s.yaw);g.step(1.2);
  g.ui.clearSubtitles?.();
  for(const [x,z] of [[0,58],[0,40],[0,19],[25,12],[-28,15]]){
   p.teleport(s.at(x,z,.12),s.yaw+Math.PI);g.step(.35);
   if(!p.binoculars){g.input.tap('binoculars');g.step(.25)}
   const nearby=g.ai.enemies.filter(e=>e.alive&&!e.tagged&&e.actor?.root?.visible&&e.pos.distanceTo(p.pos)<75);
   log.push([x,z,p.binoculars,nearby.length]);
   for(const e of nearby){
    const eye=p.eye(),d=e.pos.clone().sub(eye);d.y+=1;
    if(d.length()<6||g.physics.raycast(eye,d.clone().normalize(),d.length()-.05))continue;
    p.yaw=Math.atan2(-d.x,-d.z)+.08;p.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));
    g.step(.08);g.step(.17);
    if(document.querySelector('.optic.bino.on .gear-optics:not([hidden]) i:not([hidden])'))return {log,id:e.id,distance:d.length()}
   }
  }
  return {log,state:g.state,errors:g.errors}
 });
 console.log('Target',target);
 await shot('night');
 const overlap=await p.evaluate(()=>{
  const g=window.__game;
  g.ui.subtitle('Tako','Search order by the sentry. Take it when they look away. If you’re seen, they’ll go early.',6);
  const badge=document.querySelector('.gear-optics small').getBoundingClientRect(),sub=document.querySelector('.subs').getBoundingClientRect();
  return {badgeBottom:badge.bottom,subtitleTop:sub.top}
 });
 console.log('Badge and free roam subtitle',overlap);
 await shot('subtitle');
 const night=await optics();console.log('Night',night);assert.match(night.badge,/Thermal 85 m.*Decoy/);assert.ok(night.marks>0&&night.marks<=2);
 await key('o');const off=await optics();console.log('Off',off);assert.match(off.badge,/Thermal off/);assert.equal(off.marks,0);
 await shot('off');await key('o',.2);const back=await optics();console.log('On again',back);assert.ok(back.marks>0);await key('t',.3);const active=await optics();console.log('Decoy',active);assert.ok(active.cooldown>0);assert.match(active.badge,/Decoy [0-9]+ s/);
 await shot('decoy');
 const cover=await p.evaluate(()=>{
  const g=window.__game,p=g.player,s=g.city.bases.sites.find(s=>s.id==='stairs');
  for(const [x,z] of [[10,58],[-16,58],[26,58],[40,58]]){
   p.teleport(s.at(x,z,.12),s.yaw+Math.PI);g.step(.14);
   if(!p.binoculars){g.input.tap('binoculars');g.step(.25)}
   for(const e of g.ai.enemies){
    if(!e.alive||e.tagged||e.baseGuard!=='stairs'||!e.actor?.root?.visible)continue;
    const eye=p.eye(),d=e.pos.clone().sub(eye);d.y+=1;
    if(d.length()>75||!g.physics.raycast(eye,d.clone().normalize(),d.length()-.05))continue;
    p.yaw=Math.atan2(-d.x,-d.z);p.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));
    g.step(.1);g.step(.18);
    return {id:e.id,distance:d.length(),x,z}
   }
  }
 });
 const wall=await optics();console.log('Blocked',cover,wall);await shot('cover');
 assert.ok(cover&&wall.thermal&&wall.marks===0);
 assert.deepEqual([...errors,...await p.evaluate(()=>window.__game.errors)],[])
}finally{await close()}
