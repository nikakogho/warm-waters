import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {crossings,streetFixtures,paintCrossings} from '../src/city/pavement.js';
import {makeSurvey,buildRibbon} from '../src/city/ribbon.js';
const data=JSON.parse(fs.readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url)));
const {roads,distance}=makeSurvey(data);
const fixtures=streetFixtures(roads,distance),sites=crossings(roads);
test('survey street equipment leaves both pedestrian strips and traffic clear',()=>{
 assert.ok(fixtures.length>=200&&fixtures.length<240);
 for(const [i,{x,z,kind,yaw}] of fixtures.entries()){
  const span=kind==='bench'?.88:.18;
  for(const t of [-span,0,span]){
   assert.ok(distance(x+t*Math.cos(yaw),z-t*Math.sin(yaw))>13.6)
  }
  for(let j=0;j<i;j++)assert.ok(Math.hypot(fixtures[j].x-x,fixtures[j].z-z)>=7)
 }
});
test('crossings link opposite pavements and do not cut through furniture',()=>{
 assert.equal(sites.length,40);
 for(const {x,z,dx,dz} of sites){
  for(const side of [-1,1]){
   const a=x-dz*side*11,b=z+dx*side*11;
   assert.ok(distance(a,b)>10.8);
   assert.ok(fixtures.every(q=>Math.hypot(q.x-a,q.z-b)>2.7))
  }
 }
});
test('markings face upwards and remain flush on the station grade',()=>{
 const noop={quad(){}};
 const u=buildRibbon({heightAt:()=>8.52},noop,noop,null,null,data);
 let min=Infinity,max=-Infinity,count=0;
 paintCrossings({quad(a,b,c,d){
  count++;
  assert.ok((b[2]-a[2])*(d[0]-a[0])>(b[0]-a[0])*(d[2]-a[2]));
  for(const [v,w] of [[a,c],[a,b],[b,c],[c,d],[d,a]]){
   const dy=(v[1]+w[1])/2-u.ground((v[0]+w[0])/2,(v[2]+w[2])/2);
   min=Math.min(min,dy);max=Math.max(max,dy)
  }
 }},roads,u.ground);
 assert.equal(count,26*sites.length);
 assert.ok(min>.001&&max<.049,'paint offset '+[min,max])
});
test('parking shoulders leave the pavement, striped crossings and side streets clear',()=>{
 const marks=[];
 const u=buildRibbon({heightAt:()=>8.52},{quad(a,b,c,d,layer,color){
  if(color===0xe1dece)marks.push([a,b,c,d])
 }},{quad(){}},null,null,data);
 assert.ok(marks.length>750&&marks.length<950);
 for(const [a,b,c,d] of marks){
  assert.ok((b[2]-a[2])*(d[0]-a[0])>(b[0]-a[0])*(d[2]-a[2]));
  const x=(a[0]+c[0])/2,z=(a[2]+c[2])/2;
  assert.ok(u.kerb(x,z)>6.7&&u.kerb(x,z)<7.1);
  assert.ok(Math.abs((a[1]+c[1])/2-u.ground(x,z))<.055);
  for(const q of sites)if(Math.hypot(q.x-x,q.z-z)<11){
   assert.ok(Math.abs((q.x-x)*q.dx+(q.z-z)*q.dz)>4.4)
  }
 }
});
