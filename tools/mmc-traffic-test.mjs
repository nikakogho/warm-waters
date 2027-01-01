import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {MMC_RED,mmcPaint} from '../src/vehicles/mmc-paint.js';
import {readScan,setScan,FILES} from '../src/vehicles/scans.js';
import {streetStyle} from '../src/vehicles/modern.js';
import {occupant} from '../src/vehicles/occupant.js';
import {STREET} from '../src/vehicles/hijack.js';
import {appendSidecars} from '../src/city/sidecars.js';
import {lanes} from '../src/world/lanes-data.js';
import {keyModels} from '../src/city/key-models.js';
import {parkedColor} from '../src/city/parked-cars.js';

for(const style of ['coupe','offroader','suv']){
 const b=readFileSync(new URL('../'+FILES[style],import.meta.url)),end=20+b.readUInt32LE(12),j=JSON.parse(b.subarray(20,end));
 j.materials=[{}];delete j.images;delete j.textures;b.fill(32,20,end);b.write(JSON.stringify(j),20);
 setScan(style,await readScan(Uint8Array.from(b).buffer))
}
const color=geo=>new T.Color().fromBufferAttribute(geo.attributes.color,0).getHex();
test('source-red wedding car and four parked finishes include a second street-accessible red finish',()=>{
 const parked=['0r943','0l1436','0r2239','0l2889'].map(id=>parkedColor({id:'parked-'+id},'coupe'));
 const {sport}=keyModels({});
 assert.equal(color(sport.mesh.geometry),0x891414);
 sport.sync(0,100**2);assert.equal(color(sport.mesh.geometry),MMC_RED);
 const colors=[MMC_RED,STREET['local-Kostava'][1],...parked];
 assert.deepEqual(colors,Array.from({length:6},(_,i)=>mmcPaint(i)));
 assert.equal(parked[2],MMC_RED);assert.equal(new Set(colors).size,5)
});
test('same local lane slots and livery across occupied near, distant and hijacked vehicles',()=>{
 const g={scene:new T.Scene(),world:{uptown:{lanes},groundAt:()=>0}};
 const traffic=Array.from({length:5},()=>({mesh:new T.Mesh()}));
 appendSidecars(g,traffic);
 assert.equal(traffic.length,5+lanes.length);
 for(const [id,style] of [['local-Kostava','coupe'],['local-Kirile Ukleba','offroader']]){
  const t=traffic.find(a=>a.id===id),mesh=t.mesh,far=mesh.geometry;
  assert.equal(far.userData.variant,style);assert.equal(streetStyle('street-'+id),style);
  assert.equal(color(far),STREET[id][1]);
  const o=occupant(mesh,{seed:t.i});o.sync(.1,2,t);
  assert.ok(o.head.visible&&o.glass.visible);assert.equal(color(mesh.geometry),STREET[id][1]);
  assert.ok(far.index.count<mesh.geometry.index.count*.5);
  o.sync(.1,90**2,t);assert.equal(mesh.geometry,far);o.remove()
 }
})
