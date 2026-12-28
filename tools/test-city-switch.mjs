// Mechanical campaign handoff. Scripted kills and staging, actual flag and meeting inputs.
// Run separately from test-city.mjs which exercises driving and walking.
import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
const {p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1',tag:'citySwitch',args:['--mute-audio','--ww-hidden']});
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
const ready=()=>p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000,polling:125});
try{
 await ready();
 const before=await p.evaluate(()=>{
  const g=window.__game,{player:P,world:w,ai,input:I,story:S,weapons:W}=g;
  const check=(ok,s)=>{if(!ok)throw Error(s+' '+JSON.stringify({state:g.state,phase:S.phase,mission:g.mission.id,prompt:P.promptText,errors:g.errors}))};
  check(w.MAP?.city&&g.city&&P.isReal&&ai.isReal&&S.isReal&&W.isReal,'Expected full campaign');
  if(g.state==='paused')g.setState('playing');
  const draw=g.render;g.render=()=>{};
  const stats={};
  try{
   const step=t=>g.step(t,1/60);
   const m=w.markers;
   const standalone='warm-water-checkpoint:baths';
   localStorage.setItem(standalone,'standalone-marker');
   step(.3);
   const north=m.enemySpawns.find(e=>e.id==='north2')?.pos;
   check(Math.abs(north?.x+22.5)<1,'Baths watchtower');
   check(m.alarms.length===2&&m.cages.length===3,'Wrong Baths fixtures');
   check(!w.lightAt||w.lightAt(P.pos)<0,'Outdoor daylight became bunker darkness');
   stats.baths=ai.enemies.filter(e=>e.alive&&!e.streetPost).length;
   check(stats.baths===g.mission.enemies.length,'Baths roster');
   for(const e of [...ai.enemies])if(e.alive&&!e.streetPost)ai.kill(e,{by:'player',weapon:'ak',part:'body'});
   step(2);
   check(S.canRaiseFlag,'Garrison clear');
   check(ai.enemies.filter(e=>e.alive&&e.streetPost).length===10,'Northern posts stayed on duty');
   const f=m.flag.pos;
   P.teleport(f.clone().add(new g.THREE.Vector3(0,.15,1)));
   P.yaw=P.pitch=0;step(.45);
   I.set('interact',true);step(3.25);I.set('interact',false);step(.65);
   check(g.state==='playing'&&S.roaming&&!S.canRaiseFlag,'Expected roaming after flag');
   const start=w.layoutOf('stairs').playerSpawn;
   P.teleport(start.pos.clone().add(new g.THREE.Vector3(0,.1,0)));
   P.yaw=start.yaw;step(.75);
   check(g.mission.id==='baths'&&S.roaming,'Started without E');
   const pos=P.pos.clone();
   const car=()=>g.vehicles.cars.find(c=>c.id==='baths-scout');
   car().health-=27;stats.car=car().health;
   const loadout=()=>W.slots.map(s=>[s.id,s.mag,s.reserve]);
   W.slots[0].mag=2;P.medkits=1;P.rocks=1;P.health=73;
   stats.gear=loadout();
   I.set('interact',true);step(.05);I.set('interact',false);step(.1);
   check(g.world===w&&g.state==='playing'&&g.mission.id==='stairs'&&!S.roaming,'Stairs did not start in place');
   check(P.pos.distanceTo(pos)<.5,'Player displaced');
   check(car().health===stats.car,'Scout damage lost');
   check(P.medkits===1&&P.rocks===1&&P.health>=73&&P.health<80,'Player supplies or HP reset');
   check(JSON.stringify(loadout())===JSON.stringify(stats.gear),'Weapons reset');
   const sniper=w.markers.enemySpawns.find(e=>e.id==='sniper')?.pos;
   check(Math.abs(sniper?.x+317)<1,'Sololaki watchtower');
   check(w.markers.alarms.length===3&&!w.markers.cages.length&&w.markers.radios.length===3&&w.markers.generator,'Wrong Stairs fixtures');
   stats.stairs=ai.enemies.filter(e=>e.alive&&!e.streetPost).length;
   check(stats.stairs===g.mission.enemies.length,'Stairs roster');
   step(1);
   g.city.save();
   const save=JSON.parse(localStorage.getItem('ww.city.v1'));
   check(save?.mission==='stairs'&&S.checkpoint.valid(save.checkpoint),'Missing Stairs save');
   check(localStorage.getItem(standalone)==='standalone-marker','Replaced standalone checkpoint');
   check(!g.errors.length,'Runtime errors');
   stats.pos=save.checkpoint.player.pos;stats.hp=save.checkpoint.player.health;stats.phase=S.phase;
   return stats
  }finally{g.render=draw}
 });
 console.log('Switch:',before);
 await p.goto(new URL('?city=1&mission=stairs&diff=rebel&auto=1&hold=1',p.url()).href);
 await ready();
 const after=await p.evaluate(()=>{
  const g=window.__game,P=g.player;
  return {phase:g.story.phase,mission:g.mission.id,roaming:!!g.story.roaming,pos:P.pos.toArray(),
   health:P.health,car:g.vehicles.cars.find(c=>c.id==='baths-scout').health,
   gear:g.weapons.slots.map(s=>[s.id,s.mag,s.reserve]),
   standalone:localStorage.getItem('warm-water-checkpoint:baths'),errors:g.errors};
 });
 console.log('Reload:',after);
 assert.equal(after.mission,'stairs');assert.equal(after.roaming,false);
 assert.equal(after.phase,before.phase);assert.equal(after.health,before.hp);
 assert.equal(after.car,before.car);assert.deepEqual(after.gear,before.gear);
 assert.ok(Math.hypot(...after.pos.map((v,i)=>v-before.pos[i]))<.3,'Resume moved player');
 assert.equal(after.standalone,'standalone-marker');
 assert.deepEqual(after.errors,[]);
 assert.deepEqual(errors,[]);
}finally{await close()}
