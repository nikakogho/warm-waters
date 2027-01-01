import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3,Scene,MeshBasicMaterial} from 'three';
import {Physics} from '../src/core/physics.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {Motor} from '../src/player/motor.js';
import {subsurfaceCut} from '../src/city/subsurface.js';

globalThis.location={search:'?city=1&survey=1&cityMast=0'};
const {buildSurvey}=await import('../src/city/survey.js');
const B=new Batch(),C=new Colliders(),scene=new Scene(),m=new MeshBasicMaterial();
const materials={opaque:m,cutout:m,farWall:m};
const save=globalThis.fetch;
let u;
try{
 globalThis.fetch=async url=>new Response(readFileSync(url));
 u=await buildSurvey({heightAt:()=>8.52},B,C,materials,scene)
}finally{globalThis.fetch=save}
const route=u.subsurface;
const ph=new Physics();
ph.build(C.build());
const [south,north,liberty,rustaveli,vera,upper,lower]=route.mouths;
const flights=[[south,-1],[north,1],[liberty,-1],[rustaveli,1],[vera,1],[upper,-1],[lower,1]];
const at=(x,z,y)=>new Vector3(x,y??u.ground(x,z),z);
const points=z=>[at(-747,-328),at(-747,z,10),at(-723,z,10),at(-723,-518)];
function walk(points){
 const motor=new Motor(ph),pos=points[0].clone(),v=new Vector3();
 motor.grounded=true;
 for(const goal of points.slice(1)){
  const dx=goal.x-pos.x,dz=goal.z-pos.z,n=Math.ceil(Math.hypot(dx,dz)*10);
  for(let i=0;i<n;i++){
   v.set(dx/n*40,0,dz/n*40);
   motor.move(pos,v,1.85,1/40);
   assert.ok(motor.grounded&&!motor.hitWall&&motor.headroom(pos,1.85),'blocked '+pos.toArray());
  }
  assert.ok(pos.distanceTo(goal)<.14,'reached '+pos.toArray()+' instead of '+goal.toArray())
 }
}
test('each 6m opening replaces one verge tile, leaves street height and provides walkable stairs',()=>{
 assert.equal(route.mouths.length,7);
 for(const [k,d] of flights){
  const {x,z,y}=k.pos;
  assert.equal(y,u.ground(x,z));
  assert.ok(subsurfaceCut(x-3,z+Math.min(0,d*6)));
  assert.ok(!subsurfaceCut(x+3,z+Math.min(0,d*6)));
  assert.ok(u.distance(x,z)>10);
  for(const s of [-1,1]){
   const side=x+s*2.12;
   // Side jambs shut off access above the stair. Centre entrance stays clear.
   assert.ok(!ph.lineOfSight(at(side,z-d,y+1.5),at(side,z+d,y+1.5)));
   const lane=x+s*1.45;
   assert.ok(ph.lineOfSight(at(lane,z-d,y+1.9),at(lane,z+d,y+1.9)))
  }
  assert.ok(Math.abs(ph.groundAt(x,z+d*2,y+4).point.y-y-3.12)<.005);
  assert.ok(!ph.lineOfSight(at(x,z-d,y+2.6),at(x,z+d,y+2.6)));
  assert.ok(ph.groundAt(x,z+d*5,y+.4).point.y<y-2.6);
  for(const a of [-1,1]){
   const w=x+a*2.67;
   assert.ok(Math.abs(ph.groundAt(w,z+d*3,y+1).point.y-u.ground(w,z+d*3))<.03)
  }
 }
});
test('open-for-navigation route supports continuous standing traversal in either direction on either branch',()=>{
 route.prepNav(ph);
 for(const z of [-414,-432]){
  const legs=points(z);
  walk(legs);walk(legs.reverse())
 }
});
test('locked gates block sight and feet, independently open the correct path',()=>{
 const doors=route.bind({physics:ph,scene,world:{materials}}).slice(0,2);
 const see=d=>{
  const mid=d.pos.clone().add(new Vector3(0,1,0));
  return ph.lineOfSight(mid.clone().addScaledVector(d.normal,2),mid.addScaledVector(d.normal,-2))
 };
 assert.ok(doors.every(d=>d.pos.y===10));
 assert.deepEqual(doors.map(d=>d.method),['card','oneway']);
 assert.deepEqual(doors.map(see),[false,false]);
 for(const d of doors){
  const z=d.pos.z;
  assert.throws(()=>walk(points(z)),/blocked/);
  d.setOpen(true);
  assert.equal(see(d),true);
  assert.equal(see(doors.find(other=>other!==d)),false);
  walk(points(z));
  d.setOpen(false)
 }
});

test('old saves inside new masonry recover on pavement, legal roof, stairs and tunnel saves retain height',()=>{
 for(const [m,d] of flights){
  const {x,y,z}=m.pos;
  for(const a of [[x+2.1,y,z+d*3],[x,y,z+d*6],[x,u.ground(x,z+d*3),z+d*3]]){
   const [w,h,v]=u.resumePosition(a,13);
   assert.ok(Math.abs(h-ph.groundAt(w,v,h+.5).point.y)<.02);
   assert.ok((v-z)*d<0)
  }
  for(const a of [[x,y+3.12,z+d*2],[x,y-1,z+d*2],[x,y-3.2,z+d*6],[x,y-6.6,z+d*12]]){
   assert.equal(route.resume(a),a)
  }
 }
});
test('gallery seals both walls and blocks overhead sight under the streets',()=>{
 for(const [x,z,y] of [[-747,-390,9],[-723,-451,11],[-747,-399,9.4]]){
  const eye=new Vector3(x,y+1.5,z);
  for(const d of [-1,1])assert.equal(ph.lineOfSight(eye,new Vector3(x+d*3,y+1.5,z)),false);
  assert.equal(ph.lineOfSight(eye,new Vector3(x,u.ground(x,z)+1.5,z)),false)
 }
});

test('a pursuing rifleman respects each locked crossing and takes reopened routes',async()=>{
 const {Nav}=await import('../src/core/nav.js');
 const {Paths}=await import('../src/ai/paths.js');
 const {go,move}=await import('../src/ai/move.js');
 route.prepNav(ph);
 const nav=new Nav(ph);
 await nav.build({min:new Vector3(-751,0,-437),max:new Vector3(-719,50,-409)});
 const mid=at(-742,-414,10),paths=new Paths(nav,[mid]);
 const edges=()=>nav.nodes.map(n=>n.nb.map(([m,cost])=>[m.id,cost]));
 const normal=edges();
 const g={physics:ph,scene,world:{materials,uptown:u},nav};
 const doors=route.bind(g).slice(0,2);
 function pursue(z,stale,reverse=false){
  const pos=at(reverse?-730.5:-739.5,z+.5,10);
  const e={n:0,pos,gy:10,actor:{root:{rotation:{}}},goal:new Vector3(),speed:0,stagger:0,
   type:'rifleman',faceYaw:null,state:'combat',yaw:0,eye:new Vector3()};
  const A={ctx:g,paths,enemies:[e],stats:{stuck:0}};
  go(A,e,at(reverse?-739.5:-730.5,z+.5,10),4.4,{direct:stale===true});
  paths.update(20);
  stale?.setOpen?.(false);
  for(let i=0;i<120;i++){
   paths.update(20);A.frame=i;move(A,e,1/30)
  }
  return pos.x
 }
 for(const d of doors){
  const z=d.pos.z;
  assert.ok(pursue(z)<-735.3,'rifleman passed closed '+d.method);
  d.setOpen(true);
  assert.ok(pursue(z)>-731,'rifleman failed to cross open '+d.method);
  assert.ok(pursue(z,d)<-735.3,'stale crossing at '+d.method);
  assert.ok(pursue(z,true)<-735.3,'direct crossing at '+d.method);
  assert.ok(pursue(z,true,true)>-734.7,'reverse direct crossing at '+d.method);
  d.setOpen(true);
  assert.ok(pursue(z,true)>-731,'reopened direct crossing at '+d.method);
  d.setOpen(false)
 }
 for(const d of doors)d.setOpen(true);
 assert.deepEqual(edges(),normal,'reopening restores every link with its original cost')
});


test('the new branches join both older stairs and the Liberty entrance at walking height',()=>{
 route.prepNav(ph);
 const arms=[at(-723,-518),at(-723,-498,north.pos.y-6.9),at(-741,-498,13.6),at(-741,-573,14),
  at(-789,-573,14.3),at(-789,-666,15),at(-801,-666,15),at(-801,-646)];
 walk(arms);walk(arms.reverse());
 const westToSouth=[...points(-414).slice(0,3),...arms.reverse().slice(1)];
 walk(westToSouth);walk(westToSouth.reverse())
});

test('both card and blast routes lead to the occupied switchboard and unrestricted Rustaveli exit',()=>{
 const doors=route.bind({physics:ph,scene,world:{materials}}).slice(2,4);
 assert.deepEqual(doors.map(d=>d.id),['relay-card','relay-blast']);
 const r=route.relay;
 const east=[at(-801,-646),at(-801,-666,15),at(-821,-666,15),at(-821,-710,15)];
 const west=[r.at(-6,2.8),r.at(-6,0),at(-885,-735,15),at(-885,-786,16),at(-909,-786,16.5),at(-909,-824)];
 walk(west);walk([...west].reverse());
 for(const door of doors){
  const approach=door.method==='blast'?[at(-846,-710,15),r.at(9,2.8)]:[at(-821,-735,15),r.at(6,0),r.at(6,2.8)];
  const way=[...east,...approach,...west];
  assert.throws(()=>walk(way),/blocked/);
  door.setOpen(true);
  walk(way);walk(way.reverse());
  door.setOpen(false)
 }
});


test('pre-extension saves retain earned doors, valid tunnel altitude and a reversible blast breach',async()=>{
 const {tunnelLocks}=await import('../src/city/tunnel-locks.js');
 const events=new Map();
 const player={pos:at(-846,-714.5,15),alive:true,mode:'walk',addInteractable(){return ()=>{}}};
 const g={physics:ph,scene,world:{materials},player,city:{},mission:{id:'stairs'},story:{roaming:true},
  bus:{on:(id,fn)=>events.set(id,fn)}};
 const locks=tunnelLocks(g,route.bind(g));
 locks.restore({v:1,open:['collector-card','collector-oneway']});locks.update();
 const see=()=>ph.lineOfSight(at(-846,-714,16.4),at(-846,-718,16.4));
 assert.equal(see(),false);
 const blast=events.get('explosion');
 blast({by:'player',pos:at(-846,-714.5,u.ground(-846,-714.5)),radius:10});locks.update();
 assert.equal(see(),false,'a street explosion cannot breach the shelter');
 blast({by:'player',pos:at(-846,-714.5,15.1),radius:6});
 assert.equal(see(),false,'blast shields the opposite flank until the next update');
 locks.update();
 assert.equal(see(),true);
 const save=locks.snapshot();
 assert.deepEqual(save.open,['collector-card','collector-oneway','relay-blast']);
 locks.restore({v:1,open:[]});locks.update();
 assert.equal(see(),false);
 locks.restore(save);locks.update();
 assert.equal(see(),true);
 for(const q of [route.relay.at(-6,2.8),at(-723,-498,north.pos.y-6.9),...route.doors.map(d=>d.pos)]){
  const pos=q.toArray();
  assert.deepEqual(u.resumePosition(pos,13),pos)
 }
});

test('baked bunker floors connect to the avenue exit, and active relay locks restrict both approaches',async()=>{
 const {Nav}=await import('../src/core/nav.js');
 const nav=new Nav(ph),r=route.relay;
 route.prepNav(ph);
 await nav.build({min:new Vector3(-916,0,-827),max:new Vector3(-815,100,-705)},{where:u.navWhere});
 const doors=route.bind({physics:ph,scene,world:{materials},nav}).slice(2,4);
 const west=r.at(-6,2.8),junction=at(-821,-710,15);
 assert.ok(nav.path(west,at(-909,-824)),'the west passage must reach Rustaveli');
 for(const d of doors){
  assert.equal(nav.path(junction,west),null);
  d.setOpen(true);
  assert.ok(nav.path(junction,west),'nav passage through '+d.id);
  d.setOpen(false)
 }
});
