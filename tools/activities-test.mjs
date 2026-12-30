import {activityBlock} from '../src/city/activity-access.js';
import {readFileSync} from 'node:fs';
import {makeSurvey} from '../src/city/ribbon.js';
import {along} from '../src/city/survey-sites.js';
import {printDesk} from '../src/city/print-run.js';
import {surveyRoute} from '../src/ui/directory.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {boards} from '../src/city/activity-data.js';
import {porterBearing} from '../src/city/laundry.js';
import {installActivities} from '../src/city/activities.js';

function fixture(uptown){
 const actions=new Map(),awards=[],messages=[],listeners=new Map(),seen=[];
 const p={pos:new T.Vector3(),eye(){return this.pos.clone().setY(1.6)},addInteractable(q){actions.set(q.id,q);return ()=>actions.delete(q.id)},
  makeNoise(...args){messages.push(args)},grounded:true,mode:'walk'};
 const g={state:'playing',scene:new T.Scene(),world:{groundAt:()=>0,uptown},nav:{nearest:()=>null},player:p,
  physics:{lineOfSight:()=>true},camera:new T.PerspectiveCamera(),vehicles:{mine:null},
  ui:{toast(){},subtitle(){}},city:{save:()=>true,progression:{award(...args){awards.push(args)}}},
  bus:{on(k,f){listeners.set(k,f)},emit(k,data){seen.push([k,data]);listeners.get(k)?.(data)}}};
 const A=installActivities(g);g.bus.emit('reset');
 const run=j=>{
  for(const [index,t] of j.stages.entries()){
   assert.equal(A.target().x,t.x);
   if(t.kind==='watch'){
    p.pos.set(t.x,0,t.z+10);g.camera.position.copy(p.eye());g.camera.lookAt(t.x,2.45,t.z);
    p.binoculars=true;A.update(1.26);p.binoculars=false
   }else if(t.kind==='gate'){
    p.pos.set(t.x,0,t.z);g.vehicles.mine=true;A.update(.1);g.vehicles.mine=null
   }else actions.get(j.id+index).onUse()
  }
 };
 return {g,p,actions,A,awards,run,messages,seen}
}
test('all 20 authored requests complete exactly once across full restores',()=>{
 const {g,A,actions,run,awards,messages,seen}=fixture();
 for(const b of boards){
  for(const j of b.jobs){
   actions.get(b.district).onUse();
   assert.equal(A.snapshot().active,j.id);
   A.restore(JSON.parse(JSON.stringify(A.snapshot())));
   g.bus.emit('reset');
   run(j);assert.equal(A.target(),null);
   assert.equal(awards.at(-1)[0],'side.'+j.id);
   assert.equal(awards.at(-1)[1].district,b.district)
  }
  assert.equal(actions.has(b.district),false)
 }
 assert.equal(awards.length,20);assert.equal(new Set(awards.map(q=>q[0])).size,20);
 assert.equal(messages.length,9);assert.equal(seen.filter(([name])=>name==='city:transmission').length,9);
 assert.equal(actions.size,0);
 A.restore({...A.snapshot(),active:'laundry'});assert.equal(A.target(),null)
});
test('timed runs expire and cannot be cleared on foot, shots fail only quiet requests',()=>{
 const {A,p,g,actions,awards}=fixture();
 A.restore({active:'school',remaining:3});const t=A.target();
 p.pos.set(t.x,0,t.z);A.update(1);
 assert.equal(A.snapshot().index,0);
 A.update(2);assert.equal(A.target(),null);
 A.restore({active:'bell'});g.bus.emit('shot',{by:'enemy'});assert.ok(A.target());
 g.bus.emit('shot',{by:'player'});assert.equal(A.target(),null);
 actions.get('stairs').onUse();actions.get('mast').onUse();
 assert.equal(A.target(),null);assert.equal(awards.length,0)
});
test('timed gates wait for a change from a temporary patrol ride without resetting progress',()=>{
 const {A,p,g}=fixture();
 A.restore({active:'school',remaining:30});
 const t=A.target();p.pos.set(t.x,0,t.z);
 g.vehicles.mine={m:{taken:true,temporary:true}};A.update(1);
 assert.equal(A.snapshot().index,0);assert.match(A.target().prompt,/Switch vehicles/);
 g.vehicles.mine={m:{taken:true}};A.update(1);
 assert.equal(A.snapshot().index,1);assert.equal(A.target().prompt,undefined)
});
test('binoculars require uninterrupted focus, range and line of sight',()=>{
 const {A,p,g}=fixture();
 A.restore({active:'lists'});
 const {x,z}=A.target();
 p.pos.set(x,0,z+12);g.camera.position.copy(p.eye());g.camera.lookAt(x,2.45,z);
 A.update(2);
 p.binoculars=true;A.update(.8);
 g.physics.lineOfSight=()=>false;A.update(2);
 g.physics.lineOfSight=()=>true;A.update(.8);
 assert.equal(A.snapshot().index,0);A.update(.5);
 assert.equal(A.snapshot().index,1)
});

test('a paused return cancels only the matching request, persists and allows one later payment',()=>{
 const {g,A,actions,awards,run}=fixture();
 const [job]=boards[0].jobs;
 assert.equal(A.summary(),null);
 assert.match(A.locations[0].label,/Optional.*Clean sheets/);
 actions.get('baths').onUse();
 assert.deepEqual(A.summary(),{id:'laundry',title:job.title,step:1,total:2,cash:34,xp:100});
 assert.ok(A.locations.every(b=>b.label.endsWith('Cancel Clean sheets')));
 assert.equal(A.target().request,'laundry');
 const save=[];
 g.state='paused';g.city.save=()=>{save.push(A.snapshot());return true};
 g.city.pin=A.target();g.city.footpath=[{}];
 assert.equal(A.returnJob('lists'),false);
 assert.equal(save.length,0);assert.equal(A.target().request,'laundry');
 assert.equal(A.returnJob('laundry'),true);
 assert.equal(A.returnJob('laundry'),false);
 assert.equal(save.length,1);assert.equal(save[0].active,undefined);
 assert.equal(g.city.pin,null);assert.equal(g.city.footpath,null);
 assert.equal(awards.length,0);assert.equal(A.lead(),null);
 g.state='playing';A.restore(save[0]);assert.equal(A.summary(),null);
 actions.get('baths').onUse();run(job);
 assert.equal(A.summary(),null);assert.equal(awards.length,1);
 assert.match(A.locations[0].label,/Guest register/)
});
test('returning during a pursuit retries the save and leaves unrelated routes untouched',()=>{
 const {g,A,actions}=fixture();
 const path=[{}],pin={label:'Betlemi'};
 let saves=0;
 g.city.pin=pin;g.city.footpath=path;
 g.city.save=()=>++saves===2;
 actions.get('baths').onUse();
 g.state='paused';assert.ok(A.returnJob('laundry'));A.update(1);
 assert.equal(saves,1);
 g.state='playing';A.update(.5);A.update(5);
 assert.equal(saves,2);assert.equal(g.city.pin,pin);assert.equal(g.city.footpath,path)
});
test('stage changes release only their own pin, including completion and expiry',()=>{
 const {g,A,actions}=fixture();
 actions.get('baths').onUse();
 for(const step of [1,2]){
  assert.equal(A.summary().step,step);
  g.city.pin=A.target();g.city.footpath=[{}];
  actions.get('laundry'+(step-1)).onUse();
  assert.equal(g.city.pin,null);assert.equal(g.city.footpath,null)
 }
 A.restore({active:'school',remaining:1});
 const pin={request:'other'},path=[{}];
 g.city.pin=pin;g.city.footpath=path;A.update(2);
 assert.equal(A.summary(),null);assert.equal(g.city.pin,pin);assert.equal(g.city.footpath,path);
 A.restore({active:'school',remaining:1});
 g.city.pin=A.target();A.update(2);
 assert.equal(g.city.pin,null);assert.equal(g.city.footpath,null)
});
test('the porter offers a cable landmark until Zaira is free, with no automatic pin or alarm spoilers',()=>{
 for(const cut of [false,true]){
  const {g,A,actions,run}=fixture(),lines=[];
  g.mission={id:'baths'};g.story={rescued:['c1']};
  g.player.pos.copy(actions.get('baths').pos);
  g.ai={alarmDisabled:id=>cut&&id==='alarmNorth'};
  g.ui.subtitle=(...q)=>lines.push(q);
  assert.equal(A.lead(),null);
  actions.get('baths').onUse();run(boards[0].jobs[0]);
  const clue=A.lead();
  assert.match(clue.label,/Zaira/);
  assert.ok(Math.hypot(clue.x+45.5,clue.z+29)>10);
  assert.equal(lines.at(-1)[0],'Night porter');
  assert.equal(lines.at(-1)[1].includes('alarm'),!cut);
  assert.equal(g.city.pin,undefined);
  A.restore(A.snapshot());assert.deepEqual(A.lead(),clue);
  assert.equal(clue.crewTip,'c2');
  const pin=cut?{label:'Betlemi'}:clue,path=[{}];
  g.city.pin=pin;g.city.footpath=path;
  g.bus.emit('captive:freed',{id:'c0'});
  assert.equal(g.city.pin,pin);
  g.story.rescued.push('c2');g.bus.emit('captive:freed',{id:'c2'});
  assert.equal(A.lead(),null);
  assert.equal(g.city.pin,cut?pin:null);assert.equal(g.city.footpath,cut?path:null);
  g.story.rescued=[];g.mission.id='stairs';assert.equal(A.lead(),null)
 }
});

test('Chosen porter directions guide a landing or a western approach without pointing back to the cable',()=>{
 const {g,A,p}=fixture();
 g.city.activities=A;g.mission={id:'baths'};g.story={rescued:[]};
 A.restore({done:['laundry']});
 const lead=A.lead(),move=(dx,dz=0)=>p.pos.set(lead.x+dx,0,lead.z+dz);
 const select=()=>{g.city.pin=A.lead();g.city.footpath=[p.pos,lead]};
 move(-40);select();
 assert.equal(porterBearing(g),undefined);
 assert.equal(g.city.footpath.length,2);
 move(-1,15);assert.equal(porterBearing(g),undefined);
 p.mode='zip';move(-2);
 assert.match(porterBearing(g),/west of the cable/);
 assert.equal(g.city.footpath,null);
 p.mode='walk';move(-15);
 assert.match(porterBearing(g),/Zaira/);
 select();assert.match(porterBearing(g),/Zaira/);
 move(-25);assert.equal(porterBearing(g),undefined);
 assert.equal(g.city.pin,null);
 assert.deepEqual(A.lead(),lead);
 move(4);select();assert.match(porterBearing(g),/Zaira/);
 g.story.roaming=true;assert.equal(porterBearing(g),undefined);
 assert.equal(g.city.pin,null);
 const other={detained:'c0'},path=[p.pos,other];
 g.city.pin=other;g.city.footpath=path;
 assert.equal(porterBearing(g),undefined);
 assert.equal(g.city.pin,other);assert.equal(g.city.footpath,path);
 g.story.roaming=false;select();g.story.rescued=['c2'];
 assert.equal(porterBearing(g),undefined);
 assert.equal(g.city.pin,null);assert.equal(g.city.footpath,null)
});

function pressFixture(){
 const u=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
 const [x,z]=along(u.roads[0],1495),[a,b]=along(u.lines[4],530);
 const d=Math.hypot(a-x,b-z),at=m=>new T.Vector3(x+(a-x)*m/d,0,z+(b-z)*m/d);
 u.survey=true;u.courtyards=[{id:'besiki',start:22,end:39,at}];
 const f=fixture(u),tips=[];
 f.g.city.caches={markSupply(){tips.push(1);return 'Besiki'}};
 return {...f,u,at,tips}
}

test('the Besiki desk and both newspaper drops follow the connected driving bypass',()=>{
 const {u,A,actions}=pressFixture(),desk=printDesk(u);
 assert.equal(A.locations.length,6);
 actions.get('besiki').onUse();
 assert.equal(A.summary().id,'edition');assert.equal(A.snapshot().print.left,70);
 let last=desk,distance=0;
 for(const t of desk.jobs[0].stages){
  assert.ok(u.distance(t.x,t.z)<14);
  const path=surveyRoute(u.lines,last,t);
  assert.ok(path.length>1);
  for(let i=1;i<path.length;i++)distance+=Math.hypot(path[i].x-path[i-1].x,path[i].z-path[i-1].z);
  last=t
 }
 assert.ok(distance>500&&distance<580);
 assert.equal(printDesk({}),null)
});

test('quiet courtyard bonus survives a save, grants one cache and survives compact round trips',()=>{
 const {A,p,at,actions,awards,tips}=pressFixture();
 actions.get('besiki').onUse();
 p.pos.copy(at(30));A.update(1);
 actions.get('edition0').onUse();
 const state=JSON.parse(JSON.stringify(A.snapshot()));
 assert.equal(state.print.court,true);
 A.restore(state);A.update(110);
 assert.equal(A.summary().step,2);assert.equal(A.snapshot().print.left,0);
 actions.get('edition1').onUse();
 assert.deepEqual(awards,[['side.edition',{cash:125,xp:220,rep:3,district:'rustaveli'}]]);
 assert.equal(tips.length,1);
 const compact=fixture().A;
 compact.restore(A.snapshot());A.restore(compact.snapshot());
 assert.equal(actions.has('besiki'),false);assert.equal(A.summary(),null);
 compact.restore(state);assert.equal(compact.summary(),null)
});

test('a liberated press extends express delivery. Missing the deadline or firing still allows normal pay',()=>{
 for(const route of ['express','late','shot','missed yard']){
  const {g,p,A,at,actions,awards,tips}=pressFixture();
  g.city.press={liberated:route==='express'};
  actions.get('besiki').onUse();p.pos.copy(at(route==='missed yard'?5:30));A.update(1);
  if(route==='shot')g.bus.emit('shot',{by:'player'});
  if(route==='express'||route==='late'){p.mode='drive';A.update(1);p.mode='walk'}
  A.restore(A.snapshot());A.update(80);
  actions.get('edition0').onUse();actions.get('edition1').onUse();
  const early=route==='express';
  assert.equal(awards[0][1].cash,early?125:65);
  assert.equal(awards[0][1].xp,early?220:140);
  assert.equal(tips.length,early?1:0)
 }
});

test('a running street chapter keeps its route and refuses new jobs but permits returning an old one',()=>{
 const {g,A,actions}=fixture();
 g.city.chapters={running:true};
 actions.get('stairs').onUse();
 assert.equal(A.summary(),null);
 A.restore({active:'laundry'});
 actions.get('stairs').onUse();
 assert.equal(A.summary(),null);
 g.city.chapters.running=false;
 g.city.prisons={active:true};actions.get('stairs').onUse();assert.equal(A.summary(),null);
 g.city.prisons.active=false;
 actions.get('stairs').onUse();
 assert.ok(A.summary())
});

test('crossing the rug retires a missed entrance but keeps an active exit',()=>{
 for(const entrance of [true,false]){
  const {g,A,actions,p,at}=pressFixture();
  actions.get('besiki').onUse();
  g.city.pin={passage:true,request:'edition',escape:entrance?[at(22),at(39)]:undefined};
  g.city.footpath=[at(39)];
  p.pos.copy(at(30));A.update(1);
  assert.equal(A.needsPassage,false);assert.equal(!g.city.pin,entrance);
  assert.equal(!g.city.footpath,entrance);
 }
});

test('driving cancels only a borrowed courtyard pin, never the actual delivery',()=>{
 for(const passage of [true,false]){
  const {g,A,actions,p}=pressFixture();
  actions.get('besiki').onUse();
  assert.equal(A.needsPassage,true);
  g.city.pin={passage,request:'edition'};p.mode='drive';A.update(.1);
  assert.equal(A.needsPassage,false);assert.equal(!g.city.pin,passage);
  assert.equal(A.summary().id,'edition')
 }
});

test('Clean sheets uses one nearby basket, reuses it on restore and clears it on pickup',()=>{
 const {g,A,actions,p}=fixture();
 const n=g.scene.children.length;
 actions.get('baths').onUse();
 const basket=g.scene.children.at(-1);
 assert.equal(g.scene.children.length,n+1);
 assert.ok(basket.isMesh&&basket.geometry.index.count/3<6000);
 p.pos.copy(basket.position);A.update(.1);assert.equal(basket.visible,true);
 p.pos.x+=150;A.update(.1);assert.equal(basket.visible,false);
 A.restore(A.snapshot());assert.equal(g.scene.children.length,n+1);
 p.pos.copy(basket.position);A.update(.1);assert.equal(basket.visible,true);
 actions.get('laundry0').onUse();A.update(.1);assert.equal(basket.visible,false);
 const drop=g.scene.children.at(-1);
 assert.notEqual(drop,basket);assert.ok(drop.isMesh&&drop.geometry.index.count<6000);
 p.pos.copy(drop.position);A.update(.1);assert.ok(drop.visible);
 actions.get('laundry1').onUse();assert.equal(drop.visible,false)
})
test('an occupied yard closes just the board in its footprint and advertises the way back in',()=>{
 const {g,A,actions,p,seen,awards}=fixture({});
 const [board]=boards;
 const inside=(x,z)=>Math.hypot(x-board.x,z-board.z)<1.5;
 let taken=false;
 g.world.uptown.forts=[{id:'barracks',x:board.x,z:board.z,inside}];
 g.city.forts={has:()=>taken,sites:[{id:'barracks',label:'Vera garrison'}]};
 const warnings=[];
 g.ui.toast=t=>warnings.push(t);
 p.pos.set(board.x+2,0,board.z);g.bus.emit('reset');
 assert.match(actions.get('baths').text,/Secure Vera garrison/);
 assert.match(A.locations[0].label,/Closed/);assert.match(A.locations[0].summary,/Clean sheets/);
 assert.match(A.locations[1].label,/Optional/);
 actions.get('baths').onUse();
 assert.equal(A.summary(),null);assert.equal(warnings[0],'Secure Vera garrison first');
 assert.ok(!seen.some(([k])=>k==='city:activity'));assert.equal(awards.length,0);
 taken=true;g.bus.emit('city:fortCaptured',{id:'barracks'});
 assert.match(A.locations[0].label,/Optional/);assert.equal(A.locations[0].summary,undefined);
 actions.get('baths').onUse();assert.equal(A.summary().id,'laundry');
 taken=false;A.restore(A.snapshot());
 assert.match(A.locations[0].label,/Cancel/);
 actions.get('baths').onUse();assert.equal(A.summary(),null);assert.equal(awards.length,0);
 assert.match(A.locations[0].label,/Closed/)
});
test('a guard post just across the boundary checks the player too, even during a hold',()=>{
 const {g,A,actions,p}=fixture({});
 const [b]=boards;
 p.pos.set(b.x,0,b.z);
 const action=actions.get(b.district);
 g.world.uptown.outposts=[{id:'p',district:'stairs',x:b.x+2,z:b.z,label:'Hill picket',inside:x=>x>b.x+1}];
 g.city.war={active:true,done:()=>false,free:()=>false};
 p.pos.x+=1.6;action.onUse();assert.equal(A.summary(),null);
 p.pos.x-=1.6;action.onUse();assert.equal(A.summary().id,'laundry')
});
test('a surveyed depot uses local axes, floor and its own receipt, including restored ownership',()=>{
 const {g,A,actions}=fixture({});
 const [b]=boards;
 const d={id:'r',kind:'reserve',district:'stairs',label:'Motor pool',x:b.x,z:b.z,y:0,local:(x,z)=>[z-b.z,b.x-x]};
 g.world.uptown.depots=[d];
 g.city.war={active:true,done:()=>false,free:()=>false};
 A.restore({});assert.match(A.locations[0].label,/Motor pool/);
 assert.equal(activityBlock(g,{x:b.x+5,z:b.z}),null);
 assert.match(activityBlock(g,{x:b.x,z:b.z+5}),/Motor pool/);
 assert.equal(activityBlock(g,{x:b.x,y:-20,z:b.z}),null);
 g.city.war.done=id=>id==='r';g.bus.emit('city:target',{id:'r'});
 assert.match(A.locations[0].label,/Optional/);
 g.city.war.done=()=>false;A.restore({});g.city.war.free=()=>true;A.update(.1);
 assert.match(actions.get('baths').text,/Optional/)
});
test('story strongholds leave the overlook and intentional incursions open',()=>{
 const {g,p,A,actions,run}=fixture();
 g.mission={id:'baths'};g.story={roaming:false};
 assert.match(activityBlock(g,{x:-15.5,z:-9}),/bath square/);
 p.pos.copy(actions.get('baths').pos);actions.get('baths').onUse();
 assert.equal(A.summary().id,'laundry');run(boards[0].jobs[0]);
 assert.equal(A.summary(),null);
 g.story.roaming=true;assert.equal(activityBlock(g,{x:-15.5,z:-9}),null);
 g.mission.id='stairs';g.story.roaming=false;
 assert.match(activityBlock(g,{x:-332.6,z:-22.8}),/Stairs/);
 assert.equal(activityBlock(g,{x:-362,z:-106}),null);
 g.city.progression.claimed=k=>k==='mission:stairs';
 assert.equal(activityBlock(g,{x:-332.6,z:-22.8}),null)
});

test('the porter warns before the exposed descent, only during the active Baths chapter',()=>{
 for(const [id,roaming,expected] of [['baths',false,true],['baths',true,false],['stairs',true,false]]){
  const {g,A,actions}=fixture(),texts=[];
  g.player.pos.set(-116,45,24);g.mission={id};g.story={roaming};g.ui.toast=t=>texts.push(t);
  actions.get('baths').onUse();actions.get('laundry0').onUse();
  assert.equal(texts.at(-1).includes('Scout the washhouse approach with B'),expected);
  assert.equal(A.summary().step,2);
  assert.equal(A.target().request,'laundry')
 }
});
