// node tools/gpu.mjs tools/test-smuggling.mjs [--sim]
// Stage the roaming state, case approach, cell demand, midnight and breaker.
// One held city, three independent trips from the original parking bay. Never
// inject guard decisions, vehicle velocity, an arrival or a reward.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

async function probe(sim){
 const g=window.__game,{city:c,input:i,player:p,world:w,vehicles:v}=g;
 const {wait,look,walk}=(await import('/src/player/tests/ghost.js')).controls(g);
 const {saveCars,restoreCars}=await import('/src/city/garage.js');
 const {along}=await import('/src/city/survey-sites.js');
 const job=c.smuggling,k=v.cars.find(t=>t.id==='east-transport'),b=k.body;
 const line=w.uptown.roads[0],post=c.posts.approaches.find(q=>q.post==='camera');
 const draw=g.render,steps=[],events=[],receipts=[],visits=[];
 const checkpoint=c.occupation.inspection.checkpoint;
 g.bus.on('city:gateCheck',e=>{if(e.car===k.id&&e.post==='camera')visits.push(e.stage)});
 g.bus.on('interact',e=>{if(e.id==='van-drop')receipts.push(crew())});
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const crew=()=>c.resistance.report('rustaveli').tools;
 const guard=()=>g.ai.enemies.find(e=>e.id==='post-camera-foot'&&e.alive);
 const ahead=()=>(post.x-b.pos.x)*post.dx+(post.z-b.pos.z)*post.dz;
 const round=n=>Math.round(n*10)/10;
 const state=()=>({game:g.state,stage:checkpoint.active?.stage,visits:visits.slice(),busy:p.handsBusy,blocked:p.blocked,hp:p.health,hidden:g.weapons.hidden,clock:c.weather.time,phase:job.phase,available:job.available,d:round(job.rear().distanceTo(p.pos)),holster:g.weapons.holstered,ground:p.grounded,mode:p.mode,prompt:p.promptText,guard:guard()?.state,alert:g.ai.alert,tools:crew(),
  ahead:round(ahead()),speed:round(b.speed),dark:k.dark,driver:v.mine===k,pos:b.pos.toArray().map(round)});
 async function shot(name){
  steps.push({name,...state()});
  if(sim)return;
  for(let j=0;j<4;j++)draw(1/30);
  await new Promise(resolve=>setTimeout(resolve,220));await window.smugglingShot(name)
 }
 function hold(t){
  i.set('interact',true);wait(t);i.clear();wait(.2)
 }
 function towards(q,pitch=-.4){
  look(q.x,q.z,pitch);wait(.25)
 }
 function foot(x,z){
  const q=b.world(new g.THREE.Vector3(x,0,z),new g.THREE.Vector3());
  walk(q.x,q.z,.2)
 }
 function demand(){
  const ledger=c.resistance.snapshot();
  // Give the crew two reports and stage its operation cooldown. Otherwise
  // a random radio jam can spend the last lead during the pickup hold.
  Object.assign(ledger.blocks.rustaveli,{intel:2,tools:0,jam:0,pressure:0,cool:180,refill:110});
  c.resistance.restore(ledger);
  // Avoid a concurrent NPC battery delivery taking the same pickup slot.
  c.roadInspections.restore({camera:80,parliament:60,park:60,hill:60,square:60})
 }
 async function load(unlit){
  if(!g.weapons.holstered){i.tap('holster');wait(.7)}
  demand();
  const q=job.rear(),pos=q.clone().addScaledVector(b.B,1.45);
  pos.y=w.groundAt(pos.x,pos.z)+.06;
  p.teleport(pos,Math.atan2(pos.x-q.x,pos.z-q.z));p.pitch=-.52;wait(.8);
  check(wait(12,()=>job.available),'No occupied checkpoint or cargo');
  if(!g.weapons.holstered){i.tap('holster');wait(.6)}
  await shot(unlit?'retry':'case');
  if(!sim&&!unlit&&!events.length){
   i.tap('map');wait(.3);check(document.getElementById('ui').classList.contains('map-open'),'No map');
   await shot('map');i.tap('map');wait(.3)
  }
  hold(1.4);
  check(job.phase==='loaded','No cargo '+JSON.stringify({wanted:c.occupation.wanted,pass:c.occupation.inspection.hasPass('camera',k.id),
   marker:c.seizures.marker,parcel:c.roadInspections.active?.parcel,demand:c.resistance.report('rustaveli')}));
  if(!unlit)await shot(events.length?'manifest-loaded':'loaded');
  foot(-1.85,3.65);foot(-1.85,-.93);
  towards(k.door);hold(.2);
  check(v.mine===k&&!v.driver.post,'No driver');
  if(unlit){
   const t=c.weather.time;
   c.grid.restore([{id:'camera',until:t+.75,ready:t+3}]);
   if(!k.dark)i.tap('torch');wait(.12)
  }
  if(!unlit&&k.dark){i.tap('torch');wait(.12)}
  check(!!k.dark===unlit,'Headlight state')
 }
 // Follow a smooth merge into the outbound lane. Stop near the centre by
 // the relay to avoid turning across oncoming trucks. Reproduce keys from steering error and current speed only.
 const ease=x=>(x=Math.max(0,Math.min(x,1)),x*x*(3-2*x));
 const path=Array.from({length:240},(_,j)=>along(line,1375+j,-9+12.5*ease(j/62)-3*ease((j-170)/45)));
 async function drive(trial){
  const unlit=trial==='blackout',show=trial==='manifest',first=visits.length;
  let stopped=false;
  let at=0,shown=false,peak=0,checked=false;
  const dist=j=>Math.hypot(b.pos.x-path[j][0],b.pos.z-path[j][1]);
  for(let tick=0;tick<2700;tick++){
   for(let j=at+1;j<Math.min(at+10,path.length);j++)if(dist(j)<dist(at))at=j;
   check(p.alive&&v.mine===k&&g.state==='playing'&&dist(at)<6,'Off route at '+at);
   const gap=ahead();
   if(gap<24&&gap>13){
    peak=Math.max(peak,b.speed);
    if(c.grid.outAt('camera')&&c.grid.darkAt(b.pos))checked=true;
    if(!shown){shown=true;await shot(trial+'-approach')}
   }
   if(show&&!stopped)i.set('order',gap<21&&gap>12);
   if(!stopped&&gap<=9.5){
    i.clear();i.set('jump',true);
    const stage=unlit?'refused':'clear';
    check(wait(18,()=>checkpoint.active?.stage===stage),'Missing '+trial+' '+stage);
    check(visits.slice(first).includes('checking')&&b.speed<.55,'Missing stopped window visit');
    await shot(trial+'-window');i.clear();stopped=true;
    if(unlit){
     check(checked&&peak<4&&job.phase==='loaded'&&!c.occupation.wanted,'Blackout did not yield a safe refusal');
     return
    }
    if(!show)return;
    check(job.phase==='loaded'&&c.occupation.snapshot().manifest==='spent','Forged sheet did not protect cargo');
    wait(.65)
   }
   if(at>=223){
    i.clear();i.set('jump',true);wait(1.6);i.clear();
    check(stopped&&visits.slice(first).includes('passed')&&job.phase==='across'&&!c.occupation.wanted,'No legal crossing');
    return
   }
   const [x,z]=path[at+Math.max(6,Math.round(b.speed*.8))];
   const delta=Math.atan2(b.pos.x-x,b.pos.z-z)-b.yaw;
   const turn=Math.atan2(Math.sin(delta),Math.cos(delta))-.14*b.w.y;
   const speed=gap<44&&gap>-25||at>207?3.15:7.5;
   i.set('left',turn>.023);i.set('right',turn<-.023);
   i.set('forward',b.fwd<speed);i.set('back',b.fwd>speed+.35);
   g.step(.015,1/30)
  }
  throw Error('Stalled at '+at)
 }
 function exit(){
  i.tap('interact');wait(.5);check(!v.mine&&p.mode==='walk','Could not exit')
 }
 try{
  wait(.5);g.render=()=>{};
  // Weapon prewarm waits for a real renderer frame before accepting 0.
  if(sim){g.renderer.render(new g.THREE.Scene(),g.camera);wait(.1)}
  if(!g.weapons.holstered)i.tap('holster');wait(.6);
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  wait(.5);if(!g.weapons.holstered)i.tap('holster');
  c.weather.restore({time:12});wait(6);
  check(g.story.roaming&&g.ai.isReal&&!p.godMode,'Real campaign required');
  const bay=saveCars([k],w.uptown.layoutVersion),life=c.life.snapshot();
  g.bus.on('city:inspection',e=>{if(e.car===k.id)events.push(e.stage)});
  await load(false);await drive('search');
  check(wait(6,()=>job.phase==='seized'),'No routine seizure');
  await shot('seized');
  check(events.includes('ordered')&&c.seizures.marker&&crew()===0,'No actual inspection or recovery marker');
  exit();
  // Restore only between trials. No scripted movement during any drive.
  function reset(time){
   restoreCars([k],bay,w.bounds,w.uptown);
   c.life.restore(life);c.occupation.inspection.restore([]);c.roadInspections.restore(null);
   c.seizures.restore(null);job.restore(null);c.weather.restore({time});wait(.5)
  }
  reset(24);await load(true);await drive('blackout');exit();
  reset(36);
  c.guestbook.restore({done:true,copied:true,seen:false,crew:{}});
  check(c.occupation.papers.available(),'No clean register sheet');
  await load(false);await drive('manifest');
  check(crew()===0,'Paid before unloading');
  await shot('across');exit();
  if(!g.weapons.holstered){i.tap('holster');wait(.7)}
  const side=Math.sign(p.pos.clone().sub(b.pos).dot(b.R));
  foot(side*1.88,-.93);foot(side*1.88,4.05);foot(0,4.05);
  towards(job.rear(),-.55);await shot('unload');hold(1.45);
  // A courier can consume the new tool on the next simulation tick.
  check(job.phase==='delivered'&&receipts.length===1&&receipts[0]===1,'Missing delivery');
  await shot('paid');hold(1.45);
  check(job.phase==='delivered'&&receipts.length===1&&receipts[0]===1,'Duplicate reward');
  return {steps,events,receipts,errors:g.errors}
 }catch(e){
  await shot('failure');return {steps,events,receipts,error:e.stack,errors:g.errors}
 }finally{i.clear();g.render=draw}
}
const sim=process.argv.includes('--sim');
const {p,app,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1'+(sim?'&sim=1':''),tag:'smuggling',args:['--ww-hidden','--mute-audio']});
try{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
 mkdirSync('shots/milestones',{recursive:true});
 await p.exposeFunction('smugglingShot',async name=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(92).toString('base64')
  });
  writeFileSync('shots/milestones/smuggling-'+name+'.jpg',Buffer.from(data,'base64'))
 });
 const result=await p.evaluate(probe,sim);
 console.log(JSON.stringify(result));
 assert.deepEqual([...errors,...result.errors],[]);
 assert.ok(!result.error,result.error)
}finally{await close()}
