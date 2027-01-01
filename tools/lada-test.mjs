// The scanned saloon and taxi (src/vehicles/lada.js) keep every promise of the cars they replace; without the file the old ones come back.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {loadScans,readScan,scan,setScan,ScanPaint} from '../src/vehicles/scans.js';
import {sedan} from '../src/vehicles/sedan.js';
import {occupant,parts,DRIVERS} from '../src/vehicles/occupant.js';
import {trafficLamps} from '../src/vehicles/traffic-lamps.js';
import {drivenLamps,SIZE,SHIFT} from '../src/vehicles/lada.js';
import {buildCar} from '../src/vehicles/model.js';
import {variants} from '../src/vehicles/transport.js';
import {CAR} from '../src/vehicles/tune.js';
const file=new URL('../assets/vehicles/lada.glb',import.meta.url),V=(...a)=>new T.Vector3(...a);
// geometry only: node has no picture decoder
function bare(b){
 const n=b.readUInt32LE(12),json=JSON.parse(b.subarray(20,20+n)),rest=b.subarray(20+n);
 for(const k of ['images','textures','samplers','materials'])delete json[k];for(const m of json.meshes)for(const p of m.primitives)delete p.material;
 let s=Buffer.from(JSON.stringify(json));s=Buffer.concat([s,Buffer.alloc((4-s.length%4)%4,32)]);const h=Buffer.alloc(20);
 h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(20+s.length+rest.length,8);h.writeUInt32LE(s.length,12);h.write('JSON',16);const o=Buffer.concat([h,s,rest]);return o.buffer.slice(o.byteOffset,o.byteOffset+o.length)
}
const tris=g=>g.index.count/3;
test('no file: a warning, no exception, the cars built in code',async()=>{
 const warn=console.warn,said=[];console.warn=m=>said.push(m);
 try{await loadScans(['lada'],'missing/')}finally{console.warn=warn}
 assert.equal(said.length,1);assert.equal(scan('lada'),null);
 const g=sedan(0x596c75,'saloon');assert.equal(g.userData.scan,undefined);assert.equal(buildCar({},'sedan').lada,false)
});
test('the file: size, nodes, credit',async()=>{
 const b=fs.readFileSync(file);assert.ok(b.length<1.4e6);const j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
 assert.match(j.asset.copyright,/Arkady Gribachev.*CC BY 4\.0/);assert.equal(j.images.length,3);
 assert.match(fs.readFileSync(new URL('../src/ui/screens.js',import.meta.url),'utf8'),/Old Car - VAZ 2107.*Arkady Gribachev.*sketchfab\.com.*CC BY 4\.0/);
 setScan('lada',await readScan(bare(b)));assert.deepEqual(Object.keys(scan('lada').parts).sort(),['body','far','glass','inside','wheel','wheel-far'])
});
test('traffic: box, wheels on the road, colours, budget; the compact is untouched',()=>{
 for(const [kind,hex] of [['saloon',0x596c75],['taxi',0xded7bc]]){
  const g=sedan(hex,kind),b=g.boundingBox,p=g.attributes.position;
  assert.equal(g.userData.scan,'lada');assert.ok(b.min.x>=-1.01&&b.max.x<=1.01&&b.min.z>=-2.2301&&b.max.z<=2.2301,JSON.stringify(b));assert.ok(Math.abs(b.min.y)<.015&&b.max.y<1.7);
  assert.ok(tris(g)<8000,kind+tris(g));for(const a of Object.values(g.attributes)){assert.equal(a.count,p.count);assert.ok(a.array.every(Number.isFinite))}
  const c=new T.Color(hex),q=g.attributes.color;assert.ok(Math.abs(q.getX(0)-c.r)<1e-6&&Math.abs(q.getZ(0)-c.b)<1e-6)
 }
 assert.equal(sedan(1,'compact').userData.scan,undefined);
 const a=sedan(1,'saloon'),b=sedan(2,'saloon');assert.equal(a.userData.material,b.userData.material,'one texture set for every colour')
});
test('near view with a driver: open windows, rays meet the closed car',()=>{
 const g=sedan(0x596c75,'saloon'),m=new T.Mesh(g,g.userData.material.clone()),o=occupant(m,{seed:1});m.updateMatrixWorld(true);
 assert.ok(m.material instanceof ScanPaint,'a clone keeps the paint');assert.ok(m.material.vertexColors);
 const shots=[[3,1.2,.4,-1,0,0],[-3,1.2,.1,1,0,0],[.37,1.2,4,0,0,-1],[0,1.2,-4,0,0,1],[3,.6,0,-1,0,0]],hit=()=>shots.map(s=>new T.Raycaster(V(...s.slice(0,3)),V(...s.slice(3))).intersectObject(m,true)[0]);
 const far=hit();assert.ok(far.every(h=>h?.face));o.sync(.1,4);assert.notEqual(m.geometry,g);assert.ok(o.head.visible&&o.glass.visible);assert.deepEqual(hit().map(h=>h.distance),far.map(h=>h.distance));
 const eye=o.head.position.clone().add(V(0,.158,.1)),open=new T.Mesh(m.geometry,new T.MeshBasicMaterial({side:T.DoubleSide}));
 for(const d of [V(0,-.03,1),V(1,0,.2),V(-.3,-.02,1)])assert.ok(!new T.Raycaster(eye,d.normalize(),0,9).intersectObject(open)[0],'clear view '+d.toArray());
 for(let s=0;s<DRIVERS.length;s++){const q=parts(g,s);for(const k of ['shell','taken','head'])assert.deepEqual(Object.keys(q[k].attributes).sort(),['color','normal','position','uv'],k);assert.ok(tris(q.shell)+tris(q.taken)+tris(q.head)+tris(q.glass)<15500);
  q.head.computeBoundingBox();assert.ok(q.head.boundingBox.max.y+1.04<q.shell.userData.cabin.rail+.03)}
 o.sync(.1,4,{wreck:true});assert.equal(m.geometry,g)
});
test('lamps sit on the lenses: within a few centimetres of the skin, in front of it',()=>{
 for(const kind of ['saloon','taxi']){
  const g=sedan(1,kind),m=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide})),l=trafficLamps(m);
  for(const q of g.userData.lamps){if(q.role==='pool')continue;const h=new T.Raycaster(V(q.x,q.y,q.dir*4),V(0,0,-q.dir)).intersectObject(m)[0];assert.ok(h,q.role);const gap=(q.z-h.point.z)*q.dir;assert.ok(gap>-.012&&gap<.13,[kind,q.role,q.x,gap.toFixed(3)].join(' '))}
  assert.equal(l.at(V(.51*SIZE,.71*SIZE,1.74*SIZE+SHIFT)),1);assert.equal(l.at(V(-.51*SIZE,.71*SIZE,1.74*SIZE+SHIFT)),2);assert.equal(l.at(V(0,.71*SIZE,1.78*SIZE+SHIFT)),0)
 }
 assert.ok(drivenLamps().filter(q=>q.role==='head').every(q=>q.z<-1.7&&q.dir===-1))
});
test('driven: own axles, windows that break, burning and back, kits unchanged, view from the seat',()=>{
 for(const [paint,color] of [['sedan',0x596c75],['taxi',undefined]]){
  const v=buildCar({},paint,color),kit=variants[paint];assert.ok(v.lada);let meshes=0;v.root.traverse(o=>meshes+=!!o.isMesh);assert.equal(meshes,7);
  const m=v.body.material;v.burn(true);assert.notEqual(v.body.material,m);assert.notEqual(v.wheels[0].m.material,m);v.burn(false);assert.equal(v.body.material,m);assert.equal(v.wheels[3].m.material,m);
  const w=v.wheels[1].m.geometry;w.computeBoundingBox();const b=w.boundingBox;assert.ok(Math.abs(b.max.y-CAR.wheel.r)<.012&&Math.abs(b.min.y+CAR.wheel.r)<.012&&Math.abs(b.max.z+b.min.z)<.02);
  assert.equal(v.windows.panes.length,4);
  for(const [i,d] of [[0,V(0,0,1)],[1,V(-1,0,0)],[2,V(0,0,-1)],[3,V(1,0,0)]]){const q=v.windows.cross(V(0,1.3-CAR.ride,0).addScaledVector(d,-6),d);assert.equal(q?.i,i,'pane '+i);assert.equal(v.windows.cross(V(...kit.eye),d.clone().negate(),9,true)?.i,i,'out of pane '+i)}
  v.windows.break(0);v.windows.mend();
  const body=new T.Mesh(v.body.geometry,new T.MeshBasicMaterial({side:T.DoubleSide})),e=V(...kit.eye),look=(...d)=>new T.Raycaster(e,V(...d).normalize(),0,12).intersectObject(body)[0];
  for(let a=-.25;a<=.6;a+=.05)for(const y of [.05,0,-.1])assert.ok(!look(a,y,-1),paint+' road '+[a.toFixed(2),y]);
  assert.ok(look(0,1,0),'a roof');assert.ok(look(0,-1,0),'a seat');
  // wheels clear the openings from the side
  for(const s of [-1,1])for(const a of [-1,1]){const h=new T.Raycaster(V(s*2,.38-CAR.ride,a*kit.axle),V(-s,0,0),0,2-.87).intersectObject(body)[0];assert.ok(!h,paint+' wheel '+[s,a])}
 }
 const k=variants.sedan;assert.deepEqual([k.extents,k.roof,k.axle],[[.9,2.15],1.72,1.27])
});

test('parked-only companion regenerates offline, retains credit and passes the release prop filter',async()=>{
 const {buildDistant}=await import('./vehicles/build-lada-distant.mjs');
 const {FILES}=await import('../src/vehicles/scans.js');
 const {propFilter}=await import('./lib/package-props.mjs');
 const {join}=await import('node:path'),{tmpdir}=await import('node:os'),{fileURLToPath}=await import('node:url');
 const dir=fs.mkdtempSync(join(tmpdir(),'ww-lada-')),out=join(dir,'shell.glb');
 try{
  const b=fs.readFileSync(new URL('../'+FILES.ladaDistant,import.meta.url));
  assert.ok(propFilter(join(import.meta.dirname,'../src'))(FILES.ladaDistant.slice('assets/'.length)));
  await buildDistant(fileURLToPath(file),out);
  assert.deepEqual(fs.readFileSync(out),b);
  const meta=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
  assert.match(meta.asset.copyright,/Arkady Gribachev.*CC BY 4\.0.*decimated/);
  assert.equal(meta.images,undefined);assert.ok(b.length<65536);
 }finally{fs.rmSync(out,{force:true});fs.rmdirSync(dir)}
});

test('parked saloon keeps the original close and zoom meshes, with or without a distant file',async()=>{
 const {FILES}=await import('../src/vehicles/scans.js'),{ladaStreet}=await import('../src/vehicles/lada.js');
 const {installParked}=await import('../src/city/parked-cars.js');
 const old=scan('lada'),prior=scan('ladaDistant');
 try{
  const extra=await readScan(Uint8Array.from(fs.readFileSync(new URL('../'+FILES.ladaDistant,import.meta.url))).buffer);
  setScan('ladaDistant',extra);setScan('lada',null);assert.equal(ladaStreet(),null);
  setScan('lada',await readScan(bare(fs.readFileSync(file))));setScan('ladaDistant',null);
  const original=ladaStreet(),traffic=sedan(0x596c75,'saloon');
  const count=pair=>tris(pair.paint)+tris(pair.trim);
  assert.equal(count(original.far),3927);
  setScan('ladaDistant',extra);
  const current=ladaStreet();
  assert.equal(current.material,original.material);
  assert.equal(count(current.near),7043);assert.equal(count(current.far),2250);
  for(const [a,b] of [[original.near.paint,current.near.paint],[original.near.trim,current.near.trim],[original.far.trim,current.far.trim],[traffic,sedan(0x596c75,'saloon')]]){
   assert.deepEqual(a.index.array,b.index.array);
   for(const k of Object.keys(a.attributes))assert.deepEqual(a.attributes[k].array,b.attributes[k].array);
  }
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(75);
  const parked=installParked({scene,camera},[{id:'a',x:0,y:0,z:0,pitch:0,yaw:0,color:0xffffff}]);
  const cost=(d,fov)=>{camera.position.z=d;camera.fov=fov;parked.update();return scene.children.reduce((n,m)=>n+m.count*tris(m.geometry),0)};
  assert.equal(cost(52,75),7043);assert.equal(cost(58,75),2250);
  assert.equal(cost(58,20),7043);assert.equal(cost(235,20),0);
  parked.visible('a',false);assert.equal(cost(58,75),0);
  parked.visible('a',true);assert.equal(cost(58,75),2250);
 }finally{setScan('lada',old);setScan('ladaDistant',prior)}
});
