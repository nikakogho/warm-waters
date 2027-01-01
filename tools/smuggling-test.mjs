import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {Vector3,Quaternion} from 'three';
import {installSmuggling} from '../src/city/smuggling.js';

function scene(){
 const bus=new EventEmitter(),saved=[],cases=[],options={},shown=[];
 const van={id:'east-transport',body:{q:new Quaternion(),pos:new Vector3(1375,0,-9),speed:0}};
 const gate={post:'camera',x:1508,z:0,dx:1,dz:0};
 const cell={intel:1,tools:0};
 const player={alive:true,pos:new Vector3(1370,0,-11),mode:'walk',grounded:true,addInteractable(q){options[q.id]=q}};
 const city={posts:{approaches:[gate]},territories:{liberated:()=>false},roadInspections:{},life:{},
  seizures:{},occupation:{inspection:{hasPass:()=>false}},
  resistance:{report:()=>cell,canSupply:()=>cell.tools<3,supply(){if(!this.canSupply())return false;cell.tools++;return true}},
  requestSave(){saved.push(job.snapshot())}};
 const g={player,city,bus,mission:{id:'stairs'},story:{roaming:true},weapons:{holstered:true},
  world:{uptown:{survey:true,roads:[[[0,0],[3000,0]]],relays:[[0,0],[1600,-11]]},groundAt:()=>0},
  vehicles:{cars:[van]},ai:{enemies:[{id:'post-camera',alive:true}],alert:'calm'},ui:{toast(){},subtitle(){}}};
 const job=installSmuggling(g,()=>({show:s=>shown.push(s)}));
 bus.on('city:parcelSeized',e=>cases.push(e));
 bus.emit('reset');
 const tick=()=>job.update(.1);
 function drive(from=1375,end=1599,side=0){
  player.mode='drive';g.vehicles.mine=van;
  for(let x=from;x<=end;x++){
   van.body.pos.set(x,0,side);player.pos.copy(van.body.pos);tick()
  }
 }
 function park(){
  g.vehicles.mine=null;player.mode='walk';van.body.pos.set(1599,0,-9);
  player.pos.copy(job.rear());tick()
 }
 function event(extra={}){
  bus.emit('city:inspection',{car:van.id,post:'camera',stage:'cleared',observer:'post-camera-foot',...extra})
 }
 return {g,city,job,player,van,cases,cell,saved,shown,tick,drive,park,event,load:options['van-load'],drop:options['van-drop']}
}
test('case follows this van across the staffed road, grants one tool when unloaded on foot',()=>{
 const {job,city,load,drop,cell,shown,tick,drive,park,event,saved}=scene();
 tick();assert.equal(shown.at(-1),'ready');
 assert.ok(load.enabled());load.onUse();tick();assert.equal(shown.at(-1),'loaded');
 drive(1375,1490);event({manifest:true});drive(1491);
 assert.equal(job.phase,'across');assert.equal(cell.tools,0);assert.ok(!drop.enabled());
 park();assert.ok(drop.enabled());
 city.occupation.wanted=true;drop.onUse();assert.equal(cell.tools,0);city.occupation.wanted=false;
 cell.tools=3;drop.onUse();assert.equal(job.phase,'across');
 cell.tools=0;drop.onUse();drop.onUse();tick();
 assert.equal(cell.tools,1);assert.equal(shown.at(-1),'hidden');assert.equal(job.phase,'delivered');
 assert.deepEqual(saved.map(s=>s.phase),['loaded','across','delivered']);
 const compact=installSmuggling({world:{},city:{}});compact.restore(saved.at(-1));
 job.restore(compact.snapshot());assert.equal(job.phase,'delivered');assert.ok(!load.enabled()&&!drop.enabled())
});
test('a real routine search transfers one case to the seizure system without touching unrelated stops',()=>{
 const {event,cases,load,job,cell}=scene();load.onUse();
 event({car:'baths-scout'});event({post:'park'});event({stage:'ordered'});event({stage:'refused'});
 assert.equal(job.phase,'loaded');event();event();
 assert.equal(cases.length,1);assert.equal(cases[0].observer,'post-camera-foot');
 assert.equal(cases[0].district,'rustaveli');assert.ok(cases[0].witnessed&&!cases[0].atWindow);
 assert.equal(job.phase,'seized');assert.equal(cell.tools,0)
});
test('offer respects intel, remaining stock, occupancy, cases, operation, vehicle and passes',()=>{
 for(const block of [
  t=>t.cell.intel=0,t=>t.cell.tools=3,t=>t.city.territories.liberated=()=>true,
  t=>t.city.seizures.marker={},t=>t.city.roadInspections.active={parcel:true},
  t=>t.city.prisons={active:true},t=>t.city.chapters={running:true},t=>t.city.activities={summary:()=>({id:'edition'})},
  t=>t.van.wreck=true,t=>t.van.body.pos.x+=12,t=>t.city.occupation.inspection.hasPass=()=>true,
  t=>t.g.ai.enemies[0].yielded=true,t=>t.g.weapons.holstered=false]){
  const s=scene();block(s);s.load.onUse();assert.equal(s.job.phase,'ready',String(block))
 }
});
test('no shortcut by going around, jumping ahead or loading with no approach',()=>{
 for(const trick of [
  s=>s.drive(1480,1590,9),s=>s.drive(1519),
  s=>s.job.restore({phase:'loaded'})
 ]){
  const s=scene();s.load.onUse();s.drive(1375,1479);trick(s);s.tick();s.drive(1480);s.park();s.drop.onUse();
  assert.equal(s.cell.tools,0);assert.equal(s.job.phase,'loaded')
 }
});
test('destroying the loaded van or finding a previous seizure never grants a duplicate recovery',()=>{
 const a=scene();a.load.onUse();a.van.wreck=true;a.tick();a.event();
 assert.equal(a.job.phase,'lost');assert.equal(a.cases.length,0);
 const b=scene();b.load.onUse();b.city.seizures.marker={id:10};b.event();
 assert.equal(b.cases.length,0);assert.equal(b.city.seizures.marker.id,10);assert.equal(b.job.phase,'seized');
 b.job.restore(b.job.snapshot());b.tick();assert.equal(b.cases.length,0);
 b.city.seizures.marker=null;b.tick();b.tick();assert.equal(b.cases.length,1);assert.equal(b.cases[0].post,'camera')
})

test('resume a parked mid-crossing van, never advance an abandoned roll or a cancelled order',()=>{
 for(const x of [1479,1503,1514]){
  const s=scene();s.load.onUse();s.drive(1375,x);
  s.g.vehicles.mine=null;s.player.mode='walk';s.tick();
  s.job.restore(s.job.snapshot());s.tick();s.drive(x+1);
  assert.equal(s.job.phase,'across')
 }
 for(const action of ['roll','swap','cancel']){
  const s=scene();s.load.onUse();s.drive(1375,1498);
  if(action==='cancel'){s.event({stage:'ordered'});s.event({stage:'cancelled'})}
  else{
   s.g.vehicles.mine=action==='swap'?{id:'east-transport'}:null;
   s.van.body.pos.x+=2;s.tick()
  }
  s.drive(1501);assert.equal(s.job.phase,'loaded')
 }
})

test('map follows the case after pickup and clears only the smuggling pin',()=>{
 const {g,city,job,load,drive}=scene();
 city.pin=job.locations[0];assert.ok(city.pin.cargo);
 g.weapons.holstered=false;assert.ok(load.enabled());assert.match(load.deny,/Holster/);
 g.weapons.holstered=true;assert.ok(load.enabled());assert.equal(load.deny,null);load.onUse();
 assert.equal(city.pin,null);assert.equal(job.locations[0].x,1508);
 assert.ok(job.searchable('east-transport','camera'));
 assert.ok(!job.searchable('east-transport','park')&&!job.searchable('survey-scout','camera'));
 city.pin={label:'Service'};drive();assert.equal(city.pin.label,'Service');
 assert.equal(job.locations[0].x,1600)
})

test('Only taking a fresh battery case checks the picket, never unloading one',()=>{
 const {g,load,drop,job,drive,park,event}=scene();
 const fort={x:1371,z:-10,id:'test',label:'Guard house',inside:()=>true};
 g.world.uptown.forts=[fort];assert.ok(load.enabled());assert.match(load.deny,/Guard house/);
 load.onUse();assert.equal(job.phase,'ready');
 fort.x=1600;assert.ok(load.enabled());assert.equal(load.deny,null);load.onUse();
 drive(1375,1490);event({manifest:true});drive(1491);park();
 assert.ok(drop.enabled());drop.onUse();assert.equal(job.phase,'delivered')
});

test('a delayed confiscation retains the visiting boom guard across restore',()=>{
 const t=scene();t.load.onUse();t.city.seizures.marker={id:10};
 t.event({observer:'gate-camera-r'});t.job.restore(t.job.snapshot());
 t.city.seizures.marker=null;t.tick();t.tick();
 assert.equal(t.cases.length,1);assert.equal(t.cases[0].observer,'gate-camera-r')
});
