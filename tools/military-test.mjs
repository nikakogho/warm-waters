import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildCar} from '../src/vehicles/model.js';
import {Body} from '../src/vehicles/body.js';
import {variants} from '../src/vehicles/transport.js';
import {military,militaryLamps,hub} from '../src/vehicles/military.js';
import {fleetGeometry} from '../src/vehicles/fleet.js';
import {CAR,HULL} from '../src/vehicles/tune.js';
import {installHijack,CAPTURE} from '../src/vehicles/hijack.js';
import {saveCars} from '../src/city/garage.js';
const V=(...a)=>new T.Vector3(...a),kinds=Object.keys(military);
const solid=v=>new T.Mesh(v.body.geometry,new T.MeshBasicMaterial({side:T.DoubleSide}));

test('traffic models are what they were: options change nothing by default',()=>{
 for(const k of kinds){const g=fleetGeometry(k,'near'),h=fleetGeometry(k,'near',{});assert.equal(g.attributes.position.count,h.attributes.position.count);
  const bare=fleetGeometry(k,'near',{tires:false,wheel:false});assert.ok(bare.attributes.position.count<g.attributes.position.count*.75,k)}
});
test('body finite, inside its box, tyres reach the road at rest',()=>{
 for(const k of kinds){
  const kit=variants[k],v=buildCar({},k),g=v.body.geometry;assert.ok(g.attributes.position.array.every(Number.isFinite));g.computeBoundingBox();const b=g.boundingBox;
  assert.ok(b.max.z<kit.extents[1]+.3&&-b.min.z<kit.extents[1]+.3,k+' length '+[b.min.z,b.max.z]);assert.ok(b.max.x<kit.extents[0]+.35);
  const B=new Body({},kit);B.place(V(0,CAR.ride,0),0);B.wheels.forEach(w=>w.y=CAR.wheel.r-CAR.ride);v.sync(B,1);
  let low=1e9,n=0;v.root.traverse(m=>{if(m.isMesh&&m.parent!==v.root&&m!==v.rim){n++;low=Math.min(low,new T.Box3().setFromObject(m).min.y)}});
  assert.equal(n,k==='apc'?8:6);assert.ok(Math.abs(low)<.03,k+' tyre bottom '+low)
 }
});
test('middle axles follow a body whose front wheels climb a kerb',()=>{
 const B=new Body({},variants.apc);B.wheels.forEach((w,i)=>w.y=i<2?0:-.3);
 const f=B.wheels[0].z,r=B.wheels[2].z;assert.equal(hub(B,0,f),0);assert.ok(Math.abs(hub(B,0,r)+.3)<1e-9);assert.ok(Math.abs(hub(B,0,(f+r)/2)+.15)<1e-9)
});
test('the driver sees the road ahead',()=>{
 for(const k of kinds){const v=buildCar({},k),m=solid(v),eye=V(...variants[k].eye);
  // -.12: down to the road about 20 m ahead
  for(const d of [[0,0,-1],[.15,0,-1],[-.1,0,-1],[0,-.12,-1]]){const h=new T.Raycaster(eye,V(...d).normalize(),0,12).intersectObject(m)[0];assert.ok(!h,k+' '+d+' '+h?.distance)}}
});
test('the carrier: dials in full view, road clear above the housing, nothing at eye level ahead of the driver',()=>{
 const kit=variants.apc,m=solid(buildCar({},'apc')),eye=V(...kit.eye),ray=(d,far)=>new T.Raycaster(eye,d.clone().normalize(),0,far).intersectObject(m)[0];
 const tilt=new T.Euler(-.62,0,0),cam=.08;
 for(const x of [-.08,.08])for(let i=0;i<12;i++){
  const p=V(x+.05*Math.cos(i*Math.PI/6),.05*Math.sin(i*Math.PI/6),0).applyEuler(tilt).add(V(...kit.dash)),d=p.sub(eye),n=d.length();
  assert.ok(!ray(d,n-.002),'dial covered '+x+' '+i);const down=Math.atan2(-d.y,-d.z)-cam;assert.ok(Math.tan(down)<Math.tan(75*Math.PI/360),'dial out of the picture')
 }
 // the road from about 6 m ahead, across the lane; the barrel in its clamp stays to the right
 for(let a=-.35;a<=.2;a+=.05)for(const y of [.05,0,-.1,-.2,-.3,-.38])assert.ok(!ray(V(a,y,-1),40),'view blocked '+a.toFixed(2)+' '+y)
});
test('the driver\'s fittings are not on the carriers in traffic',()=>{
 const own=buildCar({},'apc').body.geometry.attributes.position.count,plain=fleetGeometry('apc','near',{tires:false,wheel:false}).attributes.position.count;
 assert.ok(own>plain);assert.ok(own-plain<4500,'vertices '+(own-plain))
});
test('lamps on their lenses',()=>{
 for(const k of kinds){const m=solid(buildCar({},k));for(const l of militaryLamps(k)){const h=new T.Raycaster(V(l.x+l.w*.3,l.y+l.h*.3,l.z+2*l.dir),V(0,0,-l.dir)).intersectObject(m)[0],gap=h?.distance-2;assert.ok(gap>0&&gap<.08,k+l.role+gap)}}
});
function world(){
 const on={},uses=[],cars=[];const bus={on:(n,f)=>(on[n]??=[]).push(f),emit:(n,e)=>(on[n]||[]).forEach(f=>f(e))};
 const S={cars,driver:{enter(k){S.mine=k}},adopt(m){let k=cars.find(c=>c.id===m.id);const body=new Body({},variants[m.paint]);body.place(m.pos,m.yaw);if(!k){k={id:m.id,m,body,health:HULL.health,view:buildCar({},m.paint)};cars.push(k)}else{k.body=body;k.m=m}return k}};
 const P={mode:'walk',pos:V(),addInteractable:o=>uses.push(o)};
 const rec=(id,x)=>{const mesh=new T.Object3D();mesh.position.set(x,2,5);mesh.rotation.y=.7;return {id,i:0,mesh,speed:0,health:200,max:400,wreck:false,driverOut:true,crew:{empty:true},stop:0}};
 const g={vehicles:S,player:P,bus,state:'playing',world:{uptown:{survey:true}},city:{life:{traffic:[rec('boulevard-apc',0),rec('boulevard-truck',30)]},requestSave(){g.saves=(g.saves||0)+1}}};
 const H=installHijack(g);bus.emit('reset',{});return {g,H,S,P,uses,bus,apc:g.city.life.traffic[0],truck:g.city.life.traffic[1]}
}
test('nothing can be taken until the city allows it, or while anybody is aboard',()=>{
 const {H,truck,uses,S}=world(),use=uses.find(u=>u.id==='seized-boulevard-truck');
 assert.equal(use.enabled(),false);assert.equal(H.seize(truck),null);H.eligible=()=>true;assert.equal(use.enabled(),true);
 for(const [k,v] of [['wreck',true],['driverOut',false],['speed',3],['health',50],['crew',{empty:false}]]){const was=truck[k];truck[k]=v;assert.equal(H.seizable(truck),false,k);assert.equal(H.seize(truck),null);truck[k]=was}
 assert.equal(S.cars.length,0)
});
test('taken once, where it stood, facing the same way, as damaged as it was',()=>{
 for(const id of Object.keys(CAPTURE)){
  const {H,g,S,uses,bus}=world(),t=g.city.life.traffic.find(a=>a.id===id),seen=[];bus.on('vehicle:seized',e=>seen.push(e));H.eligible=()=>true;H.update(.1);
  assert.ok(uses.find(u=>u.id==='seized-'+id).onUse());const k=S.mine;
  assert.equal(k.id,'seized-'+id);assert.equal(k.m.paint,CAPTURE[id][0]);assert.equal(k.health,HULL.health/2);assert.ok(k.body.pos.distanceTo(t.mesh.position)<.001);
  k.body.axes();assert.ok(k.body.B.clone().negate().dot(V(0,0,1).applyQuaternion(t.mesh.quaternion))>.9999);
  assert.deepEqual(seen.map(e=>[e.from,e.kind]),[[id,CAPTURE[id][0]]]);assert.equal(H.seize(t),null);assert.equal(seen.length,1);assert.equal(H.seized(id),k);
  k.wreck=true;assert.equal(H.seizable(t),false,'a wreck still counts as the one that was taken')
 }
});
test('saved and loaded with pose and damage, junk ignored',()=>{
 const a=world();a.H.eligible=()=>true;const k=a.H.seize(a.truck);k.body.pos.set(7,3,9);k.health=111;k.body.wheels[2].air=0;
 const s=JSON.parse(JSON.stringify(a.H.snapshot()));assert.equal(s.cars.length,saveCars([k]).length);
 s.cars.push({...s.cars[0],id:'seized-toString'},{...s.cars[0],id:'seized-saloon'},{...s.cars[0],id:'boulevard-apc'});
 const b=world();b.H.restore(s);b.bus.emit('reset',{});
 assert.deepEqual(b.S.cars.map(c=>c.id),['seized-boulevard-truck']);const q=b.S.cars[0];assert.equal(q.m.paint,'shuttle');assert.equal(q.health,111);assert.equal(q.body.wheels[2].air,0);assert.ok(q.body.pos.distanceTo(V(7,3,9))<1e-6);assert.equal(b.H.seizable(b.truck),false)
});
test('an ordinary reset keeps the vehicle, loading an earlier save removes it',()=>{
 const {H,S,truck,bus}=world();H.eligible=()=>true;const k=H.seize(truck);
 bus.emit('reset',{});assert.equal(H.seized(truck.id),k);
 H.restore(null);bus.emit('reset',{});assert.equal(S.cars.length,0);assert.equal(H.seizable(truck),true)
});
test('the door is on the driver\'s side, outside the body',()=>{
 const {H,g}=world();for(const t of g.city.life.traffic){const p=t.mesh.worldToLocal(H.door(t));assert.ok(p.x>variants[CAPTURE[t.id][0]].extents[0]+.3&&p.z>0)}
});
test('hub caps face outwards on both sides',()=>{
 for(const k of kinds){const v=buildCar({},k),B=new Body({},variants[k]);B.place(V(0,0,0),0);v.sync(B,1);v.root.updateMatrixWorld(true);
  for(const {g} of v.wheels){const s=Math.sign(g.position.x),b=new T.Box3().setFromObject(g),out=s>0?b.max.x-g.position.x:g.position.x-b.min.x,into=s>0?g.position.x-b.min.x:b.max.x-g.position.x;assert.ok(out>into+.01,k+' '+s)}}
});
