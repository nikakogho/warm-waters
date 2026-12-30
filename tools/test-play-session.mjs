// node tools/gpu.mjs tools/test-play-session.mjs [--cautious | --aggressive | --explore]
// --cable-cue runs the cautious approach once and boards half a second after Tako’s visible signal.
// Two fresh Full-scale campaigns on Rebel. Follow the cable and the lane
// to the north cage. No actor reads, repositioning, inventory or state edits.
// --explore --follow-tip continues the same run along the map route to the landing and Zaira.
// --explore --scout follows the porter cue and tests the voluntary map shortcut.
// --explore takes the street request instead and uses the walk graph to follow the pins.
// A death, missed prompt or bad turn is evidence, not a renderer crash.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

async function play({style,delay,stone,scout,follow,bearing,cable}){
 const g=window.__game,{player:p,input:i}=g,draw=g.render;
 const {look,wait}=(await import('/src/player/tests/ghost.js')).controls(g);
 const rush=style==='aggressive',start=g.time;
 const clips=[],events=[],problems=[];let tipPath;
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
  look(q.x,q.z,label==='board'?-.23:['linen','washhouse'].includes(label)?-.49:0);wait(.25);await frame(label);
  if(!p.promptText)problems.push('No prompt at '+label);
  if(follow&&label==='cage'){
   if(!p.promptText?.includes('free Zaira'))problems.push('Wrong rescue prompt');
   if(document.body.innerText.includes('Look for Zaira west of the cable landing'))problems.push('Compass covers lock prompt')
  }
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
    if(scout&&stage==='washhouse'){
     if(!p.crouched)i.tap('crouch');wait(.45);
     i.tap('binoculars');wait(.6);check(p.binoculars,'Binoculars blocked');
     for(let z=6;z<=40;z+=2){
      look(-43,z,-Math.atan2(p.pos.y-g.world.groundAt(-43,z),Math.hypot(-43-p.pos.x,z-p.pos.z)));
      wait(.25);if(p.tagProgress>0)wait(.75);
      if(z===18)await frame('survey')
     }
     i.tap('binoculars');wait(.55);
    }
    const pos=new g.THREE.Vector3(goal.x,g.world.groundAt(goal.x,goal.z),goal.z);
    const route=g.nav.path(p.pos,pos,{maxNodes:16000});
    check(route?.length,'No walk to '+stage+' at '+pos.toArray());
    if(scout&&stage==='washhouse')console.log('Washhouse path',JSON.stringify(route.map(v=>[v.x,v.z])));
    for(const v of route.slice(1)){
     if(scout&&stage==='washhouse'&&p.pos.x>-65&&!clips.some(c=>c.label==='descent'))await frame('descent');
     if(Math.hypot(p.pos.x-goal.x,p.pos.z-goal.z)<1.65)break;
     if(Math.hypot(v.x-goal.x,v.z-goal.z)<1.3){go(goal.x,goal.z,1.52);break}
     if(Math.hypot(p.pos.x-v.x,p.pos.z-v.z)>.6)go(v.x,v.z,.53)
    }
    await use(goal,stage)
   }
   check(A.snapshot().done.includes('laundry'),'No laundry completion');
   if(scout){
    check(!A.target(),'Completed request still tracked');
    check(g.streetIndex().some(q=>q.crewTip==='c2'||q.label===A.lead()?.label),'No porter directions on map')
   }
   wait(1);await frame(follow?'paid':'outcome');
   if(follow){
    check(!g.city.pin?.crewTip,'Unrequested tip');
    await window.mapKey('KeyM');wait(.2);await window.mapKey('KeyC');
    const path=g.city.footpath?.map(({x,z})=>({x,z}));
    check(g.city.pin?.crewTip==='c2'&&path?.length>1,'Missing route');
    tipPath=path;await window.frameSession('tip',{path});await window.mapKey('KeyM');wait(.2);
    check(alive(),'Failed to leave map');
    for(const [n,v] of path.entries()){
     if(Math.hypot(p.pos.x-v.x,p.pos.z-v.z)>.65)go(v.x,v.z,.55);
     if(n===Math.floor(path.length/2))await frame('crossing');
     if(bearing&&document.body.innerText.includes('Look for Zaira west of the cable landing'))break
    }
    await frame(bearing?'bearing':'landing');
    check(!document.querySelector('.field-hint:not([hidden]) :is([data-topic="grenade"],[data-topic="trap"])'),'Explosive prompt during quiet search');
    check(g.city.pin?.searching&&!g.city.footpath,'Clue did not switch to area search');
    check(document.body.innerText.includes('Look for Zaira west of the cable landing'),'Missing compass hint');
    await finishRescue();
    check(!document.body.innerText.includes('Look for Zaira west of the cable landing'),'Compass hint survived rescue');
    check(!A.lead()&&!g.city.pin?.crewTip,'Clue still active after rescue')
   }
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
  if(cable){
   // Read only the subtitle a player can see. The street patrol still has a vote.
   const visible=t=>Array.from(document.querySelectorAll('.sub')).some(el=>
    el.getClientRects().length&&el.innerText.includes('Tako')&&el.innerText.includes(t));
   wait(45,()=>visible('Wait…')||visible('Now.')||!alive());
   if(visible('Wait…')){
    await frame('wait');
    wait(45,()=>visible('Now.')||!alive())
   }
   check(visible('Now.'),'No visible cable signal');
   await frame('now');wait(.5)
  }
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
   look(-19,-27,-.24);i.set('throwRock',true);wait(.28);
   i.set('throwRock',false);wait(.18);
  }
  await finishRescue()
 }
 async function finishRescue(){
  if(!bearing){go(-36.5,-31.5);go(-37.5,-30.5)}
  await frame('lane');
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
 if(style!=='explore'||follow)for(const key of ['captive:freed','alarm:disabled'])if(!events.some(e=>e[1]===key))problems.push('Missing '+key);
 const impact=stone&&p.lastRock?p.lastRock.toArray().map(x=>+x.toFixed(2)):null;
 return {style,clips,events,problems,shots,end:state(),errors:g.errors,stone,impact,tipPath}
}
const sample=process.env.WW_SAMPLE,cable=process.argv.includes('--cable-cue');
if(cable&&(sample||process.argv.includes('--explore')||process.argv.includes('--aggressive')||process.env.WW_CABLE_WAIT))
 throw Error('Use --cable-cue alone');
if(sample&&!/^shots\/rescue-rate\/[a-z0-9][a-z0-9_-]{0,55}\/[1-9]\d*$/i.test(sample))throw Error('Invalid sample path');
const bearing=process.argv.includes('--bearing'),follow=bearing||process.argv.includes('--follow-tip'),scout=follow||process.argv.includes('--scout');
if(scout&&(!process.argv.includes('--explore')||(sample&&!follow)))throw Error('Use --explore --scout alone');
const out=sample||(cable?'shots/session-cable':bearing?'shots/session-bearing':follow?'shots/session-tip':scout?'shots/session-scout':'shots/session');
mkdirSync(out,{recursive:true});
const version=process.env.WW_PACKAGED==='1'?readFileSync('dist/Warm Water/version.txt','utf8').trim():'Development';
for(const style of process.argv.includes('--explore')?['explore']:['cautious','aggressive']){
 if(cable&&style!=='cautious')continue;
 if(process.argv.includes(style==='cautious'?'--aggressive':'--cautious'))continue;
 const {app,p,close}=await open({page:'?city=1&survey=1&cityNew=1&mission=baths&diff=rebel&auto=1&hold=1',tag:'session',args:['--ww-hidden','--mute-audio']});
 try{
  if(scout)p.on('console',m=>{if(m.text().startsWith('Washhouse path'))console.log(m.text())});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
  assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
  await p.exposeFunction('frameSession',async(label,data)=>{
   // Isolated --explore samples also document both sides of the rescue.
   const rescue=style==='explore'&&label.startsWith('cage');
   if(sample&&!rescue&&!['stop','lane','outcome'].includes(label))return;
   const jpg=await app.evaluate(async({BrowserWindow})=>{
    const w=BrowserWindow.getAllWindows()[0];
    return (await w.webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(91).toString('base64')
   });
   writeFileSync(out+'/'+style+'-'+label+'.jpg',Buffer.from(jpg,'base64'));
   console.log(style,JSON.stringify(data))
  });
  const delay=Number(process.env.WW_CABLE_WAIT??0);
  assert.ok(Number.isFinite(delay)&&delay>=0&&delay<=60);
  if(follow)await p.exposeFunction('mapKey',code=>p.keyboard.press(code));
  const report=await p.evaluate(play,{style,delay,scout,follow,bearing,cable,stone:style==='cautious'&&process.env.WW_CABLE_STONE==='1'});
  if(follow&&!report.problems.length){
   await p.keyboard.press('KeyM');await p.evaluate(()=>window.__game.step(.2));
   await p.keyboard.press('KeyF');await p.evaluate(()=>window.__game.step(.15));
   const preview=await p.evaluate(()=>{
    const g=window.__game,el=document.querySelector('.street-index:not(.map-note)');
    return {selected:el?.querySelector('.chosen span')?.innerText,pinned:g.city.pin?.label,
     oldTip:g.streetIndex().some(q=>q.crewTip),clipped:el?.getBoundingClientRect().bottom>innerHeight+1}
   });
   if(!preview.selected?.includes('Kiacheli')||preview.pinned||preview.oldTip||preview.clipped)
    report.problems.push('Wrong shortcut preview '+JSON.stringify(preview));
   await p.keyboard.press('Enter');await p.evaluate(()=>window.__game.step(.15));
   report.shortcut=await p.evaluate(()=>{const c=window.__game.city;return {preview:c.pin?.label,points:c.pin?.escape?.length,route:c.footpath?.length}});
   if(!report.shortcut.preview?.includes('Kiacheli')||!(report.shortcut.points>1&&report.shortcut.route>=report.shortcut.points))
    report.problems.push('Missing Kiacheli shortcut');
   await p.evaluate(()=>window.frameSession('shortcut',{}));
   await p.keyboard.press('Backspace');
   if(await p.evaluate(()=>!!(window.__game.city.pin||window.__game.city.footpath)))report.problems.push('Shortcut pin survived Backspace')
  }
  if(scout&&!follow&&!report.problems.length){
   if(await p.evaluate(()=>!!window.__game.city.pin?.crewTip))report.problems.push('Unrequested porter pin');
   await p.keyboard.press('KeyM');await p.evaluate(()=>window.__game.step(.2));
   await p.keyboard.press('KeyC');
   report.tip=await p.evaluate(()=>{const c=window.__game.city;return {id:c.pin?.crewTip,label:c.pin?.label,route:c.footpath?.length}});
   if(report.tip.id!=='c2'||!(report.tip.route>1))report.problems.push('No map route to the cable landing');
   await p.evaluate(()=>window.frameSession('tip',{}))
  }
  writeFileSync(out+'/'+style+'.json',JSON.stringify({...report,version,delay,token:process.env.WW_SESSION_TOKEN},null,2));
  console.log(JSON.stringify({style,events:report.events,problems:report.problems}));
  assert.deepEqual([...errors,...report.errors],[]);
  if(cable)for(const label of ['now','descent','landing'])assert.ok(report.clips.some(c=>c.label===label),label+' missing: '+report.problems.join(', '));
  if(scout)assert.deepEqual(report.problems,[])
 }finally{await close()}
}
