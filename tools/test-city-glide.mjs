// Stage one arrival at the city relay. Freeze enemy decisions to isolate the
// radio, departure, prompt and collision tests from combat and search state.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const {p,close}=await open({page:'?city=1&survey=1&cityMast=1&mission=stairs&auto=1&hold=1',tag:'mast-glide',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:240000});
 const {shots,...r}=await p.evaluate(()=>{
  const g=window.__game,P=g.player,I=g.input;
  if(g.errors.length)throw Error(g.errors.join());
  const render=g.render,shots={},events=[],C=g.city.chapters,h=g.world.uptown.mast;
  if(!C.mast||!h)throw Error('Missing city tower');
  const shot=name=>{
   for(let i=0;i<3;i++)render(.016);
   shots[name]=g.renderer.domElement.toDataURL('image/jpeg',.84).split(',')[1]
  };
  g.step(.4);g.render=()=>{};g.ai.update=()=>{};
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  C.restore({done:['winter','cups','vera','rustaveli'],mast:{running:true,phase:'radios'}});
  g.bus.on('player:flight',({phase,pos})=>events.push([phase,...pos.toArray()]));
  const rescue=P._.move.rescues.length;
  P.teleport(h.at(-6.1,.75,70.05),Math.PI/2);P.pitch=-.25;g.step(.45);
  const before=P.promptText,hp=P.health;
  P.yaw=Math.atan2(-1.2,1.25);P.pitch=-.32;g.step(.2);
  const pickup=P.promptText;
  I.set('interact',true);g.step(1.3,1/60);I.clear();g.step(.2);
  P.yaw=Math.PI/2;P.pitch=-.25;g.step(.3);
  const launch=P.promptText;
  I.set('interact',true);g.step(.68,1/60);I.clear();
  let cue;
  for(let i=0;i<1100&&P.mode==='flight';i++){
   if(!cue&&P.flight.hint.includes('OPEN PARACHUTE')){cue=P.pos.y;I.tap('jump')}
   if(cue&&i%10===0&&P.flight.inflation===1&&!shots.chute)shot('chute');
   g.step(1/30,1/30)
  }
  g.step(.4);shot('landing');
  return {shots,before,pickup,launch,phase:C.mast.phase,events,cue,rescues:P._.move.rescues.length-rescue,
   state:g.state,mode:P.mode,grounded:P.grounded,hp,health:P.health,point:P.pos.toArray(),
   gap:P.pos.distanceTo(h.at(-195,12)),target:C.target(),errors:g.errors}
 });
 console.log(JSON.stringify(r));mkdirSync('shots/milestones',{recursive:true});
 for(const [name,data] of Object.entries(shots))writeFileSync('shots/milestones/city-glide-'+name+'.jpg',Buffer.from(data,'base64'));
 assert.deepEqual(r.errors,[]);assert.equal(r.state,'playing');assert.equal(r.phase,'out');
 assert.doesNotMatch(r.before||'',/wingsuit/i);assert.match(r.pickup,/relay radio/i);assert.match(r.launch,/wingsuit/i);
 assert.deepEqual(r.events.map(e=>e[0]),['launch','chute','land']);
 assert.ok(r.cue>366&&r.cue<=366.4);
 assert.equal(r.mode,'walk');assert.ok(r.grounded);assert.equal(r.health,r.hp);
 assert.equal(r.rescues,0);assert.ok(r.gap<16);
 assert.match(r.target.label,/operator/i)
}finally{await close()}
