// Stage Baths clearance, initial street pose and quiet surroundings in an
// isolated profile. All club interactions and counters go through game input.
// node tools/gpu.mjs tools/test-boxing.mjs
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const {app,p,close}=await open({page:'?city=1&survey=1&mission=baths&hold=1&auto=1',tag:'boxing',args:['--ww-hidden','--mute-audio']});
try{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))});
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 mkdirSync('shots/milestones',{recursive:true});
 await p.exposeFunction('clubShot',async id=>{
  const image=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1360}).toJPEG(92).toString('base64')
  });
  writeFileSync('shots/milestones/boxing-'+id+'.jpg',Buffer.from(image,'base64'))
 });
 const result=await p.evaluate(async()=>{
  const g=window.__game,{player:P,input:I,city:c}=g;
  const R=c.progression,club=c.boxing,draw=g.render,ai=g.ai.update;
  const log={scores:[],rewards:[],shots:[],issues:[],memory:[]};
  const check=(v,m)=>{if(!v)throw Error(m)};
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const shot=async id=>{
   g.render(1/60);await wait(250);
   await window.clubShot(id);log.shots.push(id)
  };
  const key=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,cancelable:true}));
  const tap=code=>{key(code,true);key(code,false)};
  const shown=()=>document.querySelector('#chala');
  const poll=async ok=>{for(let i=0;i<300&&!ok();i++)await wait(15);return !!ok()};
  const purse=()=>[R.cash,R.xp,R.claimed('chala:first-bout')];
  const controls=new Set();
  const set=(code,on)=>{
   if(controls.has(code)===on)return;
   if(on)controls.add(code);else controls.delete(code);
   key(code,on)
  };
  const release=()=>{for(const code of controls)set(code,false)};
  async function enter(){
   check(g.state==='playing'&&/Chala/i.test(P.promptText),'missing club prompt');
   I.tap('interact');g.step(.085);
   check(await poll(shown),'door did not open');
   check(g.state==='shopping'&&club.active,'fight must suspend play')
  }
  async function leave(){
   release();tap('Escape');
   check(await poll(()=>!shown()&&!club.active&&g.state==='playing'),'Escape failed');
   check(g.render===draw,'street render hook not restored');
   I.clear();g.step(.4)
  }
  async function round(n){
   tap('Enter');g.render(1/30);
   const b=club.bout;
   check(b&&!b.result,'fight not started');
   let tell=false,reply=false;
   for(let i=0;i<2000&&!b.result;i++){
    // Opening exchange uses a directional slip. Later exchanges exercise
    // the timed high guard. No mutation of fighter state or result.
    const slip=n===0&&b.you===0;
    const defend=(b.phase==='windup'&&b.t>=(slip?.55:.93))||(b.phase==='strike'&&b.t<.5);
    set('KeyA',defend&&slip&&b.move==='left');
    set('KeyD',defend&&slip&&b.move!=='left');
    set('Space',defend&&!slip);
    set('KeyF',b.open>0);
    g.render(1/30);
    if(!n&&!tell&&b.phase==='windup'&&b.t>.66){
     await shot('tell');tell=true
    }
    if(!n&&!reply&&b.punch>.7){await shot('counter');reply=true}
   }
   release();log.scores.push([b.result,b.you,b.them,b.remaining]);log.rewards.push(purse());
   check(b.result==='win'&&b.you===8&&b.them===0,'input-driven match failed');
   if(!n)await shot('result');
   log.memory.push({...g.renderer.info.memory,calls:g.renderer.info.render.calls,triangles:g.renderer.info.render.triangles})
  }
  try{
   check(!g.errors.length&&club,'missing club');
   if(g.state==='paused')g.setState('playing');
   g.step(.25);g.ai.update=()=>{};
   if(!g.weapons.holstered)I.tap('holster');
   g.step(.4);
   for(const phase of ['scout','descend','clear','flag'])g.story.advance(phase);
   g.step(.65);g.story.hush();check(g.story.roaming,'could not stage free roam');
   const {x,z}=club.locations[0];
   for(const [dx,dz] of [[.9,-1.3],[.65,-.92],[.38,-.78]]){
    const feet=new g.THREE.Vector3(x+dx,g.world.groundAt(x+dx,z+dz)+.08,z+dz);
    P.teleport(feet,Math.atan2(dx,dz));P.pitch=-.24;
    g.step(.8);
    if(/Chala/i.test(P.promptText))break
   }
   // Campaign phase advancement alone can leave an uncleared post by the
   // door. Match an actual post-flag scene without bypassing canTravel().
   if(!g.canTravel()){
    for(const e of g.ai.enemies)if(e.actor?.root)e.actor.root.visible=false;
    log.stagedGuards=g.ai.enemies.length;g.ai.enemies.length=0;g.step(.4)
   }
   log.prompt=P.promptText;
   await shot('door');
   const start=P.pos.clone(),hp=P.health,[cash,xp]=purse();
   await enter();await shot('intro');
   tap('Enter');g.render(.05);const t=club.bout.remaining;
   window.dispatchEvent(new Event('blur'));g.render(.1);check(club.bout.remaining===t,'blur advanced clock');
   await leave();check(!R.claimed('chala:first-bout'),'early exit paid');
   await enter();
   await round(0);await leave();
   check(R.cash===cash+45&&R.xp===xp+85&&R.claimed('chala:first-bout'),'first payout');
   await enter();await round(1);await leave();
   check(R.cash===cash+45&&R.xp===xp+85,'duplicate payout');
   await enter();tap('Enter');g.render(.05);
   const passive=club.bout;
   for(let i=0;i<600&&!passive.result;i++)g.render(.08);
   log.scores.push([passive.result,passive.you,passive.them,passive.remaining]);
   check(passive.result==='loss'&&passive.you===0&&passive.them===8,'standing still did not lose');
   await shot('loss');await leave();
   check(R.cash===cash+45&&R.xp===xp+85,'loss changed purse');
   check(P.health===hp&&P.pos.distanceTo(start)<.4&&P.mode==='walk','street player state changed');
   await shot('exit')
  }catch(e){
   log.failure=e.stack;log.where={state:g.state,roaming:g.story?.roaming,active:club?.active,prompt:P.promptText,pos:P.pos.toArray(),quiet:g.canTravel(),angle:P.yaw,bout:club?.bout?.phase,overlay:shown()?.textContent?.slice(0,190)};
   await shot('failure')
  }finally{g.ai.update=ai;release();I.clear()}
  return {...log,errors:g.errors}
 });
 console.log(JSON.stringify(result));assert.ok(!result.failure);assert.deepEqual([...errors,...result.errors,...result.issues],[])
}finally{await close()}

