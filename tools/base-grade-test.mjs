import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {baseSites} from '../src/city/base-sites.js';
import {baseAccess} from '../src/city/base-access.js';
import {baseGrade} from '../src/city/base-grade.js';
import {prisonSites} from '../src/city/prison-sites.js';
import {prisonOverlap} from '../src/city/prison-clearance.js';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {buildSkyblocks} from '../src/city/skyblocks.js';
import {buildSkyridge} from '../src/city/skyridge.js';
globalThis.location={search:'?city=1&survey=1'};
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){},strokeRect(){},beginPath(){},arc(){},fill(){}})})};
globalThis.fetch=async url=>new Response(fs.readFileSync(url));
const {createBackdrop}=await import('../src/cine/backdrop.js');
const read=name=>JSON.parse(fs.readFileSync(new URL('../src/world/'+name+'.json',import.meta.url)));
const u={...makeSurvey(read('tbilisi-route')),ground:roadHeight,survey:true};
u.prisons=prisonSites(u);u.bases=baseSites(u);

test('real ridge terrain stays between foundation and floor under all five hillside bases',async()=>{
 await buildSkyridge(u);
 buildSkyblocks(u);
 const bg=new THREE.Scene();
 createBackdrop({world:{uptown:u,MAP:{city:true}},mission:{id:'baths'}},bg,330,[-190,0]);
 bg.traverse(mesh=>{
  if(!mesh.name.startsWith('skyblocks ')&&!['far-city','survey-canopy'].includes(mesh.name))return;
  const p=mesh.geometry.attributes.position;
  for(const s of u.bases)for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i);
   if(Math.abs(x-s.x)>160||Math.abs(z-s.z)>160)continue;
   const [m,n]=s.local(x,z);
   if(s.inside(x,z)||n>56&&n<=66&&m>=-42&&m<=10||
      n>66&&n<s.local(s.approach.x,s.approach.z)[1]&&Math.abs(m)<6)
    assert.fail(mesh.name+' at '+x+','+z+' in '+s.id);
  }
 });
 for(const s of u.bases)if(s.id!=='baths'){
  for(let m=-56;m<=56;m++)for(let n=-56;n<=66;n++){
   const p=s.at(m,n),h=u.ridge.height(p.x,p.z);
   assert.ok(h<s.y-.1&&h>s.y-30,s.id+' unseated at '+m+','+n);
  }
 }
});

test('Baths lane between solid homes and base floor stay above actual triangulated grade',async()=>{
 const {buildGeo}=await import('../src/world/geo.js');
 const G=buildGeo(read('geo-data')),s=u.bases.find(s=>s.id==='baths');
 const blocked=new Set(G.blds.filter(b=>prisonOverlap([s],b.poly)).map(b=>b.id));
 for(const id of [528,538,583,591])assert.ok(!blocked.has(id));
 for(const id of [529,530,536,537])assert.ok(blocked.has(id));
 for(let z=166;z<=175;z++)for(let x=75;x<115;x++){
  const k=G.ix(x+525,z+180);G.H[k]=baseGrade(s,x,z,G.H[k]);
 }
 const ground=G.heightAt;
 const access=baseAccess([s],ground);
 access.build({quad(){}},{quad(){}});
 const terrain=(x,z)=>{
  const step=z<175?1:5,a=step*Math.floor(x/step),b=step*Math.floor(z/step);
  const h=(x,z)=>baseGrade(s,x,z,step===1?G.heightAt(x,z):G.coarse(x,z));
  const i=(x-a)/step,j=(z-b)/step;
  return (1-Math.max(i,j))*h(a,b)+Math.min(i,j)*h(a+step,b+step)+
   (i>j?(i-j)*h(a+step,b):(j-i)*h(a,b+step));
 };
 let min=Infinity,where;
 for(let n=-56;n<=111;n+=n<65?1:.25)for(let m=-56;m<=56;m+=n<65?1:.25){
  const p=s.at(m,n),h=access.ground(p.x,p.z);
  if(h===undefined)continue;
  const gap=h-terrain(p.x,p.z);
  if(gap<min){min=gap;where=[p.x,p.z]}
  assert.ok(gap<30);
 }
 assert.ok(min>.01,'clearance '+min+' at '+where);
});
