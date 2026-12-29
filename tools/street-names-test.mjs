import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {streetNames} from '../src/city/street-names.js';
import {lanes} from '../src/world/lanes-data.js';
const data=JSON.parse(fs.readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url)));
test('street names use outgoing way tags, actual lane vertices and a finite reach',()=>{
 const name=streetNames(data,lanes);
 assert.equal(name(-416.6,-188.4),'Betlemi St');
 assert.equal(name(-40,-50),'');
 assert.equal(name(-9000,-5000),'');
 for(const {points,label} of lanes)assert.ok(points.some(([x,z])=>name(x,z)===label+' St'),label)
});
test('a two metre preference at crossings keeps a street name stable',()=>{
 const name=streetNames({routes:[]},[{label:'A',points:[[-50,0],[50,0]]},{label:'B',points:[[0,-20],[0,20]]}]);
 assert.equal(name(.5,1,'A St'),'A St');assert.equal(name(.5,4,'A St'),'B St')
});
