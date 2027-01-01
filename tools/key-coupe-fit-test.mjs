import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFile} from 'node:fs/promises';
import {MeshBVH} from 'three-mesh-bvh';
import {Bus} from '../src/core/bus.js';
import {FILES,readScan,setScan,scan} from '../src/vehicles/scans.js';
import {buildCar} from '../src/vehicles/model.js';
import {Body} from '../src/vehicles/body.js';
import {createDriver} from '../src/vehicles/driver.js';
import {variants} from '../src/vehicles/transport.js';
import {keyModels} from '../src/city/key-models.js';
import {keyPeople} from '../src/city/key-people.js';
import {SITE} from '../src/city/key-site.js';
import {keyState,chooseKey} from '../src/city/key-state.js';
import {keyBody,poseKeyCar} from '../src/city/key-road.js';

const V=(...x)=>new T.Vector3(...x);
// The actor palette stores matrices directly, without animating Three bones.
// Reproduce the shader's sum of weighted positions on the CPU.
function skin(actor,car,level=0){
 const attrs=actor.geo(level).attributes,m=new T.Matrix4(),a=V(),b=V(),p=V();
 const space=car.mesh.matrixWorld.clone().invert().multiply(actor.mesh.matrixWorld);
 const all=[];
 for(let i=0;i<attrs.position.count;i++){
  a.fromBufferAttribute(attrs.position,i);p.setScalar(0);
  for(let j=0;j<4;j++){
   const w=attrs.skinWeight.getComponent(i,j);if(!w)continue;
   m.fromArray(actor.pal.boneMatrices,16*attrs.skinIndex.getComponent(i,j));
   p.addScaledVector(b.copy(a).applyMatrix4(m),w)
  }
  all.push(p.clone().applyMatrix4(space))
 }
 return all
}
function shell(){
 const {body,glass,cabin}=scan('coupe').parts;
 body.computeBoundingBox();
 const surfaces=[body,glass].map(g=>new MeshBVH(g.clone()));
 const underside=[...surfaces,new MeshBVH(cabin.clone())];
 const ray=new T.Ray();
 function exterior(p,axis,sign){
  ray.origin.copy(p).setComponent(axis,2*sign);
  ray.direction.setScalar(0).setComponent(axis,-sign);
  const d=Math.min(...(axis===1&&sign<0?underside:surfaces).map(b=>b.raycastFirst(ray,T.DoubleSide)?.distance??Infinity));
  return d<(axis===1&&sign<0?3:2)?2-d-sign*p.getComponent(axis):Infinity
 }
 function contacts(points,source){
  const g=new T.BufferGeometry();
  g.setFromPoints(points);if(source.index)g.setIndex(source.index.clone());
  const posed=new MeshBVH(g);
  return surfaces.map(surface=>{
   const line=new T.Line3();let highest=-Infinity;
   surface.bvhcast(posed,new T.Matrix4(),{intersectsTriangles(a,b){
    if(a.intersectsTriangle(b,line))highest=Math.max(highest,line.start.y,line.end.y);
    return false
   }});
   return highest
  })
 }
 return {height:body.boundingBox.max.y,exterior,contacts}
}
test('Real wedding occupants fit the loaded coupé before and after the handover',async t=>{
 globalThis.location={search:'?city=1&survey=1&mission=stairs'};
 for(const name of ['coupe','suv']){
  // Retain the real packed surfaces and indices, omitting texture decoding in Node.
  const b=await readFile(FILES[name]),end=20+b.readUInt32LE(12),j=JSON.parse(b.subarray(20,end));
  j.materials=[{}];delete j.images;delete j.textures;b.fill(32,20,end);b.write(JSON.stringify(j),20);
  setScan(name,await readScan(Uint8Array.from(b).buffer))
 }
 globalThis.document={createElement:()=>({getContext:()=>({})})};
 t.mock.method(globalThis,'fetch',async path=>new Response(await readFile(path)));
 t.mock.method(T.TextureLoader.prototype,'loadAsync',async()=>new T.Texture());
 const {bindScans}=await import('../src/actors/cloth.js');bindScans(null,8);
 const {create}=await import('../src/actors/index.js');
 const where=([x,z])=>V(x,0,z);
 const g={scene:new T.Scene(),THREE:T,world:{MAP:{city:true},groundAt:()=>0},camera:new T.PerspectiveCamera(75),
  nav:{path:(a,b)=>[a.clone(),b.clone()]},physics:{lineOfSight:()=>true,raycast:()=>null},
  player:{pos:where(SITE.desk),mode:'walk'},city:{},ui:{toast(){},subtitle(){}},bus:new Bus()};
 g.actors=await create(g);
 const models=keyModels({}),sport=keyBody(models.sport,'key-sport');assert.equal(sport.style,'coupe');g.scene.add(sport.mesh);
 poseKeyCar(sport,SITE.road,0,g.world.groundAt);
 const s=keyState();s.fleet={sport};
 const people=keyPeople(g,SITE,s),tick=(n=1)=>{while(n--)people.update(.05)};
 const hull=shell();
 assert.ok(Math.abs(hull.height-1.17)<.01,'Original roof height required');
 const rows=[];
 function measure(names){
  const passengers=[...g.actors.list].filter(a=>a.root.parent===sport.mesh);
  assert.deepEqual(passengers.map(a=>a.root.name).sort(),names);
  for(const a of passengers){
   for(let k=0;k<20;k++)a.rig.update(.05,a.root,()=>0,true);
   g.scene.updateMatrixWorld(true);
   const points=skin(a,sport),name=a.root.name;
   let roof=Infinity,side=Infinity,under=Infinity;
   for(const p of points){
    if(p.y>.68)roof=Math.min(roof,hull.exterior(p,1,1));
    if(p.y>.53)side=Math.min(side,hull.exterior(p,0,Math.sign(p.x)||1));
    if(p.y<.35)under=Math.min(under,hull.exterior(p,1,-1))
   }
   const [panel,glass]=hull.contacts(points,a.geo(0));
   rows.push({name,roof,side,under,panel});
   assert.ok(Number.isFinite(roof)&&roof>.01,name+' roof clearance '+roof);
   assert.ok(Number.isFinite(side)&&side>0,name+' side clearance '+side);
   assert.ok(Number.isFinite(under)&&under>0,name+' extends below the belly pan '+under);
   assert.equal(glass,-Infinity,name+' intersects glazing');
   // The original floor and bench can meet the hem, seat or boots.
   // Any higher contact with a panel, roof rail or pillar is a failure.
   assert.ok(panel<.36,name+' high panel intersection at '+panel);
  }
 }
 tick();measure(['Lt Sokolov']);
 const officer=people.officer,q=sport.at(-1.46,0);
 s.phase='visit';s.foot=[q.x,q.z];tick();
 assert.equal(people.officer,officer);assert.equal(officer.ride,null);
 assert.ok(chooseKey(s,SITE,'read',true,SITE.desk));
 assert.ok(chooseKey(s,SITE,'recall',true,SITE.radio));
 assert.ok(chooseKey(s,SITE,'take',true,s.foot));
 for(const dest of SITE.walk){g.player.pos.copy(where(dest));tick(60)}
 assert.ok(chooseKey(s,SITE,'deliver',true,SITE.contact));
 assert.ok(chooseKey(s,SITE,'return',true,SITE.keys));
 tick(360);assert.equal(sport.boarded,true);measure(['Bride','Groom','Hired driver']);
 t.diagnostic(JSON.stringify(rows));
 // Use the driver's ordinary movement callback and steering lean. The
 // movement fixture needs no renderer, road physics or live keyboard.
 const view=buildCar({},'sedan',undefined,'key-sport');
 assert.equal(view.style,'coupe');
 const elem=()=>({style:{},querySelector:()=>({}),querySelectorAll:()=>[{},{}]});
 globalThis.document={body:{append(){}},createElement:elem};
 const controls={};for(const k of ['move','hands','interact','gadgets','traps','combat'])controls[k]={update(){},root:{}};
 const player={_:controls,pos:V(),vel:V(),yaw:0,pitch:0,mode:'walk',alive:true,get handsBusy(){return false}};
 const ctx={...g,player,input:{pressed:()=>false,down:()=>false},weapons:{current:{id:'pistol'},setHidden(){}}};
 const k={id:'key-sport',view,body:new Body(g.physics,variants.sedan)},driver=createDriver(ctx,{cars:[k]});
 assert.ok(driver.enter(k));
 const body=new T.Mesh(view.body.geometry,new T.MeshBasicMaterial({side:T.DoubleSide}));
 for(const steer of [0,-1,1]){
  k.body.steer=steer;k.body.vel.set(0,0,-10);
  for(let n=0;n<60;n++)controls.move.update(1/60);
  const eye=player.cam.pos;
  const roof=new T.Raycaster(eye,V(0,1,0)).intersectObject(body)[0]?.distance;
  const forward=V(0,0,-1);
  const glass=view.windows.cross(eye,forward,5,true)?.i;
  const obstruction=new T.Raycaster(eye,forward,0,3).intersectObject(body)[0]?.distance;
  t.diagnostic(JSON.stringify({steer,eye:eye.toArray(),roof,glass,obstruction}));
  assert.ok(roof>.10&&roof<.26);
  assert.equal(glass,0,'Forward view should cross the windscreen');
  assert.equal(obstruction,undefined);
  const line=forward.clone().applyEuler(new T.Euler(player.cam.pitch,player.cam.yaw,player.cam.roll,'YXZ'));
  assert.equal(new T.Raycaster(eye,line,0,5).intersectObject(body).length,0,'Occluded camera at steer '+steer);
 }
 people.dispose();models.suv.dispose();sport.dispose()
})
