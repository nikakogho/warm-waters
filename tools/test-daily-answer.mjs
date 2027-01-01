// Disposable campaign. Stage free roam, clock, a previously questioned man
// and his surrender. Hold E and U through regular input and reload the save.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {open} from './lib/open.mjs';
const compact=process.argv.includes('--compact'),dir='shots/daily-answer';
mkdirSync(dir,{recursive:true});
const {app,p,close}=await open({page:'?city=1&survey='+(compact?0:1)+'&mission=stairs&auto=1&hold=1',tag:'answer',args:['--ww-hidden','--mute-audio']});
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
const ready=()=>p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:230000});
async function pause(){
 await p.keyboard.press('p');
 await p.evaluate(()=>window.__game.step(.1));
 return p.evaluate(()=>document.querySelector('.screen .orders')?.innerText)
}
async function shot(name){
 await p.waitForTimeout(450);
 const data=await app.evaluate(async({BrowserWindow})=>{
  const wc=BrowserWindow.getAllWindows()[0].webContents;
  return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:960}).toJPEG(92).toString('base64')
 });
 writeFileSync(dir+'/'+(compact?'compact-':'full-')+name+'.jpg',Buffer.from(data,'base64'))
}
try{
 await ready();
 const trial=await p.evaluate(()=>{
  const g=window.__game,c=g.city,A=g.ai.debug,p=g.player,i=g.input;
  g.step(.2);
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  g.step(1.2);g.story.hush();
  c.weather.restore({time:47.8});
  const at=p.pos.clone();at.z-=1.35;
  const e=A.make({id:'daily-test',type:'rifleman',yaw:Math.PI},at,true);
  e.asked=true;A.yields.yield(e,{gun:false});
  const before=c.dailyAnswer.read();
  p.yaw=0;p.pitch=-.36;g.step(.25);
  const prompt=p.promptText;
  i.set('interact',true);g.step(1.85);i.clear();g.step(.15);
  const held=e.tied,after=c.dailyAnswer.read();
  i.set('releasePrisoner',true);g.step(1.1);i.clear();g.step(.4);
  return {before,prompt,held,after,released:e.released,saved:c.save(),errors:g.errors,roam:g.story.roaming,alert:g.ai.alert,survey:!!g.world.uptown.survey}
 });
 console.log(trial);
 assert.equal(trial.survey,!compact);assert.ok(!trial.before.known&&trial.held&&trial.after.known&&trial.released&&trial.saved);
 await p.reload();await ready();
 const restored=await p.evaluate(()=>{const g=window.__game;g.step(.4);return g.city.dailyAnswer.read()});
 assert.deepEqual(restored,trial.after);
 const reminder=await pause();
 console.log({restored,reminder});assert.ok(reminder?.includes(restored.answer));
 await shot('pause');
 if(!compact){
  const gear=await p.evaluate(()=>{
   [...document.querySelectorAll('.screen button')].find(b=>b.textContent.startsWith('Gear')).click();
   return document.querySelector('.gear-note')?.innerText
  });
  assert.ok(gear.includes(restored.answer));await shot('gear')
 }
 const expiry=await p.evaluate(()=>{
  const g=window.__game,c=g.city;
  c.weather.advance(1);
  const after=c.dailyAnswer.read(),e=g.ai.enemies.find(x=>x.id==='daily-test');
  return {after,asked:e?.asked,released:e?.released,errors:g.errors}
 });
 console.log(expiry);assert.equal(expiry.after.day,2);assert.equal(expiry.after.answer,null);
 assert.ok(expiry.asked&&expiry.released);assert.deepEqual([...errors,...expiry.errors,...trial.errors],[])
}finally{await close()}
