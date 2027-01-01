import test from 'node:test';
import assert from 'node:assert/strict';
import {Plane,Vector3} from 'three';
import {saveCars,restoreCars} from '../src/city/garage.js';
import {createMarket} from '../src/city/shop-market.js';
import {create} from '../src/vehicles/index.js';
import {Body} from '../src/vehicles/body.js';
import {CAR,STEP,TYRE} from '../src/vehicles/tune.js';
import {driveProfile,vehicleProfile,vehicleStats} from '../src/vehicles/profiles.js';
import {wheelHit} from '../src/vehicles/tyres.js';

const n=new Vector3(0,1,0),plane=new Plane(n,0),point=new Vector3();
const road={surfaces:['stone'],surf:[0],bvh:{shapecast(){},raycastFirst(ray,_,near,far){
 if(!ray.intersectPlane(plane,point))return null;
 const distance=point.distanceTo(ray.origin);
 return distance<=far?{point,distance,face:{normal:n},faceIndex:0}:null;
}}};
const close=(a,b,t=.002)=>assert.ok(Math.abs(a-b)<t,a+' vs '+b);
const advance=(b,s)=>{for(let i=0;i<s/STEP;i++)b.step()};
const fleet=['green','sand','courier','sedan','taxi','compact','truck','bus','coupe','executive','suv','goblin','exotic','estate','crossover','offroader','van'];
function run(id){
 const paint=id==='van'?'truck':['coupe','executive','suv','goblin','exotic','estate','crossover','offroader'].includes(id)?'sedan':id;
 const kit=driveProfile(paint,id),stats=vehicleStats(paint,id);
 const start=()=>{const b=new Body(road,kit);b.place(new Vector3(0,CAR.ride,0),0);advance(b,.4);return b};
 const b=start();
 if(kit.open)assert.equal(b.kit,undefined);else assert.ok(kit.eye[1]+CAR.ride<kit.roof);
 close(b.pos.y,CAR.ride);
 assert.equal(b.grounded,4);
 for(const w of b.wheels){
  close(b.world(new Vector3(w.x,w.y,w.z),new Vector3()).y,b.radius);
  if(kit.open)close(w.z,w.front?CAR.wheel.front:CAR.wheel.rear);else close(Math.abs(w.z),kit.axle);
  close(Math.abs(w.x),kit.track||CAR.wheel.x);
 }
 const origin=new Vector3(-2,b.wheels[0].y,b.wheels[0].z),dir=new Vector3(1,0,0);
 assert.equal(wheelHit(b,origin,dir,5).i,0);
 origin.y+=b.radius+.001;assert.equal(wheelHit(b,origin,dir,5),null);
 b.in.throttle=1;advance(b,3);const launch=b.fwd;
 advance(b,27);const kmh=3.6*b.fwd;close(kmh,stats.kmh,1);
 const brake=start();brake.vel.z=-16;brake.in.throttle=-1;
 for(let i=0;i<3/STEP&&brake.fwd>1;i++)brake.step();
 assert.ok(brake.fwd<1);
 const turn=start();turn.vel.z=-10;turn.in.steer=1;advance(turn,1);
 assert.ok(turn.grounded>=3&&turn.yaw>.3);
 const drop=start();drop.place(new Vector3(0,20,0),0);advance(drop,.75);
 close(b.radius-CAR.ride-drop.wheels[0].y,kit.droop);
 const flat=start();for(const w of flat.wheels)w.air=0;advance(flat,1);
 close(flat.pos.y,CAR.ride-TYRE.drop,.01);
 return {id,kg:stats.kg,hp:stats.hp,kmh:Math.round(kmh),launch:+launch.toFixed(2),stop:+(-brake.pos.z).toFixed(2),yaw:+turn.yaw.toFixed(3)};
}
test('identical asphalt course, full throttle, braking from 16 m/s and turn at 10 m/s',()=>{
 const rows=fleet.map(run),byId=Object.fromEntries(rows.map(r=>[r.id,r]));
 console.table(rows);
 for(const k of ['kg','hp','kmh','launch'])assert.equal(new Set(rows.map(r=>r[k])).size,rows.length,k);
 assert.ok(byId.exotic.yaw>byId.coupe.yaw&&byId.coupe.yaw>byId.sedan.yaw&&byId.sedan.yaw>byId.truck.yaw);
 assert.ok(byId.exotic.kmh>byId.coupe.kmh&&byId.coupe.kmh>byId.executive.kmh);
 assert.ok(byId.offroader.hp>byId.suv.hp&&byId.van.stop>byId.sedan.stop);
 assert.ok(vehicleProfile('sedan','offroader').traction.off.dirt>vehicleProfile('sedan','coupe').traction.off.dirt);
});

test('old save retains hull fraction, puncture and engine health across chassis changes',()=>{
 const v=create({});
 for(const style of ['offroader','van','goblin','exotic','estate','crossover','coupe','executive']){
  const paint=style==='van'?'truck':'sedan',profile=driveProfile(paint,style);
  const k={id:'street',body:new Body(road,profile),view:{sync(){},burn(){}}};
  restoreCars([k],[{id:'street',health:160,at:[1,2,3],rot:[0,0,0,1],tyres:[1,1,0,1],motor:{engine:.55,spare:0}}]);
  assert.equal(k.health,160);assert.equal(k.engine,.55);assert.equal(k.spare,0);
  const {hp}=vehicleStats(paint,style);
  v.damage(k,hp/4);close(k.health,80);
  const [save]=saveCars([k]);close(save.health,80);assert.deepEqual(save.tyres,[1,1,0,1]);
 }
});
test('garage respects showroom custody and displays the actual fitted body specifications',()=>{
 let locked=true;
 const k={id:'showroom-demo',m:{paint:'sedan',showroomLocked:()=>locked},health:318,body:new Body(road,driveProfile('sedan','coupe')),view:{style:'coupe'}};
 const m=createMarket({world:{},player:{},weapons:{},city:{progression:{has:()=>false,cash:1000}},vehicles:{cars:[k]}});
 const rows=()=>m.offers({id:'car',x:0,z:0});
 assert.ok(!rows().some(r=>r.key===k.id));
 k.wreck=true;assert.ok(!rows().some(r=>r.key==='rebuild.'+k.id));
 locked=false;k.wreck=false;assert.match(rows().find(r=>r.key===k.id).detail,/133 km.h.*248 HP.*1340 kg/);
});

test('repair both new profiles, retain specifications and reject a duplicate charge',()=>{
 for(const style of ['estate','crossover']){
  const v=create({}),id='parked-'+style,body=new Body(road,driveProfile('sedan',style));
  v.lights=()=>({lit:0,brake:0,back:0}); // Headless stationary car, no driver.
  body.place(new Vector3(0,CAR.ride,0),0);
  const k={id,m:{paint:'sedan'},view:{style,burn(){}},lamps:{set(){}},body,health:180,blind:1,engine:.55};
  body.wheels[2].air=0;
  const account={cash:1500,has:()=>false,spend(n){this.cash-=n;return true}};
  const market=createMarket({world:{},player:{},weapons:{},bus:{emit(){}},
   city:{progression:account},vehicles:{cars:[k],overhaul:v.overhaul}});
  const site={id:'car',x:0,z:0},quote=()=>market.offers(site).find(r=>r.key===id);
  const {price,detail}=quote();
  assert.match(detail,/1 flat.*55% engine.*headlight/);
  assert.equal(market.trade(site,id),true);
  assert.equal(body.wheels[2].air,1);assert.equal(k.engine,1);assert.equal(k.health,320);assert.equal(k.blind,0);
  const {kmh,hp,kg}=vehicleStats('sedan',style);
  assert.ok(quote().detail.includes(kmh+' km/h')&&quote().detail.includes(hp+' HP')&&quote().detail.includes(kg+' kg'));
  assert.equal(market.trade(site,id),false);assert.equal(account.cash,1500-price)
 }
});
