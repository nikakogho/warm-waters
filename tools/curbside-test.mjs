import assert from 'node:assert/strict';
import test from 'node:test';
import {Group,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {streetCrowd} from '../src/city/pedestrians.js';
import {umbrellas} from '../src/city/umbrella.js';

function stage(n=1){
 const pos=new Vector3(14,0,8),truck={mesh:{position:pos}},manifest=[{}],delivery={id:9};
 const weather={hour:11,daylight:1,rainfall:0},reports=[];
 const g={bus:new Bus(),player:{pos:new Vector3(5,0,0),mode:'walk'},mission:{id:'stairs'},
  ai:{alert:'calm'},story:{roaming:true},physics:{lineOfSight:()=>true},
  city:{weather,life:{transport:{truck,manifest}},posts:{delivery:()=>delivery}},
  world:{groundAt:()=>0},vehicles:{cars:[]},weapons:{holstered:true},
  actors:{spawn:()=>({root:new Group(),setMove(speed){this.speed=speed},play(pose){this.pose=pose}})}};
 const walks=Array.from({length:n},(_,i)=>({x:0,z:i*2,dx:1,dz:0,phase:10,span:120,seed:0,pair:true,side:1}));
 const tick=streetCrowd(g,walks);
 g.bus.on('city:truckWitness',q=>reports.push(q));
 return {g,walks,w:walks[0],pos,truck,manifest,delivery,reports,weather,
  run(seconds){for(let i=0;i<30*seconds;i++)tick(1/30)}}
}

test('One sighting per district per load, no empty trucks or through-wall information',()=>{
 const {g,w,pos,manifest,truck,delivery,reports,run}=stage(3);
 manifest.pop();run(1);manifest.push({});truck.driverOut=true;run(1);
 truck.driverOut=false;let checks=0;g.physics.lineOfSight=()=>{checks++;return false};
 run(1);assert.ok(checks>0&&checks<=6);assert.equal(reports.length,0);
 g.physics.lineOfSight=()=>true;run(1.2);
 assert.equal(reports.length,1);assert.equal(reports[0].serial,9);
 assert.equal(reports[0].district,w.district);assert.ok(reports[0].pos.distanceTo(pos)>2);
 run(2);assert.equal(reports.length,1);
 delivery.id++;run(1);assert.equal(reports.length,2)
});

test('Rain and darkness limit sight, then a companion points out a passing truck',()=>{
 const {w,pos,reports,weather,run}=stage();
 pos.z=24;weather.daylight=0;run(1);assert.equal(reports.length,0);
 weather.daylight=1;pos.z=29;weather.rainfall=1;run(1);assert.equal(reports.length,0);
 weather.rainfall=0;run(1.3);assert.equal(reports.length,1);assert.equal(w.watch,pos);
 assert.equal(w.actors[1].pose,'point');assert.equal(w.actors[0].speed,0);
 run(3);assert.equal(w.watch,null);assert.ok(w.actors[0].speed>0)
});

test('A local stop attracts attention even when a distant truck is loaded. A snag disperses onlookers',()=>{
 const {g,w,pos,reports,run}=stage();
 pos.z=250;run(1);
 const here=new Vector3(15,0,6);
 g.bus.emit('city:roadInspection',{pos:here,stage:'checking'});run(.6);
 assert.equal(w.watch,here);assert.equal(w.actors[0].speed,0);
 g.bus.emit('city:resistance',{kind:'snag',pos:here});run(.3);
 assert.equal(w.watch,null);assert.equal(w.pose,'panic');assert.ok(w.shaken);
 run(6);assert.equal(w.fear,0);assert.ok(w.shaken);run(10);assert.equal(w.shaken,false);
 assert.equal(reports.length,0)
});

test('After dusk a pair hurries home in occupied streets, lingers in freed ones',()=>{
 const {g,w,manifest,weather,run}=stage();manifest.pop();
 weather.hour=19.75;run(1);const hurry=w.actors[0].speed;run(2);
 assert.ok(hurry>1.45&&!w.chat);
 g.city.territories={liberated:()=>true};w.chatIn=1;run(.5);
 assert.ok(w.actors[0].speed<hurry);run(1);assert.ok(w.chat)
});

test('Canopy is a single pooled draw attached to the left grip',()=>{
 const a={rig:{X:new Float32Array(160),phase:0,gait:0},root:new Group(),scale:1};
 const fit=umbrellas();fit(a,2);a.afterPose(a,4);
 const m=a.root.children[0];assert.ok(a.rig.umbrella&&m.visible);
 assert.ok(m.geometry.attributes.position.count/3<400);
 a.afterPose(a,61);assert.equal(m.visible,false);
 a.putAway();assert.equal(a.root.children.length,0);assert.equal(a.rig.umbrella,false);
 fit(a,1);assert.equal(a.root.children[0],m)
});

test('Simultaneous inspection and transport share a bounded sight budget, even behind a wall',()=>{
 const {g,pos,reports,run}=stage(5);
 const stop=new Vector3(12,0,10),checked=[];
 g.physics.lineOfSight=(_,b)=>{checked.push(b.z);return b.z===pos.z};
 g.bus.emit('city:roadInspection',{pos:stop,stage:'checking'});
 run(1.5);
 assert.ok(checked.length<=6&&checked.includes(pos.z)&&checked.includes(stop.z));
 assert.equal(reports.length,1)
});

test('Shocked witnesses and people on crossings never report an approaching carrier',()=>{
 const {g,w,reports,run}=stage();
 w.cross=true;run(1);assert.equal(reports.length,0);
 w.cross=false;g.bus.emit('city:fortAlarm',{pos:new Vector3(22,0,0)});
 run(6);assert.ok(w.shaken);assert.equal(w.fear,0);assert.equal(reports.length,0)
});

test('Unloaded walks can notice the truck but still obey schedules, occlusion and nearby alarms',()=>{
 const {g,w,weather,reports,run}=stage();
 g.player.pos.x=301;weather.hour=2;
 run(1);assert.equal(reports.length,0);
 weather.hour=11;g.physics.lineOfSight=()=>false;run(1);assert.equal(reports.length,0);
 g.bus.emit('city:fortAlarm',{pos:new Vector3(12,0,0)});
 g.physics.lineOfSight=()=>true;run(4);assert.equal(reports.length,0);
 run(12);assert.equal(reports.length,1);assert.equal(w.actors.length,0);
 assert.ok(reports[0].pos.x>10&&reports[0].pos.y===1.56)
});
