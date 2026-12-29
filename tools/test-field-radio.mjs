// Isolated city profile. Stage the story and inject reports to exercise only
// the written HUD, with no claim about whether a real convoy reached a post.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {app,p,close}=await open({page:'?city=1&mission=stairs&survey=1&hold=1',tag:'field-radio',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:220000});
 const result=await p.evaluate(async()=>{
  const g=window.__game;
  g.step(.4);
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  g.settings.guide=false;
  const render=g.render;g.render=()=>{};g.step(5,.05);g.render=render;
  g.voice.stopAll();g.ui.clearSubtitles();render(.02);
  const {installFieldRadio}=await import('/src/city/field-radio.js');
  const rx=g.city.fieldRadio??installFieldRadio(g);
  rx.restore();
  g.bus.emit('city:resistance',{district:'vera',kind:'halt',seconds:25,text:'Vera Park · False stop order. Troop truck marked for 25 s.'});
  rx.update(.1);
  const msg=()=>document.querySelector('.field-radio')?.textContent;
  return {text:msg(),errors:g.errors,roaming:g.story.roaming,registered:rx===g.city.fieldRadio}
 });
 console.log(result);assert.deepEqual(result.errors,[]);assert.match(result.text,/Lela.*Troop truck/);
 await p.waitForTimeout(500);
 const data=await app.evaluate(async({BrowserWindow})=>{
  const wc=BrowserWindow.getAllWindows()[0].webContents;
  return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1440}).toJPEG(90).toString('base64')
 });
 mkdirSync('shots/milestones',{recursive:true});
 writeFileSync('shots/milestones/field-radio.jpg',Buffer.from(data,'base64'))
}finally{await close()}
