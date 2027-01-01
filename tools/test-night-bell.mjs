// node tools/gpu.mjs tools/test-night-bell.mjs [fixed|cut|quiet]
// Stage free roam once on the pavement. Use normal controls and keep all guards active.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
async function run(mode){
 const quiet=mode==='quiet';
 const g=window.__game,c=g.city,p=g.player,i=g.input,draw=g.render;
 const h=1/30;
 let recording=false,nextSample=0;
 const tick=()=>{
  g.step(h*.5,h);
  if(recording&&g.time>=nextSample){log('pace');nextSample=g.time+.5}
 };
 function wait(t,until){for(let j=0;j<Math.ceil(t/h);j++){tick();if(until?.())return true}return false}
 function look(x,z,pitch=0){
  const a=p.yaw-Math.atan2(p.pos.x-x,p.pos.z-z),k=.0022*(g.settings.sensitivity??1);
  i.look(Math.atan2(Math.sin(a),Math.cos(a))/k,(p.pitch-pitch)/k*(g.settings.invertY?-1:1))
 }
 function walk(x,z,r=.28){
  const distance=()=>Math.hypot(x-p.pos.x,z-p.pos.z);
  look(x,z);tick();i.set('forward',true);
  const ok=wait(2+distance()/1.8,()=>{if(distance()<=r)return true;look(x,z)});
  i.set('forward',false);wait(.16);
  if(!ok)throw Error('blocked going to '+x+','+z)
 }
 const sub=g.world.uptown.subsurface,l=sub.clinic,m=sub.mouths.find(q=>q.id==="clinic-vera").pos;
 const {points:q,state:s}=c.nightBell,steps=[],events=[];
 const guards=()=>g.ai.enemies.filter(e=>e.clinicGuard&&e.alive);
 const round=x=>+x.toFixed(2),local=q=>[q.x-l.x,q.z-l.z,q.y-l.y].map(round);
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 function log(stage){
  steps.push({stage,ai:g.ai.isReal,god:p.godMode,at:local(p.pos),hp:p.health,t:round(g.time),prompt:p.promptText,alert:g.ai.alert,
   guard:guards().map(e=>[e.id,...local(e.pos),round(e.yaw),e.state,round(e.awareness)]),job:JSON.parse(JSON.stringify(s))})
 }
 function face(v,y){
  const d=v.clone().sub(p.eye());look(v.x,v.z,Math.atan2(d.y+y,Math.hypot(d.x,d.z)));wait(.14)
 }
 async function shot(name){
  log(name);for(let n=0;n<5;n++)draw(1/30);
  await new Promise(r=>setTimeout(r,180));await window.bellShot(name)
 }
 function go(x,z){
  walk(x+l.x,z+l.z,p.crouched?.13:.28);check(p.alive,'Player down')
 }
 function crouch(yes){
  if(p.crouched!==yes){i.tap('crouch');wait(.22)}
 }
 function until(t,fn,msg){if(!fn())check(wait(t,fn)&&p.alive,msg)}
 async function use(id,v,y,picture){
  face(v,y);
  if(picture)await shot(picture);
  const a=p._.interact.current;
  check(a?.id==='night-bell-'+id&&!a.deny,'Missing '+id+' · '+p.promptText);
  i.set('interact',true);
  if(id.startsWith('pull-')){
   until(1.6,()=>s.pulling,'Pull did not engage');
   i.set('back',true);
   until(1,()=>s.travel>=.40,'No measured pull');
   await shot('stripe');i.set('back',false)
  }else wait((a.hold||0)+.15);
  i.set('interact',false);wait(.2);log('used '+id)
 }
 function patrol(lane,x,dir,lead=3){
  const guard=guards().find(e=>e.id.endsWith('-'+lane));
  check(guard,'Missing '+lane);
  until(44,()=>{
   if(guard.state==='combat'||!p.alive)return true;
   const side=guard.pos.x-l.x-x;
   const away=side*Math.sin(guard.yaw)<0;
   if(lane==='wards'&&Math.abs(side)>11)return true;
   if(lane==='hall'&&lead===3&&dir===-1&&side< -9&&away)return true;
   return Math.abs(side)>lead&&Math.abs(side)<lead+6&&away&&(!dir||side*dir>0)
  },'No opening in '+lane);
  log('cross '+lane)
 }
 try{
  wait(.2);g.render=()=>{};
  if(!g.story.roaming)for(const id of ['roof','scout','power','radios','out'])g.story.advance(id);
  wait(.7);g.story.hush();if(!g.weapons.holstered)i.tap('holster');wait(12);
  const pavement=m.clone();pavement.z-=2;pavement.y=g.world.groundAt(pavement.x,pavement.z)+.05;
  p.teleport(pavement,Math.PI);wait(1.2);
  for(const key of ['ai:sighting','enemy:killed','city:fortAlarm','player:damaged'])
   g.bus.on(key,e=>events.push([key,local(p.pos),e.id||e.type||e.enemyId]));
  const rescues=p._.move.rescues.length;
  check(g.ai.isReal&&p.alive&&!p.godMode&&guards().length===3,'No live guard roster');
  recording=quiet;
  const stair=()=>go(-6.4,m.z-l.z+.7);
  stair();await use('board',q.board,1.72,'board');check(s.started,'Missing start');
  go(-6,-7);crouch(true);
  if(quiet){
   // Read the hall patrol from admissions and allow for the walk to the spoons.
   const hall=guards().find(e=>e.id.endsWith('-hall'));
   until(58,()=>{
    const x=hall.pos.x-l.x,d=-Math.sin(hall.yaw);
    return s.fault===0?x>=-7&&x<=-4&&d>.8:x<1&&x>=-2&&d<-.8
   },'Hall did not pass admissions');
   log('admissions')
  }else patrol('hall',-6,-1,2);
  go(-6,-1.52);go(-1,-1.52);
  face(q.cups[1],1.15);wait(1,()=>Math.abs(s.time%4-.1)<.022);await shot('cups');
  await use('cups',q.cups[1],1.15);check(s.compared,'Missing comparison');
  const n=s.fault,x=12*n-12,via=n===2?1.55:-3.5,loud=mode==='cut';
  const spot=(loud?q.cut:q.pulls)[n],hx=spot.x-l.x;
  // Step against the cabinet. A stationary observer at the comparison point is visible around both ends.
  go(-1,-1.16);
  if(quiet){
   // Cross behind the hall patrol. The far ward entrance is a trap
   // until the ward patrol has turned back toward the middle beds.
   const hall=guards().find(e=>e.id.endsWith('-hall'));
   const dir=n===0?1:-1,lead=n===1?5:10;
   until(58,()=>{
    const progress=(hall.pos.x-l.x)*dir;
    return progress>=lead&&progress<lead+3&&-Math.sin(hall.yaw)*dir>.9
   },'Missed the crossing');
   log('cross hall');
   const edge=n===1?1.35:via;
   go(edge,-1.35);go(edge,1.6);go(x,3.25);go(x,4.9);
   log('cross wards')
  }else{
   patrol('hall',via,n===0?1:-1);
   if(g.ai.alert==='combat')crouch(false);
   go(via,-1.35);go(via,1.75);go(x,1.75);go(x,5.45);
   patrol('wards',hx,n===0?1:n===2?-1:0);
   if(g.ai.alert==='combat')crouch(false);
  }
  go(hx,6.2);go(hx,10.9);crouch(true);face(spot,1.2);await shot('cord');
  go(hx,11.86);await use((loud?'cut-':'pull-')+n,spot,1.14,'handle');
  check(s.outcome===(loud?'cut':'fixed')&&s.flags[n]&&c.progression.claimed('clinic:nightBell'),'Missing '+mode);
  await shot('result');
  check(guards().length===3&&p.alive&&p._.move.rescues.length===rescues,'Guard or player lost');
  if(quiet){
   // Return through the middle ward behind the transverse patrol,
   // then round the west side of the cabinet into admissions.
   go(hx,8.45);
   if(n===1){
    go(5.38,4.64);
    const ward=guards().find(e=>e.id.endsWith('-wards'));
    until(22,()=>ward.pos.x-l.x<1.8,'Ward patrol did not pass');
    log('leave corner');go(0,4.7)
   }else{
    go(0,8.45);log('middle ward');go(0,4.7)
   }
   go(0,3.23);go(-6,2.8);go(-6,-7);stair();
   face(q.board,1.72);await shot('receipt');
   check(guards().length===3&&p.alive&&p._.move.rescues.length===rescues,'Guard lost or rescue during exit')
  }else{
   if(g.ai.alert==='combat')crouch(false);
   if(loud)crouch(false);
   else patrol('wards',hx,n===0?1:n===2?-1:0);
   go(hx,6.2);go(x,5.45);
   if(!loud)patrol('hall',x,n===0?1:n===2?-1:0,n===2?12:6);
   if(g.ai.alert==='combat')crouch(false);go(x,1.75);go(-6,1.75);go(-6,-7);stair();
   face(q.board,1.72);await shot('receipt');
   check(p.alive&&p._.move.rescues.length===rescues,'Rescue during exit')
  }
  if(quiet){
   check(events.length===0,'Sighting, alarm, damage or kill during quiet attempt');
   check(steps.every(r=>r.ai&&!r.god&&r.hp===steps[0].hp&&r.guard.length===3&&
    r.guard.every(g=>g[5]==='patrol')),'Quiet run lost health or interrupted a patrol')
  }
  return {steps,events,errors:g.errors}
 }catch(err){
  i.clear();await shot('failure');return {steps,events,errors:g.errors,error:String(err.stack)}
 }finally{g.render=draw}
}
const mode=process.argv[2]||'fixed',dir='shots/night-bell/'+mode+'-'+Date.now();
console.log(dir);
assert.ok(['fixed','cut','quiet'].includes(mode));
const page='?city=1&survey=1&mission=stairs&auto=1&hold=1';
const {app,p,close}=await open({page,tag:'night-bell',args:['--ww-hidden','--mute-audio']});
async function capture(app,name){
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1440}).toJPEG(94).toString('base64')
  });
  writeFileSync(dir+'/'+mode+'-'+name+'.jpg',Buffer.from(data,'base64'))
 }
try{
 mkdirSync(dir,{recursive:true});
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 await p.exposeFunction('bellShot',name=>capture(app,name));
 const result=await p.evaluate(run,mode);
 writeFileSync(dir+'/'+mode+'.json',JSON.stringify(result,null,2));
 console.log(JSON.stringify({last:result.steps.at(-1),events:result.events,errors:result.errors}));
 assert.ifError(result.error);assert.deepEqual(result.errors,[])
}finally{await close()}
