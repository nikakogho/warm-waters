import {readFileSync} from 'node:fs';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {layout} from '../src/city/survey.js';
import {surveyPosts} from '../src/city/survey-posts.js';
import {locationsFor} from '../src/city/shop-sites.js';
import {pavementWalks,footCrossings,installSurveyLife} from '../src/city/survey-life.js';

import assert from 'node:assert/strict';
import test from 'node:test';
import {Group,Vector3,Scene} from 'three';
import {Bus} from '../src/core/bus.js';
import {outside,streetCrowd} from '../src/city/pedestrians.js';
function scenario(n=1){
 const g={bus:new Bus(),player:{pos:new Vector3(6,0,0),mode:'walk'},
  city:{weather:{hour:11}},world:{groundAt:()=>0},vehicles:{cars:[]},weapons:{holstered:true},
  actors:{spawn:()=>({root:new Group(),setMove(speed){this.speed=speed},play(pose){this.pose=pose}})}};
 const walks=Array.from({length:n},(_,i)=>({x:0,z:i*4,dx:1,dz:0,phase:10,span:60,seed:i,pair:!i,side:1}));
 const tick=streetCrowd(g,walks);
 return {g,walks,w:walks[0],run(seconds){for(let i=0;i<30*seconds;i++)tick(1/30)}}
}
test('Rush hours and quieter overnight walks retain nearby actors across a shift',()=>{
 const {g,run,w,walks}=scenario(35);
 assert.ok(walks.filter(w=>outside(w,8)).length>walks.filter(w=>outside(w,2)).length*4);
 run(.5);assert.equal(walks.flatMap(q=>q.actors).length,10);
 g.city.weather.hour=23;run(1);assert.equal(w.actors.length,2);
 g.player.pos.x=78;run(1);assert.equal(w.actors.length,0)
});
test('Walking companions face each other, alternate speakers and continue',()=>{
 const {run,w}=scenario();
 run(3);const [a,b]=w.actors;
 assert.equal(a.pose,'talk');assert.equal(b.pose,'idle');
 assert.ok(Math.abs(a.root.position.distanceTo(b.root.position)-1.04)<.001);
 assert.equal(a.speed,0);
 assert.ok(Math.cos(a.root.rotation.y-b.root.rotation.y)<-.99);
 run(3.5);assert.equal(a.pose,'idle');assert.equal(b.pose,'talk');
 run(4);assert.ok(a.speed>1)
});
test('Reaction is local to the shot and interrupted conversations do not resume in danger',()=>{
 const {run,w,g}=scenario();
 run(3);g.bus.emit('shot',{pos:new Vector3(25,0,0),suppressed:true});run(.3);
 assert.equal(w.actors[0].speed,0);
 g.bus.emit('shot',{pos:new Vector3(25,0,0),by:'enemy'});run(.3);
 const a=w.actors[0];assert.equal(a.pose,'panic');assert.ok(a.speed>3);
 const x=a.root.position.x;run(.4);assert.ok(a.root.position.x<x)
});
test('Neighbours turn away from a vehicle approaching on the pavement',()=>{
 const {run,w,g}=scenario();
 g.vehicles.cars.push({body:{pos:new Vector3(22,0,0),speed:11,vel:new Vector3(-11,0,0)}});
 run(.4);assert.ok(w.actors[0].root.position.x<10);assert.equal(w.actors[0].pose,'panic')
});
const u=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
Object.assign(u,layout(u.roads));
const walks=pavementWalks(u),marked=footCrossings(u,walks);
test('Both companions keep clear of all shift patrol segments and new shop entrances',()=>{
 const {stations}=surveyPosts(u.roads),shops=locationsFor(u);
 assert.ok(walks.length>=80&&marked.length>=2);
 for(const w of [...walks,...marked]){
  for(let n=0;n<=Math.ceil(4*w.span);n++){
   const d=Math.min(w.span,n*.25),x=w.x+w.dx*d,z=w.z+w.dz*d,r=w.pair?.52:0;
   for(const [id,a,b,,c,e] of stations){
    const t=Math.min(1,Math.max(0,((x-a)*(c-a)+(z-b)*(e-b))/18**2));
    assert.ok(Math.hypot(x-a-t*(c-a),z-b-t*(e-b))>1+r,'post '+id)
   }
   for(const s of shops)assert.ok(Math.hypot(x-s.x,z-s.z)>4.22+r,'shop '+s.id)
  }
 }
});
test('Wait for an oncoming vehicle, cross once clear, never stop during a crossing',()=>{
 const {g}=scenario(),w={x:0,z:0,dx:1,dz:0,span:21.6,phase:0,seed:6,cross:true};
 const tick=streetCrowd(g,[w]);
 const traffic=[{mesh:{position:new Vector3(14,0,-42)},dir:new Vector3(0,0,1)}];
 for(let i=0;i<160;i++)tick(1/30,traffic);
 assert.equal(w.phase,0);
 traffic[0].mesh.position.z=42;
 for(let i=0;i<120;i++)tick(1/30,traffic);
 assert.ok(w.phase>4);
 g.bus.emit('explosion',{pos:new Vector3(2,0,0)});
 for(let i=0;i<210;i++)tick(1/30,traffic);
 assert.equal(w.phase,w.span)
});
test('Across two minutes at each zebra crossing, no passing traffic intersects any walker',()=>{
 let passages=0;
 for(const site of marked){
  const {g}=scenario(),actors=[];
  g.scene=new Scene();g.state='playing';g.world={uptown:u,groundAt:roadHeight};
  g.weapons.fx={};g.vehicles.raycast=()=>null;
  const spawn=g.actors.spawn;
  g.actors.spawn=()=>{const a=spawn();actors.push(a);return a};
  g.player.pos.set(site.x+site.dz*8,roadHeight(site.x,site.z),site.z-site.dx*8);
  const life=installSurveyLife(g);
  let onRoad=false;
  for(let i=0;i<3600;i++){
   life.update(1/30);
   let crossing=false;
   for(const actor of actors){
    if(!actor.root.visible)continue;
    const p=actor.root.position;
    if(p.distanceToSquared(g.player.pos)<18**2&&u.distance(p.x,p.z)<7)crossing=true;
    for(const a of life.traffic){
     const x=p.x-a.mesh.position.x,z=p.z-a.mesh.position.z;
     assert.ok(Math.abs(x*a.dir.x+z*a.dir.z)>a.half+.34||Math.abs(x*a.dir.z-z*a.dir.x)>a.width+.34,'collision at '+site.seed)
    }
   }
   if(!onRoad&&crossing)passages++;
   onRoad=crossing
  }
 }
 assert.ok(passages>=marked.length)
});
test('Distant aim must point towards the pair through clear sight',()=>{
 const {run,w,g}=scenario();
 g.player.pos.x=18;g.player.yaw=-Math.PI/2;
 g.weapons={holstered:false,aiming:true};
 g.player.eye=()=>g.player.pos.clone().add(new Vector3(0,1.6,0));
 g.physics={lineOfSight:()=>true};
 run(.5);assert.equal(w.fear,0);
 g.player.yaw=Math.PI/2;g.physics.lineOfSight=()=>false;
 run(.5);assert.equal(w.fear,0);
 g.physics.lineOfSight=()=>true;
 run(.5);assert.ok(w.fear>0)
});
test('Rain shortens the social stop and increases walking pace',()=>{
 const {run,w,g}=scenario();
 g.city.weather.rainfall=.95;
 run(3);assert.equal(w.actors[0].pose,'idle');
 run(1);assert.ok(w.actors[0].speed>1.4)
});

test('Side streets use both pavements, keep avenue save order and avoid entrances',async()=>{
 const {portals}=await import('../src/metro/entrances.js');
 const avenue=pavementWalks({...u,lanes:[]});
 assert.deepEqual(walks.slice(0,avenue.length),avenue);
 for(const {label} of u.lanes){
  const local=walks.filter(w=>w.lane===label);
  assert.deepEqual(new Set(local.map(w=>w.side)),new Set([-1,1]),label);
  assert.ok(local.some(w=>w.pair),label);
  for(const w of local)for(const r of w.pair?[-.52,.52]:[0]){
   for(let i=0;i<=Math.ceil(w.span*4);i++){
    const d=Math.min(i*.25,w.span);
    const x=w.x+w.dx*d+r*w.dz,z=w.z+w.dz*d-r*w.dx;
    const offset=u.distance(x,z);
    assert.ok(offset>10.4&&offset<12.5,label+' at '+[x,z]);
    for(const p of portals)assert.ok(Math.hypot(p.x-x,p.z-z)>5,label);
    for(const [a,b] of Object.values(u.chapters))assert.ok(Math.hypot(a-x,b-z)>2.5,label)
   }
  }
 }
});
test('A rush-hour circuit of the lanes shares the ten pedestrian rigs',()=>{
 const sim=scenario(),g=sim.g,all=pavementWalks(u);
 let created=0;
 const spawn=g.actors.spawn;
 g.actors.spawn=()=>{created++;return spawn()};
 g.city.weather.hour=17;
 const run=streetCrowd(g,all);
 for(const {label,points} of u.lanes){
  let present=false;
  for(const [x,z] of points){
   g.player.pos.set(x,0,z);
   for(let i=0;i<10;i++)run(1/30);
   if(all.some(w=>w.lane===label&&w.actors.length))present=true;
   assert.ok(created<=10)
  }
  assert.ok(present,label)
 }
});

test('quiet evening destinations open after liberation while hidden walks keep moving',()=>{
 const {g,w,run}=scenario();
 g.player.pos.x=200;g.city.weather.hour=11;
 run(4);assert.ok(w.phase>13);assert.equal(w.actors.length,0);
 g.city.weather.hour=21.75;g.player.pos.x=6;
 run(1);assert.equal(w.actors.length,0);
 g.city.territories={liberated:()=>true};
 run(1);assert.equal(w.actors.length,2)
});
test('residents hold after a nearby explosion, then gradually resume errands',()=>{
 const {g,w,run}=scenario();run(1);
 g.bus.emit('explosion',{pos:new Vector3(30,0,0)});
 run(7);assert.equal(w.actors[0].speed,0);assert.equal(w.actors[0].pose,'idle');
 run(9);assert.ok(w.actors[0].speed>0)
});
test('tote stays on the left hand and is detached on release',async()=>{
 const {groceries}=await import('../src/city/groceries.js');
 const a={rig:{X:new Float32Array(100),phase:0,gait:0},root:new Group(),scale:1};
 const fit=groceries();fit(a,2);a.afterPose(a,4);
 const bag=a.root.children[0];
 assert.equal(a.rig.shopping,true);
 assert.equal(bag.visible,true);
 assert.ok(bag.geometry.index.count/3<1500);
 a.afterPose(a,45);assert.equal(bag.visible,false);
 a.putAway();assert.equal(a.root.children.length,0);assert.equal(a.rig.shopping,false);
 fit(a,1);assert.equal(a.root.children[0],bag)
});

test('a pooled shopper moved uphill starts upright on the new pavement',async()=>{
 const {Rig}=await import('../src/actors/rig.js');
 const r=new Rig({},new Float32Array(16*40)),root=new Group();
 r.vf=1.3;r.shopping=true;r.dt=1/60;
 for(let j=0;j<120;j++){
  root.position.z-=r.vf*r.dt;
  r.update(r.dt,root,()=>0,false)
 }
 r.play('panic');r.resetStride();root.position.set(100,45,-200);
 for(let i=0;i<75;i++){
  root.position.z-=r.vf*r.dt;
  r.update(r.dt,root,()=>45,false);
  assert.ok(r.X[1]>.88,'pelvis must not drop into the pavement');
  assert.ok(r.foot.every(f=>Math.abs(f.g)<.02))
 }
});

test('Survey errands follow connected pavements, with no jumps or crossings in either direction',async()=>{
 const {joinWalks,followLeg}=await import('../src/city/errands.js');
 const {obstacles}=await import('../src/city/survey-life.js');
 const {districtAt}=await import('../src/city/occupation.js');
 const routes=pavementWalks(u),fixtures=obstacles(u),stops=footCrossings(u,routes);
 joinWalks(u,routes,stops,fixtures);
 const linked=routes.filter(w=>w.legs);
 assert.ok(linked.length>=12);assert.equal(routes.filter(w=>w.joined).length,linked.length);
 for(const w of linked){
  let px=w.x,pz=w.z;
  for(let phase=0;phase<2*w.span;phase+=.25){
   w.phase=phase;followLeg(w);
   const d=Math.min(phase,2*w.span-phase),x=w.x+d*w.dx,z=w.z+d*w.dz;
   assert.ok(Math.hypot(px-x,pz-z)<.251);
   assert.equal(w.district,districtAt({x,z},true));px=x;pz=z;
   if(d<=w.legs[0].end||d>=w.legs[1].end)continue;
   assert.ok(u.distance(x,z)>10.17&&u.distance(x,z)<12.1);
   for(const q of fixtures)assert.ok(Math.hypot(x-q.x,z-q.z)>(q.r??2.7));
   for(const q of stops)for(const r of [0,q.span])assert.ok(Math.hypot(x-q.x-r*q.dx,z-q.z-r*q.dz)>1.85)
  }
 }
});

test('A shopper turns toward an open bakery, collects a tote and scatters on confiscation',async()=>{
 const {shopStops}=await import('../src/city/errands.js');
 const {g}=scenario();
 const w={x:0,z:0,dx:1,dz:0,phase:10,span:60,seed:2,pair:false,side:1};
 g.actors.spawn=()=>({rig:{},root:new Group(),setMove(speed){this.speed=speed}});
 shopStops([w],[{x:12,z:4,nx:0,nz:-1,trade:'bakery'}]);
 const tick=streetCrowd(g,[w]),run=n=>{for(let i=0;i<n*30;i++)tick(1/30)};
 run(2);assert.ok(w.browsing);assert.equal(w.actors[0].speed,0);assert.ok(!w.actors[0].rig.shopping);
 run(4);assert.ok(w.actors[0].rig.shopping);assert.ok(w.actors[0].speed>0);
 g.bus.emit('city:parcelRescued',{pos:new Vector3(20,0,0)});run(.1);assert.equal(w.pose,'wave');
 g.bus.emit('city:parcelSeized',{pos:new Vector3(20,0,0)});run(.1);
 assert.equal(w.pose,'panic')
});
test('A horn makes nearby walkers look briefly without a panic or sustained freeze',()=>{
 const {g,w,run}=scenario();
 run(.4);const pos=g.player.pos.clone();
 g.bus.emit('vehicle:horn',{pos});pos.x+=80;
 run(.25);assert.equal(w.watch.x,6);assert.equal(w.fear,0);
 assert.equal(w.actors[0].speed,0);
 run(1.1);assert.equal(w.watch,null);
 g.bus.emit('vehicle:horn',{pos:g.player.pos});assert.equal(w.watch,null);
 assert.ok(w.actors[0].speed>0)
});

test('A pair reaches real low cover together and holds it through a firefight',()=>{
 const {g,w,run}=scenario();let checks=0;g.player.pos.x=24;
 g.physics={lineOfSight(a,b){checks++;assert.ok(b.y<1.1);return b.x>8}};
 run(.5);assert.equal(checks,0);
 const pos=new Vector3(32,1.5,0),target=new Vector3(2,1.45,0);
 g.bus.emit('city:resistance',{kind:'snag',pos});
 run(.3);assert.ok(!w.shelter);assert.equal(w.pose,'panic');
 g.bus.emit('resistance:reply',{pos:target,target:pos});
 run(1);assert.ok(w.shelter);
 const at=w.phase;
 for(let j=0;j<10;j++){
  g.bus.emit('resistance:shot',{pos,target});run(.3)
 }
 assert.equal(w.phase,at);
 assert.ok(w.actors.every(a=>a.pose==='panic'&&!a.speed));
 assert.ok(checks>0&&checks<13);
 run(7);assert.equal(w.pose,'idle');assert.equal(w.actors[0].speed,0);
 run(8);assert.ok(w.actors[0].speed>0);assert.equal(w.shaken,false)
});

test('Sustained crossfire never reverses a crossing or pulls the next walker into it',()=>{
 const {g}=scenario();const w={x:0,z:0,dx:1,dz:0,span:21.6,phase:4,seed:6,cross:true};
 const tick=streetCrowd(g,[w]),pos=new Vector3(20,1,1);
 tick(.1);
 for(let i=0;i<180;i++){
  const prev=w.phase;
  if(i%5===0)g.bus.emit('resistance:reply',{pos,target:new Vector3(-6,1,0)});
  tick(1/30);
  assert.ok(w.phase>=prev)
 }
 assert.equal(w.phase,w.span);
 for(let i=0;i<16*30;i++)tick(1/30);
 assert.equal(w.phase,w.span);
 for(let i=0;i<5*30;i++)tick(1/30);
 assert.ok(w.phase>w.span)
});

test('A distant suppressed bullet only scatters locals along its physical path',()=>{
 const {g,w,run}=scenario();run(.3);
 const pos=new Vector3(-61,1,0),dir=new Vector3(1,0,0);
 const fire=end=>{
  g.bus.emit('shot',{by:'player',suppressed:true,pos,dir});
  g.weapons.lastShot={dir:dir.clone(),point:new Vector3(end,1,0)};
  run(.1)
 };
 fire(4);assert.equal(w.fear,0);
 fire(30);assert.equal(w.pose,'panic');
 assert.ok(w.actors.every(a=>a.speed>3))
});

test('Resistance shots are local and produce no player heat or injuries',()=>{
 const {g,w,run}=scenario();run(.5);
 const unwanted=[];
 for(const key of ['shot','enemy:killed','city:heat','civilian:hurt','city:brandish'])
  g.bus.on(key,()=>unwanted.push(key));
 const pos=new Vector3(-58,1,0);
 g.bus.emit('resistance:shot',{pos,target:new Vector3(-3,1,0)});
 run(.1);assert.equal(w.fear,0);
 g.bus.emit('resistance:shot',{pos,target:new Vector3(30,1,0)});
 run(.1);assert.equal(w.pose,'panic');
 assert.deepEqual(unwanted,[])
});

test('All visible walkers share a single bounded cover budget independent of rate of fire',()=>{
 const {g,run}=scenario(9);let rays=0;
 g.physics={lineOfSight(){rays++;return true}};
 run(.5);
 for(let i=0;i<30;i++){
  g.bus.emit('resistance:shot',{pos:new Vector3(36,1,8),target:new Vector3(0,1,8)});
  run(1/30)
 }
 assert.ok(rays>0&&rays<=10)
});

test('A runner shields the temple at full stride and folds low only once stopped',async()=>{
 const {Rig}=await import('../src/actors/rig.js');
 const {B}=await import('../src/actors/bones.js');
 const r=new Rig({},new Float32Array(16*40)),root=new Group();
 const bone=b=>new Vector3().fromArray(r.X,b*3);
 r.play('panic');r.vf=3.85;
 for(let j=0;j<120;j++){
  root.position.z-=r.vf/60;
  r.update(1/60,root,()=>0,false);
  if(j<40)continue;
  const head=bone(B.head),hand=bone(B.handR);
  assert.ok(head.y>1.29&&bone(B.hips).y>.77);
  assert.ok(Math.abs(hand.y-head.y)<.13&&hand.distanceTo(head)<.29);
  assert.ok(bone(B.handL).y<1.19)
 }
 r.vf=0;
 for(let j=0;j<80;j++)r.update(1/60,root,()=>0,false);
 assert.ok(bone(B.head).y<1.09&&bone(B.hips).y<.66)
});
