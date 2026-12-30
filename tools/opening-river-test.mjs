import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';

globalThis.location={search:'?city=1&survey=1&mission=baths'};
const {terrain}=await import('../src/world/terrain.js');
const {buildGeo}=await import('../src/world/geo.js');
const {Batch,Colliders}=await import('../src/world/batch.js');
const geo=JSON.parse(fs.readFileSync(new URL('../src/world/geo-data.json',import.meta.url)));
const river=geo.water.find(w=>w.area&&w.cls==='river').pts;

function build(survey,check){
 globalThis.location.search='?city=1&mission=baths'+(survey?'&survey=1':'');
 const G=buildGeo(structuredClone(geo));
 Object.assign(G,{geo,ground:G.heightAt,decks:[]});
 const s=new T.Scene(),m=new T.MeshBasicMaterial({side:T.DoubleSide});
 const cols=terrain(G,{terrain:m},s,new Batch(),new Colliders(),river);
 const far=s.getObjectByName('w:far-ground');
 assert.ok(!cols.some(c=>c.geometry.attributes.position===far.geometry.attributes.position));
 check?.(G,s.children.filter(m=>m.name==='w:ground'),cols);
 return far
}

test('opening river view has no foreground terrain spike at the survey seam',()=>{
 const mesh=build(true);
 // openA2, first gameplay frame, 2560 x 1600. Bed triangles farther
 // down the ray are fine. The artifact was above the surface at -13.2.
 const camera=new T.PerspectiveCamera(75,1.6,.05,1500);
 camera.position.set(-118.7,46.62,21.2);
 camera.quaternion.set(-.029823489959,-.665652591662,-.026640313349,.745189560021);
 camera.updateMatrixWorld();
 const ray=new T.Raycaster();
 for(const x of [936,942,948,954])for(const y of [816,824,832,840,848]){
  ray.setFromCamera(new T.Vector2(x/1280-1,1-y/800),camera);
  const first=ray.intersectObject(mesh)[0];
  assert.ok(!first||first.point.y<=-13.2,'dry ground in river at '+[x,y])
 }
});

test('only the survey hands off the final land row to the backdrop',()=>{
 for(const survey of [false,true]){
  const mesh=build(survey);
  const ground=(x,z)=>new T.Raycaster(new T.Vector3(x,100,z),new T.Vector3(0,-1,0)).intersectObject(mesh).length>0;
  for(let x=312;x<345;x+=5){
   assert.equal(ground(x,-178),!survey);
   assert.equal(ground(x,-173),true)
  }
  assert.equal(ground(308,-178),true)
 }
});

test('zipline terrace keeps two horizontal texture axes despite cliff lighting normals',()=>{
 const shader=fs.readFileSync(new URL('../src/world/material.js',import.meta.url),'utf8');
 const guard=shader.match(/if\(an\.y<([.\d]+)&&max\(plane\.x,plane\.z\)>([.\d]+)\*plane\.y\)/);
 assert.ok(guard,'Check the UV fallback and the A/B control when changing projection');
 const [,wall,limit]=guard.map(Number);
 const ground=build(true).parent.children.filter(m=>m.name==='w:ground');
 const camera=new T.PerspectiveCamera(75,16/9,.05,1500),ray=new T.Raycaster();
 camera.position.set(-122.8,46.12,15.6);
 camera.rotation.set(-.35,-1.57,0,'YXZ');camera.updateMatrixWorld();
 // Both directions of the original stripes are visible in blind frame 0026.
 for(const [y,axis] of [[425,'x'],[465,'z']]){
  ray.setFromCamera({x:821/640-1,y:1-y/360},camera);
  const [{normal:n,face:{normal:f},point}]=ray.intersectObjects(ground);
  assert.equal(point.y,45);
  assert.ok(Math.abs(n.y)<wall);
  assert.equal(Math.abs(n.x)>Math.abs(n.z)?'x':'z',axis);
  assert.equal(Math.abs(f[axis]),0,'wall UV would lose a dimension here');
  assert.ok(Math.max(Math.abs(f.x),Math.abs(f.z))<=limit*Math.abs(f.y))
 }
 // Survey the triangle centres as a simple bound on how broad the change is.
 // Fine terrain has two unit-axis edges per triangle.
 let total=0,changed=0;
 for(const {geometry:g} of ground){
  const I=g.index.array,{position:p,normal:n}=g.attributes;
  for(let i=0;i<I.length;i+=3){
   const a=I[i],b=I[i+1],c=I[i+2];total++;
   if((n.getY(a)+n.getY(b)+n.getY(c))/3>=wall)continue;
   const corner=i%6?c:b,other=i%6?b:c;
   if(Math.max(Math.abs(p.getY(a)-p.getY(corner)),Math.abs(p.getY(other)-p.getY(corner)))<=limit)changed++
  }
 }
 console.log('Terrace UV correction',changed,'of',total);
 assert.ok(changed>0&&changed<total*.001,changed+' of '+total+' triangle centres')
});

test('northern buildings replaced by city streets leave neither visible nor physical holes',()=>{
 for(const survey of [false,true])build(survey,(G,ground,solids)=>{
  // The six former foundation cutouts on the Betlemi edge, including
  // both sides of the long apron below the Sololaki spawn (#1063).
  for(const [x,z] of [[-524,-179],[-503,-179],[-494,-179],[-451,-172],[-433,-176],[-363,-179],[-265,-180]]){
   const origin=new T.Vector3(x+.45,100,z+.65),line=new T.Raycaster(origin,new T.Vector3(0,-1,0));
   const [drawn]=line.intersectObjects(ground),[solid]=line.intersectObjects(solids);
   assert.ok(drawn&&solid,'missing surface at '+x+','+z);
   assert.equal(drawn.point.y,solid.point.y);
   assert.ok(Math.abs(drawn.point.y-G.heightAt(origin.x,origin.z))<.2)
  }
  // A house inside the map still owns its foundations.
  assert.equal(G.mask[G.ix(-461+525,-172+180)],1054)
 })
});
