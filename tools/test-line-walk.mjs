// Enter at the south link, inspect the running line map, cross on green
// and leave via the other link. Only the pavement start at Freedom Square is staged.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const dir='shots/benchmark/live-line-walk';
mkdirSync(dir,{recursive:true});
const {p,app,close}=await open({page:'?mission=stairs&city=1&hold=1&auto=1&survey=1',tag:'live-line-walk',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:240000});
 await p.exposeFunction('linePicture',async key=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1440}).toJPEG(95).toString('base64')
  });
  writeFileSync(dir+'/'+key+'.jpg',Buffer.from(data,'base64'))
 });
 const result=await p.evaluate(async()=>{
  const g=window.__game,{player:P,input:I,city:c}=g,sub=g.world.uptown.subsurface,s=sub.line;
  const draw=g.render,step=(t=1/30)=>g.step(t,1/30),walk=[];
  const {controls}=await import('/src/player/tests/ghost.js'),ctl=controls(g);
  async function shot(key){
   for(let i=0;i<4;i++)draw.call(g,1/60);
   await new Promise(ok=>setTimeout(ok,170));
   await window.linePicture(key)
  }
  function go(x,z){
   ctl.walk(x,z,.23);
   walk.push({x,z,at:P.pos.toArray(),health:P.health});
   if(!P.alive||Math.hypot(P.pos.x-x,P.pos.z-z)>.72)throw Error('Blocked '+x+','+z)
  }
  try{
   step(.4);g.render=()=>{};
   for(const stage of ['roof','scout','power','radios','out'])g.story.advance(stage);
   step(.65);g.story.hush();
   if(!g.weapons.holstered)I.tap('holster');step(.5);
   const start=sub.mouths.find(m=>m.id==='collector-north').pos.clone();
   start.z-=2.25;start.y=g.world.groundAt(start.x,start.z)+.08;
   P.teleport(start,Math.PI);step(.5);
   const rescues=P._.move.rescues.length;
   await shot('stairs');go(-723,-498);go(-741,-498);
   ctl.look(-741,-495,.16);step(.22);
   await shot('gallery');
   go(-784,-498);go(-784,s.z+5.85);
   ctl.look(s.x+36,s.z+1);step(.18);
   await shot('arrival');
   go(s.x+36,s.z+5.85);
   ctl.look(s.x+36,s.z,-.12);step(.25);
   I.tap('map');step(.45);
   const e=document.querySelector('.bigmap');
   const map={on:e.classList.contains('on'),below:e.classList.contains('below'),title:e.querySelector('header b').textContent};
   await shot('map');
   I.tap('map');step(.3);
   const train=c.underLine.train;
   const active=train.state.active;
   ctl.wait(35,()=>train.crossing(36)==='blocked');await shot('train');
   ctl.wait(12,()=>train.crossing(36)==='safe');
   const signal=train.crossing(36);
   if(signal!=='safe')throw Error('No safe headway');
   await shot('green');go(s.x+36,s.z-5.85);
   go(s.x-16,s.z-5.85);ctl.look(s.x-16,s.z-11);step(.2);
   await shot('return');
   go(-864,-553);go(-789,-553);go(-789,-573);
   return {walk,map,active,signal,errors:g.errors,alive:P.alive,rescues:P._.move.rescues.length-rescues,
    back:sub.covers(P.pos.x,P.pos.y,P.pos.z)&&!s.inside(P.pos.x,P.pos.z)}
  }catch(err){
   I.clear();await shot('failed');
   return {walk,at:P.pos.toArray(),error:err.stack,errors:g.errors}
  }finally{g.render=draw;I.clear()}
 });
 console.log(result);writeFileSync(dir+'/walk.json',JSON.stringify(result,null,2));
 assert.deepEqual(result.errors,[]);assert.ok(!result.error,result.error);
 assert.ok(result.active&&result.map.on&&result.map.below&&result.alive&&result.back&&result.rescues===0)
}finally{await close()}
