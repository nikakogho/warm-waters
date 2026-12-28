import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {surveyAreas,compactAreas} from '../src/ui/sector-fill.js';
import {districtAt} from '../src/city/occupation.js';
import {makeSurvey} from '../src/city/ribbon.js';
function inside(poly,x,z){
 let hit=false;
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [a,b]=poly[i],[c,d]=poly[j];
  if((b>z)!==(d>z)&&x<a+(z-b)*(c-a)/(d-b))hit=!hit
 }
 return hit
}
for(const survey of [false,true])test('paint matches occupation rules '+(survey?'survey':'compact'),()=>{
 const zones=survey?surveyAreas:compactAreas;
 for(const [id,poly] of Object.entries(zones)){
  let n=0;
  for(let x=survey?-2100.4:-500.4;x<120;x+=7)for(let z=survey?-2330.2:-580.2;z<165;z+=7)
   if(inside(poly,x,z)){n++;assert.equal(districtAt({x,z},survey),id,[id,x,z].join(' '))}
  assert.ok(n>100)
 }
});
test('all survey streets lie inside painted blocks',()=>{
 const u=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
 const failures=[];
 for(const line of u.lines)for(const [x,z] of line){
  if(!Object.values(surveyAreas).some(p=>inside(p,x,z)))failures.push([x,z])
 }
 assert.deepEqual(failures,[])
});
