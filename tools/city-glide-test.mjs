import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Scene,Vector3} from 'three';
import {Physics} from '../src/core/physics.js';
import {Bus} from '../src/core/bus.js';
import {Colliders} from '../src/world/batch.js';
import {Motor} from '../src/player/motor.js';
import {createFlight} from '../src/player/flight.js';
import {buildMastSite} from '../src/city/mast-site.js';
import {buildMastProps} from '../src/city/mast-props.js';
import {installMastGlide} from '../src/city/mast-glide.js';

// Use the actual city deck, railing, ring of trees, slope and west path.
const ph=new Physics(),C=new Colliders(),u={survey:true};
const mast=buildMastSite({climbs:[],ziplines:[]},null,C,null,new Scene(),u);
// The fair paints sign lettering on canvas. Keep all its real colliders.
const original=globalThis.document;
globalThis.document??={createElement:()=>({getContext:()=>({fillText(){},fillRect(){}})})};
try{
 buildMastProps({scan:{put(){}},coverPts:[]},mast.batch,C,{},mast.group,u)
}finally{
 if(original===undefined)delete globalThis.document;
 else globalThis.document=original
}
ph.build(C.build());
function trial(){
 const m=new Motor(ph),events=[],notes=[],axis={x:0,y:0};
 let jump=false,relay=false,offer;
 const p={_:{move:{motor:m,setCrouch(){}}},alive:true,grounded:true,mode:'walk',
  pos:mast.at(-6.1,.75,70),vel:new Vector3(),height:1.78,
  addInteractable(i){offer=i},makeNoise(){},setHands(){},damage(n){this.damageTaken=n}};
 const g={mission:{id:'stairs'},story:{roaming:true},state:'playing',player:p,
  city:{chapters:{running:true}},bus:new Bus(),ui:{toast:t=>notes.push(t)},
  world:{uptown:u,bounds:new Box3(new Vector3(-2520,-80,-3000),new Vector3(100,420,200))},
  input:{axis:()=>axis,pressed:key=>key==='jump'&&jump}};
 g.bus.onError=e=>{throw e};
 g.bus.on('player:flight',e=>events.push(e.phase));
 const f=p.flight=createFlight(g,p);
 installMastGlide(g,()=>relay);g.bus.emit('reset');
 const pickup=()=>{relay=true;g.bus.emit('pickup',{kind:'radio',id:'relay'})};
 function run(dt,pull,steer=()=>{}){
  pickup();assert.ok(offer.enabled());offer.onUse();assert.equal(p.mode,'flight');
  for(let n=0;f.active&&n*dt<60;n++){
   jump=pull(f,p);steer(axis,n*dt);f.update(dt);
   assert.ok(mast.inside(p.pos.x,p.pos.z),'left the elevated park')
  }
  assert.equal(f.active,false);assert.equal(p.mode,'walk')
 }
 return {g,p,offer,pickup,f,events,notes,run}
}
test('the translated west stripe unlocks after the relay, not at the cable or lower decks',()=>{
 const {p,offer,pickup,f,notes}=trial();
 assert.ok(!offer.enabled());assert.ok(!f.launch(1.6,f.mastRoute));
 pickup();assert.match(notes.at(-1),/Striped rail/);
 assert.ok(!f.launch(1.6));assert.ok(offer.enabled());
 for(const v of [mast.at(-6,3,70),mast.at(-6,.75,46),mast.at(-6,.75,0),mast.at(-11,.75,70)]){
  p.pos.copy(v);assert.ok(!offer.enabled());assert.ok(!f.launch(1.6,f.mastRoute))
 }
});
test('open at the translated prompt to reach the wheel path on foot without recovery',()=>{
 for(const dt of [1/30,1/60,1/144]){
  const {run,p,events,notes}=trial();
  let cue;
  run(dt,(f,p)=>{
   if(f.hint.includes('OPEN PARACHUTE')){cue=p.pos.y;return true}
   return false
  });
  assert.ok(cue<=366.4&&cue>366);
  assert.deepEqual(events,['launch','chute','land']);
  assert.ok(p.grounded&&!p.damageTaken);
  assert.ok(p.pos.distanceTo(mast.at(-195,12))<16,p.pos.toArray().join());
  assert.match(notes.at(-1),/path west/)
 }
});
test('the decorated park still offers room for a late reaction from either end of the stripe',()=>{
 for(const [x,z] of [[-6.5,-.33],[-5.35,1.1]]){
  const {run,p,events}=trial();
  p.pos.copy(mast.at(x,z,70));
  let frames=0;
  run(1/30,f=>f.hint.includes('OPEN PARACHUTE')&&++frames>21);
  assert.equal(events.at(-1),'land');assert.ok(p.grounded&&!p.damageTaken);
  assert.ok(p.pos.distanceTo(mast.at(-195,12))<16)
 }
});
test('steering off line retains park collision, even with an early canopy',()=>{
 for(const turn of [-1,1]){
  const {run,p,events}=trial();
  run(1/30,()=>true,(axis,t)=>{axis.x=t>.65&&t<2?turn:0});
  assert.equal(events.at(-1),'land');assert.ok(p.grounded&&!p.damageTaken);
  assert.ok(Math.abs(p.pos.z-mast.at(0,0).z)>12);
  assert.ok(Math.abs(p.pos.y-mast.ground(p.pos.x,p.pos.z))<.3)
 }
});
test('missing or late deployment still kills and never announces a safe landing',()=>{
 for(const height of [0,1]){
  const {run,p,events,notes}=trial();
  run(1/60,f=>f.altitude<height);
  assert.ok(p.damageTaken>=100);assert.equal(events.at(-1),'crash');
  assert.equal(notes.length,1)
 }
});
