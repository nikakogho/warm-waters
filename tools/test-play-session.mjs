// node tools/gpu.mjs tools/test-play-session.mjs [--cautious | --aggressive | --explore]
// Two fresh Full-scale campaigns on Rebel. Follow the cable and the lane
// to the north cage. No actor reads, repositioning, inventory or state edits.
// --explore takes the street request instead and uses the walk graph to follow the pins.
// A death, missed prompt or bad turn is evidence, not a renderer crash.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

async function play({style,delay,stone}){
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
  look(q.x,q.z,style==='explore'?(label==='board'?-.23:-.49):0);wait(.25);await frame(label);
  if(!p.promptText)problems.push('No prompt at '+label);
  i.set('interact',true);wait(.7);await frame(label+'-holding');wait(1.15);i.set('interact',false);wait(.2);
  check(alive(),'Interaction failed');await frame(label+'-after')
 }
 async function explore(){
   const A=g.city.activities;
   const board=A.locations.find(b=>b.label.includes('Clean sheets'));
   check(board,'Missing Baths board');
   wait(2);if(!g.weapons.holstered)i.tap('holster');wait(1);
   check(g.weapons.holstered,'Could not stow weapon');
   go(board.x,board.z,1.5);await use(board,'board');
   for(const stage of ['linen','washhouse']){
    const goal=A.target();
    check(goal?.request==='laundry','Lost request at '+stage);
    const pos=new g.THREE.Vector3(goal.x,g.world.groundAt(goal.x,goal.z),goal.z);
    const route=g.nav.path(p.pos,pos,{maxNodes:16000});
    check(route?.length,'No walk to '+stage+' at '+pos.toArray());
    for(const v of route.slice(1)){
     if(Math.hypot(p.pos.x-goal.x,p.pos.z-goal.z)<1.65)break;
     if(Math.hypot(v.x-goal.x,v.z-goal.z)<1.3){go(goal.x,goal.z,1.52);break}
     if(Math.hypot(p.pos.x-v.x,p.pos.z-v.z)>.6)go(v.x,v.z,.53)
    }
    await use(goal,stage)
   }
   check(A.snapshot().done.includes('laundry'),'No laundry completion');
   wait(1);await frame('outcome')
 }
 async function rescue(){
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
  look(-36,18,-.2);wait(.2);if(delay)wait(delay);await frame('cable');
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
  if(stone&&!rush){
   // Throw back across the lane from the landing, then keep moving.
   look(-19,-27,-.08);i.set('throwRock',true);wait(.28);
   i.set('throwRock',false);wait(.18);
  }
  go(-36.5,-31.5);go(-37.5,-30.5);await frame('lane');
  go(-37.6,-22.6);go(-39.1,-22.6);
  go(-42,-28.9);go(-43.8,-29);
  const markers=g.world.markers;
  await use(markers.cages.find(c=>c.id==='c2').pos,'cage');
  go(-39,-36.8);await use(markers.alarms.find(a=>a.id==='alarmNorth').pos,'wire');
  i.clear();wait(2);await frame('outcome')
 }
 try{
  check(g.mission.id==='baths'&&g.city&&g.ai.isReal&&!p.godMode&&alive(),'Expected a fresh campaign');
  g.render=()=>{};
  wait(.5);await frame('spawn');
  if(style==='explore')await explore();else await rescue()
 }catch(e){
  problems.push(e.message);await frame('stop')
 }finally{i.clear();g.render=draw}
 if(style!=='explore')for(const key of ['captive:freed','alarm:disabled'])if(!events.some(e=>e[1]===key))problems.push('Missing '+key);
 const impact=stone&&p.lastRock?p.lastRock.toArray().map(x=>+x.toFixed(2)):null;
 return {style,clips,events,problems,shots,end:state(),errors:g.errors,stone,impact}
}
const sample=process.env.WW_SAMPLE;
if(sample&&!/^shots\/rescue-rate\/[a-z0-9][a-z0-9_-]{0,55}\/[1-9]\d*$/i.test(sample))throw Error('Invalid sample path');
const out=sample||'shots/session';
mkdirSync(out,{recursive:true});
const version=process.env.WW_PACKAGED==='1'?readFileSync('dist/Warm Water/version.txt','utf8').trim():'Development';
for(const style of process.argv.includes('--explore')?['explore']:['cautious','aggressive']){
 if(process.argv.includes(style==='cautious'?'--aggressive':'--cautious'))continue;
 const {app,p,close}=await open({page:'?city=1&survey=1&cityNew=1&mission=baths&diff=rebel&auto=1&hold=1',tag:'session',args:['--ww-hidden','--mute-audio']});
 try{
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
  assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
  await p.exposeFunction('frameSession',async(label,data)=>{
   if(sample&&!['stop','lane','outcome'].includes(label))return;
   const jpg=await app.evaluate(async({BrowserWindow})=>{
    const w=BrowserWindow.getAllWindows()[0];
    return (await w.webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(91).toString('base64')
   });
   writeFileSync(out+'/'+style+'-'+label+'.jpg',Buffer.from(jpg,'base64'));
   console.log(style,JSON.stringify(data))
  });
  const delay=Number(process.env.WW_CABLE_WAIT??0);
  assert.ok(Number.isFinite(delay)&&delay>=0&&delay<=60);
  const report=await p.evaluate(play,{style,delay,stone:style==='cautious'&&process.env.WW_CABLE_STONE==='1'});
  writeFileSync(out+'/'+style+'.json',JSON.stringify({...report,version,delay,token:process.env.WW_SESSION_TOKEN},null,2));
  console.log(JSON.stringify({style,events:report.events,problems:report.problems}));
  assert.deepEqual([...errors,...report.errors],[])
 }finally{await close()}
}
