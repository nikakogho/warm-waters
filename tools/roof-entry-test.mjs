import {Motor} from '../src/player/motor.js';
import * as T from 'three';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
globalThis.location={search:'?mission=stairs&city=1&survey=1'};
const {Batch,Colliders}=await import('../src/world/batch.js');
const {Physics}=await import('../src/core/physics.js');
const {buildSurvey}=await import('../src/city/survey.js');
const {roofEntry}=await import('../src/city/roof-entry.js');
const {createMovement,STAND}=await import('../src/player/movement.js');
const {buildGeo,inside,polyDist}=await import('../src/world/geo.js');
const {openArmyAlley}=await import('../src/world/index.js');
const data=JSON.parse(fs.readFileSync(new URL('../src/world/geo-data.json',import.meta.url)));
openArmyAlley(data);
const G={heightAt:buildGeo(data).heightAt},B=new Batch(),C=new Colliders(),material=new T.MeshBasicMaterial();
const mats={opaque:material,cutout:material,farWall:material},fetch=globalThis.fetch;
let u;
try{
 globalThis.fetch=async url=>new Response(fs.readFileSync(url));
 u=await buildSurvey(G,B,C,mats,new T.Scene())
}finally{globalThis.fetch=fetch}
const physics=new Physics();physics.build([...u.colliders,...C.build()]);
const motor=new Motor(physics);
const down=new T.Vector3(0,-1,0),up=new T.Vector3(0,1,0);
const NEW=G.climbs.filter(c=>c.roofSite&&!['prison','barracks'].includes(c.roofSite)).map(c=>c.roofSite);
const onRoof=c=>u.footprintsSurvey.some(q=>inside(q[3],c.bottom.x,c.bottom.z));
const ladder=id=>G.climbs.find(c=>c.roofSite===id);

test('survey fire escapes have clear climbs and continuous collision beneath both rooftop routes',()=>{
 const isolated=new Batch();
 roofEntry({},isolated,u);
 // Layout 15 adds 5,848 triangles for 16 ladders to the original 14,856.
 assert.ok(isolated.tris()<21000);
 assert.equal(G.climbs.filter(r=>r.roofSite).length,51);
 assert.equal(new Set(NEW).size,47);

 for(const site of ['prison','barracks']){
  const runs=G.climbs.filter(r=>r.roofSite===site);
  assert.equal(runs.length,2);
  for(const r of runs){
   const y=r.top.y-r.bottom.y;
   assert.ok(y>9&&y<16);
   for(let h=.15;h<y;h+=.25)assert.ok(motor.fits(r.hold.clone().addScaledVector(up,h),1.85),'climb clearance '+site);
   assert.ok(!physics.raycast(r.hold.clone().addScaledVector(up,.15),up,y+2));
   assert.ok(Math.abs(r.hold.distanceTo(r.rungs.first.clone().setY(r.hold.y))-.42)<.001);
   for(const d of [0,.6,1,1.5,2,2.5]){
    const p=r.bottom.clone().addScaledVector(r.normal,d);
    const h=physics.raycast(p.clone().addScaledVector(up,1),down,2);
    assert.ok(h&&Math.abs(h.point.y-u.ground(p.x,p.z))<.02);
    assert.ok(motor.fits(h.point,1.85),'blocked approach '+site+' '+p.toArray())
   }
  }
  const path=[runs[0].top,runs[1].top];
  if(site==='prison')path.splice(1,0,new T.Vector3(-580,path[0].y,-280));
  for(let i=1;i<path.length;i++)for(let j=0;j<=100;j++){
   const p=path[i-1].clone().lerp(path[i],j/100);
   assert.ok(motor.fits(p,1.85),'blocked roof '+site);
   for(const [dx,dz] of [[0,0],[.35,0],[-.35,0],[0,.35],[0,-.35]]){
    const h=physics.raycast(new T.Vector3(p.x+dx,p.y+.4,p.z+dz),down,.6);
    assert.ok(h&&Math.abs(h.point.y-p.y)<.002,site+' at '+p.toArray())
   }
  }
 }
});

// The real movement code on the survey's collision, with a stand-in player and scripted keys.
function driver(){
 let ax={x:0,y:0},jump=false,held=false,sprint=false;
 const P={pos:new T.Vector3(),vel:new T.Vector3(),yaw:0,pitch:0,setHands(){},makeNoise(){},damage(d){P.hurt+=d},hurt:0,height:STAND,carrying:false,loadK:1,speed:0,healing:0,alive:true};
 const ctx={THREE:T,world:{uptown:{survey:true},bounds:new T.Box3(new T.Vector3(-2700,-200,-2700),new T.Vector3(400,500,400)),markers:{playerSpawn:{pos:new T.Vector3()},climbs:G.climbs,ziplines:[]}},
  story:{roaming:true},city:{chapters:{running:false}},physics,bus:{emit(){}},
  input:{axis:()=>ax,pressed:k=>k==='jump'&&jump,down:k=>k==='sprint'?sprint:k==='jump'&&held,released:()=>false}};
 const M=createMovement(ctx,P),tick=(n=1)=>{for(let i=0;i<n;i++)M.update(1/60)};
 const face=(x,z)=>{P.yaw=Math.atan2(P.pos.x-x,P.pos.z-z)};
 return {P,M,tick,face,
  place(p){P.pos.copy(p);P.vel.set(0,0,0);P.hurt=0;ax={x:0,y:0};M.reset();tick(4)},
  walk(x,z,r=.2){for(let i=0;i<60*40;i++){if(Math.hypot(P.pos.x-x,P.pos.z-z)<r){ax={x:0,y:0};tick(12);return true}face(x,z);ax={x:0,y:1};tick()}return false},
  climb(dir){const t=M.climbTarget;assert.ok(t,'no ladder in reach at '+P.pos.toArray());M.startClimb(t);ax={x:0,y:dir};for(let i=0;i<60*14&&P.mode==='climb';i++)tick();ax={x:0,y:0};tick(30);return t.k},
  leap(x,z,when,hold){face(x,z);ax={x:0,y:1};sprint=true;let jumped=false;
   for(let i=0;i<240;i++){jump=!jumped&&i>5&&when();jumped||=jump;held=jump||hold&&jumped;tick();if(jumped&&i>30&&P.grounded&&!jump)break}
   jump=held=sprint=false;ax={x:0,y:0};tick(20)}}
}
const near=(a,b,r=.3)=>a.distanceTo(b)<r;

test('each new ladder is climbed up and down by the real movement code without a scratch',()=>{
 const d=driver(),{P}=d;
 for(const id of NEW){
  const k=ladder(id);
  for(let h=.1;h<k.top.y-k.bottom.y+.5;h+=.25)assert.ok(motor.fits(k.hold.clone().addScaledVector(up,h),1.78),'climb clearance '+id);
  const from=k.bottom.clone().addScaledVector(k.normal,1.8);
  d.place(from);assert.ok(near(P.pos,from,.4),'start '+id);
  assert.ok(d.walk(k.bottom.x,k.bottom.z),'foot '+id);
  assert.equal(d.climb(1),k);assert.ok(near(P.pos,k.top)&&P.grounded,'roof '+id+' '+P.pos.toArray());
  const back=k.top.clone().addScaledVector(k.normal,['off-1326','off-53827'].includes(id)?-1:-2.5);
  assert.ok(d.walk(back.x,back.z)&&Math.abs(P.pos.y-k.top.y)<.05,'room on the roof '+id);
  assert.ok(d.walk(k.top.x,k.top.z),'back to the rail '+id);
  assert.equal(d.climb(-1),k);assert.ok(near(P.pos,k.bottom)&&P.grounded,'ground '+id+' '+P.pos.toArray());
  assert.equal(P.hurt,0,id)
 }
});

test('the feet on the ground are reached on foot from the pavement',()=>{
 const S=.5,floor=(x,z)=>{const g=u.ground(x,z);if(!Number.isFinite(g))return null;const h=physics.raycast(new T.Vector3(x,g+1.2,z),down,2.4);return h&&h.normal.y>.7?h.point.y:null};
 for(const id of NEW.filter(id=>!onRoof(ladder(id)))){
  const {bottom,normal}=ladder(id),x0=bottom.x+normal.x*.15,z0=bottom.z+normal.z*.15;
  const seen=new Set(['0,0']),queue=[[0,0,bottom.y,0]];let walk=null;
  for(let n=0;n<queue.length&&walk===null;n++){
   const [i,j,y,far]=queue[n];
   if(u.distance(x0+i*S,z0+j*S)<=12.5){walk=far;break}
   for(const [a,b] of [[i+1,j],[i-1,j],[i,j+1],[i,j-1]]){
    if(seen.has(a+','+b)||Math.hypot(a,b)*S>45)continue;
    const x=x0+a*S,z=z0+b*S,h=floor(x,z);
    if(h===null||Math.abs(h-y)>.42||!motor.fits(new T.Vector3(x,h+.02,z),1.78,.05))continue;
    seen.add(a+','+b);queue.push([a,b,h,far+S])
   }
  }
  // Courtyard approaches measure 35.5 and 36 m. The rear of 5862 takes 58.5 m.
  const limit=id==='off-5862'?60:['off-32569','off-60174'].includes(id)?37:30;
  assert.ok(walk!==null&&walk<limit,'no way on foot to '+id);
  // The city's solid ground ends some 33 m from the avenue. Follow every step a standing player can take
  // within 9 m of the ladder: none may lead over the end of it.
  const step=.2,on=new Set(['0,0']),row=[[0,0,bottom.y]];
  for(let n=0;n<row.length;n++){
   const [i,j,y]=row[n];
   for(const [a,b] of [[i+1,j],[i-1,j],[i,j+1],[i,j-1]]){
    const x=x0+a*step,z=z0+b*step;
    if(on.has(a+','+b)||Math.hypot(a,b)*step>9)continue;
    on.add(a+','+b);
    if(!motor.fits(new T.Vector3(x,y+.45,z),1.3,.02))continue;   // a wall, a house or a fence
    const h=physics.raycast(new T.Vector3(x,y+1.2,z),down,4);
    assert.ok(h,'the ground ends beside '+id+' at '+x.toFixed(1)+' '+z.toFixed(1));
    row.push([a,b,h.point.y])
   }
  }
  assert.ok(row.length>300,'open ground at '+id)
 }
});

test('both lower roofs have a continuous two-ladder route to an open stairwell roof',()=>{
 for(const [low,high,x,z] of [['off-5864','off-61059',-960,-429],['off-64740','off-64742',-1363,-1330]]){
  const d=driver(),{P}=d,a=ladder(low),b=ladder(high);
  d.place(a.bottom);
  assert.equal(d.climb(1),a);
  assert.ok(d.walk(x,z)&&d.walk(b.bottom.x,b.bottom.z),low+' to '+high);
  assert.equal(d.climb(1),b);
  assert.ok(near(P.pos,b.top)&&P.grounded);
  assert.equal(P.hurt,0)
 }
});

test('no roof below an open one keeps the player: ladders lead on, 53823 is left by the jump that reached it',()=>{
 const d=driver(),{P}=d;
 // 40683, 40681, 40700, street: walk from each landing to the next rail
 d.place(ladder('off-40683').top);
 for(const id of ['off-40683','off-40681','off-40700']){
  const k=ladder(id);assert.ok(d.walk(k.top.x,k.top.z),'walk to '+id);
  assert.equal(d.climb(-1),k);assert.ok(near(P.pos,k.bottom),'down '+id)
 }
 assert.equal(P.hurt,0);
 // 64292 up to 53826, then the wall to 21507, whose stairwell is open
 const k=ladder('off-64292');d.place(k.bottom);d.climb(1);assert.ok(near(P.pos,k.top));
 const poly=id=>u.footprintsSurvey.find(q=>q[0]===id)[3];
 // Sprint jump over the 5.2 m lane, 1.2 m down, Space held so that the hands catch the far edge.
 // The jump may start this many metres before the wall (minus: that much past it, still in time).
 const from=poly(53823),to=poly(21507),start=new T.Vector3(-1395,93.6,-839),aim=[-1400.2,-850.9],good=[];
 for(const early of [.8,.6,.4,.2,.1,0,-.2,-.4,-.6]){
  d.place(start);
  d.leap(...aim,()=>{const e=polyDist(from,P.pos.x,P.pos.z);return (inside(from,P.pos.x,P.pos.z)?e:-e)<=early},true);
  if(P.hurt===0&&P.grounded&&inside(to,P.pos.x,P.pos.z)&&P.pos.y>94)good.push(early)
 }
 assert.ok(Math.max(...good)-Math.min(...good)>=.5,'return jump, good starts: '+good)
});
