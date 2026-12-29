import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {buildRibbon,roadHeight} from '../src/city/ribbon.js';
import {spanLights} from '../src/city/span-lights.js';
import {surveyRoute} from '../src/ui/directory.js';

const data=JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url)));
const kerbs=[],C={quad(){}},B={quad(a,b,c,d,layer,color){
 if(color===0xf4e6ce)kerbs.push([a,b,c,d])
}};
const u=buildRibbon({heightAt:()=>8.52},B,C,null,null,data);

test('eight branches land on previously connected roads at the same elevation',()=>{
 const base=u.roads.flat(),same=([x,z])=>base.some(([a,b])=>a===x&&b===z);
 assert.equal(u.lanes.length,8);
 const labels=new Set();
 let metres=0;
 for(const {label,points,names} of u.lanes){
  labels.add(label);
  assert.equal(names.length,points.length-1,label);
  assert.ok(same(points[0])&&same(points.at(-1)),label);
  base.push(...points);
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],[a,b]=points[i],length=Math.hypot(a-x,b-z);
   assert.ok(length>0);metres+=length;
   for(let j=0;j<length;j+=.5)for(const side of [-1,0,1]){
    const q=x+((a-x)*j-(b-z)*side*3)/length,r=z+((b-z)*j+(a-x)*side*3)/length;
    assert.ok(Number.isFinite(u.ground(q,r))&&u.navWhere(q,r),label);
    assert.ok(u.kerb(q,r)<10,label)
   }
  }
 }
 assert.equal(labels.size,8);assert.ok(metres>3303&&metres<3304)
});
test('Griboedov connects to the funicular spur without returning to Rustaveli',()=>{
 const [x,z]=u.lanes[3].points[6],[a,b]=u.roads[1][36];
 const from={x,z},to={x:a,z:b};
 for(const [start,end] of [[from,to],[to,from]]){
  const path=surveyRoute(u.lines,start,end);
  const metres=path.slice(1).reduce((s,p,i)=>s+Math.hypot(p.x-path[i].x,p.z-path[i].z),0);
  assert.ok(metres>576&&metres<577);
  assert.ok(path.every(p=>u.lines.slice(2).some(l=>l.some(([x,z])=>x===p.x&&z===p.z))));
 }
});
test('rendered kerb joins stay within two millimetres of their surveyed contour',()=>{
 assert.ok(kerbs.length>4000);
 for(const [a,b,c,d] of kerbs)for(const [l,r] of [[a,b],[d,c]]){
  // The kerb spans -0.19 to 0.18 m around the edge of the clipped asphalt.
  const crossing=k=>l[k]+(r[k]-l[k])*.19/.37;
  const x=crossing(0),z=crossing(2);
  assert.ok(Math.abs(u.kerb(x,z)-10)<.002,'kerb spike at '+[x,z])
 }
});
test('suspended lamps outside the vehicle envelope use bounded spans',()=>{
 const lights=[],wire=[];
 const count=spanLights({beam:(a,b)=>wire.push(a,b),lathe(){}},(x,z)=>u.ground(x,z)??roadHeight(x,z),lights);
 assert.ok(count>25&&count<55);
 for(const q of lights){
  assert.ok(q.overhead);
  assert.ok(q[1]-u.ground(q[0],q[2])>5)
 }
 for(const [x,y,z] of wire)assert.ok(y-u.ground(x,z)>4.2)
});
