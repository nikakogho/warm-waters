import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Scene,MeshBasicMaterial} from 'three';
import {Physics} from '../src/core/physics.js';
import {Motor} from '../src/player/motor.js';
import {Body} from '../src/vehicles/body.js';
import {CAR,STEP} from '../src/vehicles/tune.js';
globalThis.location={search:'?city=1&survey=1&mission=stairs&cityMast=0'};
const {buildSurvey}=await import('../src/city/survey.js');
const {surveyBoundary}=await import('../src/world/index.js');
const {buildGeo}=await import('../src/world/geo.js');
const {MAP}=await import('../src/world/maps/index.js');
const {Batch,Colliders}=await import('../src/world/batch.js');
const {terrain}=await import('../src/world/terrain.js');
const B=new Batch(),C=new Colliders(),scene=new Scene(),m=new MeshBasicMaterial();
const data=JSON.parse(readFileSync(new URL('../src/world/geo-data.json',import.meta.url)));
const G=buildGeo(data);Object.assign(G,{geo:data,ground:G.heightAt,decks:[]});
const old=terrain(G,{terrain:m},scene,B,C,data.water.find(w=>w.area&&w.cls==='river').pts);
const original=globalThis.fetch;
let u;
try{
 globalThis.fetch=async url=>new Response(readFileSync(url));
 u=await buildSurvey({heightAt:G.heightAt},B,C,{opaque:m,cutout:m,farWall:m},scene)
}finally{globalThis.fetch=original}
// The south ramp uses a gap between old houses. Include the real building
// colliders on both sides, which are not built by buildSurvey.
const {house}=await import('../src/world/buildings.js');
const {edgeHouses}=await import('../src/world/maps/old-town-road.js');
const [x0,x1,z0,z1]=MAP.play;
const play=({c:[x,z]})=>x>=x0&&x<=x1&&z>=z0&&z<=z1;
Object.assign(G,{play,hides:[],climbs:[],panes:[],breakables:[],coverPts:[],navLinks:[],spots:{}});
const south=u.bases.find(s=>s.district==='baths').approach;
const near=b=>Math.hypot(b.c[0]-south.x,b.c[1]-south.z)<30;
for(const b of G.blds)if(near(b)&&play(b))house(G,B,C,b);
for(const b of edgeHouses(G.blds,MAP,play,true).filter(near)){
 const ys=b.poly.map(p=>G.heightAt(...p)),top=Math.max(...ys)+3.2*(b.floors||2);
 C.walls('plaster',b.poly,Math.min(...ys)-2,top);
 C.poly('plaster',b.poly,top)
}
surveyBoundary(C,MAP.bounds,u.prisonAccess,u.baseAccess);
const ph=new Physics();
ph.build([...old,...u.colliders,...C.build()]);
const ground=p=>u.ground(p.x,p.z)??G.heightAt(p.x,p.z);
for(const s of u.bases){
 u.prepBase(ph,s);
 const end=s.local(s.approach.x,s.approach.z)[1],street=end+(s.z>164?0:7);
 test(s.id+' both walks reach the road and return via the staff entrance',()=>{
  for(const side of [-1,1]){
   const start=s.at(-40,50),pos=start.clone(),motor=new Motor(ph);
   pos.y+=.03;motor.grounded=true;
   const offset=side*4.65;
   const lane=[s.at(-40,61),s.at(offset,61),s.at(offset,66)];
   if(s.z>164)lane.push(s.at(offset,88),s.at(side*2,110),s.at(side*2,end));
   else lane.push(s.at(offset,end));
   for(const dest of [...lane,...lane.slice(0,-1).reverse(),start]){
    const delta=dest.clone().sub(pos).setY(0),steps=Math.ceil(delta.length()/.1);
    delta.multiplyScalar(60/steps);
    for(let i=0;i<steps;i++)motor.move(pos,delta.clone(),1.8,1/60);
    assert.ok(motor.grounded&&Math.hypot(pos.x-dest.x,pos.z-dest.z)<.35,'blocked at '+s.local(pos.x,pos.z)+' to '+s.local(dest.x,dest.z))
   }
  }
 });
 test(s.id+' default car drives in and out through open checkpoint',()=>{
  for(const inbound of [true,false]){
   const car=new Body(ph),start=s.at(0,inbound?street:44);
   start.y=ground(start)+CAR.ride+.08;
   car.place(start,s.yaw+(inbound?0:Math.PI));
   let peak=0;
   for(let i=0;i<20/STEP;i++){
    const [m,n]=s.local(car.pos.x,car.pos.z);
    if(inbound?n<=44:n>=street-.2)break;
    car.in.throttle=car.fwd<6?1:car.fwd>8?-.1:0;
    const target=s.at(0,n+(inbound?-7:7));
    const d=target.sub(car.pos);
    car.in.steer=Math.max(-1,Math.min(1,-d.dot(car.R)*.23));
    car.step();
    peak=Math.max(peak,Math.abs(m));
   }
   const [,n]=s.local(car.pos.x,car.pos.z);
   assert.ok(inbound?n<=44:n>=street-.2,(inbound?'in':'out')+' at '+s.local(car.pos.x,car.pos.z)+' height '+car.pos.y);
   assert.ok(car.U.y>.85&&peak<2.4,'lane deviation '+peak)
  }
 })
}
