import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DEDA,kartlisDeda,landmarks} from '../src/cine/landmarks.js';

globalThis.location={search:'?city=1'};
const {buildGeo}=await import('../src/world/geo.js');
const data=JSON.parse(fs.readFileSync(new URL('../src/world/geo-data.json',import.meta.url)));
const G=buildGeo(data);

test('Kartlis Deda lies on the fine Sololaki ridge at its WGS84 bearing',()=>{
 const [lat,lon]=data.origin;
 const x=(44.80466-lon)*111320*Math.cos(lat*Math.PI/180),z=(lat-41.68802)*111100;
 assert.ok(Math.hypot(x-DEDA.x,z-DEDA.z)<1);
 assert.ok(G.inFine(DEDA.x,DEDA.z));
 const base=G.blds[1226];
 assert.ok(Math.hypot(base.c[0]-DEDA.x,base.c[1]-DEDA.z)<4);
});

test('plinth meets the slope, 20 m figure stands once in the near pass',()=>{
 const mesh=kartlisDeda(G.heightAt),ground=G.heightAt(DEDA.x,DEDA.z);
 const near=mesh.geometry.attributes.position;
 let top=-Infinity;
 for(let i=0;i<near.count;i++)top=Math.max(top,near.getY(i));
 const pedestal=3.6*20/17.32;
 assert.ok(Math.abs(top-ground-pedestal-20)<.01);
 for(let i=0;i<36;i++){
  const y=near.getY(i),h=G.heightAt(near.getX(i),near.getZ(i));
  if(y>ground)assert.ok(y>h-1.5);else assert.ok(y<h)
 }
 const count=omit=>landmarks(()=>0,true,omit).geometry.attributes.position.count;
 assert.equal(count(false)-count(true),near.count)
});
