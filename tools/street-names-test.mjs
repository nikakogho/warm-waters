import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {streetNames} from '../src/city/street-names.js';
import {destinations} from '../src/ui/directory.js';
import {lanes} from '../src/world/lanes-data.js';
const data=JSON.parse(fs.readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url)));
test('street names use outgoing way tags, actual lane vertices and a finite reach',()=>{
 const name=streetNames(data,lanes);
 assert.equal(name(-416.6,-188.4),'Betlemi St');
 assert.equal(name(-40,-50),'');
 assert.equal(name(-9000,-5000),'');
 const g={city:{},world:{uptown:{survey:true,lanes}},story:{roaming:false}};
 const pins=destinations(g,false).filter(q=>q.kind==='Side street');
 assert.equal(pins.length,lanes.length);
 for(const p of pins)assert.ok(name(p.x,p.z).includes(p.label.replace(/ South$/,'')),p.label);
 const streets=new Set();
 for(const {points,names} of lanes){
  assert.equal(names.length,points.length-1);
  for(let i=0;i<names.length;i++){
   const [a,b]=points[i],[x,z]=points[i+1];
   if(!names[i]||Math.hypot(x-a,z-b)<2)continue;
   const actual=name((x+a)/2,(z+b)/2);
   assert.equal(actual,names[i].replace(/ Street$/,' St'));
   streets.add(actual)
  }
 }
 assert.ok(streets.has('Kirile Ukleba St')&&streets.has('Besiki St')&&streets.has('Aleksandre Griboedov St'))
});
test('a two metre preference at crossings keeps a street name stable',()=>{
 const name=streetNames({routes:[]},[{label:'A',points:[[-50,0],[50,0]]},{label:'B',points:[[0,-20],[0,20]]}]);
 assert.equal(name(.5,1,'A St'),'A St');assert.equal(name(.5,4,'A St'),'B St')
});
