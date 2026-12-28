// Hold the patrol in the street so sightlines remain fixed throughout the test.
// Player and escape car are staged. Holster, aim, binoculars and entry use input.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
const {p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1',tag:'carry',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000,polling:150});
 const start=await p.evaluate(async()=>{
  const g=window.__game,P=g.player,W=g.weapons,draw=g.render;
  const {controls}=await import('/src/player/tests/ghost.js'),{wait,look}=controls(g,1/60);
  g.step(1/120,1/60);g.step(1/120,1/60);
  P.godMode=true;
  const reports=[];
  g.bus.on('city:brandish',e=>reports.push({observer:e.observer,aim:e.aimed}));
  const apc=g.city.life.traffic[0];
  for(const a of g.city.life.traffic){a.speed=0;a.stop=15}
  window.probe={wait,look,reports};
  try{
   g.render=()=>{};wait(.25);
   P.teleport(new g.THREE.Vector3(-304,10.1,-390));
   look(apc.mesh.position.x,apc.mesh.position.z);wait(1.35);
   return {apc:apc.mesh.position.toArray(),player:P.pos.toArray(),drawn:!W.holstered,
    warning:document.querySelector('#city-watch:not([hidden])')?.textContent,
    heat:g.city.occupation.heat,reports}
  }finally{g.render=draw;draw(0)}
 });
 console.log('Warning',start);
 await p.screenshot({path:join(tmpdir(),'ww-carry.jpg')});
 const end=await p.evaluate(()=>{
  const g=window.__game,P=g.player,I=g.input,W=g.weapons,V=g.vehicles,draw=g.render;
  const {wait,look,reports}=window.probe,desk=g.city.occupation;
  try{
   g.render=()=>{};
   I.tap('holster');wait(2.5);
   const stowed=W.holstered&&!desk.wanted&&!reports.length;
   I.tap('holster');wait(1.65);const early=desk.wanted;
   wait(1);const ignored=desk.heat;
   I.set('aim',true);wait(.7);I.clear();wait(.2);const aimed=desk.heat;
   I.tap('binoculars');wait(.7);const binocs=P.binoculars&&desk.wanted;
   I.tap('binoculars');wait(.4);
   const car=V.cars.find(c=>c.id==='baths-scout');
   const side=V.driver.spot(car);
   if(side){
    P.teleport(side.clone());wait(.4);
    look(car.door.x,car.door.z,-.43);wait(.25);
    I.set('interact',true);wait(.3);I.clear();wait(.4)
   }
   return {stowed,early,ignored,aimed,binocs,driver:V.mine?.id,heat:desk.heat,
    radio:g.city.life.alerted,reports,errors:g.errors}
  }finally{I.clear();g.render=draw}
 });
 console.log('Escalation',end);
 assert.ok(start.drawn&&!start.heat&&!start.reports.length&&start.warning?.includes('Holster'));
 assert.ok(end.stowed&&!end.early&&end.ignored>=2&&end.aimed>=3&&end.radio);
 assert.ok(end.reports.some(r=>r.aim&&/^(boulevard-|post-)/.test(r.observer)));
 assert.ok(end.binocs&&end.driver==='baths-scout'&&end.heat>0);
 assert.deepEqual(end.errors,[])
}finally{await close()}
