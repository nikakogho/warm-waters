import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Raycaster,Vector3} from 'three';
import {FILES,readScan,setScan} from '../src/vehicles/scans.js';
import {streetName,streetStyle,modernStreet} from '../src/vehicles/modern.js';
import {buildCar} from '../src/vehicles/model.js';
import {vehicleProfile,vehicleStats} from '../src/vehicles/profiles.js';

const id='showroom-goblin',style='goblin',paint='sedan';
const bytes=readFileSync(new URL('../'+FILES[style],import.meta.url));
const end=20+bytes.readUInt32LE(12),glb=JSON.parse(bytes.subarray(20,end));
assert.match(glb.asset.copyright,/ollitei.*CC-BY-4\.0.*MMC Works/);
assert.ok(bytes.length<10000000);
assert.equal(glb.images.length,2);
// Keep the packed vertices and indices, skip browser image decoding.
glb.materials=[{}];delete glb.images;delete glb.textures;
bytes.fill(32,20,end);bytes.write(JSON.stringify(glb),20);
const scan=await readScan(Uint8Array.from(bytes).buffer);
setScan(style,scan);

test('Goblin has independent showroom identity, fallback and performance',()=>{
 assert.equal(streetStyle(id),style);
 assert.equal(streetName(id),'V12 Goblin');
 const stats=vehicleStats(paint,style);
 assert.equal(stats.label,streetName(id));
 assert.ok(stats.kmh>vehicleStats(paint,'exotic').kmh);
 const {near,far}=modernStreet(style);
 assert.ok(near.paint.index.count/3<75000&&far.paint.index.count/3<7000);
 try{
  setScan(style,null);
  assert.equal(streetStyle(id,style),null);
  assert.equal(buildCar({},paint,undefined,id,style).style,null)
 }finally{setScan(style,scan)}
});

test('Goblin steering and sightlines match the driven car, all curved panes break and mend',()=>{
 const k=buildCar({},paint,0x83d329,id,style),kit=vehicleProfile(paint,style);
 assert.equal(k.style,style);assert.equal(k.wheels.length,4);
 assert.ok(k.dash&&k.rim.geometry.index.count>6000);
 const local=([x,y,z])=>new Vector3(-x,y-.62,-z);
 assert.ok(k.column.position.distanceTo(local(scan.extras.helm))<.001);
 assert.ok(new Vector3(...kit.eye).distanceTo(local(scan.extras.eye))<.001);
 k.root.updateMatrixWorld();
 for(const x of [-.26,0,.26])for(const y of [-.064,0,.074,.31]){
  const ray=new Raycaster(new Vector3(...kit.eye),new Vector3(x,y,-1).normalize());
  assert.equal(ray.intersectObjects([k.body,k.rim]).length,0,'view '+x+' '+y)
 }
 const glass=k.root.children.find(o=>o.material?.transparent).geometry;
 const prior=[...glass.index.array],ends=scan.extras.panesEnd;
 assert.equal(prior.length,ends[3]);
 for(let i=0;i<4;i++){
  assert.ok(k.windows.break(i));
  assert.deepEqual(k.windows.panes.map(p=>p.broken),[0,1,2,3].map(j=>j===i));
  // Smaller panes can produce more edge shards than the glass they replace.
  const start=ends[i-1]??0,changed=[...glass.index.array];
  assert.deepEqual(changed.slice(0,start),prior.slice(0,start));
  assert.deepEqual(changed.slice(changed.length-prior.length+ends[i]),prior.slice(ends[i]));
  assert.notDeepEqual(changed,prior);
  k.windows.mend();assert.deepEqual([...glass.index.array],prior)
 }
 k.burn(true);k.burn(false);
 assert.equal(k.rim.material,scan.material)
});
