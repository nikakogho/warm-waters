import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {makeSurvey} from '../src/city/ribbon.js';
import {buildings} from '../src/world/frontage-data.js';
import {fortSites} from '../src/city/fort-sites.js';
import {dressScannedCity} from '../src/city/scanned-dressing.js';

const route=JSON.parse(fs.readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url),'utf8'));

test('dressScannedCity places zero-MB scanned props cleanly across Rustaveli streets, forts, prisons and bases',()=>{
 const geo=makeSurvey(route);
 const placed=[];
 const G={scan:{put(id,x,y,z,ry,s,o){placed.push({id,x,y,z,ry,s,o})}}};
 const ground=(x,z)=>20;
 const u={
  roads:geo.roads,
  lines:geo.lines,
  distance:geo.distance,
  ground,
  footprintsSurvey:buildings,
  forts:[],
  prisons:[],
  bases:[]
 };
 u.forts=fortSites(u);
 const mkSite=(id,x,z,yaw)=>({
  id,district:id,x,y:20,z,yaw,
  at(m,n,h=0){return {x:x+m*Math.cos(yaw)+n*Math.sin(yaw),y:20+h,z:z-m*Math.sin(yaw)+n*Math.cos(yaw)}}
 });
 u.prisons=['baths','stairs','liberty','rustaveli','vera','mast'].map((id,i)=>mkSite(id,-600-i*90,-400-i*60,0));
 u.bases=['baths','stairs','liberty','rustaveli','vera','mast'].map((id,i)=>mkSite(id,-900-i*120,-600-i*80,0));

 const counts=dressScannedCity(G,u);
 assert.ok(counts.manholes>=40&&counts.manholes<=140,`manholes count ${counts.manholes}`);
 assert.ok(counts.aircons>=60&&counts.aircons<=450,`aircons count ${counts.aircons}`);
 assert.ok(counts.powerBoxes>=20,`powerBoxes count ${counts.powerBoxes}`);
 assert.ok(counts.utilityBoxes>=5,`utilityBoxes count ${counts.utilityBoxes}`);
 assert.equal(counts.generators,5+6+12,'5 forts + 6 prisons + 12 base generators');
 assert.equal(counts.crates,5+6+6,'5 forts + 6 prisons + 6 base crates');
 assert.equal(counts.lights,5*4+6*3+6*3,'security lights across forts, prisons, bases');

 for(const p of placed){
  assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z),`finite coords for ${p.id}`);
  if(p.id==='water_manhole_cover'){
   const d=geo.distance(p.x,p.z);
   assert.ok(d>=10.2&&d<=12.8,`manhole must stay on pavement apron, got d=${d.toFixed(2)}`);
  }
 }
 // Headless safety: no-op when G.scan is absent.
 const empty=dressScannedCity({},u);
 assert.equal(empty.manholes,0);
 assert.equal(empty.generators,0);
});
