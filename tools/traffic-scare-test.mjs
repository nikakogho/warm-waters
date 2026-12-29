import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group,Scene,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {boulevardCircuit,installSurveyLife} from '../src/city/survey-life.js';
import {layout} from '../src/city/survey.js';
import {trafficScare,SCARE} from '../src/city/traffic-scare.js';
const uptown=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url)))),world={uptown,groundAt:roadHeight};
Object.assign(uptown,layout(uptown.roads));
const main=boulevardCircuit(world),way=a=>a.road||main;
// off the road altogether, like a car that was taken
const gone=b=>{b.captured=true;b.mesh.position.set(1e6,-1e4,1e6)};
function city(){
 const pos=new Vector3(-405,10,-180),bus=new Bus();
 const g={world,scene:new Scene(),bus,state:'playing',vehicles:{cars:[],raycast:()=>null},actors:{spawn:()=>({root:new Group(),setMove(){}})},
  player:{pos,mode:'walk',eye:()=>pos.clone()},physics:{lineOfSight:()=>false},weapons:{fx:{},enemyFire(){}}};
 const life=installSurveyLife(g),step=()=>life.update(1/30);
 return {life,bus,step,run(s,f){for(let i=0;i<s*30;i++){f?.(i);step()}}}
}
const flat=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
// corners of one chassis inside another
const overlap=(a,b)=>{const d=b.mesh.position.clone().sub(a.mesh.position);if(Math.abs(d.y)>2.8||d.length()>12)return false;const f=Math.abs(d.dot(a.dir)),s=Math.abs(d.x*a.dir.z-d.z*a.dir.x);return a.dir.dot(b.dir)>.95&&f<a.half+b.half-.1&&s<a.width+b.width-.1};
const spot=(a,far)=>{const r=way(a);return r.pts[Math.floor((a.s+far)/r.step)%r.pts.length]};
// a stretch ahead of this car that is straight for 110 m
const onStraight=a=>{const {pts,step,length}=way(a),top=Math.max(...pts.map(p=>p.v))*.95,n=pts.length,m=Math.ceil(110/step);for(let i=0;i<n;i++){let j=0;while(j<m&&pts[(i+j)%n].v>=top)j++;if(j===m){a.s=(i*step+2)%length;return true}}return false};
test('a civilian stops short of a fight on his road, waits while it lasts and drives on after it',()=>{
 let tried=0;
 for(let i=2;i<13;i++){
  const {life,bus,run}=city(),a=life.traffic[i];if(!a||!onStraight(a))continue;tried++;
  for(const b of life.traffic)if(b!==a)gone(b); // alone on the road
  a.speed=9;run(.5);const p=spot(a,70).clone();
  run(14,k=>{if(k%12===0)bus.emit('shot',{by:'enemy',pos:p,dir:new Vector3(1,0,0)})});
  assert.ok(a.speed<.05&&a.held,a.id+' stands '+a.speed);const d=flat(a.mesh.position,p);assert.ok(d>=SCARE.shot&&d<SCARE.shot+14,a.id+' at '+d);
  const s=a.s;run(5);assert.equal(a.s,s,'no creeping, and not off at the first pause');
  run(12);assert.ok(!a.held&&a.speed>4,a.id+' goes on');assert.equal(a.health,a.max)
 }
 assert.ok(tried>=4,String(tried))
});
test('suppressed fire, a crossbow and a fight in another street stop nobody; one shot holds him briefly',()=>{
 const {life,bus,run}=city(),a=life.traffic[3];assert.ok(onStraight(a));for(const b of life.traffic)if(b!==a)gone(b);a.speed=9;run(.5);
 const p=spot(a,60).clone();bus.emit('shot',{pos:p,suppressed:true});bus.emit('shot',{pos:p,weapon:'crossbow'});bus.emit('shot',{pos:p.clone().add(new Vector3(300,0,300))});run(1.5);assert.ok(a.speed>8);
 bus.emit('shot',{pos:spot(a,45).clone()});run(3);assert.ok(a.speed<5);run(4);assert.ok(a.speed>4)
});
test('one who is already past the middle of it drives out',()=>{
 const {life,bus,run}=city(),a=life.traffic[3];onStraight(a);for(const b of life.traffic)if(b!==a)gone(b);a.speed=9;run(1);
 const p=a.mesh.position.clone().addScaledVector(a.dir,-6);run(4,k=>{if(k%10===0)bus.emit('shot',{pos:p});assert.ok(a.speed>4)});assert.ok(flat(a.mesh.position,p)>SCARE.shot)
});
test('long fights all over town: no car runs into another, none waits in a bend, army trucks get through',()=>{
 const {life,bus,run}=city(),army=life.traffic.slice(0,2),civil=life.traffic.slice(2),moved=new Map(army.map(a=>[a,0])),was=new Map(army.map(a=>[a,a.s]));
 const places=[...civil.map(a=>spot(a,80).clone()),army[0].road.pts[200],army[0].road.pts[700]];let held=0,stuck=0;
 for(const [n,p] of places.entries())run(24,k=>{
  if(k%9===0&&k<480)bus.emit('shot',{by:'enemy',pos:p});
  if(k%6)return;
  for(const a of civil)if(a.held){held++;const r=way(a);if(a.speed<.05&&r.pts[Math.floor(a.s/r.step)%r.pts.length].v<Math.max(...r.pts.map(p=>p.v))*.5)stuck++}
  for(const a of life.traffic)for(const b of life.traffic)if(a!==b)assert.ok(!overlap(a,b),n+': '+a.id+' in '+b.id);
  for(const a of army){const l=a.road.length,d=(a.s-was.get(a)+l)%l;moved.set(a,moved.get(a)+(d<l/2?d:0));was.set(a,a.s)}
 });
 assert.ok(held>100,'somebody waited '+held);assert.equal(stuck,0);
 for(const [a,d] of moved)assert.ok(d>places.length*24*5,a.id+' covered '+Math.round(d));
 run(20);assert.ok(civil.every(a=>!a.held));assert.ok(civil.filter(a=>a.speed>1).length>=civil.length-2);assert.ok(life.traffic.every(a=>a.health===a.max))
});
test('an army truck behind a waiting civilian on the avenue passes him',()=>{
 const {life,bus,run}=city(),[,truck]=life.traffic,a=life.traffic[3];assert.equal(a.road,truck.road);onStraight(a);
 for(const b of life.traffic)if(b!==a&&b!==truck)gone(b);const s0=a.s;truck.s=(s0-24+a.road.length)%a.road.length;a.speed=truck.speed=9;const p=spot(a,60).clone();
 run(16,k=>{if(k%12===0)bus.emit('shot',{pos:p})});assert.ok(a.held);const ahead=truck.mesh.position.clone().sub(a.mesh.position).dot(a.dir);assert.ok(ahead>10,'truck '+ahead)
});
test('nothing is kept over a reset',()=>{const bus=new Bus(),s=trafficScare(bus);bus.emit('explosion',{pos:new Vector3()});assert.equal(s.zones.length,1);bus.emit('reset');assert.equal(s.zones.length,0);
 for(let i=0;i<9;i++)bus.emit('shot',{pos:new Vector3(i*50,0,0)});assert.ok(s.zones.length<=SCARE.max);s.update(20);assert.equal(s.zones.length,0)});

test('civilian traffic avoids a fight between the escort and a lookout even when the player is quiet',()=>{
 const {life,bus,run}=city(),a=life.traffic.find(b=>b.i>=2&&onStraight(b));
 for(const b of life.traffic)if(b!==a)gone(b);
 a.speed=9;run(.5);
 const target=spot(a,65).clone(),pos=target.clone();pos.y+=9;target.y+=2.4;
 run(12,k=>{if(k%60===0)bus.emit('resistance:shot',{pos,target})});
 assert.ok(a.held&&a.speed<.05);
 bus.emit('resistance:reply',{pos:target,target:pos});
 run(4);assert.ok(a.held);run(6);assert.ok(a.speed>1)
});
