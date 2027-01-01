import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {installUnderLine} from '../src/city/under-line.js';

function setup(survey=true,replayId=null){
 const at=(x,z,h=1)=>new Vector3(-848+x,9+h,-525+z);
 const line={at,x:-848,y:9,z:-525,rooms:{inside:()=>false},inside:(x,z)=>Math.abs(x+848)<72&&Math.abs(z+525)<8};
 const stops=['stairs','rustaveli'].map((id,i)=>({id,pos:new Vector3(5*i,44,i)}));
 const offers=[],returns=[];
 const g={city:{progression:{claimed:()=>false}},mission:{id:'stairs'},story:{roaming:true},
  ai:{},bus:new Bus(),physics:{},replayId,canTravel:()=>true,
  player:{alive:true,mode:'walk',grounded:true,pos:stops[0].pos.clone(),
   addInteractable(o){offers.push(o)},teleport(p,yaw){this.pos.copy(p);this.yaw=yaw}},
  world:{uptown:{survey,subsurface:{line}}},metro:{active:false,stops,returnFromLine:id=>returns.push(id)}};
 const api=g.city.underLine=installUnderLine(g);
 g.bus.emit('reset');api.restore();
 return {api,g,offers,returns}
}
test('Line archive survives Compact and replay without registering actors or exits',()=>{
 const {api}=setup();
 api.restore({jobs:{count:{read:true},mosaic:{started:true,pieces:2}}});
 const s=api.snapshot();
 for(const [survey,id] of [[false,null],[true,'stairs']]){
  const a=setup(survey,id);
  a.api.restore(s);
  assert.equal(a.api.available('stairs'),false);
  assert.equal(a.offers.length,0);
  assert.deepEqual(a.api.locations,[]);
  assert.deepEqual(a.api.snapshot(),s)
 }
 const restored=setup().api;
 restored.restore(s);assert.deepEqual(restored.snapshot(),s);
 assert.equal(s.jobs.count.read,true);assert.equal(s.jobs.mosaic.pieces,2)
});
test('Both public map pins, stage handoff, local target and final-frame exit denial',()=>{
 for(const [index,id] of ['stairs','rustaveli'].entries()){
  const {g,offers,api,returns}=setup();
  const p=g.player;
  assert.equal(api.target(),null);
  assert.deepEqual(api.locations.map(q=>[q.label,q.x]),[['The Count Is Wrong',5],['Hold Still',0]]);
  assert.ok(api.available(id));
  assert.equal(api.enter(id),false);
  g.metro.active=true;g.metro.phase='service';
  assert.ok(api.enter(id));
  assert.equal(p.yaw,index?-Math.PI/2:Math.PI/2);
  assert.equal(api.target(),null);
  g.metro.active=false;
  assert.ok(api.target());
  const exit=offers[index];
  assert.ok(p.pos.distanceTo(exit.pos)<exit.radius);
  assert.ok(exit.enabled()&&!exit.deny);
  g.canTravel=()=>false;exit.onUse();assert.deepEqual(returns,[]);
  g.canTravel=()=>true;g.city.prisons={active:true};
  exit.onUse();assert.deepEqual(returns,[]);
  g.city.prisons.active=false;
  exit.onUse();assert.deepEqual(returns,[id]);
  p.pos.y+=12;assert.equal(api.target(),null)
 }
});
test('No access by carrying someone, while wanted, in a chapter or during another escort',()=>{
 const {api,g}=setup();
 for(const [o,k] of [[g.player,'carrying'],[g.city.occupation={},'wanted'],[g.city.chapters={},'running'],[g.city.secondKey={},'active']]){
  o[k]=true;assert.equal(api.available('stairs'),false);
  g.metro.active=true;g.metro.phase='service';assert.equal(api.enter('stairs'),false);
  g.metro.active=false;o[k]=false;assert.ok(api.available('stairs'))
 }
});

