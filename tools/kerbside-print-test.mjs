import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3,MeshStandardMaterial} from 'three';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {along} from '../src/city/survey-sites.js';
import {streetFixtures} from '../src/city/pavement.js';
import {pavementWalks} from '../src/city/survey-life.js';
import {printSite} from '../src/city/kerbside-print.js';

const u=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
const walks=pavementWalks(u),street=streetFixtures(u.roads,u.distance);
for(const s of [1660,1574])test('Rustaveli '+s+' keeps the pavement and interaction clear within two draws',()=>{
 const paint=new MeshStandardMaterial(),site=printSite(u.roads[0],roadHeight,s,paint,paint);
 const [cx,cz]=along(u.roads[0],s,s===1660?-11:-13);
 assert.equal(site.children.length,2);
 const [solid,shadow]=site.children.map(p=>p.geometry);
 assert.ok(solid.index.count/3<3500);
 assert.ok(shadow.index.count/3<40);
 const pos=solid.attributes.position,p=new Vector3();
 const near=q=>Math.hypot(q.x-cx,q.z-cz)<20;
 const fixtures=street.filter(near);
 const routes=walks.filter(w=>Math.hypot(w.x-cx,w.z-cz)<20+w.span);
 for(let i=0;i<pos.count;i++){
  p.fromBufferAttribute(pos,i).applyMatrix4(site.matrix);
  assert.ok(u.distance(p.x,p.z)>12.5);
  assert.ok(Math.hypot(p.x-cx,p.z-cz)>1.5);
  for(const q of fixtures)assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>.8);
  for(const w of routes){
   const a=p.x-w.x,b=p.z-w.z,d=Math.max(0,Math.min(w.span,a*w.dx+b*w.dz));
   assert.ok(Math.hypot(a-d*w.dx,b-d*w.dz)>(w.pair?1.2:.7))
  }
 }
});
