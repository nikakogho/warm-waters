import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {Batch,Colliders} from '../src/world/batch.js';
import {L} from '../src/world/textures.js';
import {buildGeo} from '../src/world/geo.js';
import {buildRibbon} from '../src/city/ribbon.js';

const load=f=>JSON.parse(fs.readFileSync(new URL('../src/world/'+f,import.meta.url)));
const data=load('tbilisi-route.json');
const deck=[],marks=[],repairs=[];
class Probe extends Batch{
 quad(a,b,c,d,layer,color,o){
  if(a[0]<-700&&a[0]>-860&&a[2]<-500&&a[2]>-690){
   if((layer===L.pavers||layer===L.asphalt)&&o?.ao&&o?.uv)deck.push({v:[a,b,c,d],layer,uv:o.uv});
   if(layer===L.concrete&&[0xfdfdfa,0xe1dece].includes(color))marks.push(a,b,c,d);
   if(layer===L.asphalt&&!o?.uv)repairs.push(a,b,c,d)
  }
 }
}
const u=buildRibbon(buildGeo(load('geo-data.json')),new Probe(),new Colliders(),{},null,data);
function surface(x,z){
 return deck.find(({v})=>v.every(([a,,b],i)=>{
  const [c,,d]=v[(i+1)%4];
  return (x-a)*(d-b)-(z-b)*(c-a)>=-1e-7
 }))?.layer
}

test('Freedom Square follows the mapped sett links and hands off to three asphalt streets',()=>{
 const stone=[1132923058,523678605,523248533,1314387709,1485695671,1016915335,523491512];
 const black=[25626510,1592008027,140366971],found=new Set();
 for(const t of data.routes.filter(t=>t.mode==='survey'||t.end==='funicular')){
  for(let i=1;i<t.steps.length;i++){
   const [,x,z,,,,id]=t.steps[i-1],[,a,b]=t.steps[i];
   if(!stone.includes(id)&&!black.includes(id)||Math.hypot(x+780,z+582)>90)continue;
   found.add(id);
   assert.equal(surface((x+a)/2,(z+b)/2),stone.includes(id)?L.pavers:L.asphalt,'survey way '+id)
  }
 }
 assert.deepEqual(found,new Set([...stone,...black]));
 assert.equal(surface(-721.69,-531.89),L.asphalt,'Kote Abkhazi lane stays separate');
});

test('No asphalt strips or paint cross onto stone at the square entrance or exits',()=>{
 for(const [kind,points] of [['repair',repairs],['dash',marks]]){
  assert.ok(points.length>0,'retain nearby '+kind);
  const bad=points.filter(([x,,z])=>surface(x,z)===L.pavers);
  assert.equal(bad.length,0,kind+' overlaps paving at '+bad[0])
 }
});

test('Setts are on the original grade with consistent world UVs, distinct from the pavement',()=>{
 let count=0;
 for(const {v,layer,uv} of deck){
  if(layer!==L.pavers||u.kerb(...[0,2].map(k=>v.reduce((s,a)=>s+a[k]/4,0)))>9)continue;
  count++;
  v.forEach(([x,y,z],i)=>{
   assert.ok(Math.abs(y-u.ground(x,z))<.001);
   assert.equal(uv[2*i],x/1.68);
   assert.equal(uv[2*i+1],-z/1.68)
  })
 }
 assert.ok(count>50)
});
