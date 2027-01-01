import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PerspectiveCamera,Vector3,Group} from 'three';
import {Physics} from '../src/core/physics.js';
import {Colliders} from '../src/world/batch.js';
import {frameSight,inGlass} from '../src/city/frame-sight.js';
globalThis.location={search:'?city=1&survey=1'};
const {makeSurvey,roadHeight}=await import('../src/city/ribbon.js');
const {along}=await import('../src/city/survey-sites.js');
const geo=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
function at(m,offset,h=0){
 const [x,z]=along(geo.roads[0],1508+m,offset);
 return new Vector3(x,roadHeight(x,z)+h,z)
}
function pose(from,to){
 const dir=to.clone().sub(from).setY(0).normalize();
 const offset=(x,y,z)=>new Vector3(x,y,z).applyAxisAngle(new Vector3(0,1,0),Math.atan2(-dir.x,-dir.z)).add(from);
 return {enemy:{pos:from},cuff:offset(-.327,1.044,0),bolt:offset(-.348,.634,-.061)}
}
function setup(m=49,side=-11.7){
 const camera=new PerspectiveCamera(2*Math.atan(Math.tan(75*Math.PI/360)/2.5)*180/Math.PI,16/9,.05,1500);
 const cars={truck:{id:'frame-truck'},tail:at(39.76,-8.6,1.56),outward:at(40,0).sub(at(39,0)).setY(0).normalize()};
 const from=at(41.5,-11.65),inspector=pose(from,at(40.6,-9.7));
 const center=inspector.cuff.clone().lerp(cars.tail,.5);
 camera.position.copy(at(m,side,1.6));camera.lookAt(center);
 const traffic=[],v={cars:[]},g={camera,physics:{lineOfSight:()=>true},vehicles:v,world:{uptown:{survey:true}},story:{roaming:true},player:{mode:'walk'},city:{life:{traffic}}};
 return {g,inspector,cars,center,traffic,v,view:frameSight(g,cars,inspector)}
}
test('Both Rustaveli pavements frame a turning inspector through the normal 2.5x glass',()=>{
 for(const [m,side] of [[49,-11.7],[58,11.7]]){
  const {view}=setup(m,side),r=view();
  assert.ok(r.ok,JSON.stringify(r));assert.deepEqual(r.marks.map(m=>m.id),['cuff','bolt','tail'])
 }
});
test('The cuff disappears behind the body as the inspector turns away',()=>{
 const {inspector,view}=setup();
 Object.assign(inspector,pose(inspector.enemy.pos,at(41.5,-12.5)));
 assert.equal(view().marks[0].reason,'turn');
 inspector.cuff=null;assert.equal(view().reason,'absent')
});
test('Actual stone collider, smoke and a passing armoured vehicle each interrupt the same composition',()=>{
 const {g,traffic,center,view}=setup(58,11.7),mid=center.clone().lerp(g.camera.position,.5);
 const ph=new Physics(),C=new Colliders();
 C.box('stone',mid.x,mid.y-2,mid.z,4,4,4);ph.build(C.build());
 const v=g.physics;g.physics=ph;assert.equal(view().reason,'blocked');g.physics=v;
 g.city.steam={blocks:()=>true};assert.equal(view().reason,'blocked');delete g.city.steam;
 const mesh=new Group();mesh.position.copy(mid);mesh.position.y-=1.1;
 traffic.push({mesh,army:'apc'});assert.equal(view().reason,'blocked');
 mesh.position.x+=10;assert.ok(view().ok)
});
test('Only the painted face may touch the target vehicle, never through another car',()=>{
 const {cars,v,view}=setup();
 v.raycast=()=>({car:cars.truck});const q=view();
 assert.deepEqual(q.marks.map(m=>m.visible),[false,false,true]);
 v.raycast=()=>({car:{id:'taxi'}});assert.ok(view().marks.every(m=>m.reason==='blocked'));
 delete v.raycast;cars.outward.negate();assert.equal(view().marks[2].reason,'turn')
});
test('Respect lens shape at 4:3 and ultrawide, behind-camera and small distant subjects',()=>{
 assert.ok(inGlass(0,0,4/3));assert.ok(!inGlass(.5,0,32/9));assert.ok(!inGlass(0,.65,16/9));
 const {g,cars,view}=setup();cars.tail.addScaledVector(cars.outward,25);assert.equal(view().marks[2].reason,'behind');
 g.camera.rotateY(1);assert.equal(view().reason,'edge');
 assert.equal(setup(85,-11).view().reason,'distance')
});
