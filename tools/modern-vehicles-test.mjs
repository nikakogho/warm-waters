import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {EventEmitter} from 'node:events';
import * as T from 'three';
import {FILES,readScan,setScan,scan} from '../src/vehicles/scans.js';
import {modernStreet,streetStyle,streetName} from '../src/vehicles/modern.js';
import {sedan} from '../src/vehicles/sedan.js';
import {occupant} from '../src/vehicles/occupant.js';
import {vehicleProfile} from '../src/vehicles/profiles.js';
import {mmcPaint} from '../src/vehicles/mmc-paint.js';
import {installParked,parkedStyles,parkedColor,parkedSolids} from '../src/city/parked-cars.js';
import {buildCar} from '../src/vehicles/model.js';
import {installHijack} from '../src/vehicles/hijack.js';
import {Body} from '../src/vehicles/body.js';
import {variants} from '../src/vehicles/transport.js';
import {propFilter} from './lib/package-props.mjs';
import {join} from 'node:path';
const V=(...args)=>new T.Vector3(...args),tris=g=>g.index.count/3;
const added=['offroader','van','exotic','estate','crossover'];
const models=['executive','suv'],color=0x596c75,keep=propFilter(join(import.meta.dirname,'../src'));
const row=models.map((style,i)=>({id:'parked-iveria-'+style,x:i*36-18,y:0,z:0,yaw:Math.PI,pitch:0,color}));
for(const style of [...models,'coupe',...added]){
 const b=readFileSync(new URL('../'+FILES[style],import.meta.url)),end=20+b.readUInt32LE(12),j=JSON.parse(b.subarray(20,end));
 if(style==='coupe')assert.match(j.asset.copyright,/MMC Works.*CC BY 4.0/);
 else assert.match(j.asset.copyright,/mint\.gg.*CC0/);
 assert.ok(keep(FILES[style].slice('assets/'.length)));assert.ok(b.length<(added.includes(style)?10000000:style==='coupe'?2000000:500000));assert.equal(j.images.length,2);
 // Node has no image decoder. Preserve all buffer offsets and load the actual topology.
 j.materials=[{}];delete j.images;delete j.textures;b.fill(32,20,end);b.write(JSON.stringify(j),20);
 setScan(style,await readScan(Uint8Array.from(b).buffer));
}
test('two independent models, no changes to authored vehicles, per-model fallback',()=>{
 assert.equal(streetStyle('street-saloon'),'suv');
 for(const id of ['street-compact','street-taxi','liberty-saloon','seized-boulevard-truck'])assert.equal(streetStyle(id),null);
 for(const [i,q] of row.entries()){
  const style=models[i],original=scan(style);
  assert.equal(streetStyle(q.id),style);assert.equal(streetName(q.id),i?'SUV':'Saloon');
  try{setScan(style,null);assert.equal(streetStyle(q.id),null);assert.equal(streetStyle(row[1-i].id),models[1-i])}
  finally{setScan(style,original)}
  const kit=modernStreet(style);
  assert.ok(tris(kit.near.paint)<6000&&tris(kit.far.paint)<1600);
  for(const geo of [kit.near.paint,kit.far.paint]){
   const {min,max}=geo.boundingBox;
   assert.ok(min.x>=-1.01&&max.x<=1.01&&min.z>=-2.15&&max.z<=2.15&&Math.abs(min.y)<.01&&max.y<=1.72);
   for(const a of Object.values(geo.attributes))assert.ok(a.array.every(Number.isFinite))
  }
 }
});
test('street driver keeps identity, close bodies keep the sealed ray target',()=>{
 const g=sedan(color,'suv'),m=new T.Mesh(g,g.userData.material.clone()),o=occupant(m,{seed:2});
 const hit=()=>new T.Raycaster(V(.34,1.29,4),V(0,0,-1)).intersectObject(m,true)[0]?.distance;
 const before=hit();assert.ok(before>0);
 o.sync(.1,4);assert.equal(o.who,2);assert.ok(o.head.visible&&o.glass.visible);
 assert.equal(hit(),before);assert.notEqual(m.geometry,g);
 o.out=true;o.sync(.1,4);assert.equal(o.head.visible,false);assert.equal(hit(),before);
 o.change(5);o.out=false;o.sync(.1,4);assert.equal(o.who,5);assert.equal(o.head.visible,true);
 o.sync(.1,1200);assert.equal(m.geometry,g)
});
test('driver and passenger forward visibility, aligned lights, rolling wheels and four working panes',()=>{
 for(const q of [...row,{id:'street-saloon'},{id:'key-sport'}]){
  const k=buildCar({},'sedan',color,q.id),body=new T.Mesh(k.body.geometry,new T.MeshBasicMaterial({side:T.DoubleSide}));
  assert.equal(k.style,streetStyle(q.id));assert.equal(k.wheels.length,4);
  for(const side of [-1,1]){
   const eye=V(...(k.eye||variants.sedan.eye)).setX(.38*side);
   for(let i=-12;i<=5;i++)for(const y of [-.1,0,.05]){
    const d=V(i*.05*side,y,-1).normalize();
    assert.equal(new T.Raycaster(eye,d,0,12).intersectObject(body).length,0,q.id+' blocked '+d.toArray())
   }
   assert.ok(new T.Raycaster(eye,V(0,1,0)).intersectObject(body).length);
   assert.equal(k.windows.cross(eye,V(0,0,-1),5,true)?.i,0)
  }
  for(let i=0;i<4;i++)assert.ok(k.windows.break(i));
  k.windows.mend();assert.ok(k.windows.panes.every(p=>!p.broken));
  for(const l of k.modernLights.filter(l=>l.role==='head'||l.role==='rear')){
   const surface=new T.Raycaster(V(l.x,l.y,l.z+l.dir),V(0,0,-l.dir)).intersectObject(body)[0];
   assert.ok(surface&&Math.abs(surface.distance-1)<.05)
  }
 }
});
test('parked batches switch at the original zoom, never draw a borrowed car twice',()=>{
 const g={camera:new T.PerspectiveCamera(75),scene:new T.Scene()},K=installParked(g,row);
 const count=()=>{K.update();return g.scene.children.reduce((n,m)=>n+m.count,0)};
 assert.equal(count(),2);g.camera.position.z=80;assert.equal(count(),2);
 assert.ok(g.scene.children.every(m=>!m.count||tris(m.geometry)<1600));
 g.camera.fov=20;assert.equal(count(),2);assert.ok(g.scene.children.every(m=>!m.count||tris(m.geometry)>5000));
 K.visible(row[0].id,false);assert.equal(count(),1);K.visible(row[0].id,true);assert.equal(count(),2)
});
test('both hotel cars retain style and window damage through hijack snapshot and replay',()=>{
 const vehicles={cars:[],driver:{enter(){}},adopt(m){
  if(m.id.startsWith('parked-'))assert.ok(H.kerb.gone.has(m.id),'disable the parked collider before vehicle ground sampling');
  const k={id:m.id,m,body:new Body({},variants[m.paint]),view:buildCar({},m.paint,m.color,m.id,m.streetBody),health:250};
  k.body.place(m.pos,m.yaw);this.cars.push(k);return k
 }};
 const bus=new EventEmitter(),g={vehicles,bus,scene:new T.Scene(),world:{uptown:{survey:true,parked:row}},player:{pos:V()},city:{}};
 const H=installHijack(g);
 for(const q of row){assert.ok(H.borrow(q));assert.equal(H.borrow(q),false)}
 for(const k of vehicles.cars)k.view.windows.break(0);
 const snap=JSON.parse(JSON.stringify(H.snapshot()));
 H.restore(null);bus.emit('reset');assert.equal(vehicles.cars.length,0);
 H.restore(snap);bus.emit('reset');assert.equal(vehicles.cars.length,2);
 for(const k of vehicles.cars){
  assert.ok(H.kerb.gone.has(k.id)&&k.view.windows.panes[0].broken);
  assert.equal(k.view.style,streetStyle(k.id));assert.equal(k.m.label,streetName(k.id))
 }
 // Simulate a pre-modern save at the same IDs. No stale SUV shell,
 // and switching back to the new save must rebuild just one car per ID.
 const old=structuredClone(snap);
 for(const v of old.cars)delete v.streetBody;
 old.cars.push({...old.cars[0],id:'street-saloon'});
 H.restore(old);bus.emit('reset');
 assert.equal(vehicles.cars.length,3);
 for(const k of vehicles.cars){
  assert.equal(k.view.style,null);assert.equal(k.m.label,'Saloon');
  assert.equal(k.m.streetBody,'classic');assert.ok(k.view.windows.panes[0].broken)
 }
 H.restore(snap);bus.emit('reset');
 assert.equal(vehicles.cars.length,2);
 assert.deepEqual(vehicles.cars.map(k=>k.view.style).sort(),models);
 assert.deepEqual(H.snapshot().cars.map(v=>v.streetBody).sort(),models)
});

test('sports trim survives adoption, escort driver alone is a hit surface, spare car is unmarked',async()=>{
 const {keyModels,keyStaff}=await import('../src/city/key-models.js');
 const {sport,suv}=keyModels({}),staff=keyStaff({});
 const seat=m=>m.mesh.children.find(o=>o.userData.keySeat==='driver');
 assert.equal(seat(sport),undefined);assert.equal(seat(staff),undefined);
 const driver=seat(suv);assert.ok(driver?.visible);
 assert.ok(sport.mesh.geometry.index.count>staff.mesh.geometry.index.count);
 const taken=buildCar({},'sedan',0xf1ead8,'key-sport'),plain=buildCar({},'sedan',0xf1ead8,'key-staff');
 assert.equal(taken.style,'coupe');assert.equal(plain.style,'executive');
 assert.equal(tris(taken.body.geometry)+tris(taken.rim.geometry),tris(sport.mesh.geometry));
 for(const car of [sport,suv,staff]){
  const glass=car.mesh.children.find(o=>o.userData.keyGlass);
  assert.ok(glass);const hits=[];glass.raycast(null,hits);assert.equal(hits.length,0);
  car.sync(.1,16,{speed:4});assert.equal(car.mesh.children.filter(m=>m.rotation.x!==0).length,4);
  car.sync(.1,16,{driverOut:true});if(car===suv)assert.equal(driver.visible,false);
  car.sync(.1,16,{wreck:true});assert.equal(glass.visible,false);
  car.sync(.1,16,{});assert.equal(glass.visible,true);
  if(car===suv)assert.equal(driver.visible,true);
  car.dispose()
 }
});

test('same kerb never runs three identical bodies and district choices stay deterministic',()=>{
 const streets=(x,z)=>Array.from({length:200},(_,i)=>({id:'parked-0l'+(100+i),x,z}));
 const old=streets(-220,-250),business=streets(-500,-1000);
 const a=parkedStyles(old),b=parkedStyles(business);
 assert.deepEqual(parkedStyles(old),a);
 for(const styles of [a,b]){
  const list=[...styles.values()];
  for(let i=2;i<list.length;i++)assert.ok(list[i]!==list[i-1]||list[i]!==list[i-2]);
  assert.equal(new Set(list).size,4)
 }
 const count=(m,style)=>[...m.values()].filter(s=>s===style).length;
 assert.ok(count(a,null)>count(b,null));
 assert.ok(count(b,'executive')>count(a,'executive'))
});

test('Second Key walk past a parked car tolerates an older kerb without a style lookup',()=>{
 const q={id:'parked-0l2205',x:-1665,y:0,z:-1710,yaw:0,pitch:0,color};
 for(const stale of [undefined,'old']){
  const bus=new EventEmitter(),offers=[];
  const g={state:'playing',scene:new T.Scene(),camera:new T.PerspectiveCamera(75),
   world:{uptown:{survey:true,parked:[q]}},player:{mode:'walk',pos:V(q.x+1.7,0,q.z),addInteractable:o=>offers.push(o)},
   city:{},bus,vehicles:{cars:[],adopt:m=>({id:m.id,m}),driver:{enter(){}}}};
  const H=installHijack(g);bus.emit('reset');H.kerb.style=stale;H.update(1/60);
  const action=offers.find(o=>o.id==='kerb');assert.ok(action.enabled());assert.match(action.text,/Steal Saloon/);
  assert.equal(action.onUse(),true);assert.ok(H.kerb.gone.has(q.id))
 }
});

test('the Key coupé fits four seats, uses a cheaper unzoomed shell and shatters each curved pane independently',async()=>{
 const {keyModels}=await import('../src/city/key-models.js');
 const camera={fov:75},models=keyModels({camera}),{sport}=models,mesh=sport.mesh;
 const full=mesh.geometry,glass=mesh.children.find(o=>o.userData.keyGlass),wheels=mesh.children.filter(o=>o!==glass);
 assert.ok(tris(full)>65000&&tris(full)<69000);
 assert.equal(wheels.length,4);assert.ok(tris(wheels[0].geometry)>2500);
 const count=()=>tris(mesh.geometry)+mesh.children.reduce((a,o)=>a+tris(o.geometry),0);
 assert.ok(count()<83000);assert.equal(glass.material.forceSinglePass,true);
 for(const side of [-1,1])for(const z of [-.33,-.88]){
  // The rear quarter light opens higher than the windscreen.
  const eye=V(side*.34,z<-.6?.955:.913,z);
  assert.equal(new T.Raycaster(eye,V(side,0,0)).intersectObject(mesh,false).length,0);
  assert.ok(new T.Raycaster(eye,V(0,1,0)).intersectObject(mesh,true).every(h=>h.distance>.13))
 }
 sport.sync(0,50**2,{});assert.ok(count()<9000);
 camera.fov=24;sport.sync(0,50**2,{});assert.equal(mesh.geometry,full);
 const k=buildCar({},'sedan',undefined,'key-sport');
 assert.ok(k.dash&&k.rim.geometry.index.count>6000);
 k.burn(true);k.burn(false);assert.equal(k.rim.material,scan('coupe').material);
 const pane=k.root.children.find(m=>m.material?.transparent).geometry;
 assert.equal(tris(pane),tris(glass.geometry));
 const prior=[...pane.index.array];
 for(let i=0;i<4;i++){
  k.windows.break(i);assert.ok(tris(pane)<prior.length/3);
  k.windows.mend();assert.deepEqual([...pane.index.array],prior)
 }
 const s=scan('coupe');
 try{
  setScan('coupe',null);
  assert.equal(buildCar({},'sedan',undefined,'key-sport').style,'executive');
  assert.equal(streetStyle('key-staff'),'executive')
 }finally{setScan('coupe',s)}
 sport.dispose();models.suv.dispose()
});

test('the surveyed mission offers the coupé at its actual door, saves the stolen car and restores one damaged hull',async()=>{
 const {keyCars}=await import('../src/city/key-cars.js'),{SITE}=await import('../src/city/key-site.js');
 const {keyState}=await import('../src/city/key-state.js'),{Bus}=await import('../src/core/bus.js');
 function create(saved){
  const s=keyState(saved),pos=SITE.road.pts[0].clone(),offers=new Map();
  const g={state:'playing',bus:new Bus(),scene:new T.Scene(),city:{},story:{roaming:true},weapons:{holstered:true},world:{},
   ai:{enemies:[]},player:{pos,mode:'walk',alive:true,grounded:true,addInteractable(o){offers.set(o.id,o);return ()=>offers.delete(o.id)}},
   vehicles:{cars:[],raycast(){return null},adopt(m){
    const k={id:m.id,m,body:new Body({},variants[m.paint]),view:buildCar({},m.paint,m.color,m.id)};
    k.body.place(m.pos,m.yaw);this.cars.push(k);return k
   },driver:{enter(k){g.vehicles.mine=k}}}};
  const api=keyCars(g,SITE,s);
  return {g,s,api,sport:s.fleet.sport,offer:offers.get('take-key-sport')}
 }
 const a=create({phase:'visit',foot:SITE.walk[0],cars:{distance:0}});
 const {sport,offer,g}=a;
 const root=sport.mesh.clone(false);root.position.set(0,0,0);root.rotation.set(0,0,0);
 const box=new T.Box3().setFromObject(root,true);
 // The side mirrors protrude 53 mm beyond the civilian collider.
 for(const p of [box.min,box.max])assert.ok(Math.abs(p.x)<=sport.width+.055&&Math.abs(p.z)<=sport.half);
 assert.ok(Math.abs(box.max.y/(box.max.z-box.min.z)-.2865)<.001);
 g.player.pos.copy(sport.door);assert.ok(offer.enabled());offer.onUse();
 const k=g.vehicles.mine;assert.equal(k.view.style,'coupe');assert.equal(k.m.label,'Wedding coupé');
 assert.ok(!sport.active&&!sport.mesh.visible&&!offer.enabled());
 assert.ok(k.body.B.dot(sport.dir)<-.999);
 k.body.pos.x+=2;k.view.windows.break(1);a.api.snapshot();
 const b=create(JSON.parse(JSON.stringify(a.s)));
 assert.equal(b.g.vehicles.cars.length,1);
 const restored=b.g.vehicles.cars[0];
 assert.equal(restored.view.style,'coupe');assert.ok(restored.view.windows.panes[1].broken);
 assert.deepEqual(restored.body.pos.toArray(),k.body.pos.toArray());
 assert.ok(!b.sport.active&&!b.sport.mesh.visible&&!b.offer.enabled());
 a.api.dispose();b.api.dispose()
});

test('adopt and reload every detailed body and each fixed hatch and crossover paint',()=>{
 const cases=[
  ...['0r943','0l1436','0r2239','0l2889'].map((suffix,i)=>[suffix,'coupe',mmcPaint(i+2)]),
  ['0l1020','exotic',0xff6514],['0r613','van',0xe6e8e7],['0l285','offroader',0x95b7c9],
  ['0r673','estate',0xd32729],['0r52','estate',0x78c9ea],['0r1793','estate',0xffce1a],['0l2824','estate',0x149679],
  ['0l1077','crossover',0x294562],['0l1556','crossover',0x8c3444],['0r2134','crossover',0xeee7d9],['0r2824','crossover',0x798977]
 ];
 for(const [suffix,style,color] of cases){
  const q={...row[0],id:'parked-'+suffix};
  const paint=style==='van'?'truck':'sedan',kit=vehicleProfile(paint,style);
  const boxes=[];
  parkedSolids({box:(...args)=>boxes.push(args)},[q]);
  assert.equal(boxes.length,2);assert.equal(boxes[0][6],2*kit.extents[1]);
  assert.ok(Math.abs(boxes[1][2]+boxes[1][5]-kit.roof)<1e-6);
  const vehicles={cars:[],driver:{enter(){}},adopt(m){
   const view=buildCar({},m.paint,m.color,m.id,m.streetBody);
   const k={id:m.id,m,view,body:new Body({},vehicleProfile(m.paint,view.style)),health:250};
   k.body.place(m.pos,m.yaw);this.cars.push(k);return k
  }};
  const bus=new EventEmitter(),g={vehicles,bus,scene:new T.Scene(),world:{uptown:{survey:true,parked:[q]}},player:{pos:V()},city:{}};
  const H=installHijack(g);
  assert.equal(H.kerb.style(q.id),style);assert.equal(parkedColor(q,style),color);
  assert.ok(H.borrow(q));vehicles.cars[0].view.windows.break(2);
  const snap=JSON.parse(JSON.stringify(H.snapshot()));
  H.restore(null);bus.emit('reset');H.restore(snap);bus.emit('reset');
  assert.equal(vehicles.cars.length,1);assert.ok(H.kerb.gone.has(q.id));
  const [k]=vehicles.cars;
  assert.equal(k.m.paint,paint);assert.equal(k.m.color,color);assert.equal(k.view.style,style);
  assert.deepEqual(k.view.eye,kit.eye);assert.deepEqual(k.view.column.position.toArray(),kit.wheelAt);
  assert.equal(k.view.modernLights.length,4);assert.ok(k.view.windows.panes[2].broken);
  const eye=V(...kit.eye),mesh=new T.Mesh(k.view.body.geometry,new T.MeshBasicMaterial({side:T.DoubleSide}));
  assert.equal(new T.Raycaster(eye,V(0,0,-1),0,8).intersectObject(mesh).length,0,style);
  assert.equal(k.view.windows.cross(eye,V(0,0,-1),5,true)?.i,0);
  assert.equal(k.body.radius,kit.wheelRadius);
  if(style==='estate'||style==='crossover'){
   const old=structuredClone(snap);old.cars[0].streetBody='executive';
   H.restore(old);bus.emit('reset');
   assert.equal(vehicles.cars.length,1);assert.equal(vehicles.cars[0].view.style,'executive');
   assert.equal(vehicles.cars[0].m.color,q.color);
   H.restore(snap);bus.emit('reset');assert.equal(vehicles.cars.length,1);
   assert.equal(vehicles.cars[0].view.style,style);assert.equal(vehicles.cars[0].m.color,color)
  }
 }
});
test('parked paint masks stop at body vertices in both levels of detail',()=>{
 for(const style of [...added,'coupe']){
  const s=scan(style),kit=modernStreet(style);
  for(const [level,part] of [['near','body'],['far','distant']]){
   const mask=kit[level].paint.attributes.bodyPaint;
   assert.equal(mask.array.reduce((a,b)=>a+b,0),s.parts[part].attributes.position.count);
   assert.ok(mask.count>s.parts[part].attributes.position.count);
   assert.equal(mask.getX(mask.count-1),0)
  }
 }
});
