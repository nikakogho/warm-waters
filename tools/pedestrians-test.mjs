import assert from 'node:assert/strict';
import test from 'node:test';
import {Group,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {outside,streetCrowd} from '../src/city/pedestrians.js';
function scenario(n=1){
 const g={bus:new Bus(),player:{pos:new Vector3(6,0,0),mode:'walk'},
  city:{weather:{hour:11}},world:{groundAt:()=>0},vehicles:{cars:[]},weapons:{holstered:true},
  actors:{spawn:()=>({root:new Group(),setMove(speed){this.speed=speed},play(pose){this.pose=pose}})}};
 const walks=Array.from({length:n},(_,i)=>({x:0,z:i*4,dx:1,dz:0,phase:10,span:60,seed:i,pair:!i,side:1}));
 const tick=streetCrowd(g,walks);
 return {g,walks,w:walks[0],run(seconds){for(let i=0;i<30*seconds;i++)tick(1/30)}}
}
test('Rush hours and quieter overnight walks retain nearby actors across a shift',()=>{
 const {g,run,w,walks}=scenario(35);
 assert.ok(walks.filter(w=>outside(w,8)).length>walks.filter(w=>outside(w,2)).length*4);
 run(.5);assert.equal(walks.flatMap(q=>q.actors).length,10);
 g.city.weather.hour=23;run(1);assert.equal(w.actors.length,2);
 g.player.pos.x=78;run(1);assert.equal(w.actors.length,0)
});
test('Walking companions face each other, alternate speakers and continue',()=>{
 const {run,w}=scenario();
 run(3);const [a,b]=w.actors;
 assert.equal(a.pose,'talk');assert.equal(b.pose,'idle');
 assert.ok(Math.abs(a.root.position.distanceTo(b.root.position)-1.04)<.001);
 assert.equal(a.speed,0);
 assert.ok(Math.cos(a.root.rotation.y-b.root.rotation.y)<-.99);
 run(3.5);assert.equal(a.pose,'idle');assert.equal(b.pose,'talk');
 run(4);assert.ok(a.speed>1)
});
test('Reaction is local to the shot and interrupted conversations do not resume in danger',()=>{
 const {run,w,g}=scenario();
 run(3);g.bus.emit('shot',{pos:new Vector3(25,0,0),suppressed:true});run(.3);
 assert.equal(w.actors[0].speed,0);
 g.bus.emit('shot',{pos:new Vector3(25,0,0),by:'enemy'});run(.3);
 const a=w.actors[0];assert.equal(a.pose,'panic');assert.ok(a.speed>3);
 const x=a.root.position.x;run(.4);assert.ok(a.root.position.x<x)
});
test('Neighbours turn away from a vehicle approaching on the pavement',()=>{
 const {run,w,g}=scenario();
 g.vehicles.cars.push({body:{pos:new Vector3(22,0,0),speed:11,vel:new Vector3(-11,0,0)}});
 run(.4);assert.ok(w.actors[0].root.position.x<10);assert.equal(w.actors[0].pose,'panic')
});
