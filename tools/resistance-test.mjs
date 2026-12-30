import test from 'node:test';
import * as THREE from 'three';
import {streetCrowd,crowdOf} from '../src/city/pedestrians.js';
import {routineScenes} from '../src/city/routine-scenes.js';
import {createInteract} from '../src/player/interact.js';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {Vector3} from 'three';
import {installResistance} from '../src/city/resistance.js';

function setup(survey=true){
 const bus=new EventEmitter(),news=[],truck={driverOut:false,stop:0};
 const sites=[{id:'depot',district:'liberty',label:'Supply depot',x:-625,z:-600},
  {id:'barracks',district:'vera',label:'Garrison',x:-1550,z:-1900}];
 const p={pos:new Vector3(-625,1,-600),mode:'walk',addInteractable(q){this.offer=q}};
 const c={chapters:{},forts:{sites,has:id=>c.forts.sites.some(s=>s.id===id&&s.captured)},
  life:{transport:{truck,eta:62},walkers:[]},posts:{delivery:()=>c.load}};
 const g={world:{uptown:{survey}},mission:{id:'stairs'},story:{roaming:true},player:p,city:c,bus,weapons:{holstered:true},ai:{alert:'calm'}};
 bus.on('city:resistance',event=>news.push(event));
 const a=installResistance(g);
 bus.emit('reset');
 function run(n){for(let i=0;i<n;i++)a.update(1)}
 return {g,c,bus,news,truck,a,run,p}
}
const load={id:13,count:2,x:-625,z:-600,district:'liberty'};

test('a local sighting and dispatched truck create a single temporary halt, including after a reload',()=>{
 const {c,bus,news,truck,a,run}=setup();
 c.load={...load};
 run(1);assert.equal(truck.stop,0);
 bus.emit('city:reliefSent',{district:'liberty'});
 run(1);assert.equal(truck.stop,0);
 bus.emit('city:truckWitness',{district:'liberty',serial:load.id});run(1);
 assert.equal(truck.stop,25);assert.equal(news[0].seconds,25);
 assert.equal(a.report('liberty').intel,0);
 const [marker]=a.locations;
 assert.equal(marker.id,'halt-13');
 c.pin={incident:marker.id};c.footpath={};
 run(2);const copy=structuredClone(a.snapshot());truck.stop=15;
 a.restore(copy);run(1);
 assert.equal(truck.stop,22);
 assert.equal(c.load.count,2);
 run(22);assert.equal(c.pin,null);assert.equal(c.footpath,null);
 bus.emit('city:reliefSent',{district:'liberty'});run(220);
 assert.equal(news.filter(q=>q.kind==='halt').length,1);
 assert.deepEqual(a.locations,[])
});

test('interception cannot act on passengers already arriving, a disabled driver or a cancelled load',()=>{
 const {c,bus,a,truck,run}=setup();
 c.load={...load};bus.emit('city:reliefSent',{district:'liberty'});
 bus.emit('city:truckWitness',{district:'liberty',serial:load.id});
 c.life.transport.eta=8;run(1);assert.equal(truck.stop,0);
 c.life.transport.eta=40;truck.driverOut=true;run(1);assert.equal(truck.stop,0);
 truck.driverOut=false;run(1);assert.equal(a.locations.length,1);
 c.load=null;run(1);assert.equal(a.locations.length,0);
 assert.equal(a.snapshot().hold,0)
});

test('a civilian contact triggers a fort window and a manhunt can close it',()=>{
 const {g,p,c,a,bus,news,run}=setup();
 const w={district:'liberty',actors:[{root:{position:p.pos.clone(),visible:true}}]};
 c.life.walkers.push(w);run(1);
 assert.ok(p.offer.enabled());
 w.fear=4;assert.ok(!p.offer.enabled());w.fear=0;
 g.weapons.holstered=false;assert.ok(!p.offer.enabled());g.weapons.holstered=true;
 p.offer.onUse();assert.ok(!p.offer.enabled());
 assert.equal(a.report('liberty').intel,2);
 run(16);assert.equal(a.jammed('liberty'),true);
 assert.equal(news[0].kind,'jam');
 assert.equal(a.locations[0].label,'Supply depot');
 const snapshot=a.snapshot();
 bus.emit('city:heat',{district:'liberty',level:5});run(1);
 assert.equal(a.jammed('liberty'),false);assert.equal(a.locations.length,0);
 assert.ok(a.report('liberty').pressure>0);
 a.restore(snapshot);run(45);assert.equal(a.jammed('liberty'),false)
});

test('a captured prison and a courier in a different district cooperate without player input',()=>{
 const {c,news,a,run}=setup();
 c.forts.sites[0].captured=true;
 c.forts.sites.push({district:'stairs',id:'prison',captured:true});
 run(12);assert.equal(a.jammed('vera'),false);
 run(230);
 assert.ok(news.some(q=>q.kind==='jam'&&q.district==='vera'));
 assert.ok(a.snapshot().bags.some(b=>!b.kit||b.at!=='stairs'))
});

test('save size stays bounded through repeated shifts, shifts are ignored underground and continuing is deterministic',()=>{
 const f=setup(),k=setup();
 f.c.chapters.inside=true;
 f.bus.emit('city:shift',{id:'post-square'});f.run(90);
 assert.deepEqual(f.a.snapshot(),k.a.snapshot());
 f.c.chapters.inside=false;
 for(let i=0;i<200;i++){
  f.bus.emit('city:shift',{id:'post-square'});
  f.bus.emit('city:postWithdrawn',{district:'liberty'});f.run(1)
 }
 const s=f.a.snapshot();
 assert.ok(JSON.stringify(s).length<1024);
 k.a.restore(JSON.parse(JSON.stringify(s)));
 f.run(400);k.run(400);
 assert.deepEqual(f.a.snapshot(),k.a.snapshot());
 k.a.restore({bags:[{at:'toString'}],blocks:{liberty:{intel:Infinity,tools:999}}});
 assert.equal(k.a.report('liberty').intel,0);
 assert.equal(k.a.report('liberty').tools,3)
});

test('a courier without a kit can bring a local lead to another cell that has one',()=>{
 const {a,bus,p,news,run}=setup();
 const state=a.snapshot();
 state.bags[0].rest=30;state.bags[1].rest=0;
 state.bags[1].kit=false;state.blocks.stairs.tools=0;
 a.restore(state);
 p.pos.set(-395,12,-250);
 bus.emit('enemy:questioned',{});
 run(1);
 const sent=a.snapshot();
 assert.equal(sent.bags[1].to,'liberty');
 assert.equal(sent.bags[1].note,true);
 assert.equal(a.report('stairs').intel,1);
 a.restore(sent);run(21);
 assert.equal(a.report('liberty').intel,1);
 assert.equal(a.snapshot().bags[1].note,false);
 run(10);
 assert.equal(a.jammed('liberty'),true);
 assert.equal(news.length,1);
 assert.equal(a.report('liberty').intel,0)
});

// Counterfactual stress probe. Keep the city and its shift schedule the same,
// change only the detention yard and repeated house searches in Freedom Square.
// No events in Vera depend directly on either intervention.
test('24-hour courier simulation redirects support under local searches without stacking',()=>{
 function day(prison,searches){
  const {c,bus,a,run,news}=setup();
  c.territories={liberated:id=>id==='stairs'||id==='baths'};
  c.forts.sites=[['prison','stairs'],['depot','liberty'],['radio','rustaveli'],['barracks','vera'],['fuel','mast']]
   .map(([id,district])=>({id,district,label:id,captured:id==='prison'&&prison}));
  const totals={},last={};
  for(let t=0;t<86400;t++){
   if(t%1200===0)for(const id of ['square','camera','park','hill'])bus.emit('city:shift',{id:'post-'+id});
   if(searches&&t%180===70)bus.emit('city:heat',{level:5,district:'liberty'});
   run(1);
   for(const {district:id,kind} of news)if(kind==='jam'){
    if(last[id]!=null)assert.ok(t-last[id]>=180);
    totals[id]=(totals[id]||0)+1;last[id]=t
   }
   news.length=0
  }
  assert.ok(JSON.stringify(a.snapshot()).length<1024);
  return totals
 }
 const baseline=day(false,false),freed=day(true,false),sweeps=day(true,true);
 console.log({baseline,freed,sweeps});
 assert.ok(freed.liberty>baseline.liberty);
 assert.ok(sweeps.liberty<freed.liberty);
 assert.ok(sweeps.vera>freed.vera)
});

test('a rescued parcel gives an unequipped cell one kit, never manufactures a lead',()=>{
 const {a,bus,run,news}=setup();
 const state=a.snapshot();
 state.bags[0].kit=false;
 a.restore(state);
 const e={district:'liberty'};
 bus.emit('city:parcelRescued',e);
 assert.equal(a.report('liberty').tools,1);
 assert.equal(a.report('liberty').intel,0);
 run(1);assert.ok(a.snapshot().bags[0].kit);
 assert.equal(a.report('liberty').tools,0);
 bus.emit('city:papersHeard',e);run(16);
 assert.deepEqual(news.map(n=>n.kind),['jam']);
 assert.equal(a.report('liberty').tools,0);
 assert.equal(a.report('liberty').intel,0)
});

test('compact city keeps its existing single-lead radio diversion',()=>{
 const {a:local,c,bus,truck}=setup(false);
 c.load={...load,x:-300,z:-240};
 bus.emit('city:reliefSent',{district:'liberty'});
 local.update(1);
 assert.equal(truck.stop,25);
 assert.equal(local.report('liberty').intel,0)
});

test('Cache handoffs respect the live storage limit, layout and campaign stage',()=>{
 const {a,g}=setup();
 assert.ok(!setup(false).a.canSupply('liberty'));
 assert.ok(!a.supply('toString'));
 g.story.roaming=false;assert.ok(!a.supply('liberty'));g.story.roaming=true;
 g.city.chapters.inside=true;assert.ok(!a.canSupply('liberty'));g.city.chapters.inside=false;
 for(let i=0;i<3;i++){assert.ok(a.canSupply('liberty'));assert.ok(a.supply('liberty'))}
 assert.ok(!a.canSupply('liberty'));assert.ok(!a.supply('liberty'));
 a.restore(a.snapshot());assert.equal(a.report('liberty').tools,3);
 assert.equal(a.report('liberty').intel,0);assert.ok(!a.jammed('liberty'))
});

test('A courier short of batteries marks a local cache, then the crew spends the donation through its existing radio rules',()=>{
 for(const stocked of [false,true]){
  const {g,a,c,p,run,news}=setup();
  const state=a.snapshot();state.bags[0].kit=stocked;a.restore(state);
  const tips=[],subs=[];
  c.caches={markSupply:id=>{tips.push(id);return 'Besiki'}};
  g.ui={subtitle:(name,line)=>subs.push(line)};
  c.life.walkers.push({district:'liberty',actors:[{root:{visible:true,position:p.pos.clone()}}]});
  run(1);assert.ok(p.offer.enabled());p.offer.onUse();
  assert.deepEqual(tips,stocked?[]:['liberty']);
  assert.equal(subs[0].includes('Besiki'),!stocked);
  if(!stocked)assert.ok(a.supply('liberty'));
  assert.equal(news.length,0);assert.ok(!a.jammed('liberty'));
  run(16);
  assert.equal(a.report('liberty').tools,0);
  assert.equal(news.length,1);assert.equal(news[0].kind,'jam');assert.equal(news[0].seconds,45)
 }
});

test('a printed schedule fills local intel first and sends spare copies to a neighbouring cell',()=>{
 const {a,bus}=setup(),press=choice=>bus.emit('city:press',{district:'rustaveli',choice});
 assert.ok(a.canPrint());
 press('index');assert.equal(a.report('rustaveli').intel,0);
 press('schedule');assert.equal(a.report('rustaveli').intel,2);
 const saved=a.snapshot();
 for(const q of Object.values(saved.blocks))q.intel=3;
 saved.blocks.rustaveli.intel=2;a.restore(saved);
 assert.equal(a.canPrint(),false);
 press('schedule');assert.equal(a.report('rustaveli').intel,2);
 saved.blocks.vera.intel=0;saved.blocks.baths.intel=0;a.restore(saved);
 assert.equal(a.canPrint(),true);
 press('schedule');
 assert.equal(a.report('rustaveli').intel,3);
 assert.equal(a.report('vera').intel,1);assert.equal(a.report('baths').intel,0)
});

function inspectionScene(){
 const s=setup(),{g,c,p,bus,run}=s;
 g.time=0;g.THREE=THREE;g.world.groundAt=()=>1;g.world.markers={};
 g.actors={spawn:()=>({root:new THREE.Group(),setMove(){},play(){}})};
 g.vehicles={cars:[]};g.physics={lineOfSight:()=>true};
 let down=false;
 g.input={down:key=>key==='interact'&&down,pressed:()=>false};
 p.alive=true;p.yaw=p.pitch=0;
 const interact=createInteract(g,p,{},{});interact.reset();
 bus.emit('reset');
 const w={x:p.pos.x-5,z:p.pos.z-1.65,dx:1,dz:0,phase:5,span:20,seed:3};
 c.weather={hour:8};
 c.life.walkers.push(w);
 const crowd=streetCrowd(g,[w]);crowd(.02);
 run(1);
 const examiner={alive:true,id:'routine-check',pos:w.actors[0].root.position.clone().add(new Vector3(1,0,0)),state:'post'};
 g.ai.enemies=[examiner];
 const scene={kind:'check',men:[examiner],held:[],t:0};
 const stage=routineScenes(g,{men:{tick(){},free(){}}});
 return {...s,w,examiner,scene,interact,
  hold(){scene.held.push(crowdOf(g).hold(w))},
  press(t){down=true;for(let i=0;i<t;i++)interact.update(.05);down=false;interact.update(.05)},
  slip(){examiner.turnT=1;stage.step(scene,.05)},
  shot(){examiner.state='combat';stage.step(scene,.05)}
 }
}
test('a check cancels a sighting already being handed over, but a nearby bystander is still eligible',()=>{
 const {w,hold,p,c,run,a}=inspectionScene();
 run(1);assert.ok(p.offer.enabled());hold();assert.ok(w.held);
 assert.ok(!p.offer.enabled());p.offer.onUse();assert.equal(a.report('liberty').intel,0);
 const position=p.pos.clone().add(new Vector3(0,0,-2.1));
 c.life.walkers.push({district:'liberty',actors:[{root:{position,visible:true}}]});
 run(1);assert.ok(p.offer.enabled());assert.deepEqual(p.offer.pos,position)
});
test('a distracted patrol releases the contact, who can pass the same +2 only once when clear',()=>{
 const {g,w,p,hold,press,run,slip,scene,examiner,a}=inspectionScene();
 press(4);assert.ok(p.interactProgress>0);
 hold();press(11);assert.equal(a.report('liberty').intel,0);
 slip();assert.equal(scene.slipped,1);assert.ok(!w.held&&w.brisk&&!w.fear);
 run(1);press(11);assert.equal(a.report('liberty').intel,0);
 g.ai.enemies.push({...examiner,id:'a different patrol'});
 examiner.pos.x+=3;
 run(1);press(11);assert.equal(a.report('liberty').intel,2);
 assert.equal(a.snapshot().contactIn,90);assert.ok(!p.offer.enabled());
 press(11);assert.equal(a.report('liberty').intel,2)
});
test('a hostile break makes the contact flee instead of offering a handoff',()=>{
 const {hold,w,shot,run,p}=inspectionScene();
 hold();shot();run(1);assert.ok(w.fear>0&&!w.held&&!p.offer.enabled())
});
test('normal release ends within the existing pause even if a new gesture resets the walker cooldown',()=>{
 const {g,w,hold,scene,run,p}=inspectionScene();
 hold();routineScenes(g,{men:{}}).wind(scene);run(1);
 assert.ok(!p.offer.enabled());
 g.time=w.cool+.1;w.cool=12;run(1);
 assert.ok(p.offer.enabled())
});
