import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3,PerspectiveCamera} from 'three';
import baths from '../src/world/maps/abanotubani.js';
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
 // The Baths mission starts looking away from the launch point.
 // Check that the chevron heads back to the launch, never to the landing.
 const cell=[...batch.b.values()][0],paint=[],panels=[];
 for(let j=0;j<cell.v;j+=4){
  const layer=cell.f[j*4];
  if(layer!==L.paint&&layer!==L.concrete)continue;
  assert.ok(cell.n[j*3+1]>124);
  const p=Array.from({length:4},(_,i)=>Array.from(cell.p.slice((j+i)*3,(j+i+1)*3)));
  (layer===L.paint?paint:panels).push(p)
 }
 assert.equal(panels.length,1);
 assert.equal(paint.length,14);
 const mark=panels[0];
 const centre=p=>p[0].map((_,i)=>p.reduce((s,q)=>s+q[i],0)/p.length);
 const [x,y,z]=centre(mark);
 const cam=new PerspectiveCamera(75,1280/720,.02,6000);
 cam.position.set(-118.7,46.62,21.2);
 cam.quaternion.set(-.02982349,-.66565259,-.02664031,.74518956).normalize();
 cam.updateMatrixWorld();
 const screen=new Vector3(x,y,z).project(cam);
 assert.ok((screen.x+1)*640>440&&(screen.x+1)*640<540);
 assert.ok((1-screen.y)*360>545&&(1-screen.y)*360<590);
 const tips=paint.slice(-2).flatMap(q=>[q[0],q[3]]);
 const tails=paint.slice(-2).flatMap(q=>[q[1],q[2]]);
 const [a,,b]=centre(tips),[c,,d]=centre(tails);
 const direction=([X,Z])=>((a-c)*(X-x)+(b-d)*(Z-z))/(Math.hypot(a-c,b-d)*Math.hypot(X-x,Z-z));
 const {from,to}=baths.ziplines[0];
 assert.ok(direction(from)>.85&&direction(to)<0,'chevron points along wall to launch');
 assert.ok(batch.tris()<=1000);
});
