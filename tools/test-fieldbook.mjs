import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const {p,close,app}=await open({page:'?city=1&mission=baths&auto=1&hold=1',args:['--ww-hidden','--mute-audio'],tag:'growth'});
try{
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,250))});
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:100000});
 const act=key=>p.evaluate(code=>window.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true,cancelable:true})),key);
 const before=await p.evaluate(()=>{
  const g=window.__game,v=g.city.progression;g.step(.7);
  v.award('trial',{xp:900,cash:175,rep:16,district:'stairs'});
  return {state:g.state,xp:v.xp,points:v.points,cash:v.cash}
 });
 console.log(before);assert.equal(before.xp,900);
 await act('KeyI');await act('Enter');await act('Enter');await act('ArrowRight');
 const size=await p.evaluate(()=>{const a=document.getElementById('ww-skills');return [a.scrollHeight,a.clientHeight]});
 assert.ok(size[0]<=size[1],JSON.stringify(size));
 await p.screenshot({path:join(tmpdir(),'ww-fieldbook.jpg')});
 await act('KeyI');
 const result=await p.evaluate(()=>{
  const g=window.__game,v=g.city.progression;g.step(.5);
  return {state:g.state,skill:v.has('soft'),saved:g.city.save(),snapshot:JSON.parse(localStorage.getItem('ww.city.v1'))?.progression,errors:g.errors}
 });
 console.log(result);assert.equal(result.state,'playing');assert.equal(result.skill,true);
 assert.ok(result.saved&&result.snapshot.skills.includes('soft'));assert.deepEqual(result.errors,[])
}finally{await close()}
