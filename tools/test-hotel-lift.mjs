// node tools/gpu.mjs tools/test-hotel-lift.mjs
// Stage only the public forecourt and completed Stairs. Every subsequent
// movement uses the player's controls, including both restore runs.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {open} from './lib/open.mjs';

async function ride(part){
 const g=window.__game,{city:c,player:p,input:i}=g,s=g.world.uptown.iveria,api=c.hotelLift;
 const {wait,walk,look}=(await import('/src/player/tests/ghost.js')).controls(g);
 const render=g.render,record=[],check=(v,msg)=>{if(!v)throw Error(msg)};
 const at=s.at,h=[0,64,72];
 const local=()=>s.local(p.pos.x,p.pos.z).concat(p.pos.y-s.y).map(v=>+v.toFixed(2));
 const log=id=>record.push({id,pos:local(),mode:p.mode,prompt:p.promptText,state:api?.state,hp:p.health});
 const go=(x,z)=>{const q=at(x,z);walk(q.x,q.z,.23);check(p.alive&&p.mode==='walk','Walk interrupted')};
 const face=q=>{const d=q.clone().sub(p.eye());look(q.x,q.z,Math.atan2(d.y,Math.hypot(d.x,d.z)));wait(.24)};
 async function shot(name){
  for(let n=0;n<4;n++)render(1/30);
  await new Promise(r=>setTimeout(r,170));await window.liftShot(name)
 }
 async function select(a,b){
  const j=[0,1,2].filter(k=>k!==a).indexOf(b);
  face(at(j?.32:-.32,-11.39,h[a]+1.23));
  log('panel');check(p._.interact.current?.id==='iveria-'+a+'-to-'+b,'Wrong destination');
  await shot('panel-'+a+'-'+b);
  i.tap('interact');wait(.13);check(api.active&&p.mode==='scene','Boarding failed');
  const start=p.pos.clone();
  face(at(0,-100,h[a]+2));
  check(!c.save(),'Checkpoint accepted a cabin in transit');
  return start
 }
 async function travel(a,b){
  const start=await select(a,b);
  let last=p.pos.y,maxStep=0;
  function sample(){
   check(p.alive&&Math.hypot(p.pos.x-start.x,p.pos.z-start.z)<.005,'Cab horizontal drift or casualty');
   maxStep=Math.max(maxStep,Math.abs(p.pos.y-last));last=p.pos.y;
   check(maxStep<.32,'Vertical discontinuity');return !api.active
  }
  wait(2,sample);log('ride');await shot('ride-'+a+'-'+b);
  check(wait(17,sample)&&api.state.from===b&&Math.abs(local()[2]-h[b])<.03,'Wrong floor');
  check(p.mode==='walk'&&p.grounded,'Feet did not return to motor');
  log('arrived');record.at(-1).maxStep=maxStep
 }
 try{
  check(api&&s,'Lift not installed');
  for(let j=0;j<5;j++)g.step(1/30);
  g.render=()=>{};
  const rescues=p._.move.rescues.length;
  if(part===0){
   p.teleport(at(0,18,.05),s.yaw);
   for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
   wait(.7);g.story.hush();if(!g.weapons.holstered)i.tap('holster');wait(1);
   check(g.story.roaming&&p.alive&&!p.godMode&&g.ai.isReal&&g.weapons.holstered,'Invalid start');
   face(at(0,-8,1.5));await shot('entry');go(0,-5.5);
   face(at(0,-9,1.6));await shot('lobby');go(0,-9.65);
   await travel(0,1);go(0,-4.9);log('suite-landing');go(0,-9.65);
   check(c.save()||wait(5,()=>c.save()),'Quiet cabin save failed');log('saved')
  }else{
   wait(.45);log('restored');
   check(g.story.roaming&&p.grounded&&api.state.from===1&&api.state.phase==='open'&&
    Math.abs(local()[2]-64)<.03&&Math.abs(local()[1]+9.65)<.6,'Cabin save not restored');
   if(part===1){
    await select(1,0);wait(3);
    check(api.active&&local()[2]<60&&local()[2]>3&&!c.save(),'Interrupted ride save guard failed');log('interrupt')
   }else{
    await travel(1,2);go(0,6);face(at(0,90,70));await shot('roof');log('roof');
    go(0,-9.65);await travel(2,0);go(0,16);log('outside');
    check(Math.abs(local()[2])<.1&&c.save(),'Lobby return failed')
   }
  }
  check(p._.move.rescues.length===rescues,'Motor rescue');
  return {record,errors:g.errors}
 }catch(err){
  i.clear();log('failure');await shot('failure');
  return {record,errors:g.errors,error:err.stack}
 }finally{i.clear();g.render=render}
}

const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'hotel-lift',args:['--ww-hidden','--mute-audio']});
try{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const dir=process.env.WW_PROOF_DIR||'shots/hotel-lift';
 mkdirSync(dir,{recursive:true});
 await p.exposeFunction('liftShot',async name=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(90).toString('base64')
  });
  writeFileSync(dir+'/'+name+'.jpg',Buffer.from(data,'base64'))
 });
 for(let part=0;part<3;part++){
  if(part)await p.reload();
  await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:230000});
  assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
  const result=await p.evaluate(ride,part);console.log(JSON.stringify(result));
  assert.deepEqual([...errors,...result.errors],[]);assert.ok(!result.error,result.error)
 }
}finally{await close()}
