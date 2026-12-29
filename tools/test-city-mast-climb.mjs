// node tools/gpu.mjs tools/test-city-mast-climb.mjs [--live]
// Stage the previous chapters and the first ladder only. The geometric check
// starts with defeated guard receipts. --live keeps every real guard and
// intentionally attempts the same exposed route. Death fails that run.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

async function climb(live){
 const g=window.__game,{player:p,input:i,world:w,city:c}=g;
 const {controls}=await import('/src/player/tests/ghost.js');
 const {wait,walk,look}=controls(g),draw=g.render,photos={},events=[],steps=[];
 const mast=c.chapters.mast,site=w.uptown.mast;
 if(!site||!mast||p.godMode)throw Error('Missing live city mast or damage');
 const origin=site.at(0,0);
 const local=()=>p.pos.clone().sub(origin).toArray().map(x=>+x.toFixed(2));
 const photo=document.createElement('canvas'),source=g.renderer.domElement;
 photo.width=1152;photo.height=Math.round(photo.width*source.height/source.width);
 const mark=name=>{
  steps.push({name,pos:local(),phase:mast.phase,guidance:mast.target()?.label,hp:p.health,mode:p.mode,prompt:p.promptText,alert:g.ai.alert,guards:g.ai.enemies.filter(e=>e.mastGuard&&e.alive).length});
  draw(.033);photo.getContext('2d').drawImage(source,0,0,photo.width,photo.height);
  photos[name]=photo.toDataURL('image/jpeg',.89).split(',')[1]
 };
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const go=(x,z)=>walk(x+origin.x,z+origin.z,.33);
 const face=(x,z,pitch=0)=>{look(x+origin.x,z+origin.z,pitch);wait(.25)};
 const use=t=>{i.set('interact',true);wait(t);i.clear();wait(.35)};
 const rescues=p._.move.rescues.length;
 function ascend(n,phase){
  wait(.5);i.tap('interact');wait(.07);check(p.mode==='climb','Cannot start ladder '+n);
  i.set('forward',true);i.set('sprint',true);wait(16,()=>p.mode==='walk'||!p.alive);i.clear();wait(.4);
  check(p.alive,'Killed climbing toward deck '+n);
  check(p.mode==='walk'&&Math.abs(local()[1]-n)<.12&&p.grounded,'Missed deck '+n);
  mark('deck-'+n);
  check(mast.phase===phase,'Objective did not advance on ladder '+n)
 }
 let error;
 try{
  g.step(.4);g.render=()=>{};
  if(!g.weapons.holstered){i.tap('holster');wait(.5)}
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  c.chapters.restore({done:['winter','cups','vera','rustaveli']});
  if(!live)mast.guards.restore(Object.fromEntries(mast.guards.specs.map(s=>[s.id,{hp:0}])));
  g.bus.on('ai:sighting',e=>events.push([e.enemyId,local()]));
  mast.start();p.teleport(site.at(3,9.75,.04),0);p.pitch=.35;wait(.8);mark('base');
  check(mast.phase==='east','Missing base objective');
  check(live?steps[0].guards>0:steps[0].guards===0,'Wrong guard setup');
  ascend(23,'east');go(7,7);go(7,-3);go(8.6,-3);ascend(46,'west');
  go(6,-6);go(-6,-6);go(-7.6,-3);ascend(70,'radios');
  go(-5.8,-.5);face(-4.9,-.5,-.57);mark('relay');use(1.4);
  check(mast.phase==='out','Cannot collect relay');
  go(-6.5,3);face(-227,18,-.3);wait(.3);mark('rail');i.tap('interact');wait(.12);
  check(p.mode==='zip','Cannot board cable');
  wait(4);mark('cable');wait(24,()=>p.mode==='walk');wait(.7);mark('landing');
  check(p.mode==='walk'&&p.grounded&&p.pos.distanceTo(site.at(-227,18))<3,'Cable landing');
  go(-243,16);go(-266,18);go(-282,20);go(-300,23);go(-315,25.5);face(-317.3,26,-.1);mark('wheel');
  use(1.1);check(c.chapters.snapshot().done.includes('mast'),'Wheel delivery');
  mark('delivered');
  face(-352,7,-.08);mark('ridge')
 }catch(e){error=e.stack;mark('failed')}
 finally{g.render=draw;i.clear()}
 return {live,steps,events,error,errors:g.errors,rescues:p._.move.rescues.length-rescues,done:c.chapters.snapshot().done,photos}
}
const live=process.argv.includes('--live');
const {p,close}=await open({page:'?city=1&survey=1&cityMast=1&mission=stairs&auto=1&hold=1',tag:'city-mast-climb',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
 const {photos,...result}=await p.evaluate(climb,live);
 console.log(JSON.stringify(result));
 mkdirSync('shots/milestones',{recursive:true});
 for(const [name,image] of Object.entries(photos))writeFileSync('shots/milestones/city-climb-'+(live?'live-':'')+name+'.jpg',Buffer.from(image,'base64'));
 assert.deepEqual(result.errors,[]);assert.equal(result.rescues,0);assert.ok(!result.error,result.error)
}finally{await close()}
