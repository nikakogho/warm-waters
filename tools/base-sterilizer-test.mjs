import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {EventEmitter} from 'node:events';
import {createInteract} from '../src/player/interact.js';
import {installBaseSterilizer} from '../src/city/base-sterilizer.js';
import {ledger} from '../src/city/progression.js';

function trial({replayId,full=true}={}){
 const bus=new EventEmitter(),progression=ledger(),sites=['vera','stairs'].map((id,i)=>({
  id,captured:true,at:(x,z,y=0)=>new THREE.Vector3(x+300*i,25+y,z)
 }));
 const player={alive:true,mode:'walk',grounded:true,health:45,medkits:0,maxMedkits:3,
  pos:sites[0].at(18,-42),yaw:-Math.PI/2,pitch:0};
 let down=false,saves=0;
 const g={THREE,player,bus,replayId,state:'playing',world:{uptown:{survey:full},markers:{}},
  city:{bases:{sites},progression,prototypes:{has:id=>id==='vera'},occupation:{},life:{},requestSave(){saves++}},
  mission:{id:'stairs'},story:{roaming:true},ai:{alert:'calm'},physics:{lineOfSight:()=>true},
  input:{down:key=>key==='interact'&&down,pressed:()=>false}};
 const interact=createInteract(g,player,{},{});
 const device=installBaseSterilizer(g);
 const hold=(frames,pressed=true)=>{
  down=pressed;
  for(let i=0;i<frames;i++)interact.update(1/30)
 };
 const reset=()=>{interact.reset();bus.emit('reset')};
 reset();
 return {device,g,hold,sites,p:player,progression,reset,get saves(){return saves}}
}
test('Vera sterilizer packs exactly one dressing after a real hold without healing or duplicating pickups',()=>{
 const t=trial(),{p,progression,hold}=t;
 hold(89);
 assert.equal(progression.cash,125);
 assert.equal(p.medkits,0);
 assert.match(p.promptText,/₾18/);
 hold(100);
 assert.equal(progression.cash,107);
 assert.equal(p.health,45);assert.equal(p.medkits,1);assert.equal(t.saves,1);
 assert.match(p.promptText,/cooling/);
 assert.equal(progression.xp,0)
});
test('Shared cooldown travels between labs and survives a save, reset and paused time',()=>{
 const {device,p,g,sites,hold,reset}=trial();
 hold(95);device.update(30);const save=JSON.parse(JSON.stringify(device.snapshot()));
 assert.equal(save.left,90);
 reset();device.restore(save);
 p.pos.copy(sites[1].at(-18,-42));p.yaw=Math.PI/2;
 g.state='paused';device.update(100);g.state='playing';
 device.update(NaN);device.update(Infinity);device.update(-4);device.update(89);
 hold(100);assert.equal(p.medkits,1);assert.match(p.promptText,/cooling/);
 device.update(1);hold(100);assert.equal(p.medkits,2);
 device.restore({left:900});assert.equal(device.snapshot().left,120);
 device.restore();assert.equal(device.snapshot().left,0)
});
test('Capture and extraction both required. No bench in replays, compact, chapters or a hostile city',()=>{
 for(const config of [{full:false},{replayId:'stairs'}]){
  const {p,hold}=trial(config);hold(100);assert.equal(p.medkits,0)
 }
 for(const change of [
  t=>t.sites[0].captured=false,t=>t.g.city.prototypes.has=()=>false,t=>t.g.city.chapters={inside:true},
  t=>t.g.city.occupation.wanted=true,t=>t.g.city.life.alerted=true,t=>t.g.ai.alert='combat',
  t=>t.g.story.roaming=false,t=>t.p.mode='drive',t=>t.p.healing=1,t=>t.p.pos.z+=4
 ]){
  const t=trial();t.hold(89);change(t);t.hold(10);
  assert.equal(t.progression.cash,125,String(change));assert.equal(t.p.medkits,0)
 }
});
test('No spend if the bag fills or the player cannot pay',()=>{
 const {p,progression,hold}=trial();
 p.medkits=p.maxMedkits;hold(100);
 assert.equal(progression.cash,125);assert.equal(p.medkits,p.maxMedkits);
 p.medkits=0;progression.spend(108);hold(100);
 assert.equal(progression.cash,17);assert.equal(p.medkits,0);assert.match(p.promptText,/Need ₾18/)
});
