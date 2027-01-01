// Staged handling and art QA. Real kerb E, throttle, steering, exit, damage and
// hijack restore. No combat or progression verdict. Market location follows car.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {open} from './lib/open.mjs';
import {capture} from './lib/vehicle-profile-views.mjs';
const expansion=process.argv.includes('--expansion');
const dir='shots/benchmark/profile-views/';
const additions={estate:'parked-0r673',crossover:'parked-0l1077'};
fs.mkdirSync(dir,{recursive:true});
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'profile-views',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:240000});
 await p.evaluate(async()=>{
  const g=window.__game,P=g.player,S=g.vehicles,H=g.city.hijack,K=H.kerb,I=g.input;
  const {createMarket}=await import('/src/city/shop-market.js');
  const {parkedColor}=await import('/src/city/parked-cars.js');
  const step=t=>{const render=g.render;try{g.render=()=>{};g.step(t,1/60)}finally{g.render=render}};
  P.godMode=true;for(let i=0;i<6;i++)g.step(.03,.03);
  for(const e of g.ai.enemies)if(e.actor?.root)e.actor.root.visible=false;
  g.ai.enemies.length=0;
  for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);
  step(.65);g.story.hush();g.city.weather.advance((13-g.city.weather.hour+24)%24);
  const press=(key,time)=>{I.set(key,true);step(time);I.set(key,false);step(.12)};
  const load=s=>{H.restore(s);g.bus.emit('reset',{});step(.1)};
  window.trial={g,P,S,H,K,I,press,step,load,parkedColor,market:createMarket(g)};
 });
 // Collect the three other finishes of each model in the same session.
 if(expansion){
  const spots=await p.evaluate(()=>window.trial.K.row.flatMap(q=>{
   const {K,parkedColor}=window.trial,style=K.style(q.id);
   return ['estate','crossover'].includes(style)?[{id:q.id,style,color:parkedColor(q,style),x:q.x,z:q.z}]:[]
  }));
  for(const style of Object.keys(additions)){
   const list=spots.filter(q=>q.style===style);
   assert.equal(list.length,4);assert.equal(new Set(list.map(q=>q.color)).size,4);
   for(const q of list)if(q.id!==additions[style])await capture(p,style+'-'+q.id,q.id,'parked')
  }
  fs.writeFileSync(dir+'finishes.json',JSON.stringify(spots,null,2))
 }
 const rows=[];
 for(const [style,id] of Object.entries(expansion?additions:{...additions,exotic:'parked-0l1020',van:'parked-0r613',offroader:'parked-0l285',coupe:'parked-0r943',executive:'parked-iveria-executive'})){
  const r={style,id};rows.push(r);
  try{
   await capture(p,style,id,'parked');
   Object.assign(r,await p.evaluate(id=>{
    const {g,K,S,P,step,press,parkedColor}=window.trial,q=K.row.find(v=>v.id===id);
    for(const side of [id.startsWith('parked-0l')?1:-1,id.startsWith('parked-0l')?-1:1]){
     const x=q.x+Math.cos(q.yaw)*side*1.8,z=q.z-Math.sin(q.yaw)*side*1.8;
     P.teleport(new g.THREE.Vector3(x,q.y+.08,z));step(.21);
     const d=new g.THREE.Vector3(q.x,q.y+.7,q.z).sub(P.eye());
     P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));step(.18);
     const prompt=P.promptText;press('interact',.17);step(.42);
     const k=S.mine;if(!k)continue;
     P.yaw=k.body.yaw;P.pitch=0;step(.4);
     return {prompt,mine:k.id,position:[q.x,q.z],kerb:K.style(id),adopted:k.view.style,paint:k.m.paint,colour:k.m.color,expectedColour:parkedColor(q,K.style(id)),gone:K.gone.has(id),height:k.body.pos.y-q.y,ground:k.body.grounded,profile:k.body.profile.label}
    }
    return {kerb:K.style(id),prompt:P.promptText}
   },id));
   assert.equal(r.mine,id);assert.equal(r.adopted,style);
   await capture(p,style,id);
   Object.assign(r,await p.evaluate(()=>{
    const {S,I,step}=window.trial,b=S.mine.body,at=b.pos.clone();
    I.set('left',true);I.set('forward',true);step(.35);
    const steer=b.steer;I.set('left',false);step(.17);I.set('forward',false);
    return {steer,drove:b.pos.distanceTo(at),speed:b.speed}
   }));
   await capture(p,style,id,'motion');
   Object.assign(r,await p.evaluate(id=>{
    const {S,H,K,press,load,market}=window.trial,k=S.mine;
    press('jump',1.2);press('interact',.1);const exit=!S.mine;
    if(!exit)S.driver.leave({force:true});
    S.damage(k,24);S.puncture(k,1);
    const {x,z}=k.body.pos;
    const repair=market.offers({id:'car',x,z}).find(q=>q.key===id)?.detail;
    const snap=JSON.parse(JSON.stringify(H.snapshot()));load(null);load(snap);
    const cars=S.cars.filter(c=>c.id===id),a=cars[0];
    return {exit,repair,count:cars.length,after:a?.view.style,colourAfter:a?.m.color,health:k.health,hpAfter:a?.health,tyre:a?.body.wheels[1].air,hidden:K.gone.has(id)}
   },id));
   assert.ok(r.gone&&r.hidden&&r.exit&&r.repair&&r.steer>.05&&r.speed>.5&&r.drove>.25&&Math.abs(r.height-.62)<.15&&r.ground===4);
   assert.equal(r.count,1);assert.equal(r.after,style);assert.ok(r.health<320&&r.health>0);assert.equal(r.colour,r.expectedColour);assert.equal(r.colourAfter,r.colour);assert.equal(r.hpAfter,r.health);assert.equal(r.tyre,0);
  }catch(e){r.failure=String(e);await p.evaluate(()=>{const {S,load}=window.trial;if(S.mine)S.driver.leave({force:true});load(null)})}
  console.log(JSON.stringify(r));fs.writeFileSync(dir+(expansion?'expansion.json':'native.json'),JSON.stringify(rows,null,2))
 }
 assert.deepEqual(await p.evaluate(()=>window.__game.errors.map(String)),[]);
 assert.deepEqual(rows.filter(r=>r.failure).map(r=>r.id),[]);
}finally{await close()}
