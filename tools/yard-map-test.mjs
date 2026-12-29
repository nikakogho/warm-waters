import {warning,perimeters} from '../src/ui/yard-map.js';
import {fortSites} from '../src/city/fort-sites.js';
import {buildRibbon} from '../src/city/ribbon.js';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
test('all five yard warnings match rotated trespass areas and clear on capture',()=>{
 const nop={quad(){}},u=buildRibbon({heightAt:()=>8.52},nop,nop,null,null,JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
 const forts=u.forts=fortSites(u),captured=new Set();
 const ctx={mission:{id:'stairs'},story:{roaming:true},world:{uptown:u},city:{forts:{sites:forts.map(t=>({id:t.id,label:t.id})),has:id=>captured.has(id)}}};
 let stripes=0;
 const g=new Proxy({clip(){stripes++}},{get:(o,k)=>o[k]||(()=>{})});
 for(const t of forts){
  const at=(x,z)=>{const p=t.at(x,z);return warning(ctx,p.x,p.z)};
  assert.equal(at(0,0).label,t.id);
  for(const [x,z] of [[21.9,11.9],[22.1,12.1],[-22.1,0],[0,12.1],[0,-11.9]]){
   const p=t.at(x,z);assert.equal(at(x,z).inside,t.inside(p.x,p.z))
  }
  assert.equal(at(0,38),undefined);
  stripes=0;perimeters(g,ctx,t.x,t.z,1,55);assert.equal(stripes,1);
  captured.add(t.id);assert.equal(at(0,0),undefined);
  perimeters(g,ctx,t.x,t.z,1,55);assert.equal(stripes,1)
 }
});
