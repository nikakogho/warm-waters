import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {installLife} from '../src/city/life.js';
import {Bus} from '../src/core/bus.js';
import {createGadgets} from '../src/player/gadgets.js';

function fixture(){
 const g={THREE:T,scene:new T.Scene(),bus:new Bus(),state:'playing',vehicles:{cars:[],raycast:()=>null},
  world:{uptown:{},groundAt:()=>0},actors:{spawn:()=>({root:new T.Group(),setMove(){}})},ai:{enemies:[]},
  player:{pos:new T.Vector3(-320,0,-380),mode:'walk',tagged:[],setHands(){}},
  camera:new T.PerspectiveCamera(30,1,.1,500),physics:{lineOfSight:()=>true,raycast:()=>null},
  weapons:{fx:{},enemyFire(){}}};
 const life=installLife(g),truck=life.traffic[1],p=g.player;
 g.city={life};
 let press;
 g.input={pressed:k=>k===press,down:()=>false,released:()=>false};
 const gadget=createGadgets(g,p);gadget.reset();p.binoculars=true;
 function look(sign=1,y=2.386){
  const point=x=>truck.mesh.localToWorld(new T.Vector3(sign*x,y,1.58));
  g.camera.position.copy(point(6));g.camera.lookAt(point(.51));
 }
 const tick=(n,key)=>{for(let i=0;i<n;i++){press=i===0?key:null;gadget.update(1/60)}};
 look();
 return {g,p,truck,look,tick,tags:p.seatedTags,gadget}
}
test('real cab geometry tags each visible soldier, never the hull or a mission target',()=>{
 const {truck,look,tags,g,p,tick}=fixture();let emitted=0;
 g.bus.on('enemy:tagged',()=>emitted++);
 const state=truck.crew.snapshot();
 tick(24);assert.ok(!tags.has(truck,0)&&p.tagProgress>0);
 tick(22);assert.ok(tags.has(truck,0));
 look(-1);tick(1,'fire');assert.ok(tags.has(truck,1));
 assert.equal(emitted,0);assert.equal(p.tagged.length,0);
 assert.equal(tags.markers().length,1);assert.equal(tags.markers()[0].count,2);
 assert.deepEqual(truck.crew.snapshot(),state);
 look(1,.91);tick(12);assert.equal(tags.focus,null);
 truck.crew.hit(0,55,'player');assert.equal(tags.markers()[0].count,1);
 truck.crew.update(6.1);assert.ok(tags.has(truck,0)&&!tags.has(truck,1));
 truck.crew.destroy('player');assert.equal(tags.markers().length,0)
});
test('smoke, a wall, changing focus and a nearer soldier each block the cab lock',()=>{
 const {truck,look,tags,g,tick}=fixture();
 g.city.steam={blocks:()=>true};tick(50);
 assert.equal(tags.focus,null);delete g.city.steam;
 g.physics.raycast=()=>({distance:1});tick(50);assert.equal(tags.focus,null);
 g.physics.raycast=()=>null;tick(24);look(-1);tick(24);
 assert.equal(tags.markers().length,0);
 const dir=g.camera.getWorldDirection(new T.Vector3());
 const enemy=d=>({alive:true,pos:g.camera.position.clone().addScaledVector(dir,d).add(new T.Vector3(0,-1.2,0))});
 const first=enemy(3),last=enemy(10);
 g.ai.enemies=[first,last];tick(1,'fire');assert.ok(first.tagged);
 assert.ok(!tags.has(truck,1));g.ai.enemies=[last];tick(1,'fire');
 assert.ok(!last.tagged&&tags.has(truck,1))
});
test('a tag follows the dismount and return and cannot jump to a replacement',()=>{
 const {truck,tags,g,p,tick}=fixture();tick(1,'fire');
 const e={alive:true,actor:{}};g.ai.enemies=[e];
 tags.leave(truck,0,e.actor);assert.ok(e.tagged&&p.tagged.includes(e));assert.equal(tags.markers().length,0);
 e.tagged=false;tags.board(truck,1,e);assert.ok(tags.has(truck,1)&&!p.tagged.includes(e));
 truck.away=true;assert.equal(tags.markers().length,0);
 truck.away=false;assert.ok(!tags.has(truck,1))
});
test('a rider is the manifest entry, not the bench or a reused soldier ID',()=>{
 const {truck,tags,g,tick,gadget}=fixture(),a={id:'post-3'},b={id:'post-6'};
 g.city.life={traffic:[truck],transport:{manifest:[a,b]}};
 g.vehicles.scanSeat=()=>({vehicle:truck,point:truck.mesh.position,distance:5,rider:b.id});
 tick(1,'fire');assert.ok(tags.has(truck,b));
 g.city.life.transport.manifest.shift();assert.equal(tags.markers().length,1);
 g.city.life.transport.manifest=[{...b}];assert.equal(tags.markers().length,0);
 tick(1,'fire');assert.ok(!tags.has(truck,b));gadget.reset();assert.equal(tags.markers().length,0)
});
test('magnified aim needs dwell on a visible body beyond the hull readout, never a shot',()=>{
 const {truck,g,p,tick,tags}=fixture();
 p.binoculars=false;g.weapons.aiming=true;g.weapons.zoom=3;
 g.camera.position.copy(truck.mesh.localToWorld(new T.Vector3(150,2.386,1.58)));
 tick(1,'fire');assert.equal(p.tagProgress,0);assert.ok(!tags.has(truck,0));
 tick(43);assert.ok(tags.has(truck,0));
 truck.mesh.visible=false;assert.equal(tags.markers().length,0);
 truck.mesh.visible=true;assert.equal(tags.markers().length,1);
 truck.captured=true;assert.equal(tags.markers().length,0)
});
test('recycled patrol seats reset marks while a live dismount and reboarding preserve them',async()=>{
 const {installSeats}=await import('../src/city/crew-seats.js');
 const {g,tags,p}=fixture();
 const a={i:4,army:'truck',mesh:new T.Group()};
 const crew=installSeats(g,a,new T.BoxGeometry(.3,.6,.3));a.crew=crew;
 const actor={},e={alive:true,actor};g.ai.enemies.push(e);
 g.city.life={traffic:[a]};
 g.vehicles.scanSeat=()=>({vehicle:a,point:a.mesh.position,distance:5,seat:1});
 const watch=()=>{tags.sample(new T.Vector3(0,0,5),new T.Vector3(0,0,-1),.2,true);tags.tag()};
 watch();assert.ok(tags.has(a,1));crew.leave(1,actor);
 assert.ok(e.tagged&&!tags.has(a,1));e.tagged=false;
 crew.board(1,2,e);assert.ok(tags.has(a,1));assert.equal(p.tagged.length,0);
 crew.restore();assert.equal(tags.markers().length,0)
});
test('normal binocular inputs forgive small tracking error at every zoom, but still require an exposed seat',()=>{
 for(const zoom of [2.5,4,7]){
  const {g,p,tick,tags,truck}=fixture();
  p.binoculars=false;
  tick(1,'binoculars');
  while(p.binocZoom!==zoom)tick(1,'aim');
  g.camera.fov=2*Math.atan(Math.tan(75*Math.PI/360)/zoom)*180/Math.PI;
  let misses=0;
  for(let i=0;i<56;i++){
   truck.mesh.position.z+=.055;
   const point=(x,z)=>truck.mesh.localToWorld(new T.Vector3(x,2.4,z));
   g.camera.position.copy(point(9,1.56));
   g.camera.lookAt(point(.51,1.79));
   const h=g.vehicles.scanSeat(g.camera.position,g.camera.getWorldDirection(new T.Vector3()),20);
   if(h?.seat!==0)misses++;
   tick(1)
  }
  assert.ok(misses>40,'test missed no seat triangles');
  assert.ok(tags.has(truck,0),'zoom '+zoom);
  tags.reset();
  g.physics.raycast=()=>({distance:2});
  tick(56);assert.equal(tags.focus,null)
 }
});
test('a trim miss cannot tag a seat behind another vehicle or a partial screen',()=>{
 const {truck,g,tick,tags}=fixture(),p=(x,z)=>truck.mesh.localToWorld(new T.Vector3(x,2.4,z));
 g.camera.position.copy(p(9,1.56));g.camera.lookAt(p(.51,1.79));
 const centre=g.camera.getWorldDirection(new T.Vector3());
 let secondary=0;
 g.physics.raycast=(eye,dir)=>{
  if(dir.dot(centre)<.99999){secondary++;return {distance:4}}
  return null
 };
 tick(50);
 assert.ok(secondary>0&&secondary<12);
 assert.ok(!tags.focus&&!tags.has(truck,0));
 g.physics.raycast=()=>null;
 const other=g.city.life.traffic[0];
 other.mesh.position.copy(p(4.6,1.56));other.mesh.position.y-=1;
 tick(50);
 assert.ok(!tags.has(truck,0));
});
