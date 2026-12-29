import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {Scene,Vector3} from 'three';
import {installResistance} from '../src/city/resistance.js';

function setup(auto=true){
 const bus=new EventEmitter(),events=[],hits=[];
 bus.on('city:resistance',e=>events.push(e.kind));
 const pts=Array.from({length:800},(_,i)=>Object.assign(new Vector3(-625,10,-420-i),{v:10.5}));
 const truck={i:1,s:0,speed:10,road:{pts,step:1,length:800},mesh:{position:pts[0].clone()}};
 const traffic=[{i:0,mesh:{position:pts[240].clone()}},truck];
 const t={truck,manifest:[{id:'post-park'}],eta:50,stop:500};
 const life={traffic,transport:t,damageTraffic(vehicle,damage,by){
  hits.push([vehicle.s,damage,by]);vehicle.stop=6
 }};
 const g={bus,scene:new Scene(),world:{uptown:{survey:true},groundAt:()=>10},player:{pos:new Vector3()},
  ai:{enemies:[]},physics:{lineOfSight:()=>true},mission:{id:'stairs'},story:{roaming:true},
  city:{life,posts:{delivery:()=>({id:7,district:'vera',x:truck.mesh.position.x,z:truck.mesh.position.z})}}};
 const a=installResistance(g);
 const clue={district:'liberty',serial:7};
 if(auto){
 bus.emit('city:truckWitness',clue);
 bus.emit('city:truckWitness',clue);
 assert.equal(a.report('liberty').intel,1);
 bus.emit('city:papersHeard',clue);a.update(1);
 assert.equal(a.report('liberty').intel,0);
 assert.equal(a.locations[0].id,'trap-7');
 }
 function approach(side=0){
  for(let i=1;i<=222;i++){
   truck.s=i;truck.mesh.position.copy(pts[i]);truck.mesh.position.x+=side;
   a.update(.1)
  }
 }
 return {a,bus,events,hits,g,truck,traffic,t,pts,approach,clue}
}

test('two reports spend one kit, persist a physical ambush, and damage only on crossing',()=>{
 const {a,bus,events,hits,g,truck,traffic,t,pts,approach,clue}=setup();
 const saved=JSON.parse(JSON.stringify(a.snapshot()));
 assert.equal(saved.bags[0].kit,false);
 assert.equal(g.scene.children.length,0);
 g.player.pos.copy(pts[220]);g.player.pos.x+=6;
 a.restore(saved);bus.emit('city:truckWitness',clue);
 assert.equal(a.report('liberty').intel,0);
 const trap=g.scene.children[0];
 assert.ok(trap.visible);
 assert.equal(hits.length,0);
 approach();
 assert.deepEqual(events,['ambush','snag']);
 assert.deepEqual(hits,[[218,48,'resistance']]);
 assert.equal(truck.stop,15);assert.equal(t.manifest.length,1);
 assert.equal(trap.visible,false);
 assert.equal(traffic[0].stop,undefined);
 assert.equal(a.locations.length,0)
});
for(const [why,block] of Object.entries({
 civilian:({traffic,pts})=>traffic.push({i:2,mesh:{position:pts[220]}}),
 player:({g,pts})=>g.player.pos.copy(pts[220]),
 escort:({traffic,pts})=>traffic[0].mesh.position.copy(pts[220]),
 blast:({bus,pts})=>bus.emit('explosion',{pos:pts[220],radius:5}),
 search:({bus})=>bus.emit('city:heat',{district:'liberty',level:3}),
 sentry:({g,pts})=>g.ai.enemies.push({alive:true,state:'combat',pos:pts[221],eye:pts[221]}),
 bypass:()=>4
}))test('contact prevented by '+why,()=>{
 const q=setup();block(q);q.approach(why==='bypass'?4:0);
 assert.deepEqual(q.events,['ambush','abort']);
 assert.deepEqual(q.hits,[])
});
test('no phantom hits when delivery vanished or player leaves roam',()=>{
 for(const cancel of [q=>q.t.manifest.length=0,q=>q.g.story.roaming=false,q=>q.truck.driverOut=true,q=>q.t.manifest=[...q.t.manifest]]){
  const q=setup();cancel(q);q.approach();assert.deepEqual(q.hits,[]);assert.equal(q.a.snapshot().trap,undefined)
 }
});

test('restoring mid-deployment resumes once and ignores stale load tickets',()=>{
 const {a,truck,t,pts,hits,events}=setup();
 truck.s=205;truck.mesh.position.copy(pts[205]);
 a.update(.2);
 const saved=JSON.parse(JSON.stringify(a.snapshot()));
 assert.equal(saved.trap.open,.2);
 a.restore({...saved,serial:8});
 assert.equal(a.snapshot().trap,undefined);
 // The campaign rebuilds the manifest before restoring resistance state.
 t.manifest=[...t.manifest];
 a.restore(saved);
 truck.s=218;truck.mesh.position.copy(pts[218]);
 a.update(.34);a.update(.1);
 assert.deepEqual(hits,[[218,48,'resistance']]);
 assert.deepEqual(events,['ambush','snag'])
});

test('a route tip leaves the truck moving until a civilian actually sees this assignment',()=>{
 const {a,bus,truck,clue,events,approach,hits}=setup(false);
 bus.emit('city:papersHeard',clue);
 for(let k=0;k<8;k++)a.update(1);
 const before=a.snapshot();
 assert.equal(before.watch.left,13);
 assert.equal(before.bags[0].kit,true);
 assert.equal(truck.stop,undefined);
 a.restore(JSON.parse(JSON.stringify(before)));
 bus.emit('city:truckWitness',{...clue,serial:6});a.update(1);
 assert.deepEqual(events,[]);
 bus.emit('city:truckWitness',clue);a.update(1);
 assert.deepEqual(events,['ambush']);
 approach();assert.equal(hits.length,1);
 bus.emit('city:truckWitness',clue);
 bus.emit('city:papersHeard',clue);
 bus.emit('city:papersHeard',clue);
 for(let i=0;i<280;i++)a.update(1);
 assert.deepEqual(events,['ambush','snag'])
});

test('an unconfirmed tip never buys a stop, even after a long drive',()=>{
 const {a,bus,truck,clue,events,approach,hits,t}=setup(false);
 bus.emit('city:reliefSent',clue);
 approach();t.eta=12;a.update(1);
 assert.equal(a.snapshot().serial,null);
 assert.equal(truck.stop,undefined);
 assert.equal(t.manifest.length,1);
 assert.deepEqual(events,[]);assert.deepEqual(hits,[])
});

test('two desk reports wait for a witness then consume one kit on a single 25 s false order',()=>{
 const {a,bus,truck,events,clue}=setup(false);
 bus.emit('city:papersHeard',clue);bus.emit('city:reliefSent',clue);
 for(let i=0;i<20;i++)a.update(1);
 assert.deepEqual(events,[]);
 a.update(1);assert.deepEqual(events,['halt']);
 assert.equal(truck.stop,25);
 assert.equal(a.report('liberty').intel,0);
 bus.emit('city:truckWitness',clue);
 for(let i=0;i<25;i++)a.update(1);
 assert.equal(a.snapshot().hold,0);
 assert.deepEqual(events,['halt'])
});

test('a slow escort spots the folded case only with a gunner, a clear view and the correct heading',()=>{
 for(const mode of ['alert','blocked','fast','vacant','wrong direction']){
  const {g,pts,traffic,hits,events,approach}=setup();
  Object.assign(traffic[0],{speed:mode==='fast'?10:5,gunnerOut:mode==='vacant',
   dir:new Vector3(0,0,mode==='wrong direction'?1:-1)});
  traffic[0].mesh.position.copy(pts[209]);
  g.physics.lineOfSight=()=>mode!=='blocked';
  approach();
  assert.equal(events[1],mode==='alert'?'abort':'snag',mode);
  assert.equal(hits.length,mode==='alert'?0:1)
 }
});
