import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Batch} from '../src/world/batch.js';
import {densify,hash} from '../src/world/geo.js';
import {face} from '../src/world/arch.js';
import {BREACH} from '../src/world/narikala.js';
import {parapet} from '../src/world/parapet.js';
import {L} from '../src/world/textures.js';

test('Narikala coping follows the mapped breach without raising the scouting sill',()=>{
 const geo=JSON.parse(readFileSync(new URL('../src/world/geo-data.json',import.meta.url)));
 const dist=([x,z])=>Math.hypot(x-BREACH[0],z-BREACH[1]);
 const batch=new Batch();
 let sections=0,raised=0;
 for(const wall of geo.points.filter(p=>p.cls==='city_wall')){
  const pts=densify(wall.pts,2.2);
  for(let i=0;i<pts.length-1;i++){
   const a=pts[i],b=pts[i+1],f=face(a,b);
   if(f.len<.3||Math.min(dist(a),dist(b))>=8)continue;
   const [x,z]=f.at(f.len*.5),top=45.5+(hash(i,5)-.5)*.1,higher=dist(a)>3.6;
   sections++;
   if(higher)raised++;
   const args=[x,z,f.ry,f.len,42,top,.7,0xfff0d4,i,higher];
   parapet(batch,...args);
   const isolated=new Batch({chunk:0});
   parapet(isolated,...args);
   const cell=isolated.b.get('opaque|0|0,0');
   assert.ok(cell.x[4]<=top+(higher?.24:.015));
   assert.ok(cell.x[4]>=top+(higher?.22:-.015));
   for(let j=0;j<cell.v;j++){
    assert.ok(Number.isFinite(cell.u[j*2]+cell.u[j*2+1]));
    if(cell.f[j*4]!==L.rock)continue;
    assert.ok(cell.p[j*3+1]>top-.17);
    assert.ok(cell.n[j*3+1]>=0,'inverted cap or bevel')
   }
  }
 }
 assert.equal(sections,10);
 assert.equal(raised,6);
 assert.deepEqual([...batch.b.keys()],['opaque|0|-2,0']);
 assert.ok(batch.tris()<=1000);
});
