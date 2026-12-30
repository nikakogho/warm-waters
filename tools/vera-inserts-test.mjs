import test from 'node:test';
import assert from 'node:assert/strict';
import {Bus} from '../src/core/bus.js';
import {veraInserts} from '../src/city/vera-inserts.js';
import {readFileSync} from 'node:fs';

function host(){
 const g={bus:new Bus(),state:'playing',player:{alive:true,eye:()=>({})},
  ai:{alert:'calm',enemies:[]},physics:{lineOfSight:()=>true}};
 const tape={playing:true,duration:100,time:0},log=[];
 const view=veraInserts(g,tape,()=>!g.outside,(id,second)=>log.push(id?id+Number(second):null));
 const at=t=>{tape.time=t;view.update();return log.at(-1)};
 return {g,tape,at,log}
}

test('listener views follow decoded tape time, hold only as long as the original shots and never drive the tape',()=>{
 const {at,tape,log}=host();
 assert.equal(at(39),undefined);
 assert.equal(at(39.21),'verasquare0');assert.equal(at(42),'verasquare1');
 assert.equal(at(43.81),null);assert.equal(at(53.51),'verastair0');
 assert.equal(at(57.91),null);assert.equal(at(86.21),'verakitchen0');
 assert.equal(at(89),'verakitchen1');assert.equal(at(91.41),null);
 tape.duration=80;assert.equal(at(31.37),'verasquare0');
 assert.equal(tape.time,31.37);assert.equal(log.length,9)
});

test('pause, walking out, damage, sight, incoming threat and reset hide the insert',()=>{
 for(const reason of ['combat','seen','visible','damage','exit','reset','pause','end']){
  const {at,g,log}=host();
  assert.equal(at(40),'verasquare0');
  if(reason==='combat')g.ai.alert='combat';
  if(reason==='seen'||reason==='visible'){
   g.ai.enemies.push({shelterGuard:true,alive:true,sees:reason==='seen'?1:0});
   g.physics.lineOfSight=()=>reason==='visible'
  }
  if(reason==='exit')g.outside=true;
  if(reason==='reset')g.bus.emit('reset');
  else if(reason==='pause')g.bus.emit('state',{state:'paused'});
  else if(reason==='damage')g.bus.emit('player:damaged',{});
  else if(reason==='end')g.bus.emit('broadcast:end',{});
  else at(41);
  assert.equal(log.at(-1),null,reason);
  if(['combat','seen','visible','damage'].includes(reason)){
   g.ai.alert='calm';g.ai.enemies=[];
   assert.equal(at(42),null);assert.equal(at(53.6),'verastair0')
  }
 }
});
test('only five small WebP stills ship',()=>{
 let bytes=0;
 for(const id of ['verasquare0','verasquare2','verastair0','verakitchen0','verakitchen2']){
  const buf=readFileSync(new URL('../assets/cine/'+id+'.webp',import.meta.url));
  assert.equal(buf.toString('ascii',8,12),'WEBP');bytes+=buf.length
 }
 assert.ok(bytes<125000)
})
