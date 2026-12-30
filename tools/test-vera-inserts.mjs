// node tools/gpu.mjs tools/test-vera-inserts.mjs [--campaign]
// Stage a cleared announcer room in the full-scale Vera replay or campaign, then
// use the desk and accelerate the real broadcast with its soundless clock.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {watches} from '../src/city/shelter.js';
const campaign=process.argv.includes('--campaign');
const dir='shots/benchmark/vera-inserts'+(campaign?'-campaign':'');
mkdirSync(dir,{recursive:true});
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1&skipIntro=1&diff=rebel'+(campaign?'':'&replay=vera&replayFresh=1'),tag:'vera-watch',args:['--ww-hidden','--mute-audio']});
try{
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:240000});
 const result=await p.evaluate(async ({health,campaign})=>{
  const g=window.__game,s=g.city.chapters.shelter,P=g.player;
  g.step(.65);
  const ch=g.city.chapters;
  if(!g.world.uptown.survey||g.mission.id!=='stairs'||(g.replayId||null)!==(campaign?null:'vera'))throw Error('Wrong map or mode');
  if(campaign){
   // Stage prior chapters and defeated guards, then physically cross the gate.
   if(!g.weapons.holstered)g.input.tap('holster');
   g.step(.5);
   for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
   ch.restore({done:['winter','cups'],shelter:{health}});
   const {landing}=await import('/src/city/doorsteps.js');
   const gate=landing(g.world.uptown,'vera'),[x,z]=gate.at(0,2.5);
   P.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.08,z),gate.yaw);P.pitch=.01;
   g.step(.55);
   if(ch.nextId!=='vera'||s.running||s.inside)throw Error('Unexpected Vera approach');
   g.input.set('forward',true);g.step(1.5,1/60);g.input.clear();g.step(.55);
   if(!s.running||!s.inside||ch.snapshot().away||g.city.chapters!==ch)throw Error('Campaign gate did not enter shared shelter');
   g.step(5)
  }
  s.restore({running:true,bits:7,health});
  const desk=s.target();
  const {underground}=await import('./src/city/shelter-geometry.js');
  window.testDuration=0;
  g.bus.on('broadcast:start',({duration})=>{window.testDuration=duration});
  for(const [x,z,yaw] of [[-19.2,56,Math.PI],[-20.4,56.6,-2.1],[-19.2,58.6,0]]){
   P.teleport(underground(x,z,.05),yaw);P.pitch=-.33;
   g.step(.5);g.input.set('interact',true);g.step(1.8);g.input.clear();g.step(.1);
   if(s.target()?.label==='Let it play')break
  }
  await g.audio.mixer?.ac?.suspend();
  return {mode:g.replayId||'campaign',desk,target:s.target(),pos:P.pos.toArray(),errors:g.errors,state:g.state}
 },{campaign,health:Object.fromEntries(watches().flatMap(q=>[[q.id,0],[q.id+'-b',0]]))});
 console.log(result);assert.equal(result.mode,campaign?'campaign':'vera');
 assert.equal(result.target.label,'Let it play');
 await p.waitForFunction(()=>window.testDuration>0,null,{timeout:20000});
 for(const [name,fraction,offset] of [['cap',.392,1],['square',.392,3],['stair',.535,1],['kitchen',.862,1],['nanuli',.862,4],['end',1,7]]){
  const status=await p.evaluate(({fraction,offset})=>{
   const g=window.__game,s=g.city.chapters.shelter;
   const stop=window.testDuration*fraction+offset;
   window.elapsed??=0;
   while(window.elapsed<stop){s.update(.05);window.elapsed+=.05}
   for(let i=0;i<4;i++){g.world.update(0,0);g.render(1/60)}
   const view=document.querySelector('.vera-listeners');
   return {src:view?.firstChild?.src,bits:s.snapshot().bits,state:g.state,errors:g.errors,alert:g.ai.alert}
  },{fraction,offset});
  console.log(name,status);
  await p.waitForTimeout(550);
  if(name!=='end')assert.ok(await p.evaluate(()=>{
   const view=document.querySelector('.vera-listeners'),r=view.getBoundingClientRect();
   const images=Array.from(view.children);
   return r.width>0&&images.every(i=>i.naturalWidth>0)&&
    [...document.querySelectorAll('.toast')].every(t=>t.getBoundingClientRect().bottom<r.top)
  }),'Image should render clear of stacked notifications');
  const jpg=await app.evaluate(async ({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   const frame=await wc.capturePage(undefined,{stayHidden:true,stayAwake:true});
   return frame.resize({width:1280}).toJPEG(90).toString('base64')
  });
  writeFileSync(dir+'/'+name+'.jpg',Buffer.from(jpg,'base64'));
  if(campaign&&name==='square'){
   // A real health hit during a view dismisses it through the rest of that
   // beat. The next expected screenshot requires the tape to have survived.
   const pressure=await p.evaluate(()=>{
    const g=window.__game,p=g.player,before=p.health;
    p.damage(2,{type:'bullet'});
    const hidden=()=>!document.querySelector('.vera-listeners'),instant=hidden();
    g.city.chapters.shelter.update(.1);window.elapsed+=.1;
    return {hurt:p.health<before,instant,stillHidden:hidden(),state:g.state}
   });
   console.log('pressure',pressure);
   assert.deepEqual(pressure,{hurt:true,instant:true,stillHidden:true,state:'playing'})
  }
  assert.equal(status.state,'playing');assert.deepEqual(status.errors,[]);
  if(name==='end'){assert.equal(status.bits,15);assert.equal(status.src,undefined)}
  else{assert.equal(status.bits,7);assert.ok(status.src)}
 }
}finally{await close()}
