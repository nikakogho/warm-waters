import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {installPapers} from '../src/city/papers.js';
import {installInspection} from '../src/city/inspection.js';
import {thinkCalm} from '../src/ai/calm.js';
import {move} from '../src/ai/move.js';

function setup(id='sedan',side=1,compact=false){
 const q={x:0,y:0,z:0,dx:1,dz:0,id:'camera',post:'camera',district:'avenue',
  guards:[{id:'gate-camera-r'}],arms:[-1,1].map(e=>({x:0,y:0,z:7.8*e,e,open:0,broken:0}))};
 const at=(m,r=3.5*side)=>new Vector3((compact?-321:0)+m,0,(compact?-286:0)+r);
 const events=[],reports=[],pos=at(-7*side),vel=new Vector3(),car={id,body:{pos,vel,kit:{bike:id==='bike'}}};
 const e={id:compact?'post-square':q.guards[0].id,n:1,state:'post',alive:true,type:'rifleman',chatCd:0,postYaw:0,wait:0,lookT:0,
  home:at(0,9*side),pos:at(0,9*side),goal:new Vector3(),eye:new Vector3(),yaw:0,route:[],actor:{root:{rotation:{}},play(){}},
  awareness:0,speed:0,gy:0,stagger:0,faceYaw:null};
 const ai={enemies:[e],stats:{},frame:0,enter(e,state){e.state=state},ctx:{physics:{raycast(){},depenetrate(){}}},
  paths:{near(p,r,v){v.copy(p)},request(e,p,to,cb){cb([to.clone()])},cancel(){},ok(){return true}}};
 const dailyAnswer={day:0,read(){return {day:this.day}},start(){this.result=null;return true},cancel(){this.result=null}};
 const city={army:{gates:[q]},weather:{hour:12},dailyAnswer,occupation:{ranBarrier(e,p,info){reports.push(info);return true}},
  activities:{summary(){return {id:'active-job'}}}};
 const g={city,ai,player:{mode:'drive',alive:true,pos,vel},vehicles:{mine:car},story:{roaming:true},mission:{id:'stairs'},
  world:{uptown:{survey:!compact},groundAt(){return 0}},bus:{on(){},emit(k,v){events.push([k,v])}}};
 const papers=installPapers(g);
 const inspection=installInspection(g,null,papers),cp=inspection.checkpoint;
 function step(dt=.05){
  inspection.update(dt,'',false);
  thinkCalm(ai,e,.05);ai.frame++;move(ai,e,.05)
 }
 function until(stage){
  for(let i=0;i<240&&cp.active?.stage!==stage;i++)step();
  assert.equal(cp.active?.stage,stage)
 }
 function drive(m,r){pos.copy(at(m,r));step()}
 return {e,q,g,papers,city,dailyAnswer,events,reports,inspection,cp,step,until,drive}
}
for(const side of [-1,1])for(const open of [0,1]){
 test('sweep both endpoints outside approach, direction '+side+', open '+open,()=>{
  const {q,drive,reports}=setup('sedan',side);
  const arm=q.arms.find(a=>a.e===side);arm.open=open;
  drive(-75*side);drive(77*side);drive(79*side);
  assert.equal(reports.length,1);assert.equal(reports[0].side,side);
  assert.equal(reports[0].raised,!!open);assert.equal(arm.broken>0,!open)
 })
}
test('guard walks to a stopped driver, clearance consumed once, no reverse tailgating',()=>{
 const {q,e,step,until,cp,drive,reports}=setup();
 step();assert.equal(cp.active.stage,'approach');assert.equal(cp.lifted(q,1),false);
 assert.equal(cp.queuedBehind(q,1,-16),true);assert.equal(cp.queuedBehind(q,1,-3),false);
 until('checking');assert.ok(e.pos.distanceTo(e.home)>5);assert.equal(cp.lifted(q,1),false);
 until('clear');assert.equal(cp.lifted(q,1),true);
 drive(4);assert.equal(reports.length,0);assert.equal(cp.lifted(q,1),true);
 drive(-3);assert.equal(reports.length,1)
});
test('curfew turn back at compact square with motorcycle',()=>{
 const {city,until,drive,reports,cp}=setup('bike',-1,true);
 city.weather.hour=22;until('refused');assert.match(cp.message,/Curfew/);
 drive(48);assert.equal(reports.length,0);assert.ok(!cp.active)
});
for(const result of ['correct','wrong','cancelled']){
 test('temporary patrol APC, '+result,()=>{
  const {dailyAnswer,step,until,reports,cp}=setup('patrol-ride-apc');
  until('challenge');dailyAnswer.result=result;step();
  if(result==='wrong'){assert.equal(reports.length,1);assert.equal(reports[0].reason,'wrong')}
  else {assert.equal(cp.active.stage,result==='correct'?'clear':'refused');assert.equal(reports.length,0)}
 })
}
for(const action of ['midnight','curfew','lane','timeout','reset']){
 test('revalidate on crossing, '+action,()=>{
  const {dailyAnswer,city,step,until,cp,drive,reports}=setup(action==='midnight'?'seized-boulevard-truck':'sedan');
  if(action==='midnight'){until('challenge');dailyAnswer.result='correct'}
  until('clear');
  if(action==='midnight')dailyAnswer.day++;
  if(action==='curfew')city.weather.hour=22;
  if(action==='timeout')step(21);
  if(action==='reset'){cp.reset();step()}
  drive(2,action==='lane'?-3.5:3.5);assert.equal(reports.length,1)
 })
}
test('liberation, war and guard availability override; no false positive outside lane',()=>{
 const {drive,reports,city,e}=setup();
 city.territories={liberated:()=>true};drive(-7);drive(7);
 city.war={active:true,holds:()=>true};e.held=true;drive(-7);
 e.held=false;drive(-7,11);drive(7,11);assert.equal(reports.length,0);
 drive(7);drive(-7);assert.equal(reports.length,1)
});
test('tracked delivery retains order across a save, clears with papers',()=>{
 const {step,until,inspection,events}=setup('east-transport');
 step();const saved=inspection.pending();assert.equal(saved.length,1);
 inspection.restore([],saved);assert.deepEqual(inspection.pending(),saved);
 until('clear');assert.equal(inspection.hasPass('camera','east-transport'),true);
 assert.deepEqual(events.filter(([k])=>k==='city:inspection').map(([,v])=>v.stage),['ordered','cancelled','ordered','cleared'])
});

test('a rolling forged manifest protects cargo only after the guard checks the cab',()=>{
 const {g,papers,step,events,until,inspection}=setup('east-transport');
 let held=false;
 g.state='playing';g.ai.alert='calm';g.weapons={hidden:true};g.input={down:k=>k==='order'&&held};
 papers.restore('ready');
 const body=g.vehicles.mine.body;
 body.vel.x=2;step();held=true;
 for(let i=0;i<10;i++)step();
 assert.equal(papers.snapshot(),'spent');
 assert.equal(inspection.hasPass('camera','east-transport'),false);
 body.vel.x=0;until('clear');
 assert.equal(inspection.hasPass('camera','east-transport'),true);
 assert.ok(events.some(([k,e])=>k==='city:inspection'&&e.stage==='cleared'&&e.manifest))
});
test('unlit vehicle in a blackout does not bypass a staffed night post or consume a manifest',()=>{
 const {g,city,papers,until,drive,reports}=setup('east-transport');
 g.vehicles.mine.dark=true;city.weather={hour:1,daylight:0};city.grid={outAt:()=>true,darkAt:()=>true};
 papers.restore('ready');until('refused');drive(3);
 assert.equal(reports.length,1);assert.equal(papers.snapshot(),'ready')
});

test('a restored empty-van receipt cannot cover cargo or count as curfew clearance',()=>{
 for(const hour of [12,23]){
  const {inspection,city,until,events,drive,reports}=setup('east-transport');
  city.smuggling={searchable:(id,post)=>id==='east-transport'&&post==='camera'};
  city.weather.hour=hour;
  inspection.restore([['camera:east-transport',120]]);
  until(hour===12?'clear':'refused');
  const order=events.filter(([k])=>k==='city:inspection').map(([,v])=>v);
  assert.equal(order[0].stage,'ordered');
  if(hour===12){
   assert.equal(order[1].stage,'cleared');assert.ok(!order[1].manifest)
  }else{
   assert.equal(order.length,1);drive(5);assert.equal(reports.length,1)
  }
 }
});
