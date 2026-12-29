// node tools/gpu.mjs tools/test-survey.mjs --map --views
// Disposable campaign profile. One placement beside the parked survey scout.
// Uses ordinary controls from there to Vera and back through the original seam.
// Optional native window captures, no rendering in the intervening steps.
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
import {roadTest} from './survey-driver.mjs';
import {WEST_APPROACH} from '../src/world/maps/old-town-road.js';

async function setup(test,back){
 const g=window.__game,{player:p,input:i,vehicles:v,world:w}=g;
 const check=(ok,msg)=>{if(!ok)throw Error(msg+' '+JSON.stringify({state:g.state,errors:g.errors,player:p.pos.toArray()}))};
 const k=v?.cars?.find(c=>c.id==='survey-scout'),body=k?.body,points=w.uptown?.roads?.[0];
 check(body&&points?.length>50&&points.at(-1)[1]<-2100,'No survey scout or real-scale road');
 const {wait,look}= (await import('/src/player/tests/ghost.js')).controls(g);
 const driver=test(points,back),draw=g.render,report={frames:0,maxPending:0,maxLoaded:0,lowestY:Infinity,airRun:0};
 const tick=()=>g.step(.015,1/30),xyz=p=>p.toArray().map(q=>+q.toFixed(2));
 tick();tick();g.render=()=>{};wait(.6);
 check(!p.godMode&&p.alive,'Expected ordinary player');
 if(!g.weapons.holstered){i.tap('holster');wait(.4)}
 const spot=v.driver.spot(k);
 check(spot&&k.door,'No accessible scout seat');
 p.teleport(spot);wait(.5);
 const rescues=p._.move.rescues.length;
 const traffic=()=>g.city.life.traffic.map(a=>[a.id,a.health,Math.round(a.s)]);
 report.initialTraffic=traffic();report.incidents=[];
 for(const event of ['city:convoyHit','city:trafficWreck','city:convoyDown','city:brandish','city:heat']){
  g.bus.on(event,({id,by,level})=>{
   if(report.incidents.length<16)report.incidents.push({event,at:driver.index,id,by,level})
  })
 }
 check(g.weapons.holstered,'Did not stow weapon');
 look(k.door.x,k.door.z,-.43);wait(.3);
 report.prompt=p.promptText;report.start=xyz(body.pos);
 let air=0,stopped=false;
 const render=()=>draw.call(g,1/30);
 window.surveyProbe={
  render(){
   render();
   const {geometries,textures}=g.renderer.info.memory,{calls,tris}=g.cine?.post||{};
   return {calls,tris,geometries,textures}
  },
  map(){i.tap('map');wait(.25);render();return !!document.querySelector('.campaign-map.on')},
  enter(){i.set('interact',true);wait(.25);i.clear();wait(.4);check(v.mine===k,'Could not enter scout')},
  drive(metre){
   while(!stopped&&driver.index<metre){
    check(p.alive&&v.mine===k&&g.state==='playing','Lost driver');
    const a=driver.action(body);
    if(!a){stopped=true;break}
    for(const name in a)i.set(name,a[name]);
    tick();
    const s=w.stream?.stats;
    report.frames++;report.lowestY=Math.min(report.lowestY,body.pos.y);
    report.maxPending=Math.max(report.maxPending,s?.pending||0);
    report.maxLoaded=Math.max(report.maxLoaded,s?.loaded||0);
    air=body.grounded?0:air+1;report.airRun=Math.max(air,report.airRun);
    check(report.frames<36000&&body.pos.y>-25&&body.flips===0,'Lost route or flipped');
   }
   return {index:driver.index,car:xyz(body.pos),speed:+body.speed.toFixed(1),hp:k.health,loaded:w.stream?.stats?.loaded}
  },
  finish(){
   i.clear();i.set('jump',true);wait(1.4);i.clear();
   check(stopped&&body.speed<1,'Driver did not stop');
   i.tap('interact');wait(.6);
   g.render=draw;
   check(!v.mine&&p.mode==='walk'&&p.alive&&g.world===w,'Could not walk out at Betlemi');
   check(p._.move.rescues.length===rescues,'Unexpected rescue');
   const [x,z]=back.at(-1);
   check(Math.hypot(x-body.pos.x,z-body.pos.z)<5,'Missed Betlemi');
   return {...report,...driver.stats(),traffic:traffic(),player:xyz(p.pos),hp:p.health,vehicleHP:k.health,stream:w.stream?.stats,errors:g.errors}
  }
 };
 return {start:report.start,door:report.prompt,turn:driver.turnIndex,end:driver.end}
}

const options=new Set(process.argv.slice(2)),views=options.has('--views'),map=options.has('--map');
const {app,p,close}=await open({page:'?city=1&mission=baths&survey=1&auto=1&hold=1',tag:'survey',args:['--ww-hidden','--mute-audio']});
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
p.on('console',m=>{if(m.type()==='error'&&/SHADER ERROR|Uncaught|GL_INVALID/.test(m.text()))errors.push(m.text().slice(0,350))});
async function capture(label){
 const stats=await p.evaluate(()=>window.surveyProbe.render());
 console.log('Scene',label,JSON.stringify(stats));
 await p.waitForTimeout(350);
 const image=await app.evaluate(async({BrowserWindow})=>{
  const wc=BrowserWindow.getAllWindows()[0].webContents;
  return Promise.race([wc.capturePage(undefined,{stayHidden:true,stayAwake:true}).then(img=>img.isEmpty()?null:img.resize({width:1200}).toJPEG(90).toString('base64')),new Promise(r=>setTimeout(()=>r(null),5000))])
 });
 assert.ok(image,'No viewport image for '+label);
 mkdirSync('shots/milestones',{recursive:true});
 writeFileSync('shots/milestones/survey-'+label+'.jpg',Buffer.from(image,'base64'));
}
async function captureMap(name,pin=false){
 assert.equal(await p.evaluate(()=>window.surveyProbe.map()),true);
 if(pin){
  const list=p.locator('.campaign-map.on .street-index:not(.map-note)');
  await list.waitFor({timeout:4000});
  const index=await p.evaluate(()=>window.__game.streetIndex().findIndex(p=>p.kind==='Route'&&p.z< -2100));
  assert.ok(index>=0,'Missing Vera stop');
  for(let j=0;j<index;j++)await p.keyboard.press('ArrowDown');
  await p.keyboard.press('Enter');
  const {label,n}=await p.evaluate(()=>{
   const g=window.__game;g.step(.15);
   return {label:g.city.pin?.label,n:g.city.footpath?.length}
  });
  assert.equal(label,await list.locator('.chosen span').innerText());
  assert.ok(label&&n>80,'Expected a long pinned route');
  console.log('Pinned',label,n,'points');
  await capture(name);
  await p.keyboard.press('k');await p.evaluate(()=>window.__game.step(.15));
  await capture('zoom-vera');
  await p.keyboard.press('Backspace');
  assert.equal(await p.evaluate(()=>window.__game.city.pin),null)
 }else await capture(name);
 assert.equal(await p.evaluate(()=>window.surveyProbe.map()),false)
}
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:200000,polling:200});
 assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
 const start=await p.evaluate('('+setup.toString()+')('+roadTest.toString()+','+JSON.stringify([...WEST_APPROACH].reverse())+')');
 console.log('Staged',start);
 if(map)await captureMap('map-betlemi',true);
 await p.evaluate(()=>window.surveyProbe.enter());
 for(const [m,name] of [[36,'seam'],[648,'liberty'],[1110,'parliament'],[1575,'opera'],[2120,'rustaveli'],[start.turn-25,'vera'],[start.turn+30,'return'],[start.end-105,'betlemi'],[start.end+1,null]]){
  const info=await p.evaluate(n=>window.surveyProbe.drive(n),m);
  console.log(name||'arriving',JSON.stringify(info));
  if(views&&name)await capture(name);
  if(map&&name==='vera')await captureMap('map-vera')
 }
 const r=await p.evaluate(()=>window.surveyProbe.finish());
 console.log('Result',JSON.stringify(r));
 // the scout sets off from the kerb, 9 m from the middle; the road ends at 10
 assert.ok(r.driven>5700&&r.nearest<7&&r.worst<9.5&&r.airRun<30,'Missed the turnaround, strayed or went airborne');
 assert.ok(r.hp>0&&r.vehicleHP>0);
 assert.ok(r.maxLoaded&&r.stream.evicted&&r.stream.loaded===r.stream.created-r.stream.evicted,'Detail stream did not retire cells');
 assert.deepEqual([...r.errors,...errors],[]);
}catch(e){
 console.error(await p.evaluate(()=>({state:window.__game?.state,errors:window.__game?.errors?.slice(0,3),location:window.__game?.player?.pos?.toArray()})).catch(()=>null));
 throw e
}finally{await close()}
