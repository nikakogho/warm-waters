import test from 'node:test';
import assert from 'node:assert/strict';
import {Mesh} from 'three';
import {readFile} from 'node:fs/promises';
import {FILES,readScan,setScan} from '../src/vehicles/scans.js';
import {occupant} from '../src/vehicles/occupant.js';
import {sedan} from '../src/vehicles/sedan.js';
import {vehicleProfile} from '../src/vehicles/profiles.js';
import {seatOf,SEATS} from '../src/vehicles/passenger.js';

for(const style of ['coupe','offroader','van','goblin','crossover','estate','exotic','executive']){
 test(style+' seats use the actual cabin and leave the street shell alone',async()=>{
  const b=await readFile(FILES[style]),end=20+b.readUInt32LE(12),j=JSON.parse(b.subarray(20,end));
  // Keep the shipped triangle sets, no GPU or texture decoding in Node.
  j.materials=[{}];delete j.images;delete j.textures;b.fill(32,20,end);b.write(JSON.stringify(j),20);
  const scan=await readScan(Uint8Array.from(b).buffer);setScan(style,scan);
  const kit=vehicleProfile('sedan',style),seat=seatOf({body:{kit},view:{style}});
  assert.equal(seat,SEATS[style]);
  assert(Math.abs(seat.hip[0]+kit.eye[0])<.04);
  assert(seat.floor<seat.hip[1]&&seat.hip[1]+.81<kit.roof);
  assert.equal(seatOf({m:{temporary:true},body:{kit},view:{style}}),null);
  if(style!=='goblin'&&style!=='coupe'&&style!=='offroader')return;

  const g=sedan(0x6a737d,style),m=new Mesh(g,g.userData.material),o=occupant(m);
  o.sync(.05,2);assert(o.head.visible);
  const [x,y,z]=scan.extras.hip||[.38,.30,-.236];
  assert(Math.abs(o.head.position.x-x)<.001&&Math.abs(o.head.position.y-y-.44)<.001&&Math.abs(o.head.position.z-z+.012)<.001);
  const occupied=o.cabin.geometry.index.count;
  o.sync(.05,2,{driverOut:true});assert(!o.head.visible);
  assert.equal(o.cabin.geometry.index.count,scan.parts.cabin.index.count+scan.parts.helm.index.count);
  assert(occupied>o.cabin.geometry.index.count);
  o.sync(.05,2600);assert.equal(m.geometry,g);assert(!o.cabin.visible);o.remove()
 })
}
