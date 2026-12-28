import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Scene} from 'three';
import {installJobs} from '../src/city/jobs.js';

function fixture(){
 const events=[],pos=new Vector3();
 let visible=true,key=true,ammo=0,saves=0;
 const player={pos,mode:'walk',grounded:true,eye:()=>pos,medkits:2,maxMedkits:3};
 const jobs=installJobs({
  player,world:{groundAt:()=>0},scene:new Scene(),state:'playing',
  city:{save(){saves++;return true}},physics:{lineOfSight:()=>visible},
  input:{down:a=>a==='interact'&&key},ui:{subtitle(){},toast(){}},
  bus:{emit:(k,v)=>events.push([k,v])},
  weapons:{addAmmo(){ammo++},owns:()=>true,attach:()=>true}
 });
 return {jobs,pos,player,events,advance(seconds){for(let i=0;i<seconds*30;i++)jobs.update(1/30)},
  see(v){visible=v},press(v){key=v},get saves(){return saves},get ammo(){return ammo}};
}
test('Roll call needs a continuous hold on foot with reach and line of sight',()=>{
 const f=fixture();
 f.pos.set(-280,0,-278);
 f.player.mode='drive';f.advance(2);
 f.player.mode='walk';f.see(false);f.advance(2);
 f.see(true);f.advance(.8);f.press(false);f.advance(.2);f.press(true);f.advance(.8);
 assert.equal(f.jobs.snapshot().bits,0);
 f.advance(1);assert.equal(f.jobs.snapshot().bits,1);assert.equal(f.saves,1);
});
for(const reversed of [true,false])test('Two repeater orders and save/restore, Vera first = '+reversed,()=>{
 const f=fixture();
 f.pos.set(-280,0,-278);f.advance(2);
 const order=[[-288,-424],[-316,-515]];
 if(reversed)order.reverse();
 for(const [x,z] of order){
  f.pos.set(x,0,z);f.advance(4);
  f.jobs.restore(f.jobs.snapshot());
 }
 assert.equal(f.events.filter(([k])=>k==='city:transmission').length,2);
 assert.equal(f.jobs.target().x,-447);
 f.pos.set(-447,0,-290);f.advance(5);
 assert.equal(f.jobs.target(),null);assert.equal(f.ammo,1);assert.equal(f.player.medkits,3);
 f.jobs.restore(f.jobs.snapshot());f.advance(5);assert.equal(f.ammo,1);
 f.jobs.restore({bits:12});assert.equal(f.jobs.target().x,-280);
});
