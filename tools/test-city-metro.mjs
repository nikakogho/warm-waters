// node tools/gpu.mjs tools/test-city-metro.mjs
// Stage the player at Liberty Square once. All boardings, exits and the
// return journey use gameplay controls. No damage suppression or travel stub.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {open} from './lib/open.mjs';
const survey=process.argv.includes('--survey');
const {p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1'+(survey?'&survey=1':''),tag:'cityMetro',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
 const result=await p.evaluate(survey=>{
  const g=window.__game,{metro:m,player:P,input:I}=g,step=s=>g.step(s,1/60);
  const check=(ok,msg)=>{if(!ok)throw new Error(msg+' '+JSON.stringify({pos:P.pos.toArray(),state:g.state,phase:m?.phase,prompt:P.promptText,alert:g.ai.alert,errors:g.errors}))};
  check(m?.stops.length===2,'campaign stations missing');
  g.setState('playing');step(.5);
  const mission=g.mission,world=g.world,events=[];
  g.bus.on('metro:arrive',e=>events.push(e));
  check(!!m.stops[0].door===survey,'unexpected layout');
  const view=g.renderer.domElement,w=720,h=Math.round(w*view.height/view.width),sheet=document.createElement('canvas');
  sheet.width=w;sheet.height=h*4;
  const pic=sheet.getContext('2d'),take=k=>pic.drawImage(view,0,k*h,w,h);
  const a=m.stops[0].pos.clone(),angle=m.stops[0].door?.yaw??Math.PI/2;
  a.x+=1.8*Math.sin(angle);a.z+=1.8*Math.cos(angle);
  a.y=g.world.groundAt(a.x,a.z)+.08;
  P.teleport(a,angle);P.pitch=0;
  const stow=()=>{if(!g.weapons.holstered)I.tap('holster');step(.35)};
  step(.3);stow();
  for(const i of [0,1]){
   const destination=m.stops[1-i];
   P.yaw=m.stops[i].door?.yaw??Math.PI/2;step(.35);
   if(survey){
    P.pitch=.15;
    I.set('back',true);step(1.25);I.clear();step(.28);take(2*i);
    I.set('forward',true);step(1.01);I.clear();P.pitch=.02;step(.3);
   }
   check(P.promptText?.toLowerCase().includes(destination.en.toLowerCase()),'station prompt missing');
   check(g.canTravel(),'departure blocked at '+m.stops[i].en);
   I.set('interact',true);step(.8);I.clear();step(6.2);
   check(m.phase==='wait','platform');
   take(2*i+1);const time=g.time;
   I.tap('interact');step(4);
   check(m.phase==='ride','train');
   step(14.5);
   check(m.phase==='arrived'&&g.time===time,'destination');
   I.tap('interact');step(3.2);
   check(!m.active&&P.grounded&&P.pos.distanceTo(destination.pos)<2.4,'street exit');
   check(g.world===world&&g.mission===mission&&events[i]?.to===destination.id,'campaign changed');
  }
  return {events,errors:g.errors,image:survey?sheet.toDataURL('image/jpeg',.94).split(',')[1]:null};
 },survey);
 if(survey){
  mkdirSync('shots/milestones',{recursive:true});
  writeFileSync('shots/milestones/survey-metro.jpg',Buffer.from(result.image,'base64'));delete result.image
 }
 console.log(result);assert.deepEqual(result.errors,[]);
}finally{await close()}
