import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {MeshBVH} from 'three-mesh-bvh';
import {tankMotion,DRIVE} from '../src/vehicles/tank-motion.js';
const V=(x,y,z)=>new T.Vector3(x,y,z);
// ground 200 m square plus boxes [x,y0,z,w,h,d] and free quads
function world({boxes=[],quads=[],ground=true}={},more={}){
 const p=[],quad=(a,b,c,d)=>{for(const q of [a,b,c,a,c,d])p.push(...q)};
 if(ground)for(let x=-100;x<100;x+=20)for(let z=-100;z<100;z+=20)quad([x,0,z],[x,0,z+20],[x+20,0,z+20],[x+20,0,z]);
 for(const [x,y,z,w,h,d] of boxes){const g=new T.BoxGeometry(w,h,d).toNonIndexed().translate(x,y+h/2,z);p.push(...g.attributes.position.array)}
 for(const q of quads)quad(...q);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(p),3));
 const root=new T.Group(),run=[0,0],G={physics:{bvh:new MeshBVH(g)},vehicles:{cars:[]},city:{life:{traffic:[]}},player:{pos:V(0,1,0)},...more};
 const m=tankMotion(G,root,(l,r)=>{run[0]+=l;run[1]+=r});m.reset();
 return {m,root,run,G,drive(s,t=0,st=0,b=false,dt=1/60){for(let i=0;i<Math.round(s/dt);i++)m.update(dt,t,st,b)}}
}
test('pulls away heavily, tops out, coasts and brakes; reverse is slower',()=>{
 const {m,root,drive}=world();drive(1,1);assert.ok(m.speed>1.5&&m.speed<4.5,String(m.speed));drive(9,1);assert.ok(m.speed>9&&m.speed<=DRIVE.ahead,String(m.speed));
 assert.ok(root.position.z>50&&Math.abs(root.position.x)<1e-6&&Math.abs(root.position.y)<1e-6);
 const a=root.position.z;drive(2,0,0,true);assert.equal(m.speed,0);assert.ok(root.position.z-a<12);
 drive(6,-1);assert.ok(m.speed<-3.5&&m.speed>=-DRIVE.back,String(m.speed));drive(6);assert.equal(m.speed,0)
});
test('steer 1 is right: yaw falls, on the spot too, and the tracks run against each other',()=>{
 const {root,run,drive}=world();drive(2,0,1);assert.ok(root.rotation.y<-1&&root.rotation.y>-1.7,String(root.rotation.y));
 assert.ok(Math.hypot(root.position.x,root.position.z)<.01);assert.ok(run[0]>1&&run[1]<-1&&Math.abs(run[0]+run[1])<.01);
 const b=world();b.drive(3,1);b.drive(2,1,1);assert.ok(b.root.position.x<-1,'right of +Z is -x');assert.ok(b.run[0]>b.run[1],'the outer, left track runs further')
});
test('the same drive at 20 and 144 frames a second ends in the same place',()=>{
 const a=world(),b=world();a.drive(4,1,.4,false,1/20);b.drive(4,1,.4,false,1/144);assert.ok(a.root.position.distanceTo(b.root.position)<.8,String(a.root.position.distanceTo(b.root.position)))
});
test('leans with a slope, holds on it, climbs it slower; a bank too steep stops it',()=>{
 const k=Math.tan(.25),hill={ground:false,quads:[[[-50,0,-50],[-50,0,0],[50,0,0],[50,0,-50]],[[-50,0,0],[-50,60*k,60],[50,60*k,60],[50,0,0]]]};
 const a=world(hill),flat=world();a.root.position.set(0,0,-12);a.m.reset();a.drive(6,1);flat.drive(6,1);
 assert.ok(a.root.position.z>6&&Math.abs(a.root.rotation.x+.25)<.02,String([a.root.position.z,a.root.rotation.x]));assert.ok(Math.abs(a.root.position.y-a.root.position.z*k)<.12);
 assert.ok(a.m.speed<flat.m.speed);a.drive(3,0,0,true);const z=a.root.position.z;a.drive(5);assert.ok(Math.abs(a.root.position.z-z)<.01,'does not slide off');
 a.drive(2,0,1);assert.ok(Math.abs(a.root.rotation.z)>.15,'across the slope it leans sideways');
 const s=Math.tan(.8),b=world({ground:false,quads:[[[-50,0,-50],[-50,0,0],[50,0,0],[50,0,-50]],[[-50,0,0],[-50,30*s,30],[50,30*s,30],[50,0,0]]]});b.root.position.set(0,0,-15);b.m.reset();b.drive(9,1);assert.ok(b.root.position.z<2&&b.m.speed<1,String(b.root.position.z))
});
test('climbs a kerb without a jump, stops at a wall and backs away from it',()=>{
 const a=world({boxes:[[0,0,30,40,.18,40]]});let y=0,jump=0;for(let i=0;i<420;i++){a.m.update(1/60,.6,0,false);jump=Math.max(jump,Math.abs(a.root.position.y-y));y=a.root.position.y}
 assert.ok(Math.abs(y-.18)<.01&&a.root.position.z>14,String([y,a.root.position.z]));assert.ok(jump<.03,String(jump));
 const b=world({boxes:[[0,0,20,40,4,1]]});let hit=0;for(let i=0;i<480;i++){b.m.update(1/60,1,0,false);hit=Math.max(hit,b.m.bump)}
 assert.ok(b.root.position.z<19.5-3.5&&b.root.position.z>15.4,String(b.root.position.z));assert.ok(hit>5);b.drive(2,-1);assert.ok(b.root.position.z<13)
});
test('a tank along a wall can turn away from it and never enters it',()=>{
 const wall=[[2.0,0,0,.2,4,80]],{root,drive,m}=world({boxes:wall});const box=new T.Box3(V(1.9,0,-40),V(2.1,4,40));
 const clear=()=>{root.updateMatrixWorld(true);for(const x of [-1.78,1.78])for(const z of [-3.5,3.5])assert.ok(V(x,1,z).applyMatrix4(root.matrixWorld).x<1.96,'corner in the wall')};
 for(let i=0;i<400;i++){m.update(1/60,i>200?1:0,1,false);clear()}assert.ok(Math.abs(root.rotation.y)>.6,String(root.rotation.y));
 for(let i=0;i<600;i++){m.update(1/60,1,-1,false);clear()}
});
test('no driving over an edge or under a low roof; put down inside a wall it gets out',()=>{
 const a=world({ground:false,quads:[[[-20,0,-20],[-20,0,10],[20,0,10],[20,0,-20]]]});a.drive(10,1);assert.ok(a.root.position.z<12&&a.root.position.y>-.4,String(a.root.position.z));a.drive(3,-1);assert.ok(a.root.position.z<8);
 const b=world({boxes:[[0,1.7,20,10,1,6]]});b.drive(8,1);assert.ok(b.root.position.z<17-3.4);
 const c=world({boxes:[[0,0,3.4,8,3,.3]]});c.drive(4,-1);assert.ok(c.root.position.z<-3)
});
test('stops for parked cars and traffic, leaves a car it already touches, ignores its own driver',()=>{
 const car=z=>({body:{pos:V(0,.7,z),B:V(0,0,1)}}),a=world();a.G.vehicles.cars.push(car(20));a.drive(9,1);assert.ok(a.root.position.z<20-2.2-3.5&&a.root.position.z>13);
 a.drive(3,-1);assert.ok(a.root.position.z<10);
 const b=world(),t={mesh:{position:V(0,0,15)},dir:V(1,0,0),width:1,half:2.5};b.G.city.life.traffic.push(t);b.drive(8,1);assert.ok(b.root.position.z<10.6);t.captured=true;b.drive(4,1);assert.ok(b.root.position.z>14);
 const c=world();c.G.vehicles.cars.push(car(5.5));c.drive(2,-1);assert.ok(c.root.position.z<-2)
});
test('rest costs no track work, a zero step does nothing and a tank placed by hand is taken over',()=>{
 let calls=0;const w=world();const m=tankMotion(w.G,w.root,()=>calls++);m.reset();for(let i=0;i<20;i++)m.update(1/60,0,0,false);m.update(0,1,1,false);assert.equal(calls,0);
 for(let i=0;i<120;i++)m.update(1/60,1,0,false);w.root.position.set(30,0,30);w.root.rotation.y=1;m.update(1/60,0,0,false);assert.equal(m.speed,0);assert.ok(w.root.position.distanceTo(V(30,0,30))<.01&&w.root.rotation.y===1)
});
