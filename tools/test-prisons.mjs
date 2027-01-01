// WW_PACKAGED=1 node tools/gpu.mjs tools/test-prisons.mjs [--annex [--west]] [--site=id] [--street [--careful]] [--single] [--riot [--crowd]]
// Fresh Stairs clear. Default: stage at the key desk inside. --riot: stage at
// the bell. --street: walk from outside the west wicket (local -23,37).
// --single: unlock another cell separately. No adjustment to enemy AI.
import {open} from './lib/open.mjs';
import {carefulWalk} from './lib/careful-walk.mjs';
import {annexWalk,westExit} from './lib/annex-walk.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';

async function exercise({site,riot,street,single,crowdShot,west},carefulWalk,annex,westExit){
 const g=window.__game,{city:c,input:i,player:p}=g;
 const {wait,walk}= (await import('/src/player/tests/ghost.js')).controls(g);
 const draw=g.render,steps=[],events=[],start=g.time;
 const round=n=>+n.toFixed(2),time=()=>round(g.time-start),where=q=>q.toArray().map(round);
 const check=(ok,text)=>{if(!ok)throw Error(text)};
 const aim=(q,h=1)=>{
  const d=q.clone().sub(p.eye());d.y+=h;
  p.yaw=Math.atan2(-d.x,-d.z);p.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))
 };
 function record(stage,extra={}){
  steps.push({stage,t:time(),at:where(p.pos),hp:p.health,alert:g.ai.alert,wanted:c.occupation.wanted,
   prompt:p.promptText,current:p._.interact.current?.id,...extra})
 }
 async function shot(stage){
  for(let j=0;j<4;j++)draw(1/30);
  await new Promise(r=>setTimeout(r,190));await window.prisonShot(stage)
 }
 async function use(name,pos,id){
  aim(pos);wait(.17);record(name);
  const current=p._.interact.current;
  check(current&&current.id===id,'Wrong prompt for '+name);
  await shot(name);
  const old=p.lastInteract;
  i.set('interact',true);wait((current.hold||0)+.4,()=>p.lastInteract!==old);i.clear();wait(.14);
  check(p.lastInteract!==old&&p.lastInteract.id===id,'Failed E for '+name)
 }
 try{
  for(let j=0;j<5;j++)g.step(1/30);
  g.render=()=>{};
  for(const stage of ['roof','scout','power','radios','out'])g.story.advance(stage);
  wait(.7);g.story.hush();if(!g.weapons.holstered)i.tap('holster');wait(1);
  check(g.story.roaming&&g.ai.isReal&&p.alive&&!p.godMode&&g.weapons.holstered,'Invalid roaming start');
  for(const key of ['interact','ai:sighting','alarm:triggered','enemy:killed','city:prisonEscape','city:prisonAlarm','city:trespass','player:damaged','city:fortAlarm'])
   g.bus.on(key,e=>events.push([time(),key,e.id||e.enemyId||e.enemy?.id||e.site,key==='city:trespass'?e.stage:e.index]));
  const prisons=c.prisons,sites=prisons.sites;
  check(sites.length===6&&new Set(sites.map(s=>s.district)).size===6,'Incomplete city roster');
  for(const s of sites)check(s.people.prisoners.length===12&&s.men.length>=7,'Bad roster '+s.id);
  const s=site?sites.find(s=>s.id===site||s.district===site):sites.find(s=>s.district==='stairs');
  check(s,'Unknown district');
  const {at,people}=s,id=s.id,target=people.prisoners[0],snapshot=()=>prisons.snapshot().sites[id];
  const guards=()=>g.ai.enemies.filter(e=>e.prisonGuard===id&&e.alive);
  const local=q=>s.local(q.x,q.z).map(round);
  function stage(q,look){
   const pos=q.clone();pos.y=g.world.groundAt(pos.x,pos.z)+.06;
   p.teleport(pos,Math.atan2(pos.x-look.x,pos.z-look.z));p.pitch=0
  }
  const careful=carefulWalk?.(g,{wait,aim,check,local,at,note:record});
  if(!riot)c.weather.advance((1-c.weather.hour+24)%24);
  stage(at(0,76),at(0,84));
  check(wait(3,()=>guards().length===s.men.length),'Missing active guards '+guards().length+'/'+s.men.length);
  const guard=role=>guards().find(e=>e.id==='prison-'+id+'-'+role);
  record('roster',{id,hour:c.weather.hour,guards:guards().map(e=>[e.id,e.type]),prisoners:people.prisoners.length});
  const action=key=>use(key,s[key],id+'-'+key);
  stage(at(-23,37),at(-23,30));
  check(wait(1.2,()=>s.near),'No calm admission');
  const rescues=p._.move.rescues.length;
  if(riot){
   stage(at(8,crowdShot?8.8:11.3),s.bell);wait(.22);await action('bell');
   const crowd=people.prisoners.slice(1),starts=crowd.map(q=>q.home);
   check(snapshot().riot&&crowd.every(q=>q.state==='running')&&target.state==='locked','Wrong riot release');
   if(crowdShot){
    const run=(x,z)=>{
     const q=at(x,z);aim(q);wait(.08);
     i.set('sprint',true);i.set('forward',true);
     const ok=wait(3,()=>{aim(q);return p.pos.distanceTo(q)<.7||!p.alive});
     i.clear();check(ok&&p.alive,'Interrupted sprint')
    };
    run(3,4);run(2,-.3);run(-5.7,-.3);wait(.4);
    i.tap('crouch');wait(.2);
    const outside=()=>crowd.filter(q=>s.local(q.pos.x,q.pos.z)[1]>-3.1);
    for(const n of [1,3,5]){
     wait(9,()=>!p.alive||outside().length>=n);
     check(p.alive,'Fell during breakout');
     aim(at(0,n===1?-3:n===3?0:3));wait(.1);
     record('rush'+n,{count:outside().length});await shot('rush'+n);
     check(outside().length>=n,'No visible runners')
    }
    return {steps,events,errors:g.errors}
   }
   check(wait(5,()=>crowd.filter((q,i)=>q.pos.distanceTo(starts[i])>2).length>=3),'Riot crowd static');
   aim(at(0,-3));wait(.2);record('riot',{running:crowd.filter(q=>q.state==='running').length});
   await shot('riot');return {steps,events,errors:g.errors}
  }
  if(!street)stage(at(-9,22.25),s.keys);
  i.tap('crouch');wait(.4);
  record('start',{street,local:local(p.pos)});
  if(street&&!annex){
   aim(at(-23,28));wait(.1);await shot('wicket');
   go(-23,26);
   if(id==='stairs'){
    // From the wicket the whole service lane is visible. Tag the post
    // with binoculars so its marker remains visible behind the screen.
    const e=guard('service');
    aim(at(-22,12),1.4);i.tap('binoculars');
    const seen=wait(2,()=>{if(g.physics.lineOfSight(p.eye(),e.eye))aim(e.pos,1.3);return e.tagged});
    check(seen,'Service tag failed');
    record('tag',{guard:local(e.pos)});await shot('tag');
    i.tap('binoculars');wait(.24)
   }
   go(-22.2,23.8);go(-15,22.4);go(-9,22.25)
  }
  check(p.crouched&&guards().length===s.men.length,'No live infiltration');
  if(!annex)await action('keys');
  // Only --street --careful uses predicted lines of sight. Keep the fixed route by default.
  function go(x,z,r=.32){
   if(careful)return careful.go(x,z,r);
   const q=at(x,z);walk(q.x,q.z,r);
   check(p.alive&&p.mode==='walk','Stopped on the way to '+[x,z])
  }
  function returning(role,x,z){
   const e=guard(role),q=at(x,z);
   return e.pos.distanceTo(q)<8&&e.speed>.45&&e.goal.distanceTo(q)>(careful?10:15)
  }
  // where his own round turns nearest to this place: the rounds differ from prison to prison (occupation-variants.js)
  function turn(role,x,z){
   const e=guard(role),route=e.route??s.men.find(m=>m.id===e.id)?.patrol??[];
   const q=route.map(v=>local(v)).sort((a,b)=>Math.hypot(a[0]-x,a[1]-z)-Math.hypot(b[0]-x,b[1]-z))[0];
   return q||[x,z]
  }
  async function bolt(role,opening){
   const e=guard(role),W=g.weapons;
   i.tap('slot4');wait(1);
   for(let k=0;k<5;k++){draw(1/30);wait(1/30)}
   check(!W.holstered&&W.current.id==='crossbow','No crossbow');
   i.set('aim',true);
   if(opening)check(wait(80,()=>g.physics.lineOfSight(p.eye(),e.eye)&&opening(local(e.pos))),'Patrol never crossed the doorway');
   for(let j=0;j<2&&e.alive;j++){
    check(g.physics.lineOfSight(p.eye(),e.eye),role+' out of sight');
    const range=p.eye().distanceTo(e.eye);
    // Khevsur flies flat for the first 25 metres.
    const high=3.5*(Math.max(0,range-25)/62)**2;
    const prev=e.eye.clone();
    wait(.65,()=>{
     const lead=e.eye.clone().sub(prev).multiplyScalar(30*range/62).clampLength(0,.65);
     prev.copy(e.eye);aim(e.eye.clone().add(lead),high-.035)
    });
    record(role,{range:round(range),guard:local(e.pos),mag:W.current.mag});
    if(!j)await shot(role);
    i.set('fire',true);wait(.1);i.set('fire',false);wait(.55);
    if(e.alive){i.tap('reload');wait(3,()=>W.current.mag&&!W.reloading);wait(.3)}
   }
   i.clear();check(!e.alive,role+' still active');
   if(!W.current.mag){i.tap('reload');wait(3,()=>W.current.mag&&!W.reloading)}
   i.tap('holster');wait(.5)
  }
  function takeDown(role,s=45,hurry=false){
   const e=guard(role);aim(e.pos);wait(.12);i.set('forward',true);
   // Upright steps carry 6 m: catch up on foot, and creep the last stretch
   if(hurry&&e.pos.distanceTo(p.pos)>8.5){i.tap('crouch');wait(8,()=>{aim(e.pos);return e.pos.distanceTo(p.pos)<7.6||!p.alive});i.tap('crouch')}
   const ready=wait(s,()=>{aim(e.pos);return p._.combat.target===e&&e.pos.distanceTo(p.pos)<1.56});
   i.clear();check(ready,'Missed '+role+' guard at '+local(e.pos));
   i.tap('melee');wait(2);check(!e.alive,'Failed takedown '+role);
   record(role,{guard:local(e.pos),overlooked:careful?.overlooked(e.pos)})
  }
  const deep=annex&&['liberty','vera','mast'].includes(id);
  if(annex){
   await annex({g,s,kind:'prison',go,wait,check,log:record,aim,shot,action});
   if(id==='baths')check(s.state.ventGate,'Wrong workshop vent');
   if(id==='liberty'){
    // The registry officer doubles back in time to catch the escort in
    // the alley. Hold the second workshop door, away from the cell wing.
    go(-24.7,-6);go(-27,-6,.14);aim(at(-22,-6),1.5);
    await bolt('service',([x,z])=>x>-23.5&&Math.abs(z+6)<1.45);
    go(-24.7,-6);go(-24.7,-12,.12)
   }else if(!['stairs','rustaveli'].includes(id)){
    // Watch the narrow strip framed by the workshop door. If a patrol
    // passes, cross behind its return toward the staff gate.
    const e=guard('service');
    if(deep)go(-27.3,-12,.12);
    aim(at(-22,-12),1.3);
    let last=null,seen=false;
    const window=wait(deep?65:9,()=>{
     if(!g.physics.lineOfSight(p.eye(),e.eye)){last=null;return false}
     const [x,z]=local(e.pos);
     if(Math.abs(z+12)>2.1||x<=-23){last=null;return false}
     seen=true;
     const prev=last;last=z;return prev!==null&&z>prev&&z>-11.8
    });
    record('workshop-watch',{seen,window})
   }
   go(-22,-12);go(-17.1,-12)
  }else{
   check(snapshot().keys,'Keys missing');
   go(-15,22.4);
   if(street&&id==='stairs'){
    // Watch the crossing from the key side of the screen. The rifleman
    // now comes right up to the gap at the fuse. Let him cross back east.
    // Sense direction only from consecutive visible positions or the tag.
    function watch(role,x,z,turn,seconds){
     aim(at(x,z),1.4);
     let last=null;
     const e=guard(role);
     const seen=wait(seconds,()=>{
      const eye=p.eye(),dir=e.eye.clone().sub(eye).normalize();
      if(-dir.x*Math.sin(p.yaw)-dir.z*Math.cos(p.yaw)<.85||!e.tagged&&!g.physics.lineOfSight(eye,e.eye)){
       last=null;return false
      }
      const prev=last;last=local(e.pos);
      return prev&&turn(last,prev)
     });
     record('watch-'+role,{last});
     check(seen,'Missed turn for '+role)
    }
    watch('yard',-15,6,([x],[prev])=>x< -11&&x>prev,100);
    await bolt('yard');
    go(-17,22.6);
    watch('service',-22,21,([,z],[,prev])=>z>18&&z<prev,56)
   }else check(wait(150,()=>returning('service',...turn('service',-22,19))),'No guard turn');
   const beat=careful&&turn('service',-22,19);
   if(careful&&beat[1]<10){
    // His round turns far from the wicket. Caught only at its other end, he falls 8 m from the back yard's round, and a body in the
    // dark is found from 9 m. So wait beside the long screen near the turn and take him in the first metres of his way back.
    const e=guard('service'),spots=careful.ambush(e,at(...beat),[-18.8,-12,11,21]),spot=spots[0];
    check(spot,'No hiding place at the turn');record('ambush',{spot:[spot.x,spot.z],seen:spot.seen});
    const away=()=>Math.abs(Math.atan2(Math.sin(Math.atan2(e.pos.x-p.pos.x,e.pos.z-p.pos.z)-e.yaw),Math.cos(Math.atan2(e.pos.x-p.pos.x,e.pos.z-p.pos.z)-e.yaw)))>2;
    let ready=false;
    for(let n=0;n<5&&!ready;n++){
     go(spot.x,spot.z);
     check(careful.stay(spot.x,spot.z,()=>e.speed>.6&&away()&&local(e.pos)[1]>beat[1]-3&&e.goal.distanceTo(at(...beat))>10,200),'No guard turn');
     record('turn',{guard:local(e.pos)});
     ready=careful.go(-18.4,8.7,.4,{patience:1.5,strict:true})&&careful.go(-21.4,7.4,.6,{patience:1.5,strict:true})&&away()&&local(e.pos)[1]>-3
    }
    check(ready,'Never free to follow him')
   }else go(-21,23.8);
   takeDown('service',45,careful&&beat[1]<10);
   go(-22,4);go(-20.15,4);await action('fuse');check(snapshot().fuse,'Live alarm box');
   go(-22,4);
   if(street&&id==='stairs'){
    // The factory screens sit across the east lane. The rear lookout can
    // track the west escape, so clear his firing slit before going indoors.
    go(-22,-4);
    if(g.physics.lineOfSight(p.eye(),guard('rear').eye))await bolt('rear')
   }
   go(-22,-10);go(-17.1,-10);
  }
  if(annex&&id==='rustaveli'){
   // The amber switch summons two responders into the yard. Look down
   // the empty hall and move now, before they return to the cell block.
   aim(at(-10,-12),1.3);wait(.2);record('stagehouse');await shot('stagehouse')
  }else if(annex||street&&id==='stairs'){
   // Peek through the side door. Leave as the heavy starts his short
   // eastbound leg, rather than entering halfway through his round.
   go(-18,-11.5,.08);
   const e=guard('hall');
   aim(at(-12,-11.5),1.25);i.tap('binoculars');
   check(wait(1,()=>{
    if(g.physics.lineOfSight(p.eye(),e.eye))aim(e.pos,1.25);
    if(p.binoculars&&p.tagTarget===e)i.tap('fire');
    return e.tagged
   }),'Hall tag failed');
   i.tap('binoculars');wait(.08);
   if(deep)go(-16.75,-8.65,.16);
   else go(-17.1,-10);
   aim(at(-13,-12),1.4);
   let last=null;
   check(wait(70,()=>{
    if(!e.tagged&&!g.physics.lineOfSight(p.eye(),e.eye)){last=null;return false}
    const prev=last;last=local(e.pos);
    return prev&&last[0]<(id==='rustaveli'?-4:-11)&&last[0]>prev[0]
   }),'No visible hall opening');
   record('watch-hall',{last})
  }else{
   const cue=()=>returning('hall',...turn('hall',-13,-12));
   check(careful?careful.stay(-17.1,-10,cue,240):wait(150,cue),'No hall opening')
  }
  go(-17,-12);go(-13,-12);
  if(single){
   go(-13,-9.85);await use('individual',s.locks[6],id+'-lock-6');
   check(people.prisoners.every(q=>q.state===(q.index===6?'running':'locked')),'Wrong cell released');
  }
  go(-13,-14.3);await action('lock');
  check(people.escort===target&&target.state==='following','Escort missing');
  check(wait(3,()=>target.pos.distanceTo(p.pos)<1.8),'Blocked at the bars');
  await use('hold',target.pos,'escort-'+id);check(target.held,'Escort will not wait');
  await use('follow',target.pos,'escort-'+id);check(!target.held,'Escort still waiting');
  go(-13,-12);go(-22,-12);go(-22,-6);
  check(wait(4,()=>target.pos.distanceTo(p.pos)<3)&&target.pos.distanceTo(target.home)>9,'Escort stuck in wing');
  aim(target.pos);wait(.2);record('escort',{target:local(target.pos)});await shot('escort');
  if(annex&&(id!=='stairs'||west)){
   if(!g.weapons.holstered){i.tap('holster');wait(.32)}
   check(g.weapons.holstered,'Drawn weapon in service lane');
   westExit(go);
   if(id==='baths')check(!s.state.ventGate,'Amber vent did not open')
  }else{
   if(annex){
    aim(at(-22,15),1.35);
    check(wait(4,()=>g.physics.lineOfSight(p.eye(),guard('service').eye)),'No service sight line');
    await bolt('service')
   }
   go(-22,4);go(-22,14);go(-22,23);go(-23,26);go(-23,30)
  }
  check(wait(6,()=>snapshot().done&&target.state==='escaped'),'Extraction failed at '+local(target.pos));
  // The surviving wicket guard's home is within 10m of the gate.
  // Step clear of his restore position before requesting a checkpoint.
  if(west){
   check(!events.some(e=>e[1]==='enemy:killed'),'Unexpected casualty');
   go(-23,35);wait(.4)
  }
  if(annex&&id==='rustaveli'&&g.ai.alert!=='calm'){
   go(-23,35);wait(35,()=>g.ai.alert==='calm')
  }
  check(p._.move.rescues.length===rescues,'Physics recovery on prison route');
  record('exit',{target:local(target.pos),rescues:p._.move.rescues.length-rescues});await shot('exit');
  if(street)check(!events.some(([,key])=>key==='ai:sighting'||key==='city:trespass'),'Noticed on the way');
  if(!annex)check(!snapshot().clean,'Fatal service takedown rewarded as clean');
  if(single)check(people.prisoners[6].state==='escaped','Individual did not escape');
  check(!snapshot().alarm&&!snapshot().forced&&guards().length>0,'Alarm or forced lock');
  check(events.filter(([,key,sid,index])=>key==='city:prisonEscape'&&sid===id&&!index).length===1,'Wrong escape count');
  check(c.save()||wait(8,()=>c.save()),'Campaign did not allow save');
  return {steps,events,errors:g.errors,id,position:p.pos.toArray()}
 }catch(e){
  record('failure',{near:g.ai.enemies.filter(e=>e.alive&&e.pos.distanceTo(p.pos)<45)
   .map(e=>[e.id,e.state,round(e.awareness),round(e.pos.distanceTo(p.pos))])});
  await shot('failure');return {steps,events,error:e.stack,errors:g.errors}
 }finally{i.clear();g.render=draw}
}

const site=process.argv.find(a=>a.startsWith('--site='))?.slice(7),riot=process.argv.includes('--riot');
const crowdShot=process.argv.includes('--crowd');
const annex=process.argv.includes('--annex'),street=annex||process.argv.includes('--street'),single=process.argv.includes('--single');
assert.ok(!riot||!street&&!single,'Riot starts separately at the bell');
const planned=process.argv.includes('--careful'),west=process.argv.includes('--west');
assert.ok(!west||annex&&site==='stairs','--west is the alternate --annex --site=stairs escort');
assert.ok(!annex||!planned&&!single,'Annex starts separately');
assert.ok(!planned||street,'--careful requires --street');
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'prisons',args:['--ww-hidden','--mute-audio']});
const ready=()=>p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:230000});
try{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));await ready();
 assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
 const dir=process.env.WW_PROOF_DIR||'shots/prisons';
 mkdirSync(dir,{recursive:true});
 await p.exposeFunction('prisonShot',async name=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(92).toString('base64')
  });
  writeFileSync(dir+'/'+(riot?'riot-':street?'street-':'escape-')+name+'.jpg',Buffer.from(data,'base64'))
 });
 const result=annex?await p.evaluate(`(${exercise})(${JSON.stringify({site,riot,street,single,crowdShot,west})},null,${annexWalk},${westExit})`):planned?await p.evaluate(`(${exercise})(${JSON.stringify({site,riot,street,single,crowdShot})},${carefulWalk})`):
  await p.evaluate(exercise,{site,riot,street,single,crowdShot});
 console.log(JSON.stringify(result));assert.deepEqual([...errors,...result.errors],[]);assert.ok(!result.error,result.error);
 if(!riot){
  await p.reload();await ready();
  const loaded=await p.evaluate(({id,position})=>{
   const g=window.__game;g.step(1,1/30);
   const prisons=g.city.prisons,site=prisons.sites.find(s=>s.id===id),receipt=prisons.snapshot().sites[id];
   return {errors:g.errors,playing:g.state==='playing'&&g.story.roaming,grounded:g.player.grounded,
    distance:g.player.pos.distanceTo(new g.THREE.Vector3(...position)),done:receipt?.done,escort:!!site.people.escort,
    state:site.people.prisoners[0].state,released:site.people.prisoners.filter(q=>q.state==='escaped').length,other:prisons.sites.filter(s=>s.id!==id&&prisons.snapshot().sites[s.id]?.done).length}
  },{id:result.id,position:result.position});
  console.log('Reload',JSON.stringify(loaded));assert.deepEqual([...errors,...loaded.errors],[]);
  assert.equal(loaded.released,single?2:1);
  assert.ok(loaded.playing&&loaded.grounded&&loaded.distance<3&&loaded.done&&!loaded.escort&&loaded.state==='escaped'&&!loaded.other)
 }
}finally{await close()}
