// Unassisted review of one chapter, "Last Dispatch". The mission is started through the menu and played in real time with
// the ordinary actions (move, look, interact, shoot). No teleport, god mode, staged objective or changed guard.
//   node tools/gpu.mjs tools/review-chapter.mjs direct|careful [seconds of play]
// The walker heads for whatever the HUD star marks, along the game's own nav path. direct walks upright and shoots back with
// the rifle; careful crouches near guards, waits, uses the crossbow and the knife. It plays worse than a person:
// its deaths are not a measure of difficulty. Screenshots and log.json go to shots/veh-022/<style>.
import {open} from './lib/open.mjs';
import fs from 'node:fs';import path from 'node:path';
const style=process.argv[2]==='careful'?'careful':'direct',limit=+(process.argv[3]||375),out='shots/veh-022/'+style;
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
const log=[],t0=Date.now(),say=(k,d={})=>{const r={at:+((Date.now()-t0)/1000).toFixed(1),k,...d};log.push(r);console.log(JSON.stringify(r))};
const {p,close}=await open({page:'?legacy=1&mission=rustaveli',tag:'review',args:['--ww-hidden','--mute-audio']});
let n=0;const shot=async name=>{const f=path.join(out,String(++n).padStart(2,'0')+'-'+name+'.png');try{await p.screenshot({path:f,timeout:15000});say('shot',{f})}catch(e){say('noshot',{f,why:e.message.slice(0,80)})}};
p.on('console',m=>{if(m.type()==='error')say('console',{text:m.text().slice(0,300)})});
const press=async re=>{const b=p.locator('.screens button').filter({hasText:re}).first();await b.click({timeout:8000})};
const state=()=>p.evaluate(()=>window.__game?.state);
try{
 for(let i=0;i<3;i++){await p.waitForTimeout(3000);if(await p.evaluate(()=>window.__game?.ready).catch(()=>1))break;say('loading',{tip:await p.locator('.loading .tip').innerText({timeout:500}).catch(()=>null)});if(!i)await shot('loading')}
 await p.waitForFunction(()=>window.__game?.ready,null,{polling:200,timeout:180000});
 say('ready');await p.waitForTimeout(1500);await shot('menu');
 await press(/Start the mission/);await p.waitForTimeout(500);await shot('missions');
 await press(/Last Dispatch/);await p.mouse.move(1000,450);await p.waitForTimeout(500);await shot('difficulty');
 await press(/Rebel/);
 await p.waitForTimeout(4000);await shot('intro-1');await p.waitForTimeout(7000);await shot('intro-2');
 await p.waitForFunction(()=>window.__game.state==='playing',null,{polling:200,timeout:40000});
 say('playing');
 await p.evaluate(style=>{
  const g=window.__game,P=g.player,I=g.input,Q=window.__review={events:[],shots:[]};
  const r1=v=>Math.round(v*10)/10,xyz=v=>v&&[r1(v.x),r1(v.y),r1(v.z)],V=(x,y,z)=>new g.THREE.Vector3(x,y,z);
  const ev=(k,d={})=>Q.events.push({t:r1(g.story.snapshot?g.stats.time||0:0),k,at:xyz(P.pos),hp:Math.round(P.health),...d}),pic=name=>Q.shots.push(name);
  const chest=e=>V(e.pos.x,e.pos.y+(e.crouched?.9:1.3),e.pos.z),dist=e=>Math.hypot(e.pos.x-P.pos.x,e.pos.z-P.pos.z),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const bearing=q=>wrap(Math.atan2(P.pos.x-q.x,P.pos.z-q.z)-P.yaw);
  const seen=(e,far=95)=>e.alive&&e.state!=='surrender'&&dist(e)<far&&Math.abs(bearing(e.pos))<.72&&g.physics.lineOfSight(P.eye(),chest(e));
  // what a player can observe happened
  let last=null,firstShot=true;const B=(t,f)=>g.bus.on(t,d=>f(d||{}));
  B('ai:sighting',d=>{ev('sighted',{by:d.enemyId,m:r1(d.distance),elev:r1(d.elevation),vis:r1(d.visibility),range:r1(d.range),onScreen:Math.abs(bearing(V(...d.observer)))<.72});pic('sighted-'+d.enemyId)});
  B('alert',d=>ev('alert',{level:d.level}));
  B('player:damaged',d=>{const e=d.enemy||(d.by?.id?d.by:g.ai.enemies.find(e=>e.id===(d.id||d.by)));last={amount:r1(d.amount),type:d.type,by:e?.id||(typeof d.by==='string'?d.by:null),weapon:d.weapon?.id||d.weapon,m:d.from?r1(Math.hypot(d.from.x-P.pos.x,d.from.z-P.pos.z)):null,behind:Math.abs(d.angle||0)>.72};ev('hurt',last);if(firstShot){firstShot=false;pic('first-hit')}});
  B('player:died',()=>ev('died',{last,phase:g.story.phase}));
  for(const t of['objective','alarm:triggered','alarm:disabled','reinforcements','checkpoint','pickup','mission:failed','intel:found'])B(t,d=>ev(t,{id:d.id,state:d.state,text:d.text,kind:d.kind}));
  B('objective',d=>{if(!d.optional)pic('objective-'+d.id+'-'+d.state)});
  B('enemy:killed',d=>ev('killed',{id:d.enemy?.id,stealth:!!d.stealth}));
  B('dialogue',d=>ev('line',{speaker:d.speaker,text:d.text,voiced:d.voiced,seconds:d.seconds}));
  // the walker
  let path=null,i=0,goalKey='',plan=0,still=0,mark=P.pos.clone(),stuckN=0,hide=null,hideT=0,waitT=0,useT=0,foe=null,foeT=0,held=new Set(),boltT=0,firstGuard=true,prevT=performance.now(),shotAt=0,noPath=false,hurtT=9;
  B('player:damaged',()=>{hurtT=0});
  B('reset',()=>{path=null;hide=null;hideT=-9;foe=null;goalKey='';waitT=0;useT=0;hurtT=9;last=null;ev('fresh',{difficulty:g.difficultyId})});
  const hold=(...a)=>{for(const x of held)if(!a.includes(x))I.set(x,false);for(const x of a)if(!held.has(x))I.set(x,true);held=new Set(a)};
  const look=(yawErr,pitch,dt,rate=5)=>{const k=.0022*(g.settings.sensitivity??1),m=rate*dt,c=v=>Math.max(-m,Math.min(m,v));I.look(-c(yawErr*Math.min(1,dt*14))/k,-c((pitch-P.pitch)*Math.min(1,dt*14))/k)};
  const lookAt=(q,dt,rate)=>{const e=P.eye();look(bearing(q),Math.atan2(q.y-e.y,Math.hypot(q.x-e.x,q.z-e.z)),dt,rate)};
  const gun=id=>{const W=g.weapons;if(W.current?.id===id||!W.owns(id))return true;if(performance.now()-shotAt>900){shotAt=performance.now();const k=(W.groups||[]).findIndex(q=>q.includes(id));I.tap(k>=0?'slot'+(k+1):'nextWeapon')}return false};
  const crouch=on=>{if(P.crouched!==on&&performance.now()-boltT>500){boltT=performance.now();I.tap('crouch')}};
  const go=(q,dt)=>{plan-=dt;const key=q.x.toFixed(0)+','+q.z.toFixed(0);if(!path||key!==goalKey||plan<=0&&P.grounded){goalKey=key;plan=4;path=g.nav.path(P.pos,q,{maxNodes:250000});i=1;if(!path&&!noPath){noPath=true;ev('no-path',{to:xyz(q)});pic('no-path')}}
   if(!path)return false;while(i<path.length-1&&Math.hypot(path[i].x-P.pos.x,path[i].z-P.pos.z)<.9)i++;const w=path[Math.min(i,path.length-1)];const b=bearing(w);look(b,-.03,dt);
   still+=dt;if(still>2.5){if(mark.distanceTo(P.pos)<.6){stuckN++;ev('stuck',{to:xyz(w),n:stuckN,prompt:P.promptText});if(stuckN<4)pic('stuck');I.tap('jump');plan=0}mark.copy(P.pos);still=0}
   return Math.abs(b)<.9};
  const cover=()=>{const T=g.ai.enemies.filter(e=>e.alive&&dist(e)<90);let best=null,bd=1e9;for(let k=0;k<40;k++){const q=g.nav.randomNear(P.pos,18,2),eye=V(q.x,q.y+1,q.z),open=T.filter(e=>g.physics.lineOfSight(chest(e),eye)).length,c=open*14+q.distanceTo(P.pos);if(c<bd){bd=c;best=q}}return best};
  function think(){
   requestAnimationFrame(think);const now=performance.now(),dt=Math.min(.05,(now-prevT)/1000);prevT=now;
   if(g.state!=='playing'||!P.alive){if(held.size){hold();held.clear()}return}
   hurtT+=dt;const o=g.story.objectives.find(o=>o.state==='active'&&!o.optional),goal=o?.pos;
   const vis=g.ai.enemies.filter(e=>seen(e)).sort((a,b)=>dist(a)-dist(b)),hot=g.ai.alert==='combat'||hurtT<4;
   if(vis.length&&firstGuard){firstGuard=false;ev('first-guard',{id:vis[0].id,m:r1(dist(vis[0])),state:vis[0].state});pic('first-guard')}
   if(/Takedown|Next one/.test(P.promptText||'')){I.tap('melee')}
   // hurt: break the line of sight and bandage
   if((P.health<48&&P.medkits>0||P.health<30)&&!hide&&hideT<=-6){hide=cover();hideT=9;ev('to-cover',{m:hide&&r1(hide.distanceTo(P.pos))})}
   hideT-=dt;if(hide){if(hideT<=0||P.health>75){hide=null}else if(hide.distanceTo(P.pos)>1.2){crouch(false);go(hide,dt);return hold('forward','sprint')}else{crouch(true);hold();if(P.healing<=0&&P.medkits>0&&P.health<75)I.tap('heal');return}}
   if(hot){
    if(foe&&(!foe.alive||!seen(foe,110)))foeT+=dt;else foeT=0;if(!foe||foeT>1.2||!foe.alive){foe=vis[0]||null;foeT=0}
    if(hurtT<.6&&!foe&&P.lastDamage)look(P.lastDamage.angle?-P.lastDamage.angle:0,0,dt,4);
    if(foe){const c=chest(foe),ready=gun('ak')&&!g.weapons.reloading;lookAt(c,dt,4.5);const on=Math.abs(bearing(c))<.035&&seen(foe,110);crouch(true);
     if(g.weapons.current?.mag===0)I.tap('reload');return hold(...ready?['aim']:[],...ready&&on&&(now%700)<380?['fire']:[])}
   }
   if(style==='careful'&&!hot){
    const close=vis.filter(e=>dist(e)<55);crouch(close.length>0||g.ai.alert!=='calm'&&g.ai.enemies.some(e=>e.alive&&dist(e)<30));
    const wary=close.find(e=>e.awareness>.3);if(wary){waitT+=dt;if(waitT<6){if(!hide&&waitT<.1){ev('wary',{id:wary.id,m:r1(dist(wary)),aw:r1(wary.awareness)});pic('wary')}hold('back');return}}else waitT=Math.max(0,waitT-dt*.5);
    const mate=e=>g.ai.enemies.some(q=>q!==e&&q.alive&&q.pos.distanceTo(e.pos)<11&&Math.abs(q.pos.y-e.pos.y)<4),shy=close.find(e=>dist(e)<30&&!e.ride&&e.type!=='heavy'&&!mate(e));
    if(shy&&gun('crossbow')&&g.weapons.current?.mag>0){const c=chest(shy);c.y+=Math.max(0,dist(shy)-25)**2*.0009;lookAt(c,dt,3);const on=Math.abs(bearing(c))<.012&&Math.abs(Math.atan2(c.y-P.eye().y,dist(shy))-P.pitch)<.015&&g.weapons.aiming;if(on&&now-shotAt>1500){shotAt=now;I.tap('fire');ev('bolt',{id:shy.id,m:r1(dist(shy))})}return hold('aim')}
   }else if(!hot)crouch(false);
   if(!goal)return hold();
   const d=Math.hypot(goal.x-P.pos.x,goal.z-P.pos.z);
   if(o.id!=='out'&&d<1.9){useT+=dt;lookAt(V(goal.x,goal.y+.7,goal.z),dt,4);if(useT>.4&&useT<.5)pic('prompt-'+o.id);if(useT>4&&useT<4.05)ev('cannot-use',{id:o.id,prompt:P.promptText});if(useT>6)useT=0;return hold(...useT>.8?['interact']:[])}useT=0;
   const f=go(goal,dt),far=style==='direct'&&!vis.length&&g.ai.alert==='calm'&&d>25;hold(...f?['forward']:[],...f&&far?['sprint']:[]);
  }
  requestAnimationFrame(think);
  // what is on the screen: words that appear, and boxes that cover one another
  const said=new Set(),hit=new Set(),W={card:'.field-hint',orders:'.orders-hud',arms:'.arms',vitals:'.vitals',prompt:'.prompt.on',subs:'.sub',toast:'.toast',note:'.note.on',compass:'.compass',status:'.status.on',lock:'.lockhint.on',title:'.cardline.on',star:'.mk.obj .chip'};
  setInterval(()=>{if(g.state!=='playing')return;const L=[];for(const k in W)for(const e of document.querySelectorAll(W[k])){const c=getComputedStyle(e),b=e.getBoundingClientRect();if(c.display==='none'||+c.opacity<.2||+getComputedStyle(e.parentElement).opacity<.2||b.width<4)continue;L.push([k,b,e]);
    if(b.left<-2||b.top<-2||b.right>innerWidth+2||b.bottom>innerHeight+2){if(!hit.has('cut'+k)){hit.add('cut'+k);ev('cut-off',{what:k,box:[b.left,b.top,b.right,b.bottom].map(Math.round)});pic('cut-'+k)}}
    const text=e.innerText?.replace(/\s+/g,' ').trim();if(text&&/card|prompt|toast|note|status|lock|title/.test(k)&&!said.has(k+text.replace(/\d+/g,'#'))){said.add(k+text.replace(/\d+/g,'#'));ev('hud',{what:k,text:text.slice(0,220),combat:g.ai.alert});if(/card|note/.test(k))pic(k+'-'+text.slice(0,12).replace(/\W+/g,''))}}
   for(let a=0;a<L.length;a++)for(let b=a+1;b<L.length;b++){const[A,x]=L[a],[C,y]=L[b],w=Math.min(x.right,y.right)-Math.max(x.left,y.left),h=Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top);if(A!==C&&w>6&&h>6&&!hit.has(A+C)){hit.add(A+C);ev('overlap',{a:A,b:C,px:[Math.round(w),Math.round(h)]});pic('overlap-'+A+'-'+C)}}},200);
  setInterval(()=>{if(g.state==='playing'){const o=g.story.objectives.find(o=>o.state==='active'&&!o.optional);ev('pose',{phase:g.story.phase,left:o?.pos?Math.round(Math.hypot(o.pos.x-P.pos.x,o.pos.z-P.pos.z)):null,alert:g.ai.alert,vis:g.ai.enemies.filter(e=>seen(e)).map(e=>e.id),kits:P.medkits,gun:g.weapons.current?.id,mag:g.weapons.current?.mag})}},5000);
 },style);
 await shot('start');
 // two looks a new player would take, with the real keys
 if(style==='careful'){await p.keyboard.press('KeyM');await p.waitForTimeout(700);await shot('map');await p.keyboard.press('KeyM');await p.keyboard.press('Tab');await p.waitForTimeout(500);await shot('orders');await p.keyboard.press('Tab')}
 const end=Date.now()+limit*1000;let deaths=0,next=Date.now()+20000;
 while(Date.now()<end){
  const q=await p.evaluate(()=>{const Q=window.__review,r={events:Q.events.splice(0),shots:[...new Set(Q.shots.splice(0))],state:window.__game.state};return r});
  for(const {k,...e} of q.events)say(k,e);
  for(const s of q.shots.slice(0,3))if(n<75)await shot(s.replace(/[^\w-]/g,''));
  if(q.state==='dead'){deaths++;await p.waitForTimeout(2500);await shot('death-'+deaths);const b=await p.locator('.screens button').allInnerTexts();say('death-screen',{line:await p.locator('.dead .line').innerText().catch(()=>null),buttons:b});
   if(deaths>=6)break;await press(b.some(x=>/Last checkpoint/.test(x))?/Last checkpoint/:/Restart mission/);await p.waitForTimeout(1200);await shot('after-death-'+deaths)}
  else if(q.state==='paused'){say('paused-by-window');await press(/Resume/).catch(()=>{})}
  else if(q.state==='outro'){await p.waitForTimeout(2500);await shot('outro');await p.waitForFunction(()=>window.__game.state==='complete',null,{timeout:30000,polling:200});await p.waitForTimeout(1500);await shot('results');break}
  if(Date.now()>next){next+=30000;await shot('walk')}
  await p.waitForTimeout(150);
 }
 say('end',await p.evaluate(()=>{const g=window.__game,f=g.journal.recent();return{state:g.state,phase:g.story.phase,stats:{...g.stats,record:undefined},errors:g.errors,runs:f.map(r=>[r.result,Math.round(r.time),r.frames.count,r.frames.over33,r.frames.maxMs])}}));await shot('last');
}catch(e){say('probe-failed',{why:e.message.slice(0,400),state:await state().catch(()=>null)});await shot('failed');process.exitCode=1}
finally{fs.writeFileSync(path.join(out,'log.json'),JSON.stringify(log,null,1));await close()}
