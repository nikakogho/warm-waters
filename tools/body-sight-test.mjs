// Regression: a guard 10 m away used to find a dropped body in seven 100 ms
// looks even when a cloud between them hid the player on the same sightline.
import assert from 'node:assert/strict';
import test from 'node:test';
import {Vector3 as V} from 'three';
import {look} from '../src/ai/perception.js';
import {crossesCloud} from '../src/city/pressure-bleed.js';
import {leafCover} from '../src/city/leaf-cover.js';
import {BOARD} from '../src/city/army-kit.js';

function watch({distance=10,height=1.6,screen,wall=false}={}){
 const body={pos:new V(0,0,-distance)},guard={type:'rifleman',state:'post',yaw:0,
  eye:new V(0,height,0),bodyT:0,awareness:0,calmT:0,lastSeen:-100};
 const calls=[];
 const A={ctx:{world:{},city:screen?{steam:screen}:undefined},P:{active:false},D:{},
  bodies:[body],los:()=>!wall,bodyFound:(e,b)=>calls.push(b)};
 const step=n=>{for(let i=0;i<n;i++)look(A,guard,.1)};
 return {guard,body,step,calls,A}
}
const cloud=(density=1,x=0,z=-5)=>({density,blocks(a,b){return crossesCloud(a,b,new V(x,0,z),this.density)}});

test('Steam delays discovery until it clears, then ordinary discovery time applies exactly once',()=>{
 const screen=cloud(),s=watch({screen});
 const seenAt=s.body.pos.clone().setY(.35);
 assert.ok(screen.blocks(s.guard.eye,seenAt));
 s.step(30);assert.equal(s.calls.length,0);assert.equal(s.guard.bodyT,0);
 assert.ok(!s.body.found&&!s.body.hidden);
 screen.density=0;s.step(6);assert.equal(s.calls.length,0);
 s.step(1);assert.deepEqual(s.calls,[s.body]);s.step(20);assert.equal(s.calls.length,1)
});

test('Clear, dimmed, grazing and out-of-segment rays retain the seven-look control',()=>{
 for(const screen of [undefined,cloud(0),cloud(.25),cloud(1,3.29),cloud(1,0,-16)]){
  const s=watch({screen});s.step(6);assert.equal(s.calls.length,0);
  s.step(1);assert.equal(s.calls.length,1)
 }
});

test('A cloud interrupts an unfinished look but cannot hide a body at arm’s length',()=>{
 const screen=cloud(0),s=watch({screen});
 s.step(5);assert.ok(s.guard.bodyT>0);
 screen.density=1;s.step(5);assert.equal(s.guard.bodyT,0);assert.equal(s.calls.length,0);
 const near=watch({screen:cloud(1,0,-.4),distance:.8});
 assert.equal(near.A.ctx.city.steam.blocks(near.guard.eye,near.body.pos.clone().setY(.35)),false);
 near.step(8);assert.equal(near.calls.length,1)
});

test('Physical cover, carried bodies and the existing 3.5 m concealment limit still apply',()=>{
 const wall=watch({wall:true,screen:cloud(0)});wall.step(30);assert.equal(wall.calls.length,0);
 for(const key of ['carried','hidden']){
  const s=watch({screen:cloud(0)});s.body[key]=true;s.step(30);assert.equal(s.calls.length,0);
  s.body[key]=false;s.step(7);assert.equal(s.calls.length,1)
 }
 const nearby=watch({distance:2.5});nearby.body.hidden=true;nearby.step(8);
 assert.equal(nearby.calls.length,1)
});

test('An elevated sightline can cross a tree crown or a sign, while street-level sight passes underneath',()=>{
 const [w,h,y]=BOARD;
 for(const [height,screen] of [
  [13.65,leafCover([[0,0,-5,10]])],
  [2*(y+h/2)-.35,leafCover([],[{x:0,z:-5,y,w,h,dx:0,dz:1}])]
 ]){
  const high=watch({height,screen}),street=watch({screen});
  const noScreen=watch({height});
  high.step(30);street.step(7);noScreen.step(30);
  assert.equal(high.calls.length,0);assert.equal(street.calls.length,1);assert.equal(noScreen.calls.length,1)
 }
});
