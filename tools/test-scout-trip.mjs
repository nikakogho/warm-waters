// Native city HUD, staged completed Stairs and placement at the parked scout.
// Pin through the regular directions handler. Enter, drive and stop with live input.
// node tools/gpu.mjs tools/test-scout-trip.mjs [--before]
import {open} from './lib/open.mjs';
import {roadTest} from './survey-driver.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

async function setup(test){
 const g=window.__game,{player:p,input:i,vehicles:v,world:w,city}=g;
 const {wait,look}= (await import('/src/player/tests/ghost.js')).controls(g);
 const k=v.cars.find(c=>c.id==='survey-scout'),driver=test(w.uptown.roads[0],[],{through:true});
 const f=city.forts.sites.find(s=>s.id==='prison'),draw=g.render;
 g.step(.4);g.render=()=>{};

 for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
 wait(.5);p.teleport(v.driver.spot(k));wait(.5);
 if(!g.weapons.holstered){i.tap('holster');wait(.5)}
 if(!g.weapons.holstered)throw Error('Could not stow before boarding');
 look(k.door.x,k.door.z,-.43);wait(.3);
 g.bus.emit('city:directions',f);
 const start={prompt:p.promptText,pin:city.pin,path:city.footpath?.length,roaming:g.story.roaming,clock:city.weather.hour};
 const rescues=p._.move.rescues.length,hp=p.health,carHP=k.health;
 i.set('interact',true);wait(.25);i.clear();wait(.45);
 if(v.mine!==k||v.driver.post||p.godMode||!start.roaming)throw Error('Invalid trip setup '+JSON.stringify(start));
 const compass=document.querySelector('[data-city-compass]'),yard=w.uptown.forts.find(t=>t.id==='prison');
 const zone=()=>document.querySelector('.zone-readout')?.innerText;
 const render=()=>{for(let j=0;j<4;j++)draw.call(g,.016)};
 // Leave normally, then stage either side of the live perimeter, inside last.
 window.onFoot=z=>{
  if(v.mine){i.tap('interact');wait(.4);if(v.mine)throw Error('Could not exit')}
  if(!g.weapons.holstered)throw Error("Drew during ride");
  p.teleport(yard.at(-14,z,.08),yard.yaw);p.pitch=0;wait(.65);render();
  return {z,zone:zone(),inside:yard.inside(p.pos.x,p.pos.z),alert:g.ai.alert,errors:g.errors}
 };
 const ticks=()=>g.step(.015,1/30);
 window.tripToYard=metre=>{
  while(driver.index<metre){
   const a=driver.action(k.body);
   if(!a||!p.alive||v.mine!==k||g.state!=='playing')throw Error('Lost scout at '+driver.index);
   for(const name in a)i.set(name,a[name]);
   ticks()
  }
  if(metre===300){i.clear();i.set('jump',true);wait(2.7);i.clear()}
  render();
  const residents=[...city.life.walkers,...(city.life.crossings||[])].flatMap(w=>w.actors||[]).map(a=>a.root).filter(o=>o.visible);
  const dist=o=>Math.round(o.position.distanceTo(p.pos));
  // Projected torso with clear sight, not just an actor allocated nearby.
  const inFront=o=>{
   const pos=o.position.clone();pos.y+=1.2;
   const q=pos.clone().project(g.camera);
   return Math.max(Math.abs(q.x),Math.abs(q.y),Math.abs(q.z))<=1&&g.physics.lineOfSight(g.camera.position,pos)
  };
  const cars=city.life.traffic.map(a=>[a.id||a.mesh.name,dist(a.mesh),Math.round(a.s)]).sort((a,b)=>a[1]-b[1]);
  return {at:driver.index,speed:+k.body.speed.toFixed(1),guide:compass?.textContent,target:city.target()?.label,
   people:residents.length,near:residents.filter(o=>dist(o)<40).length,front:residents.filter(inFront).length,
   zone:zone(),closest:cars[0],health:[hp,p.health,carHP,k.health],alert:g.ai.alert,errors:g.errors,rescues:p._.move.rescues.length-rescues}
 };
 return start
}
const before=process.argv.includes('--before');
const {p,app,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'scout-trip',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:210000});
 const start=await p.evaluate('('+setup.toString()+')('+roadTest.toString()+')');
 console.log(start);assert.ok(start.path>1);
 mkdirSync('shots/milestones',{recursive:true});
 async function shot(s){
  await p.waitForTimeout(220);
  if(!before)await p.evaluate(()=>{
   const bounds=selector=>document.querySelector(selector)?.getBoundingClientRect();
   const nav=bounds('[data-city-compass]');
   if(nav?.height&&(bounds('.hud .status.on')?.bottom>nav.top||bounds('.lockhint.on')?.top<nav.bottom))
    throw Error('Route obscures alert or mouse guidance');
   if(window.__game.player.mode==='drive'&&document.querySelector('.field-hint:not([hidden])'))
    throw Error('Field guide shown to driver')
  });
  const jpg=await app.evaluate(async({BrowserWindow})=>{
   const img=await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true});
   return img.resize({width:1152}).toJPEG(89).toString('base64')
  });
  assert.ok(jpg);writeFileSync('shots/milestones/scout-trip-'+(before?'before-':'')+s+'.jpg',Buffer.from(jpg,'base64'))
 }
 const rows=[];
 for(const s of [10,100,150,175,200,250,270,300]){
  const row=await p.evaluate(m=>window.tripToYard(m),s);
  console.log(JSON.stringify(row));rows.push(row);await shot(s)
 }
 const foot=[];
 for(const z of [35,14,8.4]){
  const row=await p.evaluate(n=>window.onFoot(n),z);
  console.log(JSON.stringify(row));foot.push(row);await shot('foot-'+z)
 }
 for(const row of [...rows,...foot])assert.deepEqual(row.errors,[]);
 for(const row of rows){
  assert.equal(row.rescues,0);assert.equal(row.health[0],row.health[1]);assert.equal(row.health[2],row.health[3]);
  if(!before&&row.at<300){
   assert.equal(row.guide[0],{10:'↖',175:'↗'}[row.at]||'↑'); // it pulls out from the kerb
   assert.match(row.guide,/^[↑↗↖]\s+Detention yard\s+\d+ m by road/);
   assert.ok(Math.abs(parseInt(row.guide.match(/\d+/)[0])-(310-row.at))<6)
  }
 }
 if(!before){
  assert.ok(rows.some(r=>r.closest[1]<70&&r.at<175),'No local traffic on approach');
  assert.ok(rows.filter(r=>r.at<=250&&r.front>0).length>=3,'Opening road too empty');
  assert.match(rows.at(-1).guide,/Seize the prison records/);
  assert.match(foot[0].zone,/LIBERATED/);assert.match(foot[1].zone,/RESTRICTED NEARBY/);
  assert.match(foot[2].zone,/RESTRICTED$/m);assert.deepEqual(foot.map(r=>r.inside),[false,false,true])
 }
}finally{await close()}
