// The downloaded carrier and army truck (src/vehicles/army.js) keep what the game needs of the vehicles they replace; without the files the code-built ones stay.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {readScan,setScan,ScanPaint} from '../src/vehicles/scans.js';
import * as A from '../src/vehicles/army.js';
import {militarySpec,MILITARY} from '../src/vehicles/traffic-lamps.js';
import {installCrew} from '../src/city/crew.js';
import {fleetGeometry} from '../src/vehicles/fleet.js';
import {buildCar} from '../src/vehicles/model.js';
import {variants} from '../src/vehicles/transport.js';
import {military} from '../src/vehicles/military.js';
import {Body} from '../src/vehicles/body.js';
import {CAPTURE} from '../src/vehicles/hijack.js';
import {kit} from '../src/world/kit.js';
import {createProps} from '../src/core/props.js';
const V=(...a)=>new T.Vector3(...a),tris=g=>g.index.count/3,ids={btr:'apc',ural:'shuttle'};
// geometry only: node has no picture decoder
function bare(b){
 const n=b.readUInt32LE(12),json=JSON.parse(b.subarray(20,20+n)),rest=b.subarray(20+n);
 for(const k of ['images','textures','samplers','materials'])delete json[k];for(const m of json.meshes)for(const p of m.primitives)delete p.material;
 let s=Buffer.from(JSON.stringify(json));s=Buffer.concat([s,Buffer.alloc((4-s.length%4)%4,32)]);const h=Buffer.alloc(20);
 h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(20+s.length+rest.length,8);h.writeUInt32LE(s.length,12);h.write('JSON',16);const o=Buffer.concat([h,s,rest]);return o.buffer.slice(o.byteOffset,o.byteOffset+o.length)
}
// what kit.js places, without a world
function place(kind,...a){
 const put=[],box=[],cyl=[],drawn=[],G={ground:()=>0,scan:{put:(...q)=>put.push(q)},coverPts:[],noTree:[]};
 const B=new Proxy({},{get:(t,k)=>k==='at'?(...q)=>drawn.push(q):()=>{},set:()=>true});
 kit(G,B,{box:(...q)=>box.push(q),cyl:(...q)=>cyl.push(q)})[kind](...a);return {put,box,cyl,drawn,cover:G.coverPts}
}
const extents={...Object.fromEntries(['shuttle','apc'].map(k=>[k,[...military[k].extents]]))};
test('without the files everything is as built in code',async()=>{
 for(const k of ['apc','shuttle','truck'])for(const f of [A.army,A.size,A.shape,A.lamps,A.seats])assert.equal(f(k),null);
 for(const f of [A.carrier,A.truck,A.curtain,A.tailboard,A.cabPanes,A.cabWindow])assert.equal(f(),null);
 assert.equal(militarySpec('apc'),MILITARY.apc);assert.equal(buildCar({},'apc').out,null);assert.deepEqual(military.apc.extents,extents.apc);
 const t=place('truck',0,0,0);assert.equal(t.put.length,0);assert.equal(t.drawn.length,1);assert.deepEqual(t.box[0].slice(4,7),[2.4,2.5,6.6]);
 assert.deepEqual(place('apc',0,0,0,{back:1}).box[0].slice(1,4),[0,0,0])
});
test('the files',async()=>{
 for(const n in ids){const s=await readScan(bare(fs.readFileSync(new URL(`../assets/vehicles/${n}.glb`,import.meta.url))));s.material=new ScanPaint();setScan(n,s);assert.ok(s.nodes.wheel.extras.wheels.length>=6)}
 assert.deepEqual([A.tyre('apc').z.length,A.tyre('shuttle').z.length],[4,3])
});
test('carrier: hull and turret apart, near and far, inside the outline',()=>{
 const c=A.carrier();assert.ok(tris(c.near.hull)+tris(c.near.turret)<27000);assert.ok(tris(c.far.hull)+tris(c.far.turret)<3300);
 for(const d of [c.near,c.far]){const b=d.hull.boundingBox;assert.ok(b.max.z<=A.size('apc')[1]+.03&&b.min.z>=-A.size('apc')[1]-.03);assert.ok(b.min.y>-.05);
  const t=d.turret.boundingBox;assert.ok(t.max.z>1.4&&t.max.z<1.75,'the barrel is on the turret: '+t.max.z);assert.ok(t.min.y>1.8)}
 // the muzzle is the end of the barrel
 const p=c.near.turret.attributes.position,m=c.muzzle;let best=9;for(let i=0;i<p.count;i++)best=Math.min(best,V().fromBufferAttribute(p,i).distanceTo(m));assert.ok(best<.06,'muzzle '+best)
});
test('truck: size, curtain in the opening, bench under the pair',()=>{
 const t=A.truck();assert.ok(tris(t.near)<9000&&tris(t.far)<2200);const m=new T.Mesh(t.near,new T.MeshBasicMaterial({side:2}));
 const h=new T.Raycaster(V(.52,2.4,-2.44),V(0,-1,0)).intersectObject(m)[0];assert.ok(Math.abs(h.point.y-1.718)<.01);
 const c=A.curtain().boundingBox,y=A.CURTAIN[1];assert.ok(y+c.max.y<2.95&&y+c.min.y>1.9&&c.max.x<1.2);
 // the hole behind it is open
 assert.ok(!new T.Raycaster(V(0,2.3,-6),V(0,0,1),0,3.5).intersectObject(m).length);
 // the parcel hangs outside the tailboard
 const b=new T.Raycaster(V(0,A.tailboard().y,-9),V(0,0,1)).intersectObject(m)[0];assert.ok(b.point.z-A.tailboard().z>.1&&b.point.z-A.tailboard().z<.2)
});
test('both of the crew can be seen and shot, and the far view does not change that',()=>{
 for(const i of [0,1]){
  const apc=!i,c=A.carrier(),u=A.truck(),mesh=new T.Mesh(apc?c.near.hull:u.near,A.armyMaterial(apc?'apc':'shuttle'));let set;
  if(apc){const t=new T.Mesh(c.near.turret,mesh.material);t.name='Boulevard turret';t.position.z=c.pivot;mesh.add(t);const a=A.detail(mesh,c.near.hull,c.far.hull),b=A.detail(t,c.near.turret,c.far.turret);set=d=>{a(d);b(d)}}else set=A.detail(mesh,u.near,u.far);
  const own=[];const g={bus:{on(){},emit(){}},scene:new T.Scene(),ai:{enemies:[]}};
  try{installCrew(g,{i,mesh,id:'x',dir:V(0,0,1)},A.bare(fleetGeometry('helm','near')))}catch(e){if(!mesh.getObjectByName('Driver · x'))throw e}
  mesh.traverse(o=>o.userData.seat!==undefined&&own.push(o));assert.equal(own.length,2);
  for(const d of [100,1e5]){set(d);mesh.updateMatrixWorld(true);assert.equal(mesh.geometry===(apc?c.near.hull:u.near),d===100);
   for(const o of own){const head=o.localToWorld(V(0,.63,0)),from=head.clone().add(V(apc?.4:2.2*Math.sign(head.x),apc?.8:0,apc?6:.05));
    const hit=new T.Raycaster(from,head.clone().sub(from).normalize()).intersectObject(mesh,true)[0];assert.equal(hit?.object,o,`${o.name} at ${d}: ${hit?.object.name}`)}
   // the hull is met at the near shape
   const h=new T.Raycaster(V(8,1.3,2),V(-1,0,0)).intersectObject(mesh,false)[0];assert.ok(h)}
 }
});
test('lamps lie on the lenses',()=>{
 for(const kind of ['apc','shuttle']){const g=kind==='apc'?A.carrier().near.hull:A.truck().near,m=new T.Mesh(g,new T.MeshBasicMaterial({side:2}));
  for(const l of A.lamps(kind).filter(l=>l.role!=='pool')){const h=new T.Raycaster(V(l.x,l.y,l.z+2*l.dir),V(0,0,-l.dir)).intersectObject(m)[0];assert.ok(h,kind+l.role);const d=(l.z-h.point.z)*l.dir;assert.ok(d>0&&d<.05,`${kind} ${l.role} ${l.x}: ${d}`)}}
});
test('one material, also for what is added; no texture on those',()=>{
 const m=A.armyMaterial('apc');assert.equal(m,A.armyMaterial('apc'));assert.notEqual(m,A.armyMaterial('shuttle'));assert.equal(A.armyMaterial('truck'),A.armyMaterial('shuttle'));
 const c=m.clone();assert.ok(c instanceof A.ArmyPaint);assert.equal(c.customProgramCacheKey(),'army-paint');
 const g=A.bare(fleetGeometry('bench-heavy','near'));assert.equal(g.attributes.uv.getX(3),-2)
});
test('driven: larger outline, same springs, speeds, heights and seat',()=>{
 for(const kind of ['shuttle','apc']){
  const k=variants[kind],keep=JSON.stringify([k.eye,k.drive,k.springs,k.armor,k.mass,k.axle,k.track,k.roof]),old=k.box[1].slice(),v=buildCar({},kind),b=new Body({},k);buildCar({},kind);
  assert.equal(JSON.stringify([k.eye,k.drive,k.springs,k.armor,k.mass,k.axle,k.track,k.roof]),keep);assert.deepEqual(k.extents,A.size(kind));assert.deepEqual(k.box[1],old);
  for(const [x,,z,r] of k.hull)assert.ok(Math.abs(x)+r<=k.extents[0]+.06&&Math.abs(z)+r<=k.extents[1]+.03);
  b.place(V(0,.62,0),0);b.wheels.forEach(w=>w.y=-.27);v.sync(b,1);assert.ok(v.out.all.visible&&!v.body.visible);
  v.root.updateMatrixWorld(true);const box=new T.Box3().setFromObject(v.out.all);assert.ok(Math.abs(box.min.y)<.04,'on the road: '+box.min.y);
  const door=Object.values(CAPTURE).find(q=>q[0]===kind)[2];assert.ok(door[0]>k.extents[0]+.3);
  b.ridden=true;v.sync(b,1);assert.ok(!v.out.all.visible&&v.body.visible);v.burn(true);v.sync(b,1);assert.ok(v.out.all.visible)
 }
});
test('parked: the scan, its real box, a turret above it, the way kept open',async()=>{
 const t=place('truck',10,20,0),[w,l]=A.size('truck');assert.equal(t.put[0][0],'army_ural');assert.equal(t.drawn.length,0);assert.deepEqual(t.box[0].slice(4,7),[w*2,2.5,l*2]);
 const c=place('apc',10,20,0,{back:.67});assert.equal(c.put[0][0],'army_btr');assert.ok(Math.abs(c.put[0][3]-19.33)<1e-9&&Math.abs(c.box[0][3]-19.33)<1e-9);assert.equal(c.cyl.length,1);
 for(const [x,z] of c.cover)assert.ok(Math.abs(x-10)>A.size('apc')[0]+.6);
 assert.equal(place('truck',0,0,0,{own:true}).put.length,0);
 const s=A.parkedScan('army_btr');assert.equal(s.parts[0].lods.length,3);assert.ok(tris(s.parts[0].lods[2])<2100)
});
