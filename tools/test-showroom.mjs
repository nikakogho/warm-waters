// node tools/gpu.mjs tools/test-showroom.mjs [quiet|alarm|switch|witness|sale|goblin] [--reload]
// Stage The Stairs completion and pavement start. Sale alone stages the wallet.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const mode=process.argv[2]||'quiet',dir='shots/showroom';
assert.ok(['quiet','alarm','switch','witness','sale','goblin'].includes(mode));
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'showroom',args:['--ww-hidden','--mute-audio']});
try{
 mkdirSync(dir,{recursive:true});
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 await p.exposeFunction('shopShot',async name=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(91).toString('base64')
  });
  writeFileSync(dir+'/'+mode+'-'+name+'.jpg',Buffer.from(data,'base64'))
 });
 const result=await p.evaluate(async ({mode,reload})=>{
  const g=window.__game,c=g.city,P=g.player,i=g.input,draw=g.render,j=c.showroom,S=j.site,at=S.at,log=[];
  const wait=t=>{for(let k=0;k<Math.round(30*t);k++)g.step(1/30,1/30)};
  const dist=q=>Math.hypot(P.pos.x-q.x,P.pos.z-q.z);
  const face=q=>{P.yaw=Math.atan2(P.pos.x-q.x,P.pos.z-q.z);P.pitch=-.16};
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  const record=name=>{
   const s=j.snapshot(),w=j.watch;
   log.push({name,at:S.local(P.pos),y:P.pos.y,prompt:P.promptText,id:P._.interact.current?.id,alert:g.ai.alert,hp:P.health,
    guard:w?.guard&&S.local(w.guard.pos),state:w?.guard?.state,ready:w?.ready,tags:s.tags,sold:s.sold,handover:s.handover,
    delivered:s.delivered,service:s.service,alarm:s.alarm,rang:s.watch.rang,witness:s.watch.witness,
    stolen:s.stolen,escaped:s.escaped,fleet:S.local(j.cars.fleet.body.pos),vehicle:g.vehicles.mine?.id})
  };
  async function shot(name){
   wait(.1);record(name);for(let k=0;k<5;k++)draw(1/30);
   await new Promise(r=>setTimeout(r,180));await window.shopShot(name)
  }
  function walk(m,o,r=.4){
   const q=at(m,o);
   for(let k=0;k<110&&P.alive&&dist(q)>r;k++){face(q);i.set('forward',true);wait(.1)}
   i.clear();face(q);wait(.25);
   check(dist(q)<r+.55,'Blocked at '+[m,o])
  }
  async function press(id){
   face(S[id]);await shot(id);
   check(P._.interact.current?.id===id,'Missing '+id);
   i.tap('interact');wait(.4);
   check(P.lastInteract?.id===id,'Rejected '+id)
  }
  const key=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true}));
  const red=()=>{walk(-12.15,-19);walk(-12.15,-26)};
  const aisle=()=>{walk(-12.15,-19);walk(4,-19)};
  try{
   wait(.35);g.render=()=>{};
   for(const id of ['roof','scout','power','radios','out'])g.story.advance(id);
   wait(6);if(!g.weapons.holstered)i.tap('holster');wait(.65);
   const pos=at(-11,-12);pos.y=g.world.groundAt(pos.x,pos.z)+.05;
   P.teleport(pos,0);wait(.75);
   face(S.entry);P.pitch=.15;await shot('front');
   check(j.locations.length&&j.watch.guard?.alive,'Missing shop or guard');
   walk(-11,-19);
   const order=mode==='goblin',sale=mode==='sale'||order;
   if(sale){
    const wallet=c.progression;
    if(wallet.cash)wallet.spend(wallet.cash);
    walk(-10,-20.65);await press('counter');check(g.state==='shopping','No market');
    if(order)key('KeyS');
    key('Enter');await shot('short');
    check(!j.snapshot().sold&&!j.cars.goblin,'Free car');
    key('Escape');wait(.3);wallet.credit(order?1800:420);
    if(order){
     for(let k=0;k<100&&!j.cars.goblinReady();k++)wait(.2);
     check(j.cars.goblinReady(),'Kerb blocked')
    }
    await press('counter');if(order)key('KeyS');key('Enter');key('Enter');await shot('title');
    check((order?j.snapshot().sale.goblin:j.snapshot().sold)&&wallet.cash===0,'Wrong payment');
    key('Escape');wait(1);
   }else if(mode==='alarm'||mode==='switch'){
    if(mode==='switch'){red();await press('red');aisle()}else walk(4,-19);
    await press('alarm');wait(.62);check(j.snapshot().watch.rang,'No alarm')
   }else{
    red();await press('red');aisle();
    walk(6.8,-19);walk(6.8,-24.9);await press('blue');
    walk(6.8,-19);red();walk(-11.55,-28.15);await press('quiet');
    face(S.alcove);wait(5.7);await shot('handover');
    for(let k=0;k<160&&!j.watch.ready;k++)wait(.25);
    face(S.check);await shot('check');
    check(j.watch.ready&&j.snapshot().service&&j.snapshot().delivered,'Inspection failed');
    walk(-12.15,-26);walk(-12.15,-19);
    if(mode==='witness')wait(50)
   }
   const k=order?j.cars.goblin:sale?j.cars.demo:j.cars.fleet;
   if(order)check(k?.view?.style==='goblin','Wrong model');
   const [m,o]=S.local(k.door);
   if(order){
    walk(-11,-19);walk(-11,-12);face(k.body.pos);await shot('kerb');
    walk(m-4,-12);face(k.body.pos);await shot('delivery');
    walk(m,-12);walk(m,o-2.16,.16)
   }else{
    if(sale)walk(-10,-19);
    walk(m+1.13,-19);walk(m+1.13,o)
   }
   face(k.door);await shot('door');
   const prompt=P._.interact.current;
   check(prompt?.id===k.id&&!prompt.deny,'Door refused');
   if(sale)i.tap('interact');
   else{
    i.set('interact',true);wait(.5);
    check(P.interactProgress>0&&!g.vehicles.mine,'No hold');
    wait(1);i.clear()
   }
   wait(.5);await shot('cabin');
   check(g.vehicles.mine===k&&!j.snapshot().escaped,'No seat or premature completion');
   const from=k.body.pos.clone();
   i.set('forward',true);
   for(let n=0;n<70&&(order?k.body.pos.distanceTo(from)<4:S.local(k.body.pos)[1]<-11.5);n++)wait(.1);
   i.clear();i.set('jump',true);wait(order?1.6:.6);i.clear();await shot('exit');
   const s=j.snapshot();
   check(order?k.body.pos.distanceTo(from)>=6:S.local(k.body.pos)[1]>-14.5,'Exit blocked');
   check(s.stolen===!sale&&s.escaped===!sale,'Wrong title or threshold');
   if(mode==='quiet')check(!s.alarm&&!s.watch.witness&&g.ai.alert==='calm','Detected');
   if(mode==='witness')check(s.alarm&&s.watch.witness,'No witness');
   check(g.vehicles.cars.filter(v=>v.id===k.id).length===1,'Duplicate car');
   if(reload){
    const {cityKey}=await import('/src/city/trips.js');
    i.set('jump',true);wait(1);i.clear();wait(.3);i.tap('interact');wait(1.1);
    check(P.mode==='walk'&&c.save(),'No quiet save after exit');
    const disk=JSON.parse(localStorage.getItem(cityKey)).showroom;
    check(disk?.escaped===!sale&&disk?.sold===(mode==='sale')&&!!disk.sale.goblin===order,'No receipt on disk');
    record('saved')
   }
   return {log,errors:g.errors}
  }catch(err){
   await shot('failure');return {log,error:String(err),errors:g.errors}
  }finally{g.render=draw}
 },{mode,reload:process.argv.includes('--reload')});
 console.log(JSON.stringify(result));assert.ifError(result.error);assert.deepEqual(result.errors,[])
 if(process.argv.includes('--reload')){
  await p.reload();
  await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
  const receipt=await p.evaluate(mode=>{
   const g=window.__game;
   for(let k=0;k<12;k++)g.step(1/30,1/30);
   const j=g.city.showroom,s=j.snapshot(),car=mode==='goblin'?j.cars.goblin:mode==='sale'?j.cars.demo:j.cars.fleet;
   if(mode==='goblin'){
    if(!s.sale.goblin||!car||car.view.style!=='goblin')throw Error('V12 missing after cold reload');
    // Exercise a direct restore as well. All story and traffic systems stay live.
    const earlier=structuredClone(s);earlier.sale={};j.restore(earlier);
    if(j.cars.goblin||g.vehicles.cars.some(k=>k.id===car.id)||car.view.root.parent)throw Error('Stale unpaid V12');
    j.restore(s);j.restore(s);
    const paid=j.cars.goblin;
    if(paid.health!==car.health||paid.body.pos.distanceTo(car.body.pos)>.01)throw Error('Paid car changed on restore')
   }
   return {escaped:s.escaped,sold:s.sold,at:j.site.local(car.body.pos),
    count:g.vehicles.cars.filter(k=>k.id===car.id).length,errors:g.errors}
  },mode);
  console.log('reloaded',receipt);assert.equal(receipt.count,1);assert.ok(receipt.at[1]>-14.5);
  assert.equal(receipt.sold,mode==='sale');assert.equal(receipt.escaped,!['sale','goblin'].includes(mode));assert.deepEqual(receipt.errors,[])
 }
}finally{await close()}
