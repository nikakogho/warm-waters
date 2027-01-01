// node tools/gpu.mjs tools/test-two-hares.mjs [--solo]
// Staged Iveria arrival. E at the actual executive, throttle, handbrake, blackout and reverse.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const solo=process.argv.includes('--solo'),dir='shots/two-hares/'+(solo?'solo':'pair')+'/';
fs.mkdirSync(dir,{recursive:true});
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'two-hares',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:240000});
 await p.exposeFunction('saveHares',(n,b)=>fs.writeFileSync(dir+n+'.jpg',Buffer.from(b,'base64')));
 await p.exposeFunction('saveHaresUI',async name=>{
  await new Promise(resolve=>setTimeout(resolve,175));
  const jpg=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).toJPEG(95).toString('base64')
  });
  fs.writeFileSync(dir+name+'-ui.jpg',Buffer.from(jpg,'base64'))
 });
 const r=await p.evaluate(async solo=>{
  const g=window.__game,P=g.player,S=g.vehicles,I=g.input,K=g.city.hijack.kerb,s=g.world.uptown.iveria;
  const step=t=>{const draw=g.render;try{g.render=()=>{};g.step(t,1/60)}finally{g.render=draw}};
  const look=point=>{const d=point.clone().sub(P.eye());P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))};
  const stand=(x,z,target)=>{P.teleport(s.at(x,z,.05));step(.15);look(target);step(.25)};
  const key=(name,t=.1)=>{I.set(name,true);step(t);I.set(name,false);step(.15)};
  const pic=async name=>{for(let i=0;i<7;i++)g.render(.016);await window.saveHares(name,g.renderer.domElement.toDataURL('image/jpeg',.93).split(',')[1]);
   if(['evening','lever','chase','lobby'].includes(name))await window.saveHaresUI(name)
  };
  P.godMode=true;for(let i=0;i<8;i++)g.step(.03,.03);
  step(.5);
  for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);
  if(!g.weapons.holstered)I.tap('holster');
  step(.75);
  if(!g.weapons.holstered)throw Error('Could not holster before arriving');
  g.story.hush();step(12);g.story.hush();g.city.weather.advance((13-g.city.weather.hour+24)%24);
  const q=K.row.find(q=>q.id==='parked-iveria-executive'),trial=g.city.twoHares;
  if(!trial||!q)throw Error('Missing Iveria trial or executive');
  const r={solo,car:q.id};
  stand(-15.7,27,s.at(-18,18,1.5));
  for(let i=0;i<120&&!g.scene.getObjectByName('Two Hares');i++)await new Promise(r=>setTimeout(r,20));
  if(!g.scene.getObjectByName('Two Hares'))throw Error('Forecourt art not installed');
  await pic('daylight');r.day=trial.frame?.night;
  g.city.weather.advance((22.2-g.city.weather.hour+24)%24);
  step(.35);await pic('evening');
  if(solo){
   stand(-16.2,23.9,s.at(-16.5,22.5,1.1));
   r.lever=P.promptText;await pic('lever');key('interact',.6);
  }
  stand(-16.1,30,s.at(-18,30,.81));r.entry=P.promptText;r.holstered=g.weapons.holstered;
  key('interact',.22);step(.3);
  const car=S.mine;
  if(!car)throw Error('Missing driver seat, prompt '+r.entry);
  r.adopted=car.id;r.style=car.view.style;
  const local=()=>s.local(car.body.pos.x,car.body.pos.z);
  const snap=()=>{
   const f=trial.frame;
   return {xz:local(),speed:car.body.speed,head:S.lights(car).head,mode:f?.mode,night:f?.night,
    steady:f?.steady,play:f?.play,pair:f?.pair,solo:f?.solo,shutter:f?.shutter,lane:f?.lane,shadows:f?.shadows?.map(({x,y,lit,scale})=>({x,y,lit,scale}))};
  };
  step(1.6);r.idle=snap();await pic('idle');
  key('torch');r.blackout=snap();await pic('blackout');
  key('torch');r.relamp=snap();
  I.set('forward',true);
  // A short right turn and counter-steer bring the left headlamp to the solo mark.
  if(solo)I.set('right',true);
  for(let j=0;j<120;j++){
   if(solo&&j===22){I.set('right',false);I.set('left',true)}
   step(1/60);
   if(local()[1]-car.body.speed**2/17<=28.75){
    I.set('forward',false);I.set('jump',true);
    if(!solo)break;
   }
   if(solo&&j>=41)break;
  }
  I.set('left',false);I.set('right',false);
  I.set('forward',false);I.set('jump',true);step(.65);r.stop=snap();
  for(let j=0;j<16&&!Number.isFinite(trial.frame?.play);j++)step(.125);
  r.start=snap();await pic('alignment');
  step(4.8);r.mid=snap();await pic('chase');
  step(6.6);r.outcome=snap();await pic('finish');
  I.set('jump',false);I.set('back',true);step(.44);I.set('back',false);I.set('jump',true);step(.55);
  r.reverse=snap();I.set('jump',false);
  key('interact');step(.3);r.left=!S.mine;
  if(r.left){stand(-3.2,9.5,s.at(-3.2,11.65,1.55));await pic('lobby')}
  r.pinVisible=g.scene.getObjectByName('Two Hares prints')?.children[solo?1:0].visible;
  const maker=g.world.uptown.northHomes.find(h=>h.plan.id===30667);
  const at=(u,d,h)=>{const [x,z]=maker.at(u,d);return new g.THREE.Vector3(x,maker.floor+h,z)};
  r.maker=trial.locations.find(q=>q.label.includes('workshop'));
  g.city.weather.advance((13-g.city.weather.hour+24)%24);
  P.teleport(at(16.08,4.3,.03));step(.6);look(at(17.82,4.3,1.32));step(.3);await pic('workshop');
  const display=()=>g.scene.getObjectByName('Two Hares workshop');
  r.proofs=display()?.children.map(c=>c.name);
  const d=solo?3.616:4.984;
  P.teleport(at(16.92,d,.03));step(.45);look(at(17.82,d,1));step(.25);await pic('signed');
  P.teleport(s.at(-3.2,9.5,.05));step(.3);r.released=!display();
  r.errors=g.errors.map(String);return r;
 },solo);
 console.log(JSON.stringify(r));fs.writeFileSync(dir+'native.json',JSON.stringify(r,null,2));
 assert.deepEqual(r.errors,[]);assert.equal(r.adopted,r.car);assert.equal(r.style,'executive');
 assert.equal(r.holstered,true);assert.equal(r.idle.shutter,solo);
 assert.ok(!r.day&&r.idle.night);assert.equal(r.idle.play,null);
 assert.equal(r.blackout.head,0);assert.equal(r.blackout.shadows.length,0);assert.equal(r.relamp.head,1);
 if(solo)assert.ok(r.stop.xz[0]>r.idle.xz[0]+.15);
 assert.ok(r.stop.xz[1]<r.idle.xz[1]-.45);
 assert.equal(r.mid.mode,solo?'solo':'pair');assert.ok(r.mid.play>0&&r.mid.play<1);
 assert.ok(r.maker&&r.released);assert.deepEqual(r.proofs,[solo?'Star Catcher · artist proof':'Together · artist proof']);
 assert.ok(r.pinVisible);assert.ok(r.outcome[solo?'solo':'pair']);assert.ok(r.reverse.xz[1]>r.stop.xz[1]+.45&&r.left);
}finally{await close()}
