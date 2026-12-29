import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {fleetGeometry} from '../src/vehicles/fleet.js';
import {sedan} from '../src/vehicles/sedan.js';
import {trafficLamps,MILITARY} from '../src/vehicles/traffic-lamps.js';
// each glow sits just in front of a lens of its own colour, with nothing in the way
const kinds={apc:()=>fleetGeometry('apc','near'),shuttle:()=>fleetGeometry('shuttle','near'),saloon:()=>sedan(0x445566,'saloon'),taxi:()=>sedan(0x445566,'taxi'),compact:()=>sedan(0x445566,'compact')};
for(const [kind,make] of Object.entries(kinds))test(kind+': the glow is on the lamp',()=>{
 const g=make(),m=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide})),c=g.attributes.color,spec=MILITARY[kind]||g.userData.lamps;
 for(const l of spec){if(l.role==='pool')continue;
  // off centre, because the compact lamps have a guard bar in the middle
  const h=new T.Raycaster(new T.Vector3(l.x+l.w*.3,l.y+l.h*.3,l.z+2*l.dir),new T.Vector3(0,0,-l.dir)).intersectObject(m)[0],gap=h?.distance-2,id=kind+' '+l.role+' '+l.x;
  assert.ok(h&&gap>0&&gap<.075,id+' gap '+gap);
  const [r,G,b]=[c.getX(h.face.a),c.getY(h.face.a),c.getZ(h.face.a)];
  if(l.role==='rear')assert.ok(r>3*G&&r>3*b,id+' not red '+[r,G,b]);
  if(l.role==='back')assert.ok(Math.min(r,G,b)>.4,id+' not clear '+[r,G,b]);
  if(l.role==='head')assert.ok(r>.25&&b>.1,id+' not clear '+[r,G,b]);
  if(l.role==='left'||l.role==='right')assert.ok(r>2*b&&G>b,id+' not amber '+[r,G,b])
 }
});
test('truck and carrier: lights by night, brakes by day, dark without a driver',()=>{
 for(const kind of ['apc','shuttle']){
  const l=trafficLamps(new T.Mesh(),kind),a={s:0,speed:8},go=(n,dv,daylight)=>{for(let i=0;i<n;i++){a.speed=Math.max(0,a.speed+dv/60);l.sync(1/60,a,{daylight})}};
  go(40,0,1);assert.equal(l.mesh.visible,false);go(20,-6,1);assert.equal(l.level[1],1);assert.equal(l.level[0],0);
  a.speed=8;go(60,0,0);assert.ok(l.level[0]===1&&l.level[1]<.5);a.driverOut=true;go(1,0,0);assert.equal(l.mesh.visible,false)
 }
 assert.throws(()=>trafficLamps(new T.Mesh(),'tank'),/apc/);
});
