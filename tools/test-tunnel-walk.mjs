// node --no-warnings tools/gpu.mjs tools/test-tunnel-walk.mjs [--sim]
// The first gallery, Sololaki to Freedom Square, on foot with the normal keys and one start on the pavement above.
// Granted: free roam and, only after the pass door has refused him, the Freedom Square base's first pass. No other teleports.
// Down at Sololaki, both doors refuse; card door, up at the Square; back down, draw the bolt from its own side; save halfway
// along the south gallery, load the page again, and climb out where he began. A rescue by the engine counts as a failed walk.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {open} from './lib/open.mjs';

async function exercise({sim,resume}){
 const g=window.__game,{city:c,player:p,input:i}=g,V=g.THREE.Vector3,steps=[],events=[],start=g.time,round=n=>+n.toFixed(2);
 const {wait,walk,look}=(await import('/src/player/tests/ghost.js')).controls(g);
 const draw=g.render,check=(ok,why)=>{if(!ok)throw Error(why)},at=()=>p.pos.toArray().map(round);
 const sub=g.world.uptown.subsurface,locks=c.tunnels,rescues=p._.move.rescues;let deepest=99,fall=0;
 const log=(stage,extra={})=>steps.push({stage,t:round(g.time-start),at:at(),hp:round(p.health),alert:g.ai.alert,open:['card','oneway'].map(k=>locks.isOpen('collector-'+k)),prompt:p.promptText,...extra});
 async function shot(name){log(name);if(sim)return;for(let j=0;j<4;j++)draw(1/30);await new Promise(r=>setTimeout(r,180));await window.tunnelShot(name)}
 const under=()=>p.pos.y<12.2&&p.pos.z<-341&&p.pos.z>-505;
 function go(x,z,r=.3){
  const n=rescues.length,y=p.pos.y;walk(x,z,r);
  check(rescues.length===n,'rescued: '+JSON.stringify(rescues.at(-1)));check(p.alive&&p.mode==='walk'&&p.grounded,'lost his footing at '+at());
  deepest=Math.min(deepest,p.pos.y);return p.pos.y-y
 }
 // Leaning on a shut door for a second must not carry him through it
 const lean=(x,z,past)=>{look(x,z);i.set('forward',true);wait(1);i.set('forward',false);wait(.2);check(!past(p.pos),'walked through a shut door, at '+at())};
 async function door(name,id,x,z){
  look(x,z);wait(.25);const k=p._.interact.current;check(k?.id==='tunnel-'+id,'no door prompt '+name+': '+p.promptText);await shot(name);
  i.set('interact',true);wait((k.hold||0)+.3,()=>locks.isOpen(id));i.clear();wait(.2);return locks.isOpen(id)
 }
 const off=[];for(const k of ['ai:sighting','city:tunnelOpen','player:damaged'])off.push(g.bus.on(k,e=>events.push([round(g.time-start),k,e.enemyId||e.id||e.type,at(),under()])));
 try{
  for(let j=0;j<5;j++)g.step(1/30);g.render=()=>{};
  check(sub?.mouths?.length===2&&locks?.isOpen,'no gallery in this build');
  if(!resume){
   for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
   wait(.7);g.story.hush();
   const y=g.world.groundAt(-747,-326);p.teleport(new V(-747,y+.06,-326),0);if(!g.weapons.holstered)i.tap('holster');wait(1);
   check(g.story.roaming&&p.alive&&!p.godMode&&g.weapons.holstered&&!locks.isOpen('collector-card')&&!locks.isOpen('collector-oneway'),'invalid start');
   look(-747,-342,-.15);wait(.2);await shot('sololaki-mouth');
   const top=p.pos.y;go(-747,-336);await shot('stairs');go(-747,-342);go(-747,-380);await shot('gallery');go(-747,-414);
   check(Math.abs(p.pos.y-10)<.1&&top-p.pos.y>2.5,'wrong depth '+p.pos.y);
   go(-736.3,-414);check(!await door('card-refused','collector-card',-733,-414),'opened without a pass');lean(-733,-414,q=>q.x>-735);
   go(-745,-414);go(-747,-414);go(-747,-432);go(-736.3,-432);
   check(!await door('bolt-refused','collector-oneway',-733,-432),'opened from the wrong side');lean(-733,-432,q=>q.x>-735);
   c.bases.sites.find(s=>s.id==='liberty').state.cards[1]=true;
   go(-747,-432);go(-747,-414);go(-736.3,-414);check(await door('card','collector-card',-733,-414),'the pass did not open it');
   go(-723,-414);await shot('square-side');go(-723,-450);
   // Turn round halfway, crouched for a few metres, as somebody who heard something would
   i.tap('crouch');wait(.4);const low=p.crouched;go(-723,-446);i.tap('crouch');wait(.5);check(low&&!p.crouched,'crouching failed');
   go(-723,-504);go(-723,-516.5);await shot('square-mouth');go(-723,-518);
   check(Math.abs(p.pos.y-g.world.groundAt(-723,-518))<.3&&p.pos.y>19,'not on the Square pavement');
   look(-723,-504,-.15);wait(.2);go(-723,-504);go(-723,-432);go(-733.7,-432);
   check(await door('bolt','collector-oneway',-737,-432),'the bolt did not move');
   go(-747,-432);go(-747,-414);go(-747,-385);log('save');
   check(c.save()||wait(8,()=>c.save()),'no quiet save in the gallery');
   return {steps,events,deepest,position:p.pos.toArray(),errors:g.errors.map(String)}
  }
  wait(1);log('loaded');
  const d=p.pos.distanceTo(new V(...resume));check(g.story.roaming&&d<1.2&&Math.abs(p.pos.y-resume[1])<.3&&p.grounded,'loaded in the wrong place, '+round(d)+' m off at '+at());
  check(locks.isOpen('collector-card')&&locks.isOpen('collector-oneway'),'the doors were forgotten');
  await shot('loaded');
  go(-747,-432);go(-733,-432);go(-723,-432);go(-723,-414);go(-733,-414);go(-747,-414);await shot('loop');
  go(-747,-342);go(-747,-326);await shot('sololaki-out');
  check(Math.abs(p.pos.y-g.world.groundAt(-747,-326))<.3,'not back on the pavement');
  return {steps,events,deepest,errors:g.errors.map(String)}
 }catch(err){i.clear();await shot('failure');return {steps,events,rescues:rescues.map(r=>[r.why,r.at.toArray().map(round)]),error:err.stack,errors:g.errors.map(String)}}
 finally{i.clear();g.render=draw;for(const f of off)f?.()}
}

const sim=process.argv.includes('--sim');
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'tunnel',args:['--ww-hidden','--mute-audio']});
const ready=()=>p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:230000});
try{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));await ready();
 assert.deepEqual(await p.evaluate(()=>window.__game.errors.map(String)),[]);
 mkdirSync('shots/tunnel',{recursive:true});
 await p.exposeFunction('tunnelShot',async name=>{
  const data=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(92).toString('base64'));
  writeFileSync('shots/tunnel/'+name+'.jpg',Buffer.from(data,'base64'))
 });
 const judge=(name,r)=>{
  console.log(name,JSON.stringify(r));assert.ok(!r.error,r.error);assert.deepEqual([...errors,...r.errors],[]);
  assert.deepEqual(r.events.filter(e=>e[4]&&e[1]!=='city:tunnelOpen'),[],'seen or hurt through the ground')
 };
 const first=await p.evaluate(exercise,{sim});judge('Walk',first);
 assert.deepEqual(first.events.filter(e=>e[1]==='city:tunnelOpen').map(e=>e[2]),['collector-card','collector-oneway']);
 await p.reload();await ready();
 judge('Reload',await p.evaluate(exercise,{sim,resume:first.position}))
}finally{await close()}
