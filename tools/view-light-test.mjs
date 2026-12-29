import test from 'node:test';
import assert from 'node:assert/strict';
import {weaponReflections} from '../src/weapons/mats.js';

const names=['steel','poly','wood','brass','cloth','skin','glass'];
function rig(){
 const ctx={scene:{environmentIntensity:.8},city:{chapters:{shelter:{inside:false}}},player:{pos:{}},world:{lightAt:()=>0},torch:{on:false}};
 const materials=Object.fromEntries(names.map(name=>[name,{envMapIntensity:name==='glass'?.9:.75}]));
 const step=weaponReflections(ctx,materials);
 const value=()=>materials.steel.envMapIntensity;
 const settle=()=>{for(let i=0;i<60;i++)step(1/60);return value()};
 return {ctx,materials,value,settle,step}
}
test('reflections follow weather, torch and room power without changing gameplay lighting',()=>{
 const {ctx,materials,value,settle,step}=rig(),day=settle();
 ctx.scene.environmentIntensity=.076;
 step(1/60);const first=value();
 const night=settle();
 assert.ok(day>first&&first>night&&night>0);
 ctx.scene.environmentIntensity=.8;ctx.city.chapters.shelter.inside=true;
 const dark=settle();
 ctx.torch.on=true;const torch=settle();
 ctx.world.lightAt=()=>1;const powered=settle();
 assert.ok(0<dark&&dark<night&&torch>dark&&powered>torch&&powered<day);
 ctx.city.chapters.shelter.inside=false;
 step(0);assert.equal(value(),powered);
 const restored=settle();
 assert.equal(restored,day);
 assert.ok(Math.abs(materials.glass.envMapIntensity/day-1.2)<1e-6);
 assert.equal(ctx.scene.environmentIntensity,.8);assert.equal(ctx.torch.on,true)
});
test('standalone underground and studio views can run without city systems',()=>{
 const {ctx,settle}=rig();
 delete ctx.city;delete ctx.torch;
 ctx.world.under=()=>1;
 const room=settle();
 delete ctx.world;delete ctx.scene.environmentIntensity;
 assert.ok(settle()>room)
});
