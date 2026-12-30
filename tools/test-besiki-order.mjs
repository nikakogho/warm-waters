// Real lockup and patrol. Stage the Lile copy and one crouched position behind
// the desk. Never alter AI, the patrol, the door or rescue receipts.
// node tools/gpu.mjs tools/test-besiki-order.mjs [--sim] [--save]
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {open} from './lib/open.mjs';
const sim=process.argv.includes('--sim');
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1&diff=rebel'+(sim?'&sim=1':''),
 tag:'besiki-order',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 if(!sim){
  mkdirSync('shots/milestones',{recursive:true});
  await p.exposeFunction('besikiShot',async name=>{
   const jpg=await app.evaluate(async({BrowserWindow})=>{
    const wc=BrowserWindow.getAllWindows()[0].webContents;
    return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(89).toString('base64')
   });
   writeFileSync('shots/milestones/besiki-'+name+'.jpg',Buffer.from(jpg,'base64'))
  })
 }
 const r=await p.evaluate(async({sim,save})=>{
  const g=window.__game,{city:c,player:P,input:I}=g,{warDepots:D,war}=c;
  const id='rustaveli-lockup',s=D.sites.find(q=>q.id===id),render=g.render;
  const {look,wait,walk}=(await import('/src/player/tests/ghost.js')).controls(g);
  const at=(x,z)=>{const q=s.at(x,z);return new g.THREE.Vector3(q.x,q.y+.04,q.z)};
  const local=q=>s.local(q.x,q.z).map(v=>+v.toFixed(2));
  const guard=()=>D.guards.placed.get(s.keyman);
  const log=[],events=[];
  const note=msg=>{
   const e=guard();log.push([+g.time.toFixed(2),msg,P.promptText,local(P.pos),g.ai.alert,P.crouched,g.weapons.holstered,P.grounded,P.handsBusy,P.mode,g.weapons.hidden,c.occupation.wanted,c.life.alerted,
    e&&[e.state,local(e.pos),+e.awareness.toFixed(2),D.order.read,D.order.collected],
    g.ai.enemies.filter(q=>q.awareness>.1).map(q=>[q.id,+q.awareness.toFixed(2)])])
  };
  const check=(v,msg)=>{if(!v)throw Error(msg)};
  const shot=async name=>{
   note(name);if(sim)return;
   for(let j=0;j<4;j++)render(.033);
   await new Promise(y=>setTimeout(y,280));await window.besikiShot(name)
  };
  try{
   wait(.4);g.render=()=>{};if(sim){g.renderer.render(new g.THREE.Scene(),g.camera);wait(.1)}
   for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);
   if(!g.weapons.holstered)I.tap('holster');wait(7);
   c.guestbook.restore({copied:true,briefed:true});
   g.bus.on('city:target',e=>{if(e.id===id)events.push(e.id)});
   const u=g.world.uptown,[x,z]=u.along(u.lines[s.line],s.s-55,0);
   const a=new g.THREE.Vector3(x,g.world.groundAt(x,z)+.06,z);
   P.teleport(a);look(2*a.x-s.x,2*a.z-s.z);wait(3);if(!g.weapons.holstered)I.tap('holster');wait(.9);note('approach');
   check(guard(),'missing patrol');
   I.set('crouch',true);wait(.45);
   P.teleport(at(5.95,-3.92));look(s.desk.x,s.desk.z,-.15);wait(.4);
   await shot('desk');check(/list of names/i.test(P.promptText),'list prompt');
   I.tap('interact');wait(.28);
   check(c.progression.claimed('list:'+id)&&!war.done(id),'list');
   if(!g.weapons.holstered)I.tap('holster');wait(.4);await shot('plant');check(/Lile release order/i.test(P.promptText),'plant prompt');
   I.set('interact',true);wait(.7);check(!D.state(id).order,'short plant');
   wait(1);I.set('interact',false);wait(.12);check(D.state(id).order,'order not placed');
   const cover=at(6.4,-5.38);walk(cover.x,cover.z,.35);
   if(save){
    const {cityKey}=await import('/src/city/trips.js');
    const cover=at(4.1,-5.5);walk(cover.x,cover.z,.35);wait(.3);
    check(c.save(),'quiet save behind fence');
    const raw=localStorage.getItem(cityKey),saved=JSON.parse(raw);
    check(saved.guestbook.copied&&saved.warDepots.at[id].order,'missing saved order or copy');
    // Negative control on this tool's disposable profile only.
    const resume=()=>{c.start(new URLSearchParams(location.search));I.set('crouch',true);wait(.65)};
    saved.guestbook.copied=false;
    localStorage.setItem(cityKey,JSON.stringify(saved));resume();note('no register');
    check(!D.state(id).order&&!war.done(id)&&!c.guestbook.copied,'order without register');
    localStorage.setItem(cityKey,raw);resume();note('restored');
    check(D.state(id).order&&!D.order.read&&!war.done(id)&&c.guestbook.copied,'restore bypassed guard');
    check(c.progression.claimed('list:'+id)&&guard()?.alive,'missing list or guard');
   }
   look(s.door.x,s.door.z);wait(.2);
   let seen=false;
   for(let i=0;i<110&&!war.done(id);i++){
    wait(.4);if(i%6===0)note('watch');
    if(D.order.collected&&!seen){seen=true;await shot('reading')}
    if(!D.state(id).order)break
   }
   await shot('door');
   check(seen&&events.length===1&&war.done(id)&&D.state(id).open&&!D.state(id).key,'missing release');
   check(g.ai.alert==='calm'&&!c.occupation.wanted&&guard()?.alive,'seen or guard lost');
   wait(5);check(D.people.groups.get(id)?.list.every(q=>q.state!=='held'),'prisoners still held')
  }catch(e){note('failed');return {error:String(e),log,events,errors:g.errors}}
  finally{I.clear();g.render=render}
  return {log,events,errors:g.errors}
 },{sim,save:process.argv.includes('--save')});
 console.log(JSON.stringify(r));assert.ok(!r.error,r.error);assert.deepEqual(r.errors,[])
}finally{await close()}
