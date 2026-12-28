// node tools/gpu.mjs tools/test-city-metro.mjs
// Stage the player at Liberty Square once. All boardings, exits and the
// return journey use gameplay controls. No damage suppression or travel stub.
import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
const {p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1',tag:'cityMetro',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
 const result=await p.evaluate(()=>{
  const g=window.__game,{metro:m,player:P,input:I}=g,step=s=>g.step(s,1/60);
  const check=(ok,msg)=>{if(!ok)throw new Error(msg+' '+JSON.stringify({pos:P.pos.toArray(),state:g.state,phase:m?.phase,prompt:P.promptText,alert:g.ai.alert,errors:g.errors}))};
  check(m?.stops.length===2,'campaign stations missing');
  g.setState('playing');step(.5);
  const mission=g.mission,world=g.world,events=[];
  g.bus.on('metro:arrive',e=>events.push(e));
  const a=m.stops[0].pos.clone();a.x+=1.8;
  P.teleport(a,Math.PI/2);P.pitch=0;
  for(const i of [0,1]){
   const destination=m.stops[1-i];
   P.yaw=Math.PI/2;step(.35);
   check(P.promptText?.toLowerCase().includes(destination.en.toLowerCase()),'station prompt missing');
   I.set('interact',true);step(.8);I.clear();step(6.2);
   check(m.phase==='wait','platform');
   const time=g.time;
   I.tap('interact');step(4);
   check(m.phase==='ride','train');
   step(14.5);
   check(m.phase==='arrived'&&g.time===time,'destination');
   I.tap('interact');step(3.2);
   check(!m.active&&P.grounded&&P.pos.distanceTo(destination.pos)<2.4,'street exit');
   check(g.world===world&&g.mission===mission&&events[i]?.to===destination.id,'campaign changed');
  }
  return {events,errors:g.errors};
 });
 console.log(result);assert.deepEqual(result.errors,[]);
}finally{await close()}
