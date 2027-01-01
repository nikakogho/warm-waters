// node tools/gpu.mjs tools/test-checkpoint-drive.mjs day [--reverse] [--gate=theatre] [--before]
// Other modes: curfew, wrong, learn, rush, raised, repeat. Use --compact
// --gate=square for the original city and --sim for mechanics without captures.
// learn stages a hurt, low-nerve rifleman in combat. raised moves a civilian
// taxi onto its road near the gate. repeat reverses after a legitimate pass.
// Stage free roam and the car on the approach. After entry, use the actual driver,
// suspension, AI and game controls. Leave all traffic, collision and damage enabled.
import {open} from './lib/open.mjs';
import {packageDir} from './lib/package-location.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const argv=process.argv.slice(2),has=n=>argv.includes('--'+n);
const mode=argv.find(t=>!t.startsWith('--'))||'day',sign=has('reverse')?-1:1;
const gate=argv.find(t=>t.startsWith('--gate='))?.slice(7)||(has('compact')?'square':'theatre');
assert.match(gate,/^[a-z]+$/);assert.ok(['day','curfew','rush','raised','wrong','learn','repeat'].includes(mode));
const before=has('before'),sim=has('sim'),compact=has('compact');
if(compact)assert.equal(gate,'square','Compact probe uses the square');
const revision=process.env.WW_PACKAGED==='1'?fs.readFileSync(path.join(packageDir,'version.txt'),'utf8').trim().split(' ')[0]:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const dir='shots/checkpoint-drive/'+[revision.slice(0,8),compact?'compact':'full',gate,mode,sign>0?'forward':'reverse',sim?'sim':'native'].join('-');
fs.mkdirSync(dir,{recursive:true});
let close;
const errors=[];
try{
 if(before){assert.equal(revision,'06474474');assert.equal(mode,'day')}
 const run=await open({page:'?city=1&survey='+(compact?0:1)+'&mission=stairs&auto=1&hold=1&diff=rebel'+(sim?'&sim=1':''),tag:'gate-driver',args:['--ww-hidden','--mute-audio','--force-device-scale-factor=1']});
 close=run.close;
 const {p,app}=run;
 p.on('pageerror',e=>errors.push(e.message));
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:220000});
 await p.exposeFunction('gateDigit',n=>p.keyboard.press('Digit'+n));
 await p.exposeFunction('gateCapture',async name=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   const frame=()=>wc.capturePage(undefined,{stayHidden:true,stayAwake:true});
   await frame();return (await frame()).toJPEG(92).toString('base64')
  });
  fs.writeFileSync(dir+'/'+name+'.jpg',Buffer.from(data,'base64'))
 });
 const result=await p.evaluate(drive,{mode,gate,sign,sim,before,compact});
 result.revision=revision;result.errors.push(...errors);
 fs.writeFileSync(dir+'/run.json',JSON.stringify(result,null,2));
 const {trace,ui,...summary}=result;
 console.log(dir,JSON.stringify(summary));
 assert.deepEqual(result.errors,[]);assert.deepEqual(result.failures,[]);
}finally{
 await close?.();
}

async function drive({mode,gate,sign,sim,before,compact}){
 const g=window.__game,{city:c,ai,input:i,vehicles:v,player:p,world:w}=g;
 const traffic=c.life.traffic,A=c.army,O=c.occupation,V=(...a)=>new g.THREE.Vector3(...a);
 const k=g.render,dt=1/60,round=x=>Number.isFinite(x)?+x.toFixed(2):null;
 const step=t=>g.step(t-.00001,dt);
 const r={mode,gate,sign,events:[],trace:[],failures:[],errors:g.errors};
 const check=(ok,why)=>{if(!ok)r.failures.push(why)};
 const rush=['raised','rush'].includes(mode),military=['learn','wrong'].includes(mode);
 let seed=73;
 const random=Math.random;
 try{
  Math.random=()=>(seed=seed*16807%2147483647)/2147483647;
  step(.5);
  if(sim){g.renderer.render(new g.THREE.Scene(),g.camera);step(.12)}
  g.render=()=>g.scene.updateMatrixWorld();
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  if(!g.weapons.holstered)i.tap('holster');
  c.weather.advance(((mode==='curfew'?0.6:13.2)-c.weather.hour+24)%24);step(1.2);
  const q=compact?{id:'square',x:-321,z:-286,dx:1,dz:0,at:(m,o)=>({x:-321+m,z:-286+o})}:A.gates.find(a=>a.id===gate);
  const arm=compact?{}:q.arms.find(a=>a.e===sign);
  if(compact!==!w.uptown.survey)throw Error('Layout mismatch');
  const at=(m,o=3.5,h=.07)=>{const a=q.at(m*sign,o*sign);return V(a.x,w.groundAt(a.x,a.z)+h,a.z)};
  const along=a=>sign*((a.x-q.x)*q.dx+(a.z-q.z)*q.dz);
  const across=a=>sign*((a.z-q.z)*q.dx-(a.x-q.x)*q.dz);
  const yaw=Math.atan2(-q.dx*sign,-q.dz*sign);
  const guards=()=>compact?ai.enemies.filter(e=>e.alive&&e.id.startsWith('post-square')):q.guards.map(m=>A.placed.get(m.id)).filter(e=>e?.alive);
  const ui=()=>{
   const visible=s=>{const e=document.querySelector(s);return !!e?.offsetWidth&&getComputedStyle(e).visibility!=='hidden'};
   return {visible:visible('#checkpoint-ui'),guide:visible('[data-city-compass]'),locked:!!document.pointerLockElement,
    capture:i.locked,cursor:i.canvas.style.cursor,text:visible('#checkpoint-ui')?document.querySelector('#checkpoint-ui').innerText:''}
  };
  const shot=async name=>{
   if(sim)return;
   for(let n=0;n<5;n++)k(dt);
   await new Promise(done=>setTimeout(done,180));(r.ui??={})[name]=ui();
   if(r.ui[name].visible)check(!r.ui[name].guide,'Overlapping compass at '+name);
   await window.gateCapture(name);
  };
  if(mode==='learn'){
   // Stage an isolated, wounded, low-nerve soldier under pressure. Normal
   // AI consideration must yield him and the player must bind him with E.
   const A=ai.debug,origin=p.pos.clone(),target=origin.clone();target.z-=1.45;
   const e=A.make({id:'checkpoint-wounded',type:'rifleman',yaw:Math.PI},target,true);
   const ev=[];
   for(const name of ['enemy:surrender','enemy:tied'])g.bus.on(name,event=>{
    if(event.enemy===e)ev.push({name,at:round(g.time)})
   });
   e.nerve=0;e.health=e.maxHealth*.3;e.mag=0;e.fled=true;
   e.lastSeen=e.mem.t=A.t;e.mem.pos.copy(origin);e.mem.known=true;
   e.state='combat';e.sees=1;e.stagger=1.5;e.pt=.001;
   p.yaw=0;p.pitch=-.36;
   for(let j=0;j<40&&!e.yielded;j++)step(.05);
   step(.25);
   r.surrender={prior:c.dailyAnswer.read(),yielded:e.yielded,prompt:p.promptText,ev};
   await shot('surrender');
   i.set('interact',true);step(1.9);i.clear();step(.25);
   r.surrender.after=c.dailyAnswer.read();r.surrender.tied=e.tied;
   check(e.tied&&ev.length===2&&!r.surrender.prior.known&&r.surrender.after.known,'No learned answer through surrender');
   if(!e.tied)return r;
   i.set('releasePrisoner',true);step(1.2);i.clear();step(.45);
  }
  if(!compact){
   p.teleport(at(-188,12),yaw);step(2.4);
   if(mode==='learn'){
    // An actual surrender can attract witnesses. Wait out the search at the
    // streaming boundary, where the post may still be staffed out of sight.
    const start=g.time;
    while(g.time-start<45&&(O.wanted||ai.alert!=='calm'||!guards().length))step(.3);
    r.surrender.wait=round(g.time-start);
    step(.5)
   }
  }
  const from=compact?-22:rush?-56:-29,lane=mode==='raised'?1.7:3.5;
  p.teleport(at(from,10.4),yaw);step(.5);
  r.start={hour:round(c.weather.hour),guards:guards().map(e=>e.id),alert:ai.alert,roaming:g.story.roaming,god:!!p.godMode,free:q.free,wanted:O.wanted,real:ai.isReal,hp:p.health};
  check(!q.free&&guards().length>0,'Unstaffed checkpoint');
  check(ai.isReal&&g.story.roaming&&!p.godMode&&ai.alert==='calm'&&!O.wanted,'Unsafe setup');
  const measure=new Map(guards().map(e=>[e.id,e.pos.clone()]));
  const car=v.adopt({id:military?'patrol-ride-shuttle':'qa-checkpoint-saloon',paint:military?'shuttle':'sedan',label:'Checkpoint probe',taken:true,pos:at(from,lane,.12),yaw});
  if(!car||!v.driver.enter(car))throw Error('Driver could not enter');
  const b=car.body,started=g.time,time=()=>round(g.time-started);
  const events=['city:checkpointReport','city:gateCheck','city:inspection','city:papersCheck','city:heat','ai:sighting','vehicle:exit','vehicle:enter','enemy:questioned'];
  for(const name of events)g.bus.on(name,e=>{
   if(r.events.length<100)r.events.push({t:time(),name,post:e?.post||e?.gate,stage:e?.stage,raised:e?.raised,broken:e?.broken,reason:e?.reason,plate:e?.plate,observer:e?.observer||e?.witness||e?.id||e?.enemyId,car:e?.car?.id??e?.car,side:e?.side,level:e?.level,m:round(along(b.pos)),open:round(arm.open)})
  });
  const saw=stage=>r.events.some(e=>e.name==='city:gateCheck'&&e.stage===stage);
  const responder=()=>traffic.find(t=>t.chasing);
  r.threat=[];r.disruption=[];
  g.bus.on('shot',e=>{
   if(e.by==='enemy'&&!r.firstEnemyShot)r.firstEnemyShot={id:e.enemy?.id,t:time(),weapon:e.weapon}
  });
  const civilianImpact=()=>{
   for(const a of traffic){
    if(a.away||a.captured||a.army||a.i<2||!a.held||r.disruption.some(x=>x.id===a.id))continue;
    r.disruption.push({id:a.id,t:time(),speed:round(a.speed),range:round(a.mesh.position.distanceTo(b.pos))});
   }
  };
  g.bus.on('shot',e=>{
   const a=responder();
   if(a&&e.by==='enemy'&&e.enemy?.id===a.id&&r.threat.length<10)
    r.threat.push({id:a.id,t:time(),d:round(a.mesh.position.distanceTo(b.pos)),weapon:e.weapon,speed:round(b.speed)});
  });
  const chase=()=>{
   const a=responder();
   return a&&{id:a.id,s:round(a.s),speed:round(a.speed),at:a.mesh.position.toArray().map(round),d:round(a.mesh.position.distanceTo(b.pos)),visible:a.mesh.visible,away:a.away,driverOut:a.driverOut}
  };
  const checkpoint=A?.checkpoint||O.inspection?.checkpoint;
  const pose=()=>({t:time(),m:round(along(b.pos)),lane:round(across(b.pos)),v:round(b.speed),arm:round(arm.open),broken:round(arm.broken),hp:round(car.health),alert:ai.alert,wanted:O.wanted,heat:O.heat,tracked:O.trackedPlate,chase:chase(),
   stage:checkpoint?.active?.stage,who:checkpoint?.active?.e?.id,guards:guards().map(e=>[e.id,e.state,round(e.pos.distanceTo(b.pos)),round(e.pos.distanceTo(measure.get(e.id)||e.pos))]),
   traffic:traffic.filter(t=>!t.away&&!t.captured&&t.mesh.position.distanceTo(b.pos)<38).map(t=>[t.id,round(along(t.mesh.position)),round(across(t.mesh.position)),round(t.speed)])});
  const steering=(speed,reverse=false)=>{
   const m=along(b.pos),a=at(m+9,lane),f=b.world(V(0,0,-1),V()).sub(b.pos);
   const angle=Math.atan2(f.x*(a.z-b.pos.z)-f.z*(a.x-b.pos.x),f.x*(a.x-b.pos.x)+f.z*(a.z-b.pos.z));
   i.set('left',!reverse&&angle<-.03);i.set('right',!reverse&&angle>.03);
   i.set('jump',false);i.set('forward',!reverse&&Math.abs(b.speed)<speed);i.set('back',reverse&&Math.abs(b.speed)<speed)
  };
  const brake=()=>{for(const a of ['left','right','forward','back'])i.set(a,false);i.set('jump',true)};
  brake();step(1);
  let stopped=false,ready=false,reverse=false,stoppedAt,releaseAt,answer=false,min=Infinity,moved=0,top=0,triggered=false;
  const photos=new Set();
  const snap=async name=>{if(!photos.has(name)){photos.add(name);await shot(name)}};
  const lookAt=async(name,pos)=>{
   if(sim||photos.has(name))return;
   const saved=[p.yaw,p.pitch];
   const aim=pos.clone().sub(p.eye());p.yaw=Math.atan2(-aim.x,-aim.z);p.pitch=Math.atan2(aim.y+1.45,Math.hypot(aim.x,aim.z));
   step(.05);await snap(name);[p.yaw,p.pitch]=saved;step(.05)
  };
  for(let tick=0;tick<32*20&&v.mine===car&&p.alive;tick++){
   const m=along(b.pos),speed=Math.abs(b.speed),a=checkpoint?.active;
   top=Math.max(top,speed);
   if(tick%5===0){r.trace.push(pose());civilianImpact()}
   if(responder()&&!r.firstPursuer)r.firstPursuer=chase();
   if(mode==='raised'&&!r.taxi&&m> -15){
    // Send an actual civilian taxi along this lane in front of the driver.
    // Only its starting arc and speed are staged, never arm or guard state.
    const taxi=traffic[3],road=taxi.road;
    let best=Infinity,arc;
    for(const [n,x] of road.pts.entries()){
     const d=x.distanceToSquared(at(-2,5.4));
     if(d<best){best=d;arc=n*road.step}
    }
    r.taxi={name:taxi.id,arc,offset:round(Math.sqrt(best)),m:round(m)};
    taxi.s=arc;taxi.speed=5;taxi.stop=0;
   }
   if(m<0&&m>-2.3&&r.cross==null)r.cross=pose();
   if(a?.e){
    min=Math.min(min,a.e.pos.distanceTo(b.pos));
    if(measure.has(a.e.id))moved=Math.max(moved,a.e.pos.distanceTo(measure.get(a.e.id)));
   }
   if(!rush&&!stopped&&m>=-9.1){brake();stopped=true}
   if(stopped&&!ready&&!reverse&&speed<.52&&stoppedAt==null){
    stoppedAt=time();r.stop=pose();await snap('stop')
   }
   if(stoppedAt!=null&&!ready&&!reverse){
    const waiting=time()-stoppedAt;
    if(a?.e&&a.e.pos.distanceTo(b.pos)<3)await lookAt('window',a.e.pos);
    if(a?.stage==='checking')await snap('checking');
    if(military&&a?.stage==='challenge'&&!answer){
     const options=[...document.querySelectorAll('#checkpoint-ui button span')].map(b=>b.textContent);
     if(options.length===4){
      await snap('question');
      const learned=c.dailyAnswer.read(),slot=mode==='wrong'?1:options.indexOf(learned.answer)+1;
      if(slot<1)throw Error('Missing answer in '+options);
      await window.gateDigit(slot);
      r.answer={learned,slot,options,blocked:!i.edge.has('slot'+slot)&&!i.held.has('slot'+slot),edge:i.pressed('checkpoint'+slot),locked:i.locked,mouse:!!document.pointerLockElement};
      check(r.answer.blocked&&r.answer.edge,'Answer key leaked into slot');
      answer=true;
     }
    }
    if(mode==='wrong'&&answer&&saw('rushed')){await snap('wrong');break}
    if(mode==='curfew'&&(saw('refused')||waiting>15)){reverse=true;await snap('turn-back')}
    else if((mode==='day'||mode==='learn'||mode==='repeat')&&(saw('clear')||before&&waiting>6)){
     ready=true;releaseAt=time();await snap('clear')
    }
    if(waiting>19&&!ready&&!reverse)break
   }
   if(reverse){steering(5,true);if(m< -46)break}
   else if(!stopped||ready&&time()-releaseAt>.85)steering(rush?23:ready?6:4.5);
   else brake();
   if(m>12&&!triggered){triggered=true;r.passed=pose();await snap('through')}
   if(m>18&&!rush)break;
   if(rush&&m>47)break;
   step(.05)
  }
  if(mode==='repeat'){
   r.firstEnd=pose();brake();step(1.5);
   for(let n=0;n<180&&p.alive&&along(b.pos)>-5;n++){steering(7,true);step(.05);if(n%5===0)r.trace.push(pose())}
   brake();step(.2);
   check(r.events.filter(e=>e.stage==='passed').length===1&&saw('rushed')&&O.wanted,'Second passage accepted');
  }
  if(!before&&(rush||mode==='wrong')){
   brake();const start=g.time;
   for(let n=0;n<330&&p.alive&&v.mine===car;n++){
    step(.1);const a=chase();
    if(n%2===0){r.trace.push(pose());civilianImpact()}
    if(a&&!r.firstPursuer)r.firstPursuer=a;
    if(a&&Math.abs(a.s-r.firstPursuer.s)>4&&g.time-start>1.8){
     r.moving??=a;
     if(a.d<90)await lookAt('chase',responder().mesh.position);
     if(r.threat.length||mode==='wrong'&&g.time-start>4)break;
    }
    if(!a&&r.firstPursuer)break;
   }
   const report=r.events.find(e=>e.name==='city:checkpointReport');
   if(mode==='raised')check(report?.raised&&!report?.broken,'Taxi did not raise the arm');
   check(report?.side===sign,'Incorrect report side');
   check(report&&report.plate===car.id&&report.reason===(rush?'ran':'wrong'),'Missing witness report');
   check(r.trace.some(x=>x.heat>=3&&x.tracked===car.id),'Reported plate or heat missing');
   check(r.firstPursuer&&!r.firstPursuer.away&&r.moving,'No moving pursuit');
   if(mode==='wrong')check(r.answer&&!saw('clear')&&saw('rushed'),'Wrong answer outcome');
  }
  r.endUI=ui();r.end=pose();r.window={min:round(min),movement:round(moved),top:round(top)};
  r.player={health:p.health,driver:v.mine===car,alive:p.alive};i.clear();
  check(r.player.driver&&p.alive,'Lost driver');
  if(before){
   check(r.passed&&r.stop?.arm>.55&&r.cross?.arm>.55&&!saw('checking'),'Baseline did not wave through');
   return r
  }
  if(mode==='learn')check(r.answer?.learned.known&&r.answer?.options[r.answer.slot-1]===r.surrender.after.answer,'Learned answer missing');
  if(mode==='day'||mode==='learn'||mode==='repeat'){
   check(r.stop&&Math.abs(r.stop.m+7)<4,'Stop offset');
   check(min<3&&moved>2,'Inspector did not reach car');
   check(saw('clear')&&saw('passed')&&!!r.passed,'No passage');
   if(mode!=='repeat')check(!r.endUI.visible,'Stale challenge after clearance');
   if(!compact)check(r.cross?.arm>.6,'Arm did not open');
   if(gate==='theatre'&&mode==='day'&&sign===1)check(r.stop?.arm<.1,'Theatre approach already open');
   check(!(mode==='repeat'?r.trace.filter(x=>x.t<=r.firstEnd.t):r.trace).some(x=>x.wanted||x.broken||x.alert==='combat'),'Unexpected report or damage')
  }
  if(mode==='curfew'){
   check(saw('withdrawn')&&!r.endUI.visible,'Stale challenge after retreat');
   check(saw('refused')&&r.end.m< -35,'Curfew did not retreat');
   check(!r.trace.some(x=>x.wanted||x.broken||x.alert==='combat'),'Retreat escalated')
  }
  if(rush&&p.alive&&v.mine===car&&responder()){
   const pursued=responder().id,from=responder().mesh.position.clone();
   i.tap('interact');step(.4);
   r.release={pursued,t:time(),left:!v.mine,chasing:!!responder(),alive:p.alive,wanted:O.wanted,health:p.health};
   check(!v.mine&&!responder()&&p.alive,'Driver dismount did not end vehicle pursuit');
   await lookAt('disengage',from)
  }
  if(mode==='rush'&&sign===1&&gate==='camera'){
   check(r.threat.some(x=>x.id===r.firstPursuer?.id&&x.weapon==='lmg'),'No pursuit LMG fire');
   check(r.release?.left&&!r.release.chasing,'No pursuit breakoff')
  }
  if(rush)check(saw('rushed')&&!!r.passed&&r.trace.some(x=>x.wanted),'Rush not reported');
  return r
 }finally{Math.random=random;g.render=k;i.clear()}
}
