import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Vector3,Group} from 'three';
import {installLife} from '../src/city/life.js';
import {Bus} from '../src/core/bus.js';

import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {surveyPosts} from '../src/city/survey-posts.js';
import {boulevardCircuit} from '../src/city/survey-life.js';
import {readFileSync} from 'node:fs';

function setup(survey=null){
 const pos=new Vector3(-302,0,-390),bus=new Bus(),V=(x,y,z)=>new Vector3(x,y,z);
 const vehicles={cars:[],raycast:()=>null};
 const g={scene:new Scene(),bus,state:'playing',vehicles,world:{uptown:{},groundAt:()=>0},actors:{spawn:()=>({root:new Group(),setMove(){}})},
  player:{pos,mode:'walk',eye:()=>pos.clone().setY(1.6)},physics:{lineOfSight:()=>true},weapons:{fx:{},enemyFire(){}}};
 const life=installLife(g,survey),[apc,truck,sedan]=life.traffic;
 const run=(sec,cb)=>{for(let n=0;n<sec*30;n++){life.update(1/30);cb?.()}};
 const shot=(car,range=40,land=true)=>{
  const o=car.mesh.position.clone().add(V(-7,1.35,0)),dir=V(1,0,0);
  pos.copy(o).setY(0);
  bus.emit('shot',{by:'player',pos:o,dir,weapon:'carbine',suppressed:true});
  const h=vehicles.raycast(o,dir,range);
  if(h&&land)bus.emit('impact',h);
  return h
 };
 return {g,bus,run,pos,vehicles,apc,truck,sedan,life,shot,V}
}
test('nearest traffic hull wins over a target behind it, not a nearer wall or actor',()=>{
 const {life,shot,apc,truck,bus,run}=setup();
 const downs=[];bus.on('city:convoyDown',e=>downs.push(e.id));
 assert.equal(shot(apc,2),null);
 assert.ok(shot(apc,40,false));assert.equal(apc.health,390);
 assert.equal(shot(apc).surface,'metal');assert.ok(apc.health<390);assert.ok(life.alerted);
 run(1);assert.equal(apc.speed,0);assert.equal(truck.speed,0);
 for(let n=0;n<20;n++)shot(apc);
 run(.1);assert.equal(apc.health,0);assert.equal(apc.wreck,true);
 assert.deepEqual(downs,['boulevard-apc']);
 const saved=life.snapshot(),other=setup();
 other.life.restore(saved);assert.deepEqual(other.life.snapshot(),saved);
 other.run(5);assert.equal(other.apc.s,apc.s);
 other.life.restore({distance:60});assert.equal(other.apc.health,390);assert.equal(other.apc.s,60)
});
test('a disabled APC does not immobilise the column, truck steers around the hulk',()=>{
 const {apc,truck,bus,run}=setup();
 bus.emit('explosion',{by:'player',radius:9,pos:apc.mesh.position.clone()});
 assert.ok(apc.wreck);
 let closest=Infinity;
 run(16,()=>{closest=Math.min(closest,apc.mesh.position.distanceTo(truck.mesh.position))});
 assert.ok(closest>=2.9,'gap '+closest);
 assert.ok(truck.s>apc.s,'truck queued indefinitely at '+truck.s)
});
test('drivers brake for a player in the lane and wait before resuming',()=>{
 const {apc,pos,run}=setup();
 pos.copy(apc.mesh.position).addScaledVector(apc.dir,13);
 const mark=pos.clone();run(8);
 assert.ok(apc.mesh.position.distanceTo(pos)>3.8);assert.ok(pos.equals(mark));assert.ok(apc.speed<.01);
 pos.x-=7;run(3);assert.ok(apc.speed>5)
});
test('parked cars are respected while their driver is away',()=>{
 const {apc,vehicles,run,V}=setup();
 const parked=apc.mesh.position.clone().addScaledVector(apc.dir,20);
 vehicles.cars.push({body:{pos:parked,B:V(0,0,1)}});
 let gap=Infinity;
 run(9,()=>{gap=Math.min(gap,apc.mesh.position.distanceTo(parked))});
 assert.ok(gap>2.45,'gap '+gap);assert.ok(apc.mesh.position.z<parked.z-5)
});
test('wrecked civilian vehicle emits its own event and no resistance reward',()=>{
 const {sedan,bus,run}=setup();
 let downs=0,wreck=0;bus.on('city:convoyDown',()=>downs++);bus.on('city:trafficWreck',()=>wreck++);
 for(let n=0;n<2;n++)bus.emit('explosion',{by:'player',radius:6,pos:sedan.mesh.position.clone()});
 run(.5);assert.equal(wreck,1);assert.equal(downs,0);assert.ok(sedan.wreck)
});
test('a stationary occupied minibus stops the column, then takes impact damage if it rams the carrier',()=>{
 const {apc,vehicles,run,V,pos,g}=setup();
 g.player.mode='drive';
 const body={pos:pos.copy(apc.mesh.position).addScaledVector(apc.dir,14),B:V(0,0,1),kit:{extents:[1,2.6]},vel:V(0,0,0),hitV:0,hitN:V(0,0,0),wake(){}};
 vehicles.mine={body};vehicles.cars.push(vehicles.mine);
 const start=pos.clone();run(6);
 assert.ok(start.equals(pos));assert.ok(apc.speed<.01);assert.ok(pos.distanceTo(apc.mesh.position)>6.1);
 body.vel.copy(apc.dir).multiplyScalar(-13);
 pos.addScaledVector(apc.dir,-1);
 run(.1);
 assert.ok(body.hitV>12.9&&apc.health<apc.max);assert.ok(body.vel.dot(apc.dir)>-3); // both roll back a little, the heavy one far less than it was hit
 assert.ok(pos.distanceTo(apc.mesh.position)>=6.099)
});

test('post relief truck brakes, saves a partial load, honours the passenger list on destruction',()=>{
 const {life,run,pos}=setup();
 pos.set(-400,0,-200);
 const t=life.transport,site={x:-308,z:-407};
 const pair=[{id:'post-parliament',type:'rifleman'},{id:'post-parliament-foot',type:'rifleman'}];
 assert.ok(t.canReach(site));assert.equal(t.canReach({x:-411,z:-309}),false);
 assert.ok(t.dispatch(site,pair));assert.ok(life.sent);
 assert.equal(t.dispatch(site,pair),false);
 assert.equal(t.release(pair[0].id),false);
 for(let i=0;i<54&&!t.arrived;i++)run(1);
 assert.ok(t.arrived);assert.equal(t.truck.speed,0);
 assert.ok(t.truck.mesh.position.distanceTo(new Vector3(site.x,0,site.z))<16);
 assert.ok(t.release(pair[0].id));assert.equal(t.release(pair[0].id),false);
 const data=life.snapshot(),other=setup();other.life.restore(JSON.parse(JSON.stringify(data)));
 const next=other.life.transport;
 assert.ok(next.arrived);assert.deepEqual(next.manifest,pair.slice(1));
 other.bus.emit('explosion',{by:'player',radius:7,pos:next.truck.mesh.position.clone()});
 assert.ok(next.destroyed);assert.equal(next.arrived,false);
 assert.deepEqual(next.manifest,pair.slice(1));assert.equal(next.release(pair[1].id),false);
 next.cancel();assert.equal(next.manifest.length,0);assert.equal(next.dispatch(site,pair),false);
});
test('blocked truck leaves after 12s with troops still inside, returns on following lap',()=>{
 const {life,run,pos}=setup();pos.set(-400,0,-200);
 const t=life.transport,site={x:-308,z:-407};
 assert.ok(t.dispatch(site,[{id:'post-parliament',type:'rifleman'}]));
 t.truck.s=t.stop;t.truck.speed=0;
 run(.4);assert.ok(t.arrived);
 run(15);assert.ok(!t.arrived&&t.truck.speed>0);assert.equal(t.manifest.length,1);
 for(let j=0;j<60&&!t.arrived;j++)run(1);
 assert.ok(t.arrived);assert.ok(t.release('post-parliament'));
 assert.equal(life.sent,false);run(4);assert.ok(t.truck.speed>0)
});

test('survey mobilisation uses the existing circuit and drives to both reachable posts without teleporting',()=>{
 const uptown=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
 const road=boulevardCircuit({uptown,groundAt:roadHeight}),n=road.length;
 const {life,truck}=setup({road,walkers:[],crossing:[],crowd(){},offsets:[0,-18,-n*.27,-n*.55,-n*.8]});
 const t=life.transport,sites=surveyPosts(uptown.roads).approaches.filter(p=>t.canReach(p));
 assert.deepEqual(sites.map(p=>p.post),['camera','parliament']);
 const last=truck.mesh.position.clone();
 for(const site of sites){
  const id='post-'+site.post;
  assert.ok(t.dispatch(site,[{id,type:'heavy'}]));
  for(let i=0;i<9000&&!t.arrived;i++){
   life.update(1/30);
   assert.ok(last.distanceTo(truck.mesh.position)<.8);
   last.copy(truck.mesh.position)
  }
  assert.ok(t.arrived,site.post);
  assert.ok(Math.hypot(last.x-site.x,last.z-site.z)<15);
  assert.ok(t.release(id))
 }
});

test('a shove after the first rider lands keeps the second aboard until the truck really returns',()=>{
 const {life,run,pos}=setup();pos.set(-400,0,-200);
 const t=life.transport,pair=[{id:'post-parliament',type:'heavy'},{id:'post-parliament-foot',type:'rifleman'}];
 assert.ok(t.dispatch({x:-308,z:-407},pair));
 t.truck.s=t.stop;t.truck.speed=0;run(.4);
 assert.ok(t.arrived&&t.release(pair[0].id));
 // Collision after traffic update, before the next posts update.
 t.truck.speed=-3;
 assert.equal(t.arrived,false);assert.equal(t.release(pair[1].id),false);
 t.truck.s=t.stop+6;t.truck.speed=0;
 assert.equal(t.arrived,false);assert.ok(t.eta>1);
 const saved=JSON.parse(JSON.stringify(life.snapshot()));
 assert.equal(saved.transport.arrived,false);
 run(2);assert.ok(!t.arrived&&t.truck.speed>0);assert.deepEqual(t.manifest,pair.slice(1));
 life.restore(saved);assert.ok(!t.arrived);
 for(let n=0;n<65&&!t.arrived;n++)run(1);
 assert.ok(t.arrived&&t.release(pair[1].id));assert.equal(t.manifest.length,0)
});
