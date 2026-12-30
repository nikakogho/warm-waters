// node tools/gpu.mjs tools/test-vera-inserts.mjs
// Stage a cleared announcer room in the actual full-scale Vera replay, then
// use the desk and accelerate the real broadcast with its soundless clock.
import {open} from './lib/open.mjs';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {watches} from '../src/city/shelter.js';
const dir='shots/benchmark/vera-inserts';
mkdirSync(dir,{recursive:true});
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1&skipIntro=1&diff=rebel&replay=vera&replayFresh=1',tag:'vera-watch',args:['--ww-hidden','--mute-audio']});
try{
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:240000});
 const result=await p.evaluate(async health=>{
  const g=window.__game,s=g.city.chapters.shelter,P=g.player;
  g.step(.65);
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
  return {desk,target:s.target(),pos:P.pos.toArray(),errors:g.errors,state:g.state}
 },Object.fromEntries(watches().map(q=>[q.id,0])));
 console.log(result);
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
  await p.screenshot({path:dir+'/'+name+'.jpg',quality:90});
  assert.equal(status.state,'playing');assert.deepEqual(status.errors,[]);
  if(name==='end'){assert.equal(status.bits,15);assert.equal(status.src,undefined)}
  else{assert.equal(status.bits,7);assert.ok(status.src)}
 }
}finally{await close()}
