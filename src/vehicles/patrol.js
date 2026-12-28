// A city patrol owns its route, not a second copy of the district's road geometry.
// For an avenue, the two ends mark the outer limits of the two turning circles.
import {CatmullRomCurve3,Vector3} from 'three';
import {create} from './index.js';
import {HULL} from './tune.js';

export function patrolRoad(route,ground,closed=false){
 const curve=new CatmullRomCurve3(route.map(([x,z])=>new Vector3(x,0,z)),closed,'centripetal');
 curve.arcLengthDivisions=1000;
 const length=curve.getLength(),r=5.2;
 if(length<50)throw new Error('Patrol route is shorter than 50 metres');
 const straight=length-2*(r+1),bend=Math.PI*r,half=straight+bend;
 const total=closed?length:2*half,n=Math.round(total/1.5),step=total/n;
 const pts=Array.from({length:n},(_,i)=>{
  const s=i*step,sign=s<half?1:-1,t=s%half;
  const u=closed?s/length:(length/2+sign*(Math.min(t,straight)-straight/2))/length;
  const p=curve.getPointAt(u);
  if(!closed){
   const d=curve.getTangentAt(u),a=Math.max(0,t-straight)/r;
   const x=sign*r*Math.sin(a),z=sign*r*Math.cos(a);
   p.x+=d.x*x-d.z*z;p.z+=d.z*x+d.x*z;
  }
  p.y=ground(p.x,p.z);
  p.v=!closed&&t>=straight?5.4:10.5;
  return p
 });
 return {pts,step,length:total,width:closed?8:16,city:true}
}

export function installPatrol(ctx,world,{route,park,crew,closed=false}){
 const {pts,step}=world.road=patrolRoad(route,world.groundAt,closed);
 const [x,z,yaw]=park;
 const parked={id:'runabout',paint:'sand',pos:new Vector3(x,world.groundAt(x,z),z),yaw};
 const patrol=crew.map(([driver,gunner],i)=>({id:'escort-'+(i+1),paint:'green',crew:{driver,gunner},pos:new Vector3()}));
 world.markers.vehicles=[parked,...patrol];
 const place=()=>{
  // Keep both trucks well away from the player on a fresh start.
  const spawn=world.markers.playerSpawn.pos;
  const starts=pts.map((p,i)=>i).filter(i=>pts[i].v>8&&pts[i].distanceTo(spawn)>75);
  const start=starts[Math.floor(Math.random()*starts.length)]||0;
  patrol.forEach((m,i)=>{
   const j=(start-Math.round(17*i/step)+pts.length)%pts.length;
   const p=pts[j],q=pts[(j+1)%pts.length];
   m.pos.copy(p);m.yaw=Math.atan2(p.x-q.x,p.z-q.z)
  })
 };
 place();
 const {init,reset,update,snapshot,restore}=world;
 let fleet;
 world.init=function(){
  init?.call(this);
  if(!ctx.player._||!ctx.ai.debug||!ctx.weapons.fx)return;
  fleet=ctx.vehicles=create(ctx);fleet.init();fleet.reset()
 };
 world.reset=function(){reset?.call(this);place();fleet?.reset()};
 world.update=function(dt,raw){update.call(this,dt,raw);fleet?.update(dt)};
 world.snapshot=function(){
  const vehicles=fleet?.cars.map(k=>({id:k.id,at:k.body.pos.toArray(),yaw:k.body.yaw,
   health:k.health,driver:!!k.crew?.driver?.ride,gunner:!!k.crew?.gunner?.ride}));
  return {...snapshot?.call(this),vehicles}
 };
 world.restore=function(s){
  restore?.call(this,s);
  if(!fleet||!Array.isArray(s.vehicles))return;
  for(const k of fleet.cars){
   const v=s.vehicles.find(q=>q.id===k.id);
   if(!v||!Array.isArray(v.at)||v.at.length!==3||!v.at.every(Number.isFinite)||!Number.isFinite(v.yaw)||!Number.isFinite(v.health))continue;
   k.body.place(new Vector3(...v.at),v.yaw);
   k.health=Math.max(0,Math.min(v.health,HULL.health));
   k.wreck=k.body.dead=k.health===0;k.view.burn(k.wreck);k.fire=-1;
   k.view.sync(k.body,1);
   if(!k.crew)continue;
   k.crew.i=fleet.crew.near(k.body.pos);
   for(const seat of ['gunner','driver']){
    const e=k.crew[seat];
    if(e?.ride&&(!v[seat]||k.wreck))fleet.crew.out(k.crew,e)
   }
  }
  fleet.crew.seatAll()
 };
 return world
}
