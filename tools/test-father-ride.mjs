// node tools/gpu.mjs tools/test-father-ride.mjs [--drive]
// Park a taxi beside the gate after staging chapter receipts. Exercise the
// actual horn, seat, dismount, restore and exit. --drive uses steering input
// for the whole trip. Default stages the final approach after reboarding.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'cold-water',args:['--mute-audio','--ww-hidden']});
try{
 mkdirSync('shots/milestones',{recursive:true});
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 await p.exposeFunction('rideFrame',async label=>{
  const data=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents
   .capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:960}).toJPEG(90).toString('base64'));
  writeFileSync('shots/milestones/ride-'+label+'.jpg',Buffer.from(data,'base64'))
 });
 const result=await p.evaluate(async drive=>{
  const g=window.__game,{city:c,player:P,input:I,world:w,vehicles:f,THREE:{Vector3:V}}=g;
  const {surveyRoute}=await import('/src/ui/directory.js');
  const {CITY_ROAD,WEST_APPROACH}=await import('/src/world/maps/old-town-road.js');
  const draw=g.render,r=c.fatherRide,k=f.cars.find(q=>q.id==='square-taxi'),b=k.body,events=[];
  const assert=(ok,why)=>{if(!ok)throw Error(why)};
  const step=t=>g.step(t,1/30);
  const shot=async label=>{
   for(let i=0;i<5;i++)draw(1/60);
   await new Promise(resolve=>setTimeout(resolve,230));
   await window.rideFrame(label)
  };
  const place=(x,z,yaw)=>{b.place(new V(x,w.groundAt(x,z)+.68,z),yaw);k.view.sync(b,1)};
  const man=()=>g.scene.getObjectByName('Otar · Cold water');
  const board=async()=>{
   assert(f.driver.enter(k),'enter');I.set('jump',true);step(.6);
   assert(r.prompt()?.prompt.includes('[H]'),'missing offer');
   I.set('heal',true);step(.12);I.set('heal',false);
   for(let j=0;j<95&&!f.passenger(k);j++)step(.1);
   assert(f.passenger(k)?.actor.root===man()&&r.active,'missing passenger')
  };
  const info={};
  try{
   step(.4);g.render=()=>{};
   assert(r?.prompt&&!P.godMode&&g.ai.isReal,'seat API and live city required');
   for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
   if(!g.weapons.holstered)I.tap('holster');step(.5);
   assert(!r.locations.length,'premature offer');
   c.progression.award('baths:rescue:c0',{xp:5});step(.5);
   const start=r.locations[0];
   assert(start&&g.streetIndex().some(t=>t.kind==='Family'),'missing map entry');
   for(const event of ['vehicle:board','vehicle:alight'])g.bus.on(event,e=>events.push([e.who,e.why||'board',e.id]));
   place(start.x-1,-338,-1.52);
   const at=b.world(new V(-1.8,0,.25),new V());
   P.teleport(at.setY(w.groundAt(at.x,at.z)+.1),b.yaw);step(.8);
   P.yaw=Math.atan2(P.pos.x-start.x,P.pos.z-start.z);P.pitch=-.2;step(.2);
   await shot('waiting');await board();
   P.yaw=b.yaw-1.46;P.pitch=-.08;step(.13);await shot('seat');
   I.tap('interact');step(1);I.clear();step(.5);
   assert(!f.passenger(k)&&r.active,'Otar did not follow');
   const saved=r.snapshot();info.saved=saved;
   assert(c.save(),'parked city save');c.start(new URLSearchParams('city=1&survey=1&mission=stairs&hold=1'));step(.5);
   assert(r.active&&man()&&!f.passenger(k),'parked restore');
   P.yaw=b.yaw;await board();I.clear();
   if(!drive){
    place(-133,-39,Math.atan2(-.64,-.77));step(.3)
   }
   const knots=drive?[...surveyRoute(w.uptown.lines,b.pos,{x:-405,z:-180}).map(q=>[q.x,q.z]),
    ...WEST_APPROACH.slice(0,-1).reverse(),...CITY_ROAD.slice(2,-1).reverse()]:[[-133,-39],CITY_ROAD[2]];
   const path=[];
   for(let i=1;i<knots.length;i++){
    const [x,z]=knots[i-1],[X,Z]=knots[i],n=Math.ceil(Math.hypot(X-x,Z-z));
    for(let j=0;j<n;j++){
     let u=x+(X-x)*j/n,v=z+(Z-z)*j/n;
     // Give the parked survey scout a car width.
     if(drive){const d=Math.hypot(u+412.56,v+186.22),shift=Math.max(0,1-d/13)*4.8;u-=shift*.65;v+=shift*.76}
     path.push([u,v])
    }
   }
   const dist=j=>Math.hypot(b.pos.x-path[j][0],b.pos.z-path[j][1]);
   let n=0,still=0;
   for(let t=0;t<7000;t++){
    for(let j=n+1;j<Math.min(path.length,n+10);j++)if(dist(j)<dist(n))n=j;
    const left=path.length-n;info.route=[n,path.length,dist(n)];
    if(left<5)break;
    const [x,z]=path[Math.min(n+Math.max(5,Math.round(b.speed*.87)),path.length-1)];
    const delta=Math.atan2(b.pos.x-x,b.pos.z-z)-b.yaw;
    const turn=Math.atan2(Math.sin(delta),Math.cos(delta))-.14*b.w.y;
    I.set('left',turn>.023);I.set('right',turn<-.023);
    const speed=left<16?3.4:left<365?6:9;
    I.set('forward',b.fwd<speed);I.set('back',b.fwd>speed+.45);
    step(.0333);still=b.speed<.25?still+1:0;
    assert(still<120&&dist(n)<7&&P.alive&&f.mine===k,'route interrupted')
   }
   I.clear();I.set('jump',true);step(2.2);
   assert(!r.active&&!f.passenger(k)&&c.progression.claimed('ride:otar'),'no arrival');
   const exit=man().position.clone();step(4.8);
   info.walk=exit.distanceTo(man().position);P.yaw=Math.atan2(P.pos.x-man().position.x,P.pos.z-man().position.z);P.pitch=.05;step(.1);await shot('home');
   assert(info.walk>2,'no walk after alighting');
   assert(!r.locations.length&&events.length===4,'duplicate')
  }catch(e){info.failed=e.message;await shot('failure')}
  finally{g.render=draw;I.clear()}
  return {...info,events,alert:g.ai.alert,location:b.pos.toArray(),prompt:r?.prompt?.()?.prompt,
   errors:g.errors,health:P.health,man:man()?.position.toArray(),target:c.target()?.label}
 },process.argv.includes('--drive'));
 console.log(JSON.stringify(result));assert.deepEqual(result.errors,[]);assert.ok(!result.failed,result.failed)
}finally{await close()}
