// Position at the driver side of the parked runabout, then only use inputs.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?legacy=1&mission=rustaveli&hold=1',tag:'car',args:['--mute-audio','--ww-hidden']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000,polling:150});
 const result=await p.evaluate(()=>{
  const g=window.__game;g.startMission('rebel',{skipIntro:true});g.hold=true;
  const P=g.player,I=g.input,V=g.vehicles;
  P.godMode=true;g.step(1,1/60);
  const k=V.cars.find(k=>k.id==='runabout'),point=V.driver.spot(k);
  if(!point||!k.door)return {error:'no seat or exit'};
  P.teleport(point.clone());g.step(.4,1/60);
  P.yaw=Math.atan2(P.pos.x-k.door.x,P.pos.z-k.door.z);P.pitch=-.43;
  g.step(.25,1/60);const prompt=P.promptText;I.set('interact',true);g.step(.3,1/60);I.clear();g.step(.4,1/60);
  const entered=V.mine===k,start=k.body.pos.clone();
  I.set('forward',true);g.step(1.2,1/60);I.clear();I.set('jump',true);g.step(1.55,1/60);I.clear();
  const distance=k.body.pos.distanceTo(start);
  I.tap('interact');g.step(.45,1/60);
  return {entered,prompt,distance,exited:!V.mine&&P.mode==='walk',errors:g.errors};
 });
 console.log(result);assert.ok(result.entered&&result.distance>1&&result.exited&&!result.errors.length);
}finally{await close()}
