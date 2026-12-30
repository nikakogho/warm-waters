// Both editions keep the real gear, patrol, interaction and player sight.
// Stage chapter progress, first list and approach. Never move the guard.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const natia=process.argv.includes('--natia'),city=natia||process.argv.includes('--city');
const {app,p,close}=await open({page:city?'?mission=stairs&survey=1&city=1&hold=1':'?legacy=1&mission=rustaveli&hold=1&auto=1',tag:'wrong-desk',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:190000});
 mkdirSync('shots/milestones',{recursive:true});
 await p.exposeFunction('deskFrame',async name=>{
  const data=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents
   .capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:960}).toJPEG(90).toString('base64'));
  writeFileSync('shots/milestones/desk-'+(city?'city-':'chapter-')+name+'.jpg',Buffer.from(data,'base64'))
 });
 const r=await p.evaluate(async ({city,natia})=>{
  const g=window.__game,{city:c,world:w,player:P,input:I,story:S,ai,THREE:{Vector3:V}}=g;
  const render=g.render,events=[],info={},step=t=>g.step(t,1/30);
  const assert=(v,reason)=>{if(!v)throw Error(reason)};
  const frame=async label=>{
   for(let j=0;j<4;j++)render(1/60);
   await new Promise(done=>setTimeout(done,260));await window.deskFrame(label)
  };
  g.bus.on('interact',e=>events.push(e.id));
  try{
   step(.4);g.render=()=>{};
   assert(!P.godMode&&ai.isReal,'Live AI required');
   let loc,called;
   if(city){
    for(const phase of ['roof','scout','power','radios','out'])S.advance(phase);
    if(!g.weapons.holstered)I.tap('holster');step(.5);
    if(natia){
     c.progression.award('ride:carbon',{});
     c.extraction.restore({ready:true,recorded:false,reported:false});
     assert(c.extraction.unlisted,'missing reference')
    }
    c.chapters.restore({done:['winter','cups','vera'],avenue:{running:true,bits:natia?0:1,roster:{}}});step(.6);
    const a=c.chapters.avenue;loc=a.phone;called=()=>a.snapshot().called
   }else{
    g.bus.emit('interact',{kind:'intel',id:'carbon'});step(.25);
    loc=S.script.site;called=()=>S.snapshot().script.called
   }
   const {pos,guard,goal,yaw}=loc;
   const at=pos.clone().add(new V(Math.sin(yaw),0,Math.cos(yaw)).multiplyScalar(1.55));
   at.y=w.groundAt(at.x,at.z)+.06;
   const e=ai.enemies.find(q=>q.id===guard);
   assert(e,'missing watchman');
   info.pos=pos.toArray();info.goal=goal.toArray();
   P.teleport(at,yaw);P.pitch=-.24;step(.7);
   if(city&&!g.weapons.holstered){I.tap('holster');step(.65)}
   if(city)assert(g.weapons.holstered,'weapon remained drawn');
   info.approach=P.pos.toArray();info.prompt=P.promptText;info.before=[e.state,e.awareness,e.pos.toArray(),!!e.duty];
   await frame('phone');
   I.set('interact',true);step(1.6);I.clear();step(.1);
   info.after=[e.state,e.awareness,!!e.duty,ai.alert,called()];
   assert(events.includes('wrong-desk')&&called()&&e.duty,'no call accepted');
   const start=e.pos.clone(),prev=e.pos.clone();
   let gap=999,jump=0,gain=0,watch=0;
   for(let i=0;i<650&&e.duty;i++){
    step(.1);gap=Math.min(gap,e.pos.distanceTo(goal));gain=Math.max(gain,e.pos.distanceTo(start));
    if(e.pos.distanceTo(goal)<2.5)watch+=.1;
    jump=Math.max(jump,prev.distanceTo(e.pos));prev.copy(e.pos)
   }
   info.walk={gap,jump,gain,watch,returned:!e.duty,at:e.pos.toArray(),state:e.state,awareness:e.awareness,holstered:g.weapons.holstered};
   assert(gap<2.5&&watch>10&&jump<1&&gain>6&&!e.duty,'interrupted walk');
   if(city)c.chapters.avenue.restore(c.chapters.avenue.snapshot());
   else S.script.restore(S.snapshot().script);
   step(.3);I.set('interact',true);step(1.7);I.clear();
   assert(called()&&events.filter(id=>id==='wrong-desk').length===1,'repeat call')
  }catch(e){info.failed=e.message;await frame('failure')}
  finally{g.render=render;I.clear()}
  return {...info,events,errors:g.errors,alert:ai.alert,hp:P.health}
 },{city,natia});
 console.log(JSON.stringify(r));assert.deepEqual(r.errors,[]);assert.ok(!r.failed,r.failed)
}finally{await close()}
