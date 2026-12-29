// node tools/gpu.mjs tools/test-play-session.mjs [--cautious | --aggressive]
// Two fresh Full-scale campaigns on Rebel. Follow the cable and the lane
// to the north cage. No actor reads, repositioning, inventory or state edits.
// A death, missed prompt or bad turn is evidence, not a renderer crash.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

async function play(style){
 const g=window.__game,{player:p,input:i}=g,draw=g.render;
 const {look,wait}=(await import('/src/player/tests/ghost.js')).controls(g);
 const rush=style==='aggressive',start=g.time;
 const clips=[],events=[],problems=[];
 const time=()=>+(g.time-start).toFixed(2);
 const point=()=>p.pos.toArray().map(n=>+n.toFixed(1));
 const state=()=>({at:time(),pos:point(),hp:p.health,mode:p.mode,alert:g.ai.alert,prompt:p.promptText,tags:p.tagged?.length,
  objectives:g.story.objectives.filter(q=>q.state==='active').map(q=>q.id)});
 const alive=()=>p.alive&&g.state==='playing';
 const check=(ok,why)=>{if(!ok)throw Error(alive()?why:'Stopped: '+g.state+' hp '+p.health)};
 let shots=0;
 for(const name of ['ai:sighting','interact','captive:freed','alarm:disabled','alarm:triggered','enemy:tagged','shot','enemy:killed']){
  g.bus.on(name,q=>{
   if(name==='shot'&&++shots>6)return;
   if(events.length<65)events.push([time(),name,q?.id||q?.by||q?.enemyId||q?.enemy?.id||null])
  })
 }
 async function frame(label){
  const data={label,...state()};clips.push(data);
  for(let j=0;j<4;j++)draw(1/30);
  await new Promise(resolve=>setTimeout(resolve,160));
  await window.frameSession(label,data)
 }
 function go(x,z,r=.34){
  const gap=()=>Math.hypot(x-p.pos.x,z-p.pos.z),budget=2+gap()/1.8;
  look(x,z);wait(.05);i.set('forward',true);
  const reached=wait(budget,()=>{
   if(!alive()||gap()<=r)return true;
   look(x,z);return false
  });
  i.set('forward',false);wait(.16);
  check(reached&&alive(),'Blocked approaching '+[x,z]+' from '+point())
 }
 async function use(q,label){
  look(q.x,q.z);wait(.25);await frame(label);
  if(!p.promptText)problems.push('No prompt at '+label);
  i.set('interact',true);wait(.7);await frame(label+'-holding');wait(1.15);i.set('interact',false);wait(.2);
  check(alive(),'Interaction failed');await frame(label+'-after')
 }
 try{
  check(g.mission.id==='baths'&&g.city&&g.ai.isReal&&!p.godMode&&alive(),'Expected a fresh campaign');
  g.render=()=>{};
  wait(.5);await frame('spawn');
  if(!rush){
   wait(4.5);await frame('orientation');i.tap('binoculars');wait(.6);
   // Sweep the roofs by eye along a fixed arc from the overlook.
   for(let j=0;j<23;j++){
    look(0,-25+4*j,-.265);wait(.29);
    if(p.tagProgress>0)wait(.72);
    if(j===9)await frame('scouting')
   }
   if(p.binoculars)i.tap('binoculars');wait(.45)
  }
  go(-120.6,17.6,.85);
  look(-36,18,-.2);wait(.2);await frame('cable');
  i.tap('interact');wait(.3);check(p.mode==='zip','Cable did not catch');
  wait(1.5);await frame('descent');
  wait(1.4);await frame('crossing');
  check(wait(16,()=>p.mode!=='zip'),'Cable never landed');
  wait(.25);await frame('landing');
  if(rush){
   i.tap('slot2');wait(.7);
   look(-5,24);i.set('fire',true);wait(.48);i.set('fire',false);
   await frame('burst');i.set('sprint',true)
  }else if(!p.crouched){i.tap('crouch');wait(.35)}
  go(-36.5,-31.5);go(-37.5,-30.5);await frame('lane');
  go(-37.6,-22.6);go(-39.1,-22.6);
  go(-42,-28.9);go(-43.8,-29);
  const markers=g.world.markers;
  await use(markers.cages.find(c=>c.id==='c2').pos,'cage');
  go(-39,-36.8);await use(markers.alarms.find(a=>a.id==='alarmNorth').pos,'wire');
  i.clear();wait(2);await frame('outcome')
 }catch(e){
  problems.push(e.message);await frame('stop')
 }finally{i.clear();g.render=draw}
 for(const key of ['captive:freed','alarm:disabled'])if(!events.some(e=>e[1]===key))problems.push('Missing '+key);
 return {style,clips,events,problems,shots,end:state(),errors:g.errors}
}
const out='shots/session';
mkdirSync(out,{recursive:true});
const version=process.env.WW_PACKAGED==='1'?readFileSync('dist/Warm Water/version.txt','utf8').trim():'Development';
for(const style of ['cautious','aggressive']){
 if(process.argv.includes(style==='cautious'?'--aggressive':'--cautious'))continue;
 const {app,p,close}=await open({page:'?city=1&survey=1&cityNew=1&mission=baths&diff=rebel&auto=1&hold=1',tag:'session',args:['--ww-hidden','--mute-audio']});
 try{
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
  assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
  await p.exposeFunction('frameSession',async(label,data)=>{
   const jpg=await app.evaluate(async({BrowserWindow})=>{
    const w=BrowserWindow.getAllWindows()[0];
    return (await w.webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(91).toString('base64')
   });
   writeFileSync(out+'/'+style+'-'+label+'.jpg',Buffer.from(jpg,'base64'));
   console.log(style,JSON.stringify(data))
  });
  const report=await p.evaluate(play,style);
  writeFileSync(out+'/'+style+'.json',JSON.stringify({...report,version},null,2));
  console.log(JSON.stringify({style,events:report.events,problems:report.problems}));
  assert.deepEqual([...errors,...report.errors],[])
 }finally{await close()}
}
