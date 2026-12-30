import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {prisonSites} from '../src/city/prison-sites.js';
import {prisonOverlap,bathsGrade} from '../src/city/prison-clearance.js';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {buildSkyblocks} from '../src/city/skyblocks.js';
import {buildSkyridge} from '../src/city/skyridge.js';
globalThis.location={search:'?city=1&survey=1'};
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){},strokeRect(){},beginPath(){},arc(){},fill(){}})})};
globalThis.fetch=async url=>new Response(fs.readFileSync(url));
const {createBackdrop}=await import('../src/cine/backdrop.js');
const read=name=>JSON.parse(fs.readFileSync(new URL('../src/world/'+name+'.json',import.meta.url)));
const u={...makeSurvey(read('tbilisi-route')),ground:roadHeight,survey:true};
const sites=u.prisons=prisonSites(u);

test('clear crossings, enclosed yards and rotated approach roads without erasing adjacent blocks',()=>{
 for(const s of sites){
  const ring=(x,z,w,d)=>[[x,z],[x+w,z],[x+w,z+d],[x,z+d]].map(([m,n])=>{
   const p=s.at(m,n);return [p.x,p.z];
  });
  assert.ok(prisonOverlap(sites,ring(-50,2,100,2)));
  assert.ok(prisonOverlap(sites,ring(-55,-55,110,110)));
  assert.ok(prisonOverlap(sites,ring(-12,46,26,2)));
  assert.ok(!prisonOverlap(sites,ring(15,46,8,6)));
 }
});

test('actual coarse buildings, skyblocks and crowns leave the surveyed yards clear',async()=>{
 await buildSkyridge(u);
 buildSkyblocks(u);
 const bg=new THREE.Scene();
 createBackdrop({world:{uptown:u,MAP:{city:true}},mission:{id:'baths'}},bg,330,[-190,0]);
 let shells=0,city=0,trees=0;
 bg.traverse(mesh=>{
  if(!mesh.geometry)return;
  const p=mesh.geometry.attributes.position;
  if(mesh.name.startsWith('skyblocks '))shells+=p.count;
  else if(mesh.name==='survey-canopy')trees+=p.count;
  else if(mesh.name==='far-city')city+=p.count;
  else return;
  for(const s of sites)for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i);
   if(Math.abs(x-s.x)>110||Math.abs(z-s.z)>110)continue;
   const [m,n]=s.local(x,z);
   if(s.inside(x,z)||n>32&&n<=40&&m>=-28&&m<=8||
      n>40&&n<s.local(s.approach.x,s.approach.z)[1]&&Math.abs(m)<4.5)
    assert.fail(mesh.name+' at '+x+','+z+' in '+s.id);
  }
 });
 assert.ok(shells>10000&&city>10000&&trees>1000);
 for(const s of sites)if(s.id!=='baths'){
  for(let m=-32;m<=32;m++)for(let n=-32;n<=40;n++){
   const p=s.at(m,n),h=u.ridge.height(p.x,p.z);
   assert.ok(h<s.y-.1&&h>s.y-(s.id==='mast'?18:14),s.id+' unseated at '+m+','+n);
  }
 }
});

test('Baths terrain stays below deck, unchanged at fine seam and outside hillside cut',async()=>{
 const {buildGeo,FX}=await import('../src/world/geo.js');
 const G=buildGeo(read('geo-data')),s=sites.find(s=>s.id==='baths');
 assert.equal(FX.z1,175);
 for(let x=-210;x<=-140;x+=5)for(let z=175;z<=245;z+=5){
  const y=G.coarse(x,z),h=bathsGrade(s,x,z,y);
  if(z===175)assert.equal(h,y);
  assert.ok(h<s.y-.02&&h>s.y-14);
 }
 for(let x=-182;x<=-146;x++)for(let z=170;z<=175;z++)assert.ok(G.heightAt(x,z)<s.y-.02);
 assert.equal(bathsGrade(s,s.x,s.z+60,54),54);
 const blocked=new Set(G.blds.filter(b=>prisonOverlap([s],b.poly)).map(b=>b.id));
 for(const id of [1287,1288,1289,1290])assert.ok(blocked.has(id));
 for(const id of [583,1352])assert.ok(!blocked.has(id));

 // The Botanical Institute keeps its mapped roof. Windowed lower floors
 // must step up both exposed faces as the bank rises beyond the cut.
 const {instituteFloors}=await import('../src/world/far.js');
 const {face}=await import('../src/world/arch.js');
 const p=G.blds.find(b=>b.id===1352).poly,ys=p.map(([x,z])=>G.heightAt(x,z));
 const ref=.3*Math.min(...ys)+.7*Math.max(...ys);
 for(const end of [p[0],p[2]]){
  const f=face(p[1],end),n=Math.round(f.len/3.2);
  const rows=instituteFloors(s,G.coarse,f,n,ref);
  assert.equal(rows[0].count,5);
  assert.equal(rows[0].start,0);
  assert.equal(rows.at(-1).end,n);
  assert.ok(rows.at(-1).count<=1);
  for(let i=1;i<rows.length;i++){
   assert.equal(rows[i-1].end,rows[i].start);
   assert.ok(rows[i-1].count>rows[i].count);
  }
 }
});
