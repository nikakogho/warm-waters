// Actual replay URL, fresh profile. No teleport, simulated victory or direct
// mission start: walk through the same gate a campaign player uses.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {missionOf} from '../src/missions/index.js';

const id=process.argv.includes('--vera')?'vera':'cups';
const page='?city=1&survey=1&mission=stairs&auto=1&hold=1&skipIntro=1&diff=rebel&replay='+id+'&replayFresh=1';
const {p,close}=await open({page,tag:'replay-'+id,args:['--ww-hidden','--mute-audio']});
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
 const status=await p.evaluate(id=>{
  const g=window.__game,{world,city,nav,player,input}=g;
  if(!city?.chapters)throw Error('missing city or chapters');
  g.step(.65);
  const ch=city.chapters,start=player.pos.toArray(),next=ch.nextId,roaming=g.story.roaming;
  const slots=g.weapons.slots.map(s=>s.id).sort(),holstered=g.weapons.holstered;
  const alarmState=world.markers.alarms.every(a=>g.ai.alarmDisabled(a.id));
  const ambient=g.ai.enemies.filter(e=>e.alive&&!e.streetPost).map(e=>e.id);
  const before=ch.running;
  input.set('forward',true);g.step(1.5,1/60);input.clear();g.step(.75);
  const key='ww.replay.v1:survey:'+id+':ww.city.v1';
  const save=JSON.parse(localStorage.getItem(key));
  const module=id==='vera'?'shelter':'kitchen';
  return {state:g.state,mission:g.mission.id,next,roaming,start,before,end:player.pos.toArray(),alarmState,
   slots,holstered,ambient,inside:ch.inside,running:ch[module]?.running,saved:save?.chapters?.[module]?.running,
   same:g===window.__game&&g.city===city&&g.nav===nav&&g.world===world&&g.player===player&&!ch.snapshot().away,
   campaign:!!localStorage.getItem('ww.city.v1'),errors:g.errors}
 },id);
 console.log(id,status);
 assert.deepEqual(status.errors,[]);assert.deepEqual(errors,[]);
 assert.equal(status.state,'playing');assert.equal(status.mission,'stairs');
 assert.equal(status.next,id);assert.equal(status.before,false);assert.equal(status.roaming,true);
 assert.deepEqual(status.slots,[...missionOf(id).loadout.weapons].sort());
 assert.equal(status.holstered,true);assert.equal(status.alarmState,true);assert.deepEqual(status.ambient,[]);
 assert.equal(status.same,true);assert.equal(status.campaign,false);
 assert.equal(status.running,true);assert.equal(status.saved,true);
 assert.equal(status.inside,id==='vera')
}finally{await close()}
