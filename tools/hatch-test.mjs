import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildCar} from '../src/vehicles/model.js';
import {Body} from '../src/vehicles/body.js';
import {variants} from '../src/vehicles/transport.js';
import {STREET} from '../src/vehicles/hijack.js';
import {hatchLamps,hatchGlass} from '../src/vehicles/hatch.js';
import {CAR} from '../src/vehicles/tune.js';
const kit=variants.compact;
test('the street hatchback is taken over as a hatchback, others as before',()=>{
 assert.equal(STREET.compact[0],'compact');assert.equal(STREET.saloon[0],'sedan');assert.equal(STREET.taxi[0],'taxi');
 for(const [paint] of Object.values(STREET))assert.ok(variants[paint])
});
test('finite geometry with the attributes of the shared material, inside its hull',()=>{
 const v=buildCar({},'compact',STREET.compact[1]),g=v.body.geometry;
 for(const k of ['position','normal','color','uv'])assert.ok(g.attributes[k]?.array.every(Number.isFinite),k);
 g.computeBoundingBox();const b=g.boundingBox,[x,z]=kit.extents;
 assert.ok(Math.max(b.max.z,-b.min.z)<z+.08,'length '+[b.min.z,b.max.z,z]);
 assert.ok(b.max.y<=kit.roof-CAR.ride+.02,'roof '+[b.max.y,kit.roof-CAR.ride]);
 assert.ok(Math.max(b.max.x,-b.min.x)<x+.25,'width '+[b.max.x,x])
});
test('all four wheels stand under the arches and the body rests on them',()=>{
 const b=new Body({},kit);assert.equal(b.wheels.length,4);
 for(const w of b.wheels)assert.ok(Math.abs(Math.abs(w.z)-kit.axle)<.01)
});
test('the driver sees the road: nothing solid from the eye forward or to the sides',()=>{
 const v=buildCar({},'compact'),m=new T.Mesh(v.body.geometry,new T.MeshBasicMaterial({side:T.DoubleSide})),eye=new T.Vector3(...kit.eye);
 for(const [x,y,z] of [[0,0,-1],[.1,.02,-1],[.25,0,-1],[-1,0,-.1],[0,-.08,-1]]){
  const h=new T.Raycaster(eye,new T.Vector3(x,y,z).normalize(),0,8).intersectObject(m)[0];assert.ok(!h,'blocked '+[x,y,z,h?.distance])
 }
});
test('the dials are not buried in the dashboard',()=>{
 const v=buildCar({},'compact'),m=new T.Mesh(v.body.geometry,new T.MeshBasicMaterial({side:T.DoubleSide})),eye=new T.Vector3(...kit.eye);
 for(const s of [-1,1]){
  const p=new T.Vector3(-.38+s*.118,.99+.045-CAR.ride,kit.eye[2]-.575),d=p.clone().sub(eye),h=new T.Raycaster(eye,d.clone().normalize(),0,d.length()-.004).intersectObject(m)[0];
  assert.ok(!h,'covered at '+h?.distance+' of '+d.length())
 }
});
test('lamps are on their lenses, facing out',()=>{
 const v=buildCar({},'compact'),m=new T.Mesh(v.body.geometry,new T.MeshBasicMaterial({side:T.DoubleSide}));
 const L=hatchLamps();assert.ok(L.length>=6);
 for(const l of L){const h=new T.Raycaster(new T.Vector3(l.x+l.w*.3,l.y+l.h*.3,l.z+2*l.dir),new T.Vector3(0,0,-l.dir)).intersectObject(m)[0],gap=h?.distance-2;assert.ok(gap>0&&gap<.08,l.role+' '+gap);assert.equal(l.dir,l.role==='head'||l.z<0?-1:1)}
});
test('glass has the shared eight corners, windscreen first',()=>{
 const g=hatchGlass(),p=g.attributes.position;assert.equal(p.count,8);assert.equal(g.index.count,24);
 assert.ok(p.getZ(0)<0&&p.getZ(2)>0&&p.getY(4)>p.getY(0))
});
