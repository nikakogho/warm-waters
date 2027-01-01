// node tools/gpu.mjs tools/test-bases.mjs [--annex] [--site=stairs] [--loud] [--careful]
// Stage the Stairs clear and a single starting point on the public road.
// No later teleport, inventory, patrol, clock, sight or health edits.
import {annexWalk} from './lib/annex-walk.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {open} from './lib/open.mjs';

async function exercise({site,loud,careful},annex){
 const g=window.__game,{city:c,player:p,input:i}=g;
 const {wait,walk}= (await import('/src/player/tests/ghost.js')).controls(g);
 const draw=g.render,steps=[],events=[],start=g.time,round=n=>+n.toFixed(2);
 const time=()=>round(g.time-start),check=(ok,why)=>{if(!ok)throw Error(why)};
 const system=c.bases,s=system.sites.find(t=>t.id===site);
 check(s,'Unknown base '+site);
 const {at}=s;
 const local=q=>s.local(q.x,q.z).map(round),key=x=>'base-'+s.id+'-'+x;
 const alive=()=>g.ai.enemies.filter(e=>e.baseGuard===s.id&&e.alive);
 const officers=()=>s.officers.map(id=>system.guards.man(id).enemy);
 const face=(q,h=1.1)=>{
  const d=q.clone().sub(p.eye());d.y+=h;
  p.yaw=Math.atan2(-d.x,-d.z);p.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))
 };
 const log=(stage,extra={})=>steps.push({stage,t:time(),local:local(p.pos),mode:p.mode,hp:p.health,
  wanted:c.occupation.wanted,alert:g.ai.alert,alarm:s.state.alarm,suspect:round(s.suspect),checking:s.scrutiny?s.checking:null,
  prompt:p.promptText,current:p._.interact.current?.id,...extra});
 async function shot(name){
  for(let j=0;j<4;j++)draw(1/30);
  await new Promise(r=>setTimeout(r,180));await window.baseShot(name)
 }
 function go(x,z,r=.27){
  const q=at(x,z);walk(q.x,q.z,r);
  check(p.alive&&p.mode==='walk','Interrupted at '+[x,z])
 }
 async function use(name,q){
  face(q,name==='station'?0:1.1);wait(.17);log(name);
  const prompt=p._.interact.current;
  check(prompt?.id===key(name)&&!prompt.deny,'Missing prompt '+name);
  await shot(name);
  const before=p.lastInteract;
  i.set('interact',true);wait(prompt.hold+.3,()=>p.lastInteract!==before);i.clear();wait(.12);
  check(p.lastInteract!==before&&p.lastInteract.id===key(name),'Failed '+name)
 }
 async function steal(tier,z){
  const e=officers()[tier-1],name='card-'+tier;
  // Vera's pass and the Baths works officer pause at x=0. Catch them
  // on the approach instead, so they are still moving during the hold.
  const crossing=site==='vera'&&tier===1||site==='baths'&&tier===2?-5:0;
  // On the switchback rounds the track bends toward the reader. Watch
  // from farther back, outside the officer's face check.
  const back=site==='rustaveli'&&tier===2||site==='mast'&&tier===3?7.5:3;
  go(crossing,z+back);face(at(crossing,z));
  // Intercept a crossing rather than chase the officer through the yard.
  // Watch the belt as the officer passes, then match his pace during E.
  const origin=e.pos.clone();
  let dodged=0;
  const rest=at(0,z+3),clear=tier===2?[29,53]:tier===3?[-29,22]:[57,72];
  const facing=()=>Math.abs(Math.atan2(Math.sin(Math.atan2(e.pos.x-p.pos.x,e.pos.z-p.pos.z)-e.yaw),Math.cos(Math.atan2(e.pos.x-p.pos.x,e.pos.z-p.pos.z)-e.yaw)));
  const crossed=careful?wait(210,()=>{
   const d=p.pos.distanceTo(e.pos),turned=facing();
   if(turned>1.9&&e.speed>.6&&d<5.3){i.set('forward',false);return true}
   if(turned<1.9&&d<4.2){
    const q=p.pos.clone().sub(e.pos).setY(0).normalize().multiplyScalar(2).add(p.pos),[x,y]=s.local(q.x,q.z);
    face(at(Math.max(-6,Math.min(6,x)),Math.max(clear[0],Math.min(clear[1],y))));i.set('forward',true);dodged++;return false
   }
   if(d>6&&p.pos.distanceTo(rest)>1.2){face(rest);i.set('forward',true);return false}
   i.set('forward',false);face(e.pos);return false
  }):wait(105,()=>{
   const [x,y]=s.local(e.pos.x,e.pos.z);
   return Math.abs(x-crossing)<.18&&Math.abs(y-z)<5.3&&e.speed>.6
  });
  check(crossed,'No crossing for '+name);
  function tail(){
   const behind=e.pos.clone();
   behind.x+=1.04*Math.sin(e.yaw);behind.z+=1.04*Math.cos(e.yaw);
   const d=p.pos.distanceTo(e.pos);
   face(d<1.52?e.pos:behind);
   i.set('forward',d>1.32)
  }
  const offered=wait(5,()=>{tail();return p._.interact.current?.id===key(name)&&p.pos.distanceTo(e.pos)<1.54});
  log(name,{officer:local(e.pos),speed:round(e.speed),moved:round(origin.distanceTo(e.pos)),
   dodged,dist:round(p.pos.distanceTo(e.pos)),aware:round(e.awareness),seen:e.sees});
  check(offered&&e.alive&&e.speed>.5&&e.awareness<.3&&g.weapons.holstered,'No moving pocket '+tier);
  await shot(name);
  i.set('interact',true);
  wait(1.2,()=>{tail();return s.state.cards[tier]});
  i.clear();wait(.12);
  check(s.state.cards[tier]&&p.lastInteract?.id===key(name)&&e.alive,'Lost moving pocket '+tier)
 }
 async function gate(n,x,z){
  go(x,z);await use('gate-'+n,s.gates[n].pos);
  check(s.state.open[s.gates[n].tier],'Reader did not open '+n)
 }
 try{
  for(let j=0;j<5;j++)g.step(1/30);
  g.render=()=>{};
  const q=s.approach.clone();q.y=g.world.groundAt(q.x,q.z)+.08;
  p.teleport(q,s.yaw+Math.PI);
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  wait(.7);g.story.hush();if(!g.weapons.holstered)i.tap('holster');wait(1);
  check(g.story.roaming&&p.alive&&!p.godMode&&g.ai.isReal&&g.weapons.holstered,'Invalid start');
  const expected=g.difficulty?.presence>1.25?14:13;
  check(system.sites.length===6&&system.sites.every(t=>{
   const id='base-'+t.id+'-inspector';
   return t.men.length===expected&&new Set(t.men.map(m=>m.id)).size===expected&&
    t.officers.length===3&&!t.officers.includes(id)&&t.checkers.length===4&&
    t.checkers.includes(id)&&t.officers.every(o=>t.checkers.includes(o))
  }),'Bad roster');
  const rescues=p._.move.rescues.length,paths=g.ai.debug.paths;
  const node=q=>{
   const n=g.nav.nearest(q,2);
   if(!n)return null;
   return [paths.comp[n.id],round(n.y-q.y),paths.use.has(paths.comp[n.id])]
  };
  const nav=system.sites.map(t=>({id:t.id,
   places:t.men.filter(m=>paths.snap(m.pos,new g.THREE.Vector3(),2)).length,
   road:node(t.approach),pass:node(t.at(0,58)),inside:node(t.at(0,18)),vault:node(t.at(0,-36))}));
  log('nav',{nav,main:paths.main});
  check(nav.every((r,j)=>r.places===system.sites[j].men.length&&[r.pass,r.inside,r.vault].every(n=>n?.[2]&&n[0]===r.road?.[0])),'Disconnected garrison');
  check(wait(3,()=>alive().length===s.men.length),'Guard count '+alive().length+'/'+s.men.length);
  const inspector=alive().find(e=>e.id==='base-'+site+'-inspector');
  const relief=alive().find(e=>e.id==='base-'+site+'-relief');
  check(inspector?.baseInspector&&!inspector.clearance&&inspector.type==='officer'&&relief?.type==='rifleman','Missing inspector or relief');
  const posts=()=>[inspector,relief].map(e=>[e.id,e.state,local(e.pos)]);
  for(const k of ['interact','ai:sighting','city:fortAlarm','enemy:killed','city:baseReward','city:trespass','player:damaged'])
   g.bus.on(k,e=>events.push([time(),k,e.enemyId||e.id||e.enemy?.id||e.site,e.stage]));
  face(at(0,55));wait(.1);log('approach',{count:alive().length,site,hour:c.weather.hour,posts:posts()});
  await shot('approach');
  if(loud){
   go(0,60);await gate(0,-4.3,55.8);
   check(!s.state.cards[1]&&s.suspect>0,'Forced gate not challenged');
   go(0,55.7);go(0,48);face(at(-27,33));
   check(wait(12,()=>s.state.alarm||!p.alive),'No response');
   log('alarm',{posts:posts()});await shot('alarm');
   check(events.some(([,k,id])=>k==='ai:sighting'&&id?.startsWith('base-'+site+'-'))&&
    events.some(([,k,id])=>k==='city:fortAlarm'&&id==='base-'+site)&&s.state.alarm,'Missing real sighting or radio report');
   return {steps,events,errors:g.errors}
  }
  await steal(1,58);
  if(annex)await annex({g,s,kind:'base',go,wait,check,log,aim:face,shot,action:name=>use(name,s[name])});
  if(!s.state.open[1])await gate(0,-4.25,55.8);
  go(0,55.75);
  await steal(2,40);await gate(2,2.25,28.7);go(0,28.7);
  await steal(3,-27);await gate(4,0,-29.3);
  go(0,-36.4);await use('lab',s.lab);
  check(s.state.taken&&!s.state.captured&&s.state.extracted===(site==='mast'),'Bad vault state');
  go(0,60);wait(.3);log('outside',{reward:s.reward,posts:posts()});
  check(c.prototypes.has(s.id)&&s.state.extracted&&!s.state.alarm&&!s.state.captured,'Extraction failed');
  await shot('outside');
  go(0,66);wait(.4);
  check(p._.move.rescues.length===rescues,'Physics recovery during route');
  check(g.ai.alert==='calm'&&alive().length===s.men.length&&!events.some(([,k])=>k==='enemy:killed'||k==='ai:sighting'||k==='city:trespass'),'Compromised');
  check(events.filter(([,k])=>k==='city:baseReward').length===1,'Wrong reward count');
  check(c.save()||wait(5,()=>c.save()),'No quiet save');
  return {steps,events,errors:g.errors,position:p.pos.toArray()}
 }catch(err){
  i.clear();
  log('failure',{guards:alive().map(e=>[e.id,e.state,local(e.pos),round(e.speed),round(e.awareness),round(e.yaw),e.sees])});
  await shot('failure');return {steps,events,error:err.stack,errors:g.errors}
 }finally{i.clear();g.render=draw}
}

const site=process.argv.find(q=>q.startsWith('--site='))?.slice(7)||'stairs',loud=process.argv.includes('--loud');
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'bases',args:['--ww-hidden','--mute-audio']});
const ready=()=>p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:230000});
try{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));await ready();
 assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
 const dir=process.env.WW_PROOF_DIR||'shots/bases';
 mkdirSync(dir,{recursive:true});
 await p.exposeFunction('baseShot',async name=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(92).toString('base64')
  });
  writeFileSync(dir+'/'+(loud?'loud-':'quiet-')+name+'.jpg',Buffer.from(data,'base64'))
 });
 const opts={site,loud,careful:process.argv.includes('--careful')};
 const result=process.argv.includes('--annex')?await p.evaluate(`(${exercise})(${JSON.stringify(opts)},${annexWalk})`):await p.evaluate(exercise,opts);
 console.log(JSON.stringify(result));assert.deepEqual([...errors,...result.errors],[]);assert.ok(!result.error,result.error);
 if(!loud){
  await p.reload();await ready();
  const restored=await p.evaluate(({site,position})=>{
   const g=window.__game;g.step(1,1/30);
   const api=g.city.bases,s=api.sites.find(s=>s.id===site);
   return {errors:g.errors,playing:g.state==='playing'&&g.story.roaming,grounded:g.player.grounded,
    distance:g.player.pos.distanceTo(new g.THREE.Vector3(...position)),receipt:g.city.prototypes.has(site),
    state:s.state,other:api.sites.filter(t=>t.id!==site&&t.state.extracted).length}
  },{site,position:result.position});
  console.log('Reload',JSON.stringify(restored));assert.deepEqual([...errors,...restored.errors],[]);
  const q=restored.state;
  assert.ok(restored.playing&&restored.grounded&&restored.distance<3&&restored.receipt&&!restored.other);
  assert.ok(q.extracted&&q.taken&&!q.captured&&q.cards.slice(1).every(Boolean)&&q.open.slice(1).every(Boolean))
 }
}finally{await close()}
