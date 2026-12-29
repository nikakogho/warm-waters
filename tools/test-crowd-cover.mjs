// node tools/gpu.mjs tools/test-crowd-cover.mjs
// Replay resistance fire on live routes. No movement or pose overrides.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

async function probe(){
 const g=window.__game,{city:c,input:i,player:p,world:w}=g;
 const {wait}=(await import('/src/player/tests/ghost.js')).controls(g);
 const draw=g.render,views=[],V=(x,y,z)=>new g.THREE.Vector3(x,y,z);
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const round=n=>+n.toFixed(3);
 function place(route,d,side){
  const x=route.x+route.dx*d+side*route.dz,z=route.z+route.dz*d-side*route.dx;
  p.teleport(V(x,w.groundAt(x,z)+.06,z));wait(.6)
 }
 const dist=q=>Math.min(q.phase,2*q.span-q.phase);
 const pos=q=>q.actors[0].root.position;
 async function shot(name,q){
  const aim=pos(q).clone().sub(p.eye());aim.y+=.93;
  p.yaw=Math.atan2(-aim.x,-aim.z);p.pitch=Math.atan2(aim.y,Math.hypot(aim.x,aim.z));wait(.07);
  views.push({name,t:round(g.time),pose:q.pose,d:round(dist(q)),shaken:q.shaken,
   shelter:q.shelter,fear:round(q.fear),pos:q.actors.map(a=>a.root.position.toArray().map(round))});
  for(let j=0;j<4;j++)draw(1/30);
  await new Promise(resolve=>setTimeout(resolve,220));await window.crowdShot(name)
 }
 function burst(q,sign=1){
  const origin=pos(q).clone();origin.y+=1.15;
  const delta=V(q.dx*8*sign,0,q.dz*8*sign);
  const a=origin.clone().add(delta),b=origin.clone().sub(delta);
  g.bus.emit('resistance:shot',{pos:a,target:b});
  wait(.2);g.bus.emit('resistance:reply',{pos:b,target:a});
  wait(.18);g.bus.emit('resistance:shot',{pos:a,target:b});
  wait(.2);g.bus.emit('resistance:reply',{pos:b,target:a})
 }
 try{
  wait(.5);g.render=()=>{};
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  if(!g.weapons.holstered)i.tap('holster');wait(7);
  check(g.story.roaming&&g.ai.isReal&&!p.godMode,'Real roaming required');
  const q=c.life.walkers.find(x=>x.seed===1040&&x.pair);
  place(q,11,7);
  check(wait(40,()=>q.actors.length===2&&dist(q)>9&&dist(q)<14&&!q.wait),'No live pair');
  await shot('before',q);
  const pair=q.actors.slice(),start=pos(q).clone(),sign=dist(q)>11?-1:1;
  burst(q,sign);
  await shot('panic',q);
  const motion=()=>pos(q).clone().sub(start).dot(V(-q.dx*sign,0,-q.dz*sign));
  check(q.shaken&&q.fear>0&&motion()>1.8,'Reversed during burst');
  check(wait(5.5,()=>q.shelter),'No cover');
  wait(.55);await shot('down',q);
  const rest=pos(q).clone();
  check(q.shaken&&q.pose==='panic'&&motion()>3,'No dash');
  wait(1);check(pos(q).distanceTo(rest)<.05,'Drifted at cover');
  wait(5);check(q.shaken,'Back too soon');
  check(wait(25,()=>!q.shaken&&pos(q).distanceTo(rest)>2),'No recovery');
  await shot('recovery',q);
  check(q.actors.every((a,j)=>a===pair[j])&&q.actors.length===2,'Replaced neighbours');
  const x=c.life.crossings.find(t=>!t.joined&&t.seed>500);
  place(x,9,7);
  check(wait(35,()=>x.actors.length&&dist(x)>4&&dist(x)<8),'No crossing');
  const side=x.phase<x.span?1:-1;
  burst(x);
  check(wait(7,()=>x.wait&&x.shaken),'No retreat to kerb');
  check(dist(x)===(side>0?x.span:0),'Crossing reversed');
  await shot('crossing',x);
  const curb=pos(x).clone();
  wait(7);check(x.shaken&&pos(x).distanceTo(curb)<.05,'Stepped back into traffic');
  return {views,errors:g.errors}
 }catch(e){return {views,error:e.stack,errors:g.errors}}
 finally{i.clear();g.render=draw}
}
const {p,app,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'crowd-cover',args:['--ww-hidden','--mute-audio']});
try{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
 mkdirSync('shots/milestones',{recursive:true});
 await p.exposeFunction('crowdShot',async name=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(92).toString('base64')
  });
  writeFileSync('shots/milestones/crowd-'+name+'.jpg',Buffer.from(data,'base64'))
 });
 const result=await p.evaluate(probe);
 console.log(JSON.stringify(result));
 assert.deepEqual([...errors,...result.errors],[]);
 assert.ok(!result.error,result.error)
}finally{await close()}
