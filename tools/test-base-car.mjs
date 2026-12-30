// node --no-warnings tools/gpu.mjs tools/test-base-car.mjs [--site=mast] [--sim]
// By car into a manned base. Granted: free roam, the tier-1 pass, a stock saloon at the foot of the ramp and one start on foot
// beside it. Everything after that is keys: walk to the reader, E, walk back, E into the car, drive in, stand under fire, back out.
// No god mode, health edits, removed guards or later teleports. Dying is a result, not something to hide.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {open} from './lib/open.mjs';
import {laneKeys} from './lib/base-car.mjs';

async function exercise({site,sim,keysSrc}){
 const g=window.__game,{city:c,player:p,input:i}=g,V=g.THREE.Vector3,laneKeys=(0,eval)('('+keysSrc+')');
 const {wait,walk,look}=(await import('/src/player/tests/ghost.js')).controls(g);
 const draw=g.render,steps=[],events=[],start=g.time,round=n=>+n.toFixed(2),t=()=>round(g.time-start);
 const check=(ok,why)=>{if(!ok)throw Error(why)},s=c.bases.sites.find(q=>q.id===site),local=q=>s.local(q.x,q.z).map(round);
 const guards=()=>g.ai.enemies.filter(e=>e.baseGuard===site),pass=()=>c.bases.guards.man(s.officers[0]).enemy;
 let car,crash=0,shots={},hurt=0,low=100,panes=0,driving=false;
 const log=(stage,extra={})=>steps.push({stage,t:t(),at:local(p.pos),mode:p.mode,hp:round(p.health),car:car&&{at:local(car.body.pos),hull:round(car.health),engine:car.engine,v:round(car.body.fwd)},
  shots:{...shots},alert:g.ai.alert,alarm:s.state.alarm,wanted:!!c.occupation.wanted,states:guards().filter(e=>e.alive).map(e=>e.state).join(' '),prompt:p.promptText,...extra});
 async function shot(name){log(name);if(sim)return;for(let j=0;j<4;j++)draw(1/30);await new Promise(r=>setTimeout(r,180));await window.carShot(name)}
 const go=(x,z,r=.3)=>{const q=s.at(x,z);walk(q.x,q.z,r);check(p.alive&&p.mode==='walk','stopped on foot at '+[x,z])};
 async function press(name,id,q,h=1){
  look(q.x,q.z,Math.atan2(q.y+h-p.eye().y,Math.hypot(q.x-p.pos.x,q.z-p.pos.z)));wait(.2);
  const k=p._.interact.current;check(k?.id===id&&!k.deny,'no prompt '+name+': '+p.promptText+' / '+k?.id);await shot(name);
  i.set('interact',true);wait((k.hold||0)+.25,()=>p.mode==='drive');i.clear();wait(.1)
 }
 const keys=(...on)=>{for(const k of ['forward','back','left','right'])i.set(k,on.includes(k))};
 const n=()=>s.local(car.body.pos.x,car.body.pos.z)[1];
 function drive(opt,until,seconds){
  driving=true;const ok=wait(seconds,()=>{
   if(!p.alive||p.mode!=='drive'||car.wreck||until())return true;
   keys(...laneKeys(s,car.body,opt))
  });
  keys();driving=false;return ok&&p.alive&&p.mode==='drive'&&!car.wreck
 }
 try{
  // A few frames really drawn: the weapons finish warming up on them and take no input before that.
  for(let j=0;j<5;j++)g.step(1/30);g.render=()=>{};wait(.2);
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  wait(.7);g.story.hush();
  const foot=s.at(0,104);foot.y=g.world.groundAt(foot.x,foot.z)+.1;
  car=g.vehicles.adopt({id:'base-car',paint:'sedan',label:'Saloon',taken:true,pos:foot,yaw:s.yaw});check(car,'no car');
  // The game clears this reading within the same step. Watch it as it is written.
  let struck=car.body.hitV||0;Object.defineProperty(car.body,'hitV',{configurable:true,get:()=>struck,set(v){struck=v;if(driving)crash=Math.max(crash,v)}});
  const q=s.at(-4.6,100);q.y=g.world.groundAt(q.x,q.z)+.08;p.teleport(q,s.yaw);
  s.state.cards[1]=true;
  if(!g.weapons.holstered)i.tap('holster');wait(1);
  check(g.story.roaming&&p.alive&&!p.godMode&&g.ai.isReal&&g.weapons.holstered,'invalid start '+JSON.stringify({roaming:g.story.roaming,holstered:g.weapons.holstered,binoculars:!!p.binoculars,blocked:!!p.blocked}));
  check(wait(6,()=>guards().length===s.men.length),'garrison '+guards().length+'/'+s.men.length);
  for(const k of ['ai:sighting','city:fortAlarm','enemy:killed','vehicle:enter','vehicle:leave','interact'])g.bus.on(k,e=>events.push([t(),k,e.enemyId||e.id||e.enemy?.id]));
  g.bus.on('shot',e=>{if(e.by==='enemy'){const w=e.weapon||'?';shots[w]=(shots[w]||0)+1}});
  g.bus.on('player:damaged',e=>{hurt+=e.amount||0;low=Math.min(low,e.health)});g.bus.on('vehicle:window',e=>{if(e.id===car.id)panes++});

  await shot('foot');go(-4.6,72);go(-4.3,55.8);
  await press('reader','base-'+site+'-gate-0',s.gates[0].pos);
  check(s.state.open[1],'the reader did not open the gate');
  check(g.ai.alert==='calm'&&!s.state.alarm&&!s.suspect,'the pass itself raised suspicion');
  go(-4.6,72);go(-4.6,101);const seat=car.body.world(new V(-1.75,0,.1),new V());walk(seat.x,seat.z,.35);
  await press('car','base-car',car.door);
  check(p.mode==='drive'&&g.vehicles.mine===car,'did not get into the car');
  // Wait below the gate until the officer's walk leaves the lane free for the next few seconds, as a driver would.
  check(drive({goal:5},()=>n()<=76,20),'ramp');keys('back');wait(2,()=>car.body.fwd<.3);keys();i.set('jump',true);
  let last=pass()&&local(pass().pos)[0];
  const free=()=>{const e=pass();if(!e?.alive)return true;const [x,z]=s.local(e.pos.x,e.pos.z),v=(x-last)*30;last=x;return Math.abs(z-58)>4||[0,1,2,3,4,5].every(k=>Math.abs(x+v*k)>2.8)};
  check(wait(60,free),'the officer never left the lane');i.set('jump',false);
  log('go',{waited:true,calm:g.ai.alert});const before={hp:p.health,hull:car.health},entry=g.time;
  check(drive({},()=>n()<=49,15),'lost the car on the way in');
  const inside=round(g.time-entry);keys('back');wait(2.5,()=>car.body.fwd<.3);keys();
  await shot('inside');check(s.inside(car.body.pos.x,car.body.pos.z)&&n()<49.5,'not inside, at '+n());
  wait(3,()=>!p.alive||car.wreck);await shot('under-fire');
  const alive=p.alive&&!car.wreck&&p.mode==='drive';
  const out=alive&&drive({back:true,goal:5},()=>n()>=74,25);await shot(out?'out':'lost');
  const r={inside,out,alive:p.alive,wreck:!!car.wreck,playerLost:round(before.hp-p.health),lowest:round(low),hurt:round(hurt),hullLost:round(before.hull-car.health),crash:round(crash),panes,shots,
   flat:car.body.wheels.filter(w=>w.leak>0||w.air<.5).length,engine:car.engine,killed:events.filter(e=>e[1]==='enemy:killed').map(e=>e[2]),alarm:s.state.alarm,wanted:!!c.occupation.wanted,open:[...s.state.open]};
  return {...r,steps,events,errors:g.errors.map(String)}
 }catch(err){i.clear();await shot('failure');return {steps,events,shots,error:err.stack,errors:g.errors.map(String)}}
 finally{i.clear();g.render=draw}
}

const site=process.argv.find(q=>q.startsWith('--site='))?.slice(7)||'mast',sim=process.argv.includes('--sim');
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'base-car',args:['--ww-hidden','--mute-audio']});
try{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:230000});
 assert.deepEqual(await p.evaluate(()=>window.__game.errors.map(String)),[]);
 mkdirSync('shots/bases',{recursive:true});
 await p.exposeFunction('carShot',async name=>{
  const data=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(92).toString('base64'));
  writeFileSync('shots/bases/car-'+site+'-'+name+'.jpg',Buffer.from(data,'base64'))
 });
 const r=await p.evaluate(exercise,{site,sim,keysSrc:laneKeys.toString()});
 console.log(JSON.stringify(r));
 assert.deepEqual([...errors,...r.errors],[]);assert.ok(!r.error,r.error);
 assert.ok(r.events.some(e=>e[1]==='ai:sighting'),'nobody noticed a car inside the base');
 assert.ok(Object.values(r.shots).some(Boolean),'never under fire');
 assert.ok(r.crash<3,'hit something on the way, '+r.crash);assert.ok(r.open[1]&&!r.open[2]&&!r.open[3],'wrong gates');
 assert.ok(r.alive&&!r.wreck&&r.out,'the car or the player was lost under fire')
}finally{await close()}
