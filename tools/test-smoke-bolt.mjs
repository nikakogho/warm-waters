// Campaign phase, wallet, pose, invulnerability and enemy AI staged.
// The arms offer, weapon input, projectile collision and sight test are live.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'screen',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:200000});
 const {image,...r}=await p.evaluate(async()=>{
  const g=window.__game,c=g.city,P=g.player,I=g.input,w=g.weapons;
  if(g.errors.length)return {errors:g.errors};
  const {createMarket}=await import('/src/city/shop-market.js');
  const {boulevardCircuit}=await import('/src/city/survey-life.js');
  const road=boulevardCircuit(g.world),v=road.pts[14],d=road.pts[16];
  g.step(.5);const draw=g.render;g.render=()=>{};
  P.godMode=true;g.ai.update=()=>{};
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  const tick=t=>g.step(t,1/60),tap=(key,t)=>{I.tap(key);tick(t)};
  tick(.5);P.teleport(new g.THREE.Vector3(v.x,g.world.groundAt(v.x,v.z)+.1,v.z),Math.atan2(v.x-d.x,v.z-d.z));
  P.pitch=-.15;
  if(w.holstered)tap('holster',.55);
  w.select('crossbow');tick(.85);
  const s=c.smokeBolt;
  c.progression.award('baths:rescue:c0',{xp:2800,cash:700});
  const market=createMarket(g),cash=c.progression.cash,bought=market.trade({id:'arms'},'smokeBolt');
  const out={bought,cost:cash-c.progression.cash,id:w.current.id,mode:P.mode,state:g.state,level:c.progression.level,
    available:s.available,roaming:g.story.roaming,errors:g.errors};
  if(!bought)return out;
  tap('smokeBolt',.17);out.armed=s.armed;
  const points=[];
  g.bus.on('noise',e=>{if(e.kind==='metal'&&e.radius===16)points.push(e.pos.clone())});
  tap('fire',1.05);out.impacts=points.length;out.consumed=!s.stocked;out.mag=w.current.mag;
  if(!points.length)return out;
  const center=points[0],a=center.clone(),b=center.clone();
  a.x-=5;b.x+=5;a.y+=1;b.y+=1;
  out.fromGround=center.y-g.world.groundAt(center.x,center.z);
  out.blocks=c.steam.blocks(a,b);
  draw(1/60);out.image=g.renderer.domElement.toDataURL('image/jpeg',.9);
  tick(5);out.clears=!c.steam.blocks(a,b);
  return out
 });
 console.log(r);
 if(image){
  mkdirSync('shots/milestones',{recursive:true});
  writeFileSync('shots/milestones/smoke-bolt.jpg',Buffer.from(image.split(',')[1],'base64'))
 }
 assert.deepEqual(r.errors,[]);assert.equal(r.cost,110);assert.equal(r.impacts,1);
 assert.ok(r.armed&&r.consumed&&r.blocks&&r.clears)
}finally{await close()}
