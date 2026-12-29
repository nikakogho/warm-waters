import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
globalThis.location={search:'?city=1&survey=1'};
const {makeSurvey,roadHeight}=await import('../src/city/ribbon.js');
const {besideRoad}=await import('../src/cine/backdrop.js');
const {landmarks}=await import('../src/cine/landmarks.js');
const {CITY}=await import('../src/cine/far-data.js');
const {avenueChurch}=await import('../src/city/avenue-church.js');
const {Batch,Colliders}=await import('../src/world/batch.js');
const u=makeSurvey(JSON.parse(fs.readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
test('no skyline church stands beside a street',()=>{
 const p=landmarks(()=>0,true,true,u.distance).geometry.attributes.position;let near=1e9;
 for(let i=0;i<p.count;i++)near=Math.min(near,u.distance(p.getX(i),p.getZ(i)));
 assert.ok(near>40,'nearest '+near);
 const old=landmarks(()=>0,true,true).geometry.attributes.position;let was=1e9;
 for(let i=0;i<old.count;i++)was=Math.min(was,u.distance(old.getX(i),old.getZ(i)));
 assert.ok(was<10,'the check sees the old fault');
});
test('long far blocks are judged by their walls, not their centre',()=>{
 let caught=0;for(let i=0;i<CITY.length;i+=7){const [x,z,a,b,deg]=CITY.slice(i,i+5);if(u.distance(x,z)>=75&&besideRoad(u.distance,x,z,a,b,deg))caught++}
 console.log('blocks reaching a street:',caught);assert.ok(caught>0&&caught<60);
});
test('the avenue church stands behind the pavement and has walls',()=>{
 const B=new Batch(),C=new Colliders();avenueChurch(B,C,{ground:roadHeight});
 let near=1e9,top=0;for(const b of B.b.values())for(let i=0;i<b.v;i++){near=Math.min(near,u.distance(b.p[i*3],b.p[i*3+2]));top=Math.max(top,b.p[i*3+1])}
 console.log({near:+near.toFixed(1),tris:B.tris(),top:+top.toFixed(1)});
 assert.ok(near>15);assert.ok(B.tris()<6000);assert.ok(C.build().length);
});
