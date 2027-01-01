// node tools/gpu.mjs tools/test-metro-access.mjs
// Staged free roam and a single Liberty street placement. From there E, WASD
// and mouse motion take both service doors and the passenger train.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
async function probe(expectR46){
 const g=window.__game,{city:c,input:i,player:p,metro:m}=g,events=[],states=[];
 const wait=t=>g.step(t,1/60),hold=(t,key='interact')=>{i.set(key,true);wait(t);i.clear();wait(.12)};
 const look=angle=>{i.look(angle/(.002*(g.settings.sensitivity||1)),0);wait(.05)};
 const check=(v,k)=>{if(!v)throw Error(k)};
 const discoveries=()=>c.war.snapshot().seen.join(',');
 const state=()=>({phase:m.phase,active:c.underLine?.active,pos:p.pos.toArray(),prompt:p.promptText,
  front:c.underLine?.train?.state.front,time:c.underLine?.train?.state.time,hp:p.hp,yaw:p.yaw,alive:p.alive,alert:g.ai.alert,state:g.state,errors:g.errors});
 // The fixed-step driver can advance a whole ride in one JS function.
 // Yield real event loop turns between actions for disk and GPU uploads.
 const render=g.renderer.render;
 let textured=false;
 if(expectR46)g.renderer.render=function(scene,...rest){
  if(m.active)textured=!!scene.getObjectByName('R46 passenger consist');
  return render.call(this,scene,...rest)
 };
 const shot=async name=>{
  if(expectR46&&m.active){
   textured=false;
   for(let n=0;n<100&&!textured;n++){
    await new Promise(resolve=>setTimeout(resolve,35));m.render()
   }
   check(textured,'Missing real R46 at '+name)
  }
  states.push({name,...state()});
  if(m.active)m.render();else g.render(0);
  await new Promise(resolve=>setTimeout(resolve,135));await window.accessShot(name)
 };
 try{
  g.setState('playing');wait(.5);
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  wait(6);if(!g.weapons.holstered)i.tap('holster');wait(.6);
  check(g.story.roaming&&g.ai.isReal&&!p.godMode&&c.underLine,'Missing required campaign systems');
  g.bus.on('metro:arrive',e=>events.push(e));
  const start=m.stops[0],a=start.pos.clone(),angle=start.door.yaw;
  a.x+=1.8*Math.sin(angle);a.z+=1.8*Math.cos(angle);
  a.y=g.world.groundAt(a.x,a.z)+.08;
  p.teleport(a,angle);p.pitch=0;wait(.7);
  for(const [j,side] of [[0,1],[1,-1]]){
   const stop=m.stops[j];
   p.yaw=stop.door.yaw;p.pitch=0;wait(.6);
   check(g.canTravel()&&c.underLine.available(stop.id),'Travel blocked');
   hold(.78);check(m.phase==='approach','No station entry');
   await shot(stop.id+'-arrival');
   look(side*Math.PI/2-.52);
   hold(.34,side>0?'left':'right');
   hold((14+side*2.6)/3.4,'forward');
   await shot(stop.id+'-sign');
   hold(1.6,'forward');
   hold(.32);check(m.active&&!c.underLine.active,'Accidental track crossing');
   await shot(stop.id+'-prompt');
   const before=discoveries();
   hold(.75);check(m.phase==='service','No passage');
   wait(.85);await shot(stop.id+'-line');
   check(!m.active&&c.underLine.active&&p.alive,'Line entry failed');
   const goal=g.world.uptown.subsurface.line.at(71.7*side,-5);
   check(p.pos.distanceTo(goal)<2,'Entry at wrong end');
   p.yaw=Math.atan2(p.pos.x-goal.x,p.pos.z-goal.z);p.pitch=-.08;wait(.3);
   await shot(stop.id+'-return');
   check(discoveries()===before,'Street intel leaked to '+stop.id+' track floor');
   hold(.78);check(m.phase==='wait','Return blocked');
   await shot(stop.id+'-back');
   if(!j){
    hold(5.65,'forward');
    if(expectR46){
     look(Math.PI/2);await shot('boarding');i.tap('interact');wait(2.56);
     await shot('aisle');wait(1.44)
    }else{i.tap('interact');wait(4)}
    check(m.phase==='ride','Failed to board');wait(14.5);
    check(m.phase==='arrived','Passenger train failed to arrive');
    i.tap('interact');wait(3.25);check(events[0]?.to==='rustaveli','Wrong arrival')
   }else{
    i.tap('reload');wait(.6);
    check(!m.active&&!c.underLine.train.state.active&&p.pos.distanceTo(stop.pos)<2.5,'Street return failed')
   }
  }
  // Independent timing check. Start on the north landing and walk the same
  // ramp once on green and once after the warning, never forcing train state.
  const line=g.world.uptown.subsurface.line,train=c.underLine.train,x=36,rail=line.at(x,0,0);
  const street=discoveries();
  p.teleport(line.at(-7.4,4.65,1.04),-2.58);p.pitch=.31;wait(.18);
  for(let n=0;n<30&&!g.scene.getObjectByName('Under the Line public address');n++){
   await new Promise(resolve=>setTimeout(resolve,75));wait(.017)
  }
  await shot('pa');
  p.teleport(line.at(x,-5.6,1.04),Math.PI);p.pitch=.05;wait(.45);
  check(train.state.active&&train.crossing(x)==='safe','Expected a green crossing');
  await shot('green');
  i.set('forward',true);
  for(let n=0;n<80&&p.pos.z<rail.z+5.1;n++)wait(.05);
  i.clear();wait(.2);p.yaw=0;wait(.12);
  check(p.alive&&p.pos.z>rail.z+5,'Could not cross on foot');
  for(let n=0;n<130&&train.crossing(x)==='safe';n++)wait(.1);
  check(train.crossing(x)==='warning','No pre-approach warning');
  await shot('warning');
  for(let n=0;n<70&&train.state.front<x-14;n++)wait(.08);
  p.yaw=.98;wait(.1);await shot('approach');
  check(discoveries()===street,'Street intel leaked while waiting for the train');
  p.yaw=0;i.set('forward',true);
  for(let n=0;n<70&&p.alive;n++)wait(.04);
  i.clear();await shot('collision');
  check(!p.alive&&Math.abs(p.pos.z-rail.z)<2,'Crossing failed to punish train impact');
  return {events,states,final:state()}
 }catch(e){
  expectR46=false;await shot('failed');return {error:e.stack,states,final:state()}
 }finally{
  g.renderer.render=render
 }
}
const {p,app,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'access',args:['--ww-hidden','--mute-audio']});
try{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
 mkdirSync('shots/metro-access',{recursive:true});
 await p.exposeFunction('accessShot',async name=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(92).toString('base64')
  });
  writeFileSync('shots/metro-access/'+name+'.jpg',Buffer.from(data,'base64'))
 });
 const result=await p.evaluate(probe,process.argv.includes('--r46'));
 console.log(JSON.stringify(result));
 assert.deepEqual([...errors,...result.final.errors],[]);
 assert.ok(!result.error,result.error)
}finally{await close()}
