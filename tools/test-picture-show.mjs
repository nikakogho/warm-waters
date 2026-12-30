// node tools/gpu.mjs tools/test-picture-show.mjs [--keys]
// Stage district receipts, dusk and a pavement start. Walk beneath the
// striped rug, repair the projector with E and turn to see all four slides.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';

const dir='shots/picture-show';
mkdirSync(dir,{recursive:true});
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1&auto=1',tag:'besiki',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.exposeFunction('pictureStill',async name=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(93).toString('base64')
  });
  writeFileSync(dir+'/'+name+'.jpg',Buffer.from(data,'base64'))
 });
 const result=await p.evaluate(async keys=>{
  const g=window.__game,{city:c,input:i,player:P}=g,t=c.pictureShow;
  const {wait,look,walk}=(await import('/src/player/tests/ghost.js')).controls(g);
  const yard=g.world.uptown.courtyards.find(q=>q.id==='besiki');
  const aim=q=>{const d=q.clone().sub(P.eye());look(q.x,q.z,Math.atan2(d.y,Math.hypot(d.x,d.z)));wait(.22)};
  const go=(d,x)=>{const q=yard.at(d,x);walk(q.x,q.z,.21)};
  const draw=g.render,views=[],events=[];
  const fixed=()=>c.progression.claimed('besiki:projector');
  const snap=async name=>{
   for(let j=0;j<5;j++)draw(1/30);
   await new Promise(ok=>setTimeout(ok,200));await window.pictureStill(name);
   views.push({name,hour:c.weather.hour,pos:P.pos.toArray(),playing:t.playing,frame:t.frame,receipt:fixed(),alert:g.ai.alert,prompt:P.promptText})
  };
  g.bus.on('interact',q=>events.push(q.id));
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  try{
   wait(.45);g.render=()=>{};
   for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
   wait(6);if(!g.weapons.holstered)i.tap('holster');wait(.7);
   check(g.story.roaming&&!P.godMode&&g.weapons.holstered,'Need ordinary roaming');
   c.war.win('rustaveli');c.progression.award('side.film',{});c.weather.restore({time:19.1});wait(1);
   const home=P.pos.clone(),q=yard.at(18,0,.08);
   P.teleport(q,yard.yaw);wait(.65);await snap('gate');
   go(23,0);go(27,-1);aim(yard.at(27,-2.44,1.06));await snap('repair');
   check(!fixed()&&!t.playing&&P.promptText,'Repair prompt missing');
   i.set('interact',true);wait(.45);check(!fixed(),'Repair was instant');
   wait(.7);i.clear();wait(.2);
   check(fixed()&&t.playing,'No projection');
   aim(t.screen);
   for(let n=0;n<4;n++){
    if(n)wait(5);
    await snap('slide-'+n);check(t.frame===n,'Missing slide '+n)
   }
   wait(5);await snap('end');
   check(!t.playing&&t.frame===-1,'Projection did not finish');
   P.teleport(home,0);wait(.7);
   check(!t.playing&&fixed(),'Repair lost on stream out');
   P.teleport(q,yard.yaw);wait(.8);go(24,0);wait(.45);
   check(t.playing&&fixed(),'Projection did not restart');
   if(keys){
    // An independent court in Sololaki. Exercise both the conversation
    // and one of its real hook prompts before leaving the same session.
    const garden=g.world.uptown.courtyards.find(q=>q.id==='lermontovi');
    const at=(d,x,h)=>garden.at(garden.start+d,x,h);
    c.war.win('stairs');c.weather.restore({time:16});
    P.teleport(at(3.4,0,.08),garden.yaw);wait(3);aim(at(3.4,-1.6,1.4));
    await snap('maia');i.tap('interact');wait(1.2);await snap('request');wait(5);
    check(events.includes('key-maia'),'Maia did not answer');
    const target=at(0,.4);walk(target.x,target.z,.2);aim(at(0,1.805,1.39));
    await snap('plaque');i.set('interact',true);wait(1);i.clear();wait(.2);await snap('ring');
    check(c.progression.claimed('keys:gate')&&!c.progression.claimed('keys:maia'),'No unique key receipt')
   }
   return {views,events,errors:g.errors}
  }catch(e){if(t)await snap('failure');return {views,events,error:e.stack,errors:g.errors}}
  finally{i.clear();g.render=draw}
 },process.argv.includes('--keys'));
 console.log(JSON.stringify(result));
 assert.deepEqual([...errors,...result.errors],[]);assert.ok(!result.error,result.error)
}finally{await close()}
