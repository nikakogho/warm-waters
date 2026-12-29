// Native UI and chart at the upper station. No pointer lock in hidden probes.
import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
const {app,p,close}=await open({page:'?city=1&survey=1&cityMast=1&mission=stairs&auto=1&hold=1',tag:'mast-map',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const result=await p.evaluate(async()=>{
  const g=window.__game,c=g.city;
  if(g.errors.length)throw Error(g.errors.join());
  const {parkPoint,yaw}=await import('/src/city/summit-park.js');
  g.step(.5);
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  g.step(.8);
  c.chapters.restore({done:['winter','cups','vera','rustaveli']});
  g.player.teleport(parkPoint(0,7,.04),yaw+Math.PI);
  g.player.pitch=-.08;c.chapters.mast.start();
  if(!g.weapons.holstered)g.input.tap('holster');
  g.step(1.7);for(let j=0;j<5;j++)g.render(1/60);
  return {errors:g.errors,target:c.chapters.target(),phase:c.chapters.mast.phase}
 });
 console.log(result);assert.deepEqual(result.errors,[]);assert.equal(result.phase,'base');
 mkdirSync('shots/milestones',{recursive:true});
 for(const view of ['station','chart']){
  if(view==='chart')assert.ok(await p.evaluate(()=>{
   const g=window.__game;g.input.tap('map');g.step(.4);
   return document.getElementById('ui').classList.contains('map-open')&&!g.errors.length
  }));
  await p.waitForTimeout(500);
  const img=await app.evaluate(async({BrowserWindow})=>{
   const view=BrowserWindow.getAllWindows()[0].webContents;
   return (await view.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1440}).toJPEG(91).toString('base64')
  });
  writeFileSync('shots/milestones/mast-'+view+'.jpg',Buffer.from(img,'base64'))
 }
}finally{await close()}
