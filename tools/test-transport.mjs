// Only placement at each parked vehicle is staged. Normal E, throttle and
// brake thereafter. Also inspect both the outside and the driving sightline.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const {p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1',tag:'transport',args:['--mute-audio','--ww-hidden']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000,polling:150});
 const result=await p.evaluate(()=>{
  const g=window.__game,P=g.player,I=g.input,V=g.vehicles;
  const canvas=document.createElement('canvas'),w=410,h=225;
  canvas.width=w*2;canvas.height=h*4;
  const c=canvas.getContext('2d'),capture=(row,col)=>{
   g.render(1/60);c.drawImage(g.renderer.domElement,col*w,row*h,w,h)
  };
  const trials=[];
  g.step(1.45,1/60);
  for(const k of V.cars.filter(car=>car.body.kit)){
   const {body:b}=k;
   const a=b.pos.clone().addScaledVector(b.B,-3.8).addScaledVector(b.R,-4.2);
   a.y=g.world.groundAt(a.x,a.z)+.05;
   P.teleport(a,Math.atan2(a.x-b.pos.x,a.z-b.pos.z));P.pitch=-.16;g.step(.55,1/60);capture(trials.length,0);
   const point=V.driver.spot(k);
   if(!point||!k.door)throw Error('no seat or exit '+k.id);
   P.teleport(point.clone());g.step(.4,1/60);
   P.yaw=Math.atan2(P.pos.x-k.door.x,P.pos.z-k.door.z);P.pitch=-.43;
   g.step(.25,1/60);const prompt=P.promptText;I.set('interact',true);g.step(.3,1/60);I.clear();g.step(.65,1/60);
   capture(trials.length,1);
   const entered=V.mine===k,start=b.pos.clone();
   I.set('forward',true);g.step(1.4,1/60);I.clear();I.set('jump',true);g.step(1.7,1/60);I.clear();
   const distance=b.pos.distanceTo(start);
   I.tap('interact');g.step(.45,1/60);
   trials.push({id:k.id,entered,prompt,distance,grounded:b.grounded,health:k.health,flips:b.flips,exited:!V.mine&&P.mode==='walk'});
  }
  const state=g.world.snapshot();
  g.world.reset();g.world.restore(state);
  return {trials,errors:g.errors,positions:g.world.snapshot().vehicles.map((v,i)=>Math.hypot(...v.at.map((x,j)=>x-state.vehicles[i].at[j]))),image:canvas.toDataURL('image/png').split(',')[1]}
 });
 const {image,...data}=result;
 fs.mkdirSync('shots/milestones',{recursive:true});fs.writeFileSync('shots/milestones/transport.png',Buffer.from(image,'base64'));
 console.log(data);assert.equal(data.trials.length,4);assert.deepEqual(data.errors,[]);
 assert.ok(data.positions.every(d=>d<.01));
 for(const t of data.trials)assert.ok(t.entered&&t.exited&&t.distance>4&&!t.flips&&t.grounded===4&&t.health===320,t.id);
}finally{await close()}
