// node --no-warnings tools/gpu.mjs tools/test-relay-walk.mjs [--sim]
// Freedom Square to Rustaveli through Relay No. 6, on foot with the normal keys. Three loads of the page:
//  card   from the Square stairs: the pass door refuses, does not give way, opens with the base's first pass; quiet save underground
//  blast  loaded underground: a grenade from his own three opens the sealed door, he waits round the corner; the garrison reacts.
//         Then the guards are FROZEN and he walks the whole link both ways, west by the blown door and back by the card door
//  west   loaded again, start on the Rustaveli pavement: down to the last corner before the hall and back, guards live
// Granted: free roam, the pass after the refusal, two starts on a pavement. Damage is on. A rescue by the engine fails the walk,
// and so does a sighting by anybody who is not one of the relay's own four while he is below ground.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {open} from './lib/open.mjs';

async function exercise({sim,stage,resume}){
 const g=window.__game,{city:c,player:p,input:i,weapons:w}=g,V=g.THREE.Vector3,steps=[],events=[],start=g.time,round=n=>+n.toFixed(2);
 const {wait,walk,look}=(await import('/src/player/tests/ghost.js')).controls(g);
 const draw=g.render,think=g.ai.update,check=(ok,why)=>{if(!ok)throw Error(why)},at=()=>p.pos.toArray().map(round),out={stage,steps,events};
 const locks=c.tunnels,rescues=p._.move.rescues,ours=()=>g.ai.enemies.filter(e=>e.relayGuard);
 const log=(name,extra={})=>steps.push({name,t:round(g.time-start),at:at(),hp:round(p.health),alert:g.ai.alert,open:['card','blast'].filter(k=>locks.isOpen('relay-'+k)),guards:ours().map(e=>e.id.split('-').at(-1)+':'+(e.alive?e.state:'down')).join(' '),prompt:p.promptText,...extra});
 async function shot(name){log(name);if(sim)return;for(let j=0;j<4;j++)draw(1/30);await new Promise(r=>setTimeout(r,180));await window.relayShot(stage+'-'+name)}
 function go(...pts){for(const [x,z] of pts){
  const n=rescues.length;walk(x,z,.3);
  check(rescues.length===n,'rescued: '+JSON.stringify(rescues.at(-1)));check(p.alive&&p.mode==='walk'&&p.grounded,'lost his footing at '+at())}}
 async function door(name,id,x,z){
  look(x,z);wait(.25);const k=p._.interact.current;check(k?.id==='tunnel-'+id,'no door prompt '+name+': '+p.promptText);await shot(name);
  i.set('interact',true);wait((k.hold||0)+.3,()=>locks.isOpen(id));i.clear();wait(.2);return locks.isOpen(id)
 }
 const lean=(x,z,past)=>{look(x,z);i.set('forward',true);wait(1);i.set('forward',false);wait(.2);check(!past(p.pos),'walked through a shut door, at '+at())};
 const stand=(x,z)=>{p.teleport(new V(x,g.world.groundAt(x,z)+.06,z),0);wait(.5);if(!w.holstered)i.tap('holster');wait(1);check(w.holstered&&p.alive&&!p.godMode,'invalid start: holstered '+w.holstered)};
 const street=(x,z)=>check(Math.abs(p.pos.y-g.world.groundAt(x,z))<.3,'not on the pavement at '+at());
 const down=[[-801,-660],[-801,-666],[-821,-666]],up=[[-821,-666],[-801,-666],[-801,-660],[-801,-646]];
 const west=[[-885,-735],[-885,-786],[-909,-786],[-909,-810],[-909,-824]];
 const off=[];for(const k of ['ai:sighting','city:tunnelOpen','player:damaged','city:fortAlarm','explosion'])off.push(g.bus.on(k,e=>events.push([round(g.time-start),k,e.enemyId||e.id||e.by||e.type,at(),p.pos.y<17.5&&p.pos.z<-660&&p.pos.z>-811])));
 try{
  for(let j=0;j<5;j++)g.step(1/30);g.render=()=>{};
  check(c.relay&&locks?.doors.some(d=>d.id==='relay-card'),'no relay in this build');
  if(stage==='card'){
   for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
   wait(.7);g.story.hush();stand(-801,-646);check(g.story.roaming&&!locks.isOpen('relay-card')&&!locks.isOpen('relay-blast'),'doors not shut');
   look(-801,-660,-.15);wait(.2);await shot('mouth');go(...down);check(Math.abs(p.pos.y-15)<.1,'wrong depth '+p.pos.y);await shot('gallery');
   go([-821,-710],[-821,-735],[-833.7,-735]);
   check(!await door('refused','relay-card',-836,-735),'opened without a pass');lean(-838,-735,q=>q.x<-835);
   c.bases.sites.find(s=>s.id==='liberty').state.cards[1]=true;
   check(await door('scan','relay-card',-836,-735),'the pass did not open it');await shot('open');
   go([-821,-735],[-821,-690]);wait(3);log('back');
   check(c.save()||wait(30,()=>c.save()),'no quiet save underground');
   return {...out,position:p.pos.toArray(),errors:g.errors.map(String)}
  }
  wait(1);log('loaded');
  const d=p.pos.distanceTo(new V(...resume));check(g.story.roaming&&d<1.2&&Math.abs(p.pos.y-resume[1])<.3&&p.grounded,'loaded in the wrong place, '+round(d)+' m off at '+at());
  check(locks.isOpen('relay-card')&&!locks.isOpen('relay-blast'),'the doors were not remembered');
  if(stage==='west'){
   stand(-909,-824);await shot('mouth');go(...west.slice(0,-1).reverse().slice(0,3));await shot('corner');
   look(-870,-735);wait(8);log('watched');go([-885,-735]);look(-870,-735);await shot('hall-door');wait(4);log('seen?');
   go(...west.slice(1));street(-909,-824);log('out');return {...out,errors:g.errors.map(String)}
  }
  go([-821,-710],[-846,-710],[-846,-714.8]);
  check(!await door('sealed','relay-blast',-846,-716),'opened by hand');
  // His own grenades, thrown low at the foot of the door; every throw is followed by a walk round the corner
  const had=w.throwables.grenade;out.thrown=0;
  while(!locks.isOpen('relay-blast')&&out.thrown<had){
   go([-846,-710.6]);look(-846,-716,-.32);wait(.2);i.set('grenade',true);wait(.5);i.set('grenade',false);wait(.35);out.thrown++;
   go([-837,-710]);wait(4.5,()=>locks.isOpen('relay-blast'));log('thrown '+out.thrown)
  }
  check(locks.isOpen('relay-blast'),'three grenades did not open it');check(p.alive,'killed by his own grenade');
  go([-821,-710],[-821,-690]);wait(8);await shot('after-blast');out.challenged=ours().filter(e=>e.alive&&!/^(patrol|post)$/.test(e.state)).map(e=>e.id+' '+e.state);
  // ---- passability only: nobody moves, sees or shoots from here on
  g.ai.update=()=>{};wait(.3);log('frozen');
  go([-821,-710],[-846,-710],[-846,-714.5]);await shot('blown');
  go([-846,-722.5],[-846,-725],[-846,-732.2],[-861,-732.2],[-861,-735]);await shot('hall');
  go(...west);street(-909,-824);await shot('rustaveli');
  go(...west.slice(0,-1).reverse(),[-861,-735],[-861,-737.8],[-849,-737.8],[-849,-735],[-836.5,-735],[-821,-735],...up);street(-801,-646);await shot('square');
  return {...out,errors:g.errors.map(String)}
 }catch(err){i.clear();await shot('failure');return {...out,rescues:rescues.map(r=>[r.why,r.at.toArray().map(round)]),error:err.stack,errors:g.errors.map(String)}}
 finally{i.clear();g.render=draw;g.ai.update=think;for(const f of off)f?.()}
}

const sim=process.argv.includes('--sim');
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'relay',args:['--ww-hidden','--mute-audio']});
const ready=()=>p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:230000});
try{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));await ready();
 assert.deepEqual(await p.evaluate(()=>window.__game.errors.map(String)),[]);
 mkdirSync('shots/relay',{recursive:true});
 await p.exposeFunction('relayShot',async name=>{
  const data=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(92).toString('base64'));
  writeFileSync('shots/relay/'+name+'.jpg',Buffer.from(data,'base64'))
 });
 let position;
 for(const stage of ['card','blast','west']){
  if(position){await p.reload();await ready()}
  const r=await p.evaluate(exercise,{sim,stage,resume:position});console.log(JSON.stringify(r));
  assert.ok(!r.error,stage+': '+r.error);assert.deepEqual([...errors,...r.errors],[]);
  assert.deepEqual(r.events.filter(e=>e[4]&&e[1]==='ai:sighting'&&!String(e[2]).startsWith('relay6')),[],'seen through the ground');
  assert.deepEqual(r.events.filter(e=>e[1]==='city:tunnelOpen').map(e=>e[2]),{card:['relay-card'],blast:['relay-blast'],west:[]}[stage]);
  if(stage==='blast')assert.ok(r.challenged.length,'nobody came to look at the blown door');
  position??=r.position
 }
}finally{await close()}
