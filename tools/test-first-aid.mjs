// Staged combat-safety check. The active roster stays in place, AI thinking
// is suspended, and a synthetic explosion isolates the medical interaction.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {open} from './lib/open.mjs';

const {app,p,close}=await open({page:'?legacy=1&mission=vera&auto=1&hold=1',tag:'first-aid',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000,polling:150});
 const result=await p.evaluate(async()=>{
  const g=window.__game,{player:P,story:S,ai:A,weapons:W,input:I,THREE:T}=g;
  const {look,wait}=(await import('/src/player/tests/ghost.js')).controls(g,1/60);
  const at=(x,z)=>P.teleport(new T.Vector3(x,.03,z));
  const v=S.script.people.vet;
  function aim(){
   const a=P.eye(),b=v.pos;
   look(b.x,b.z,Math.atan2(b.y+1.14-a.y,Math.hypot(b.x-a.x,b.z-a.z)));
   wait(.25)
  }
  const events=[];
  for(const name of ['weapon:held','friendly:wounded','friendly:aid','mission:failed','shot'])g.bus.on(name,e=>{if(name!=='shot'||e.by==='player')events.push(name)});
  A.update=()=>{};g.step(.05);g.step(.05);
  const render=g.render;
  g.render=()=>{};at(-16.5,67.5);wait(.35);W.give('smg');wait(.85);aim();
  const before=W.current.mag;
  I.set('fire',true);wait(.4);
  const warning=document.getElementById('hold-fire')?.textContent;
  g.render=render;g.step(.02);
  window.aidTest={events,at,wait,aim,render};
  return {warning,weapon:W.current.id,before,after:W.current.mag,handsUp:v.handsUp,state:g.state}
 });
 console.log('Line of fire',result);
 assert.equal(result.handsUp,true);assert.match(result.warning||'',/Vetrov/);
 assert.equal(result.state,'playing');assert.equal(result.weapon,'smg');
 assert.equal(result.after,result.before);
 await p.waitForTimeout(250);
 const jpg=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).toJPEG(90).toString('base64'));
 writeFileSync(join(tmpdir(),'ww-friendly.jpg'),Buffer.from(jpg,'base64'));
 const aid=await p.evaluate(()=>{
  const g=window.__game,{story:S,input:I,weapons:W,player:P}=g;
  const v=S.script.people.vet,{events,at,wait,aim,render}=window.aidTest;
  try{
   g.render=()=>{};
   const before=W.current.mag;
   P.yaw+=Math.PI;wait(.4);
   const sweep=W.current.mag;
   I.clear();wait(.1);I.set('fire',true);wait(.12);I.clear();wait(.4);
   const rearmed=W.current.mag;
   const blast=()=>g.bus.emit('explosion',{by:'player',pos:v.pos.clone(),radius:4});
   blast();wait(.2);blast();wait(.3);
   const wounds=S.snapshot().wounds;
   at(-18.2,61.6);wait(.25);aim();
   const prompt=P.promptText;
   I.set('interact',true);wait(2.2);I.clear();wait(.1);
   return {before,sweep,rearmed,wounds,prompt,remaining:S.snapshot().wounds||[],events,state:g.state,errors:g.errors}
  }finally{I.clear();g.render=render}
 });
 console.log('Aid',aid);
 assert.equal(aid.before,aid.sweep);assert.ok(aid.rearmed<aid.sweep);
 assert.deepEqual(aid.wounds,['vetrov']);assert.match(aid.prompt,/first aid/i);
 assert.deepEqual(aid.remaining,[]);assert.equal(aid.events.filter(k=>k==='friendly:wounded').length,1);
 assert.ok(aid.events.includes('friendly:aid'));assert.equal(aid.state,'playing');assert.deepEqual(aid.errors,[])
}finally{await close()}
