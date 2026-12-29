// node tools/gpu.mjs tools/test-carbon-copy.mjs [--sim] [--bypass] [--desk-resume]
// Start a staged post-delivery shift at the taxi. All boarding, driving,
// checkpoint decisions and alighting use live inputs and the ordinary AI.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

async function probe({sim,bypass}){
 const g=window.__game,{city:c,input:i,world:w,player:p,vehicles:f}=g;
 const {wait}=(await import('/src/player/tests/ghost.js')).controls(g);
 const {along}=await import('/src/city/survey-sites.js');
 const line=w.uptown.roads[0],post=c.posts.approaches.find(q=>q.post==='camera');
 const r=c.extraction,k=f.cars.find(q=>q.id==='square-taxi'),b=k.body;
 const inspect=c.occupation.inspection,guard=()=>g.ai.enemies.find(e=>e.id==='post-camera'&&e.alive);
 const draw=g.render,steps=[],events=[],V=(x,y,z)=>new g.THREE.Vector3(x,y,z);
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const receipt=()=>c.progression.claimed('ride:carbon');
 const point=(s,o,h=0)=>{
  const [x,z]=along(line,s,o);
  return V(x,w.groundAt(x,z)+h,z)
 };
 const aim=q=>{
  const d=q.clone().sub(p.eye());
  p.yaw=Math.atan2(-d.x,-d.z);p.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))
 };
 const gap=()=>(b.pos.x-post.x)*post.dx+(b.pos.z-post.z)*post.dz;
 const round=n=>+n.toFixed(2);
 let at=0;
 function state(){
  return {t:round(g.time),at,mode:p.mode,active:r?.active,aboard:r?.aboard,passenger:f.passenger(k)?.who,
   recorded:r?.recorded,receipt:receipt(),prompt:p.promptText,order:inspect.message,guard:guard()?.state,
   gap:round(gap()),speed:round(b.speed),wanted:c.occupation.wanted,alert:g.ai.alert,hp:p.health}
 }
 async function shot(name){
  steps.push({name,...state()});
  if(sim)return;
  for(let j=0;j<4;j++)draw(1/30);
  await new Promise(resolve=>setTimeout(resolve,220));await window.carbonShot(name)
 }
 const ease=x=>(x=Math.max(0,Math.min(x,1)),x*x*(3-2*x));
 function route(){
  const approach=j=>along(line,1660-j,-7+3.6*ease(j/22));
  const finish=j=>along(line,1660-j,-3.4-5.4*ease((j-290)/10));
  if(!bypass)return Array.from({length:307},(_,j)=>j<290?approach(j):finish(j));
  // Keep the actual joint coordinates and round the turns inside the road.
  const lane=label=>w.uptown.lanes.find(l=>l.label===label).points;
  const link=lane('Griboedov South'),north=lane('Griboedov'),south=lane('Besiki');
  const index=(points,[x,z])=>points.findIndex(([a,b])=>a===x&&b===z);
  const knots=[approach(32),...north.slice(0,index(north,link.at(-1))),...link.slice().reverse(),
   ...south.slice(index(south,link[0])+1),finish(211)];
  const points=[];
  for(let j=1;j<knots.length;j++){
   const [x,z]=knots[j-1],[u,v]=knots[j],n=Math.ceil(Math.hypot(x-u,z-v));
   for(let k=0;k<n;k++)points.push([x+(u-x)*k/n,z+(v-z)*k/n])
  }
  const mid=points.map((_,j)=>{
   const a=points[Math.max(0,j-4)],b=points[Math.min(j+4,points.length-1)];
   return [(a[0]+b[0])/2,(a[1]+b[1])/2]
  });
  return [...Array.from({length:32},(_,j)=>approach(j)),...mid,...Array.from({length:96},(_,j)=>finish(j+211))]
 }
 const path=route();
 const dist=j=>Math.hypot(b.pos.x-path[j][0],b.pos.z-path[j][1]);
 try{
  wait(.5);g.render=()=>{};
  if(sim){g.renderer.render(new g.THREE.Scene(),g.camera);wait(.1)}
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  if(!g.weapons.holstered)i.tap('holster');wait(7);
  check(g.story.roaming&&g.ai.isReal&&!p.godMode&&r&&!receipt()&&!r.locations.length,'Wrong initial state');
  c.smuggling.restore({phase:'delivered'});
  const start=point(1660,-7,.68),forward=point(1656,-7);
  b.place(start,Math.atan2(start.x-forward.x,start.z-forward.z));
  const q=b.world(V(-1.8,0,.2),V());
  p.teleport(q.setY(w.groundAt(q.x,q.z)+.06),b.yaw);wait(.8);
  const rider=r.locations[0];
  check(rider&&g.ai.alert==='calm'&&!c.occupation.wanted,'No pickup');
  aim(V(rider.x,w.groundAt(rider.x,rider.z)+1.35,rider.z));wait(.3);await shot('pickup');
  g.bus.on('progress:change',e=>{if(e.id==='ride:carbon')events.push({event:'receipt',xp:e.xp})});
  for(const event of ['vehicle:board','vehicle:alight','city:inspection'])
   g.bus.on(event,e=>events.push({event,who:e.who,id:e.id||e.car,stage:e.stage||e.why,post:e.post,guard:e.observer}));
  aim(k.door);wait(.2);i.tap('interact');wait(.65);
  check(f.mine===k&&p.mode==='drive','No driver');
  i.set('jump',true);wait(.55);i.set('heal',true);wait(.16);i.set('heal',false);
  check(wait(10,()=>f.passenger(k))&&r.active&&r.aboard,'No boarding');
  check(r.locations.some(s=>s.detour)&&f.passenger(k).who==='natia','Missing passenger or route choice');
  p.yaw=b.yaw-1.46;p.pitch=-.08;wait(.2);await shot('seat');
  p.yaw=b.yaw;p.pitch=-.09;i.clear();
  let stopped=false,arrived=false;
  for(let tick=0;tick<3300;tick++){
   for(let j=at+1;j<Math.min(at+10,path.length);j++)if(dist(j)<dist(at))at=j;
   check(dist(at)<5&&p.alive&&f.mine===k&&!c.occupation.wanted&&r.aboard,'Trip interrupted');
   if(!bypass&&!stopped&&gap()<=12){
    check(inspect.active,'No inspection order');
    i.clear();i.set('jump',true);wait(1.1);await shot('papers');
    check(wait(10,()=>!inspect.active&&events.some(e=>e.post==='camera'&&e.stage==='cleared')),'No permit');
    check(r.aboard&&r.recorded&&!receipt()&&!r.locations.some(s=>s.detour),'Missing inspection consequence');
    await shot('recorded');stopped=true;i.clear()
   }
   if(bypass&&at===145&&!steps.some(q=>q.name==='lane'))await shot('lane');
   if(path.length-at<=8){
    arrived=true;i.clear();i.set('jump',true);wait(2.5);break
   }
   const [x,z]=path[Math.min(path.length-1,at+Math.max(4,Math.round(b.speed*.8)))];
   const delta=Math.atan2(b.pos.x-x,b.pos.z-z)-b.yaw;
   const turn=Math.atan2(Math.sin(delta),Math.cos(delta))-.14*b.w.y;
   const speed=path.length-at<31?3.1:bypass?5:!stopped&&gap()<40?4:8.5;
   i.set('left',turn>.023);i.set('right',turn<-.023);
   i.set('forward',b.fwd<speed);i.set('back',b.fwd>speed+.35);
   g.step(.015,1/30)
  }
  check((bypass?!stopped:stopped)&&arrived&&wait(6,receipt),'No receipt');
  p.yaw=b.yaw-1.4;p.pitch=-.08;wait(.3);await shot('home');
  check(r.recorded===!bypass&&!r.active&&!r.aboard&&!f.passenger(k)&&!r.locations.length&&!c.occupation.wanted&&g.ai.alert==='calm','Incomplete drop');
  check(events.filter(e=>e.event==='receipt').map(e=>e.xp).join()===(bypass?'150':'100'),'Wrong payment');
  check(events.filter(e=>e.who==='natia').map(e=>e.event).join()==='vehicle:board,vehicle:alight'&&
   events.filter(e=>e.post==='camera').map(e=>e.stage).join(',')===(bypass?'':'ordered,cleared'),'Unexpected event history');
  return {events,steps,errors:g.errors}
 }catch(e){
  await shot('failure');return {events,steps,error:e.stack,errors:g.errors}
 }finally{i.clear();g.render=draw}
}

// Keep the real taxi receipt. Stage only the three preceding chapters and
// approach to the handset. Reload the city after the ride and after the call.
async function deskResume(p,bypass){
 const reload=async()=>{
  await p.reload();
  await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
  assert.deepEqual(await p.evaluate(()=>window.__game.errors),[])
 };
 const saved=await p.evaluate(()=>{
  const g=window.__game,c=g.city;
  g.input.tap('interact');g.step(1);
  c.chapters.restore({done:['winter','cups','vera']});
  return {walk:g.player.mode==='walk',saved:c.save(),errors:g.errors}
 });
 assert.deepEqual(saved,{walk:true,saved:true,errors:[]});
 await reload();
 for(const phase of (bypass?['approach','dial','spent']:['approach','dial'])){
  const spent=phase==='spent';
  const result=await p.evaluate(phase=>{
   const g=window.__game,{city:c,input:i,player:p,world:w}=g,a=c.chapters.avenue;
   const step=t=>g.step(t,1/30),events=[];
   g.bus.on('interact',e=>events.push(e.id));step(.6);
   if(phase==='approach')a.start();
   if(!g.weapons.holstered)i.tap('holster');
   step(.6);
   const {pos,guard,yaw}=a.phone;
   const at=pos.clone().add(new g.THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw)).multiplyScalar(1.55));
   at.y=w.groundAt(at.x,at.z)+.06;
   if(phase==='approach'){p.teleport(at,yaw);p.pitch=-.24;step(.7)}
   else if(p.pos.distanceTo(at)>1)throw Error('Missed the saved approach');
   if(!g.weapons.holstered){i.tap('holster');step(.65)}
   const watchman=g.ai.enemies.find(e=>e.id===guard);
   if(!watchman?.alive||g.ai.alert!=='calm'||!g.weapons.holstered||!p.grounded)throw Error(JSON.stringify({watch:watchman?.state,alive:watchman?.alive,alert:g.ai.alert,holstered:g.weapons.holstered,grounded:p.grounded,pose:p.pos}));
   if(phase==='approach')return {saved:c.save(),errors:g.errors};
   const lead=()=>c.chapters.locations.some(q=>q.label.includes('Blue Four'));
   const before={unlisted:c.extraction.unlisted,recorded:c.extraction.recorded,receipt:c.progression.claimed('ride:carbon'),
    running:a.running,bits:a.snapshot().bits,called:a.snapshot().called,lead:lead(),duty:!!watchman.duty};
   const prompt=p.promptText;
   i.set('interact',true);step(1.65);i.clear();step(1.1);
   return {before,prompt,events,after:{calls:events.filter(id=>id==='wrong-desk').length,
    called:a.snapshot().called,lead:lead(),duty:!!watchman.duty,errors:g.errors}}
  },phase);
  if(phase==='approach'){
   assert.deepEqual(result,{saved:true,errors:[]});
   await reload();continue
  }
  console.log('Natia and dispatch',result);
  assert.deepEqual(result.before,{unlisted:bypass,recorded:!bypass,receipt:true,running:true,bits:0,called:spent,lead:bypass&&!spent,duty:false});
  assert.deepEqual(result.after,{calls:+(bypass&&!spent),called:bypass,lead:false,duty:bypass&&!spent,errors:[]});
  if(bypass&&!spent)await reload() // rely on the phone's own city autosave
 }
}
const sim=process.argv.includes('--sim'),bypass=process.argv.includes('--bypass');
const {p,app,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1'+(sim?'&sim=1':''),tag:'carbon-copy',args:['--ww-hidden','--mute-audio']});
try{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
 mkdirSync('shots/milestones',{recursive:true});
 await p.exposeFunction('carbonShot',async name=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(92).toString('base64')
  });
  writeFileSync('shots/milestones/carbon-copy-'+(bypass?'bypass-':'')+name+'.jpg',Buffer.from(data,'base64'))
 });
 const result=await p.evaluate(probe,{sim,bypass});
 console.log(JSON.stringify(result));
 assert.deepEqual([...errors,...result.errors],[]);
 assert.ok(!result.error,result.error)
 if(process.argv.includes('--desk-resume'))await deskResume(p,bypass);
 assert.deepEqual(errors,[])
}finally{await close()}
