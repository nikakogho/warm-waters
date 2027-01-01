import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3,Euler,Scene} from 'three';
import {Body} from '../src/vehicles/body.js';
import {modernLights} from '../src/vehicles/modern.js';
import {drivenLamps} from '../src/vehicles/lada.js';
import {vehicleProfile} from '../src/vehicles/profiles.js';
import {working} from '../src/vehicles/headlights.js';
import {dusk} from '../src/vehicles/lamps.js';
import {Bus} from '../src/core/bus.js';
import {installTwoHares} from '../src/city/two-hares.js';

function lamps(style){
 if(style==='lada')return drivenLamps();
 const b=readFileSync(new URL('../assets/vehicles/'+style+'.glb',import.meta.url));
 const gltf=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
 const extras=Object.assign({},...gltf.nodes.map(n=>n.extras));
 return modernLights({extras},vehicleProfile('sedan',style))
}
function fixture(style='executive',fps=30){
 const yaw=1.27,c=Math.cos(yaw),s=Math.sin(yaw);
 const at=(x,z,y=0)=>new Vector3(-1430+x*c+z*s,38.25+y,-1752-x*s+z*c);
 const site={yaw,y:38.25,x:-1430,z:-1752,at,entry:at(0,12.8),
  local:(x,z)=>[(x+1430)*c-(z+1752)*s,(x+1430)*s+(z+1752)*c]};
 const body=new Body({},vehicleProfile('sedan',style));
 const car={body,lampSpec:lamps(style),blind:0,m:{}};
 const actions=[],saved=[],messages=[];
 const g={mission:{id:'stairs'},story:{roaming:true},city:{weather:{daylight:.05},requestSave:()=>saved.push(api.snapshot())},
  bus:new Bus(),ai:{alert:'calm'},world:{uptown:{survey:true,iveria:site}},physics:{lineOfSight:()=>true},
  player:{alive:true,grounded:true,pos:at(-16.5,22.5),mode:'drive',addInteractable:o=>actions.push(o)},
  vehicles:{mine:car,lights(k){const lit=k.dark?0:dusk(g.city.weather.daylight);return {lit,head:lit*working(k.blind)}}},
  ui:{toast:t=>messages.push(t)}};
 const api=installTwoHares(g),f=api.frame;
 const set=(x=-18,z=28.45,a=0,b=0)=>{
  body.pos.copy(at(x,z,.62));body.q.setFromEuler(new Euler(b,yaw+a,0,'YXZ'))
 };
 function run(t){for(let n=0;n<Math.ceil(t*fps);n++)api.update(1/fps)}
 function shutter(){
  g.player.mode='walk';g.vehicles.mine=null;run(.2);
  const act=actions.find(a=>a.enabled());
  assert.ok(act);act.onUse();
  g.player.mode='drive';g.vehicles.mine=car;run(.1)
 }
 g.bus.emit('reset');set(-18,30);run(.2);
 return {g,f,car,api,set,run,shutter,saved,messages}
}
for(const [style,x,z,fps] of [['executive',-18,28.45,30],['lada',-14,28.4,15],['coupe',-14,28.9,120]]){
 test(style+' casts a pair from the actual body, holds and can play again',()=>{
  const {f,car,set,run,saved,messages}=fixture(style,fps);
  set(x,30);run(13);assert.equal(f.pair,false);
  const spread=f.shadows[1].x;
  set(x,z);run(2);assert.equal(f.lane,x);assert.ok(f.shadows[1].x>spread);
  assert.ok(f.play>0,JSON.stringify(f));
  car.body.vel.x=.5;run(.1);assert.equal(f.play,null);
  car.body.vel.x=0;run(12);assert.equal(f.pair,true);
  run(12);assert.equal(messages.length,1);
  set(x,30);run(.2);set(x,z);run(12);
  assert.equal(messages.length,2);assert.equal(saved.length,1)
 })
}
test('solo shutter works without damage, restores the pair and saves both prints',()=>{
 const {f,api,set,shutter,run,car}=fixture();
 shutter();assert.equal(f.shutter,true);
 set(-17.424);run(12);assert.ok(f.solo&&!f.pair);
 assert.equal(car.blind,0);shutter();set();run(12);
 assert.deepEqual(api.snapshot(),{pair:true,solo:true,shutter:false});
 api.restore({pair:true,solo:false,shutter:true,play:8});
 assert.equal(f.play,null);assert.equal(f.solo,false);assert.equal(f.shutter,true);
 api.restore();assert.deepEqual(api.snapshot(),{pair:false,solo:false,shutter:false})
});
test('each lost lens projects only the working side and two dead lamps stay dark',()=>{
 for(const blind of [1,2]){
  const {f,car,set,run}=fixture();car.blind=blind;run(.2);
  set(blind===1?-18.576:-17.424);run(12);assert.ok(f.solo&&!f.pair);
  car.blind=3;run(.1);assert.equal(f.shadows.length,0)
 }
});
test('no opt-in by missing one moon, no parked auto-win, blackout, day, obstruction or wrong heading',()=>{
 for(const change of [
  ({g})=>g.city.weather.daylight=1,({car})=>car.dark=true,
  ({car})=>car.mount={},({car})=>car.m.temporary=true,
  ({g})=>g.physics.lineOfSight=()=>false,({g})=>g.ai.alert='combat',
  ({set})=>set(-18,28.45,Math.PI),({set})=>set(-18,28.45,0,.75),
  ({set})=>set(-17.424),({set})=>set(-18,25)
 ]){
  const a=fixture();a.set();change(a);a.run(12);
  assert.equal(a.f.play,null);assert.equal(a.saved.length,0);
  assert.equal(a.f.mode,'pair')
 }
 const {api,set,run,f}=fixture();set();api.restore({});run(15);assert.equal(f.pair,false);
 set(-18,25);run(.2);assert.equal(f.folded,true);
});
test('compact and replay preserve only durable outcomes and offer no event',()=>{
 for(const g of [{world:{uptown:{}}},{world:{uptown:{survey:true,iveria:{}}},replayId:'stairs'}]){
  const api=installTwoHares(g);api.restore({pair:true,play:.8});
  assert.deepEqual(api.locations,[]);assert.deepEqual(api.snapshot(),{pair:true,solo:false,shutter:false})
 }
});

test('leaving the forecourt releases art, a return shows saved prints without playback',()=>{
 const {g,api,run,car,set}=fixture();
 g.scene=new Scene();
 api.restore({pair:true});run(.2);
 const stage=g.scene.getObjectByName('Two Hares');
 let disposed=0;
 stage.getObjectByName('Moon cloth').geometry.addEventListener('dispose',()=>disposed++);
 car.body.pos.x+=100;run(.2);
 assert.equal(disposed,1);assert.equal(g.scene.children.length,0);
 set();run(.2);
 assert.notEqual(g.scene.getObjectByName('Two Hares'),stage);
 assert.deepEqual(g.scene.getObjectByName('Two Hares prints').children.map(m=>m.visible),[true,false]);
 assert.equal(api.frame.play,null);
 g.city.chapters={running:true};run(.2);
 assert.equal(g.scene.children.length,0);assert.deepEqual(api.locations,[])
});
